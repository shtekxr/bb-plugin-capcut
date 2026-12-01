#!/usr/bin/env node
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, mkdir, mkdtemp, rm, stat, rename } from "node:fs/promises";
import { rootCertificates } from "node:tls";
import { X509Certificate, createHash } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const execute = promisify(execFile);
const requirements = fileURLToPath(new URL("./requirements.txt", import.meta.url));

/** Run a dependency installer with bounded diagnostics and cancellable child ownership. */
async function install(command, args, signal, env = process.env) {
	await new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			env,
			signal,
			windowsHide: true,
			stdio: ["ignore", "pipe", "pipe"],
		});
		let log = "";
		for (const stream of [child.stdout, child.stderr])
			stream.on("data", (chunk) => {
				log = (log + chunk).slice(-6000);
			});
		child.on("error", reject);
		child.on("close", (code) =>
			code === 0
				? resolve()
				: reject(new Error(`Plugin runtime installation failed: ${log}`)),
		);
	});
}

/** Retry macOS certificate failures with CA certificates verified by the system trust policy. */
async function installPythonDependencies(python, args, signal, onProgress) {
	try {
		await install(python, args, signal);
	} catch (error) {
		if (process.platform !== "darwin" ||
			!error.message.includes("CERTIFICATE_VERIFY_FAILED") ||
			["PIP_CERT", "REQUESTS_CA_BUNDLE", "CURL_CA_BUNDLE", "SSL_CERT_FILE"].some(key => process.env[key]))
			throw error;
		onProgress("Retrying dependency installation with verified macOS trusted certificates…");
		const scratch = await mkdtemp(join(tmpdir(), "capcut-capture-ca-"));
		try {
			const { stdout } = await execute("/usr/bin/security", ["find-certificate", "-a", "-p"], { timeout: 10000, signal, maxBuffer: 8 * 1024 * 1024 });
			const certificates = [...rootCertificates];
			for (const pem of stdout.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) || []) {
				if (!new X509Certificate(pem).ca) continue;
				const candidate = join(scratch, "candidate.pem");
				await writeFile(candidate, pem, { mode: 0o600 });
				try {
					await execute("/usr/bin/security", ["verify-cert", "-c", candidate, "-p", "basic"], { timeout: 10000, signal });
					certificates.push(pem);
				} catch { signal?.throwIfAborted(); }
			}
			if (certificates.length === rootCertificates.length) throw error;
			const bundle = join(scratch, "trusted-ca.pem");
			await writeFile(bundle, certificates.join("\n"), { mode: 0o600 });
			await install(python, args, signal, { ...process.env, PIP_CERT: bundle });
		} finally {
			await rm(scratch, { recursive: true, force: true });
		}
	}
}

/** Prefer an existing Chrome executable; otherwise use Playwright's pinned Chromium. */
async function browserExecutable() {
	const candidates = [
		process.env.CAPCUT_PPT_CHROMIUM,
		process.platform === "darwin"
			? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
			: undefined,
		process.platform === "win32"
			? join(
					process.env.PROGRAMFILES || "C:/Program Files",
					"Google/Chrome/Application/chrome.exe",
				)
			: undefined,
		process.platform === "win32"
			? join(
					process.env.LOCALAPPDATA || "",
					"Google/Chrome/Application/chrome.exe",
				)
			: undefined,
		"/usr/bin/google-chrome",
		"/usr/bin/chromium",
	];
	for (const file of candidates)
		if (file && (await stat(file).catch(() => null))?.isFile()) return file;
	return "";
}

/** Prepare shared capture/export dependencies only during plugin initialization. */
async function initializePluginRuntime(onProgress, signal) {
	const root = join(homedir(), ".cache", "capcut-ppt", "export-python-v1");
	const python = join(root, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
	const digest = createHash("sha256").update(await readFile(requirements)).digest("hex");
	const marker = join(root, "capcut-runtime.json");
	const browser = await browserExecutable();
	const check = "import playwright.async_api, PIL, pypdf, fontTools, brotli, uharfbuzz, requests";
	const browserProbe = "from pathlib import Path; from playwright.sync_api import sync_playwright; p=sync_playwright().start(); assert Path(p.chromium.executable_path).is_file(); p.stop()";
	/** Reuse only a matching dependency environment with an available browser. */
	async function ready() {
		try {
			if (JSON.parse(await readFile(marker, "utf8")).requirements !== digest) return false;
			await execute(python, ["-c", check], { timeout: 30000, signal });
			if (!browser) await execute(python, ["-c", browserProbe], { timeout: 15000, signal });
			return true;
		} catch {
			signal.throwIfAborted();
			return false;
		}
	}
	await mkdir(root, { recursive: true, mode: 0o700 });
	const lock = `${root}.install-lock`;
	let owned = false;
	try {
		if (!(await ready())) {
			for (let i = 0; i < 180 && !owned; i++) {
				signal.throwIfAborted();
				try {
					await mkdir(lock);
					owned = true;
					await writeFile(join(lock, "pid"), String(process.pid));
				} catch {
					if (await ready()) break;
					try {
						const pid = Number(await readFile(join(lock, "pid"), "utf8"));
						if (pid > 0) process.kill(pid, 0);
					} catch (error) {
						if (error.code === "ESRCH") {
							await rm(lock, { recursive: true, force: true });
							continue;
						}
					}
					onProgress("Waiting for plugin runtime initialization…");
					await new Promise(resolve => setTimeout(resolve, 1000));
				}
			}
			if (!owned && !(await ready())) throw new Error("Plugin runtime initialization is busy. Retry shortly.");
			if (owned && !(await ready())) {
				let base;
				for (const candidate of process.env.CAPCUT_PPT_PYTHON
					? [process.env.CAPCUT_PPT_PYTHON] : ["python3", "python3.12", "python3.11", "python"]) {
					try {
						await execute(candidate, ["-c", "import sys; assert sys.version_info >= (3,10)"], { timeout: 10000, signal });
						base = candidate;
						break;
					} catch { signal.throwIfAborted(); }
				}
				if (!base) throw new Error("CapCut capture/export needs Python 3.10+. Install Python or set CAPCUT_PPT_PYTHON, then rerun plugin initialization.");
				onProgress("Initializing the CapCut capture/export environment…");
				await install(base, ["-m", "venv", root], signal);
				await installPythonDependencies(python, ["-m", "pip", "install", "--disable-pip-version-check", "-r", requirements], signal, onProgress);
				await execute(python, ["-c", check], { timeout: 30000, signal });
				if (!browser) {
					try {
						await execute(python, ["-c", browserProbe], { timeout: 15000, signal });
					} catch {
						onProgress("Installing Chromium for CapCut capture/export…");
						await install(python, ["-m", "playwright", "install", "chromium"], signal);
					}
				}
			}
		}
		// Publish paths atomically so an active export never reads a partial marker.
		const temporary = `${marker}.${process.pid}.tmp`;
		try {
			await writeFile(temporary, JSON.stringify({ requirements: digest, python, browser }) + "\n", { mode: 0o600 });
			await rename(temporary, marker);
		} finally {
			await rm(temporary, { force: true });
		}
		return marker;
	} finally {
		if (owned) await rm(lock, { recursive: true, force: true });
	}
}

const controller = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => controller.abort());
initializePluginRuntime(message => process.stderr.write(`${message}\n`), controller.signal)
	.catch(error => { process.stderr.write(`CapCut initialization failed: ${error.message}\n`); process.exitCode = 1; });
