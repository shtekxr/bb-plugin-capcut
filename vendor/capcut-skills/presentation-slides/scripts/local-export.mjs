import { spawn } from "node:child_process";
import {
	readFile,
	writeFile,
	mkdir,
	mkdtemp,
	realpath,
	stat,
} from "node:fs/promises";
import { randomBytes, createHash } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join, resolve, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

const worker = fileURLToPath(new URL("./export-worker.py", import.meta.url));
const terminal = new Set(["succeeded", "failed", "cancelled"]);
const assets = new Set([
	".png",
	".jpg",
	".jpeg",
	".webp",
	".gif",
	".bmp",
	".svg",
	".css",
	".woff",
	".woff2",
	".ttf",
	".otf",
]);

/** Validate user-selected export options before a job is created. */
export function exportOptions(input) {
	if (!["png", "pdf", "pptx"].includes(input.format))
		throw new Error("Choose PNG, PDF or PPTX.");
	const quality = input.quality || "medium";
	if (!["low", "medium", "high"].includes(quality))
		throw new Error("Quality must be low, medium or high.");
	const pages = String(input.pages || "").replace(/\s/g, "");
	if (
		pages &&
		!/^[1-9]\d*(?:-[1-9]\d*)?(?:,[1-9]\d*(?:-[1-9]\d*)?)*$/.test(pages)
	)
		throw new Error("Use page numbers such as 1,3,5-7.");
	const requestedPages = new Set();
	if (pages.length > 2000) throw new Error("Page selection is too long.");
	for (const range of pages.split(",").filter(Boolean)) {
		const [first, last = first] = range.split("-").map(Number);
		if (last < first || last > 10000) throw new Error("Invalid page range.");
		for (let number = first; number <= last; number++)
			requestedPages.add(number);
	}
	return {
		format: input.format,
		quality,
		pages,
		requestedPages: [...requestedPages],
	};
}

/** Freeze the deck's local resource graph, rejecting missing files and symlink escapes. */
export async function freezeResources(root, html, runtimeDir, manifest) {
	root = await realpath(root);
	const files = new Map([["deck.html", Buffer.from(html)]]);
	const pending = [{ text: html, base: "deck.html" }];
	let size = Buffer.byteLength(html);
	while (pending.length) {
		const { text, base } = pending.shift();
		const refs = [
			...text.matchAll(
				/\b(?:src|href|poster)\s*=\s*["']([^"']+)["']|url\(\s*(?:"([^"]+)"|'([^']+)'|([^)'"\s]+))\s*\)|@import\s+["']([^"']+)["']/gi,
			),
		].map((match) => match.slice(1).find((value) => value !== undefined));
		for (const match of text.matchAll(/\bsrcset\s*=\s*["']([^"']+)["']/gi)) {
			if (!match[1].trim().startsWith("data:"))
				refs.push(
					...match[1].split(",").map((part) => part.trim().split(/\s+/)[0]),
				);
		}
		for (const raw of refs) {
			if (!raw || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(raw)) continue;
			const decoded = decodeURIComponent(
				raw.replaceAll("&amp;", "&").split(/[?#]/)[0],
			);
			if (!assets.has(extname(decoded).toLowerCase())) continue;
			const candidate = resolve(root, dirname(base), decoded);
			const rel = relative(root, candidate).split("\\").join("/");
			if (rel.startsWith("../") || rel === ".." || decoded.startsWith("/"))
				throw new Error("Export resource is outside this project.");
			if (files.has(rel)) continue;
			const actual = await realpath(candidate);
			const actualRel = relative(root, actual);
			if (
				actualRel === ".." ||
				actualRel.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`)
			)
				throw new Error("Export resource symlink is outside this project.");
			const bytes = await readFile(actual);
			size += bytes.length;
			if (size > 200 * 1024 * 1024 || files.size >= 5000)
				throw new Error("Export resources exceed 200 MiB or 5,000 files.");
			files.set(rel, bytes);
			if ([".css", ".svg"].includes(extname(rel).toLowerCase()))
				pending.push({ text: bytes.toString("utf8"), base: rel });
		}
	}
	for (const name of [...manifest.scripts, ...manifest.styles])
		files.set(
			`__runtime/${name}`,
			await readFile(join(runtimeDir, "sdk", name)),
		);
	return files;
}

/** Own asynchronous exports independently of editing, with frozen inputs and cancellable workers. */
export function createExportManager({
	file,
	runtimeDir,
	manifest,
	artifactUrl,
	downloadUrl,
}) {
	const jobs = new Map();
	/** Return public state without leaking service credentials, resources or subprocess handles. */
	function view(job) {
		if (!job) throw new Error("Export job not found.");
		const {
			id,
			format,
			quality,
			pages,
			status,
			message,
			progress,
			revision,
			pageCount,
			outputFile,
			download,
			warnings,
			error,
			directory,
		} = job;
		return {
			id,
			format,
			quality,
			pages,
			status,
			message,
			progress,
			revision,
			pageCount,
			outputFile,
			downloadUrl: download,
			warnings,
			error,
			...(status === "failed" && directory
				? { diagnosticsDirectory: directory }
				: {}),
		};
	}
	/** Start a validated job, allowing only one active conversion per project. */
	function create(input) {
		const options = exportOptions(input);
		if ([...jobs.values()].some((job) => !terminal.has(job.status)))
			throw new Error("EXPORT_BUSY: an export is already running.");
		const id = randomBytes(16).toString("hex");
		const job = {
			id,
			...options,
			status: "preparing",
			progress: 0,
			message: "Saving the latest edits…",
			controller: new AbortController(),
			readKey: randomBytes(24).toString("hex"),
		};
		jobs.set(id, job);
		return job;
	}
	/** Mark a conversion failed while retaining diagnostics and the editable source. */
	function fail(job, error) {
		if (terminal.has(job.status)) return;
		job.status = "failed";
		job.error = error.message || String(error);
		job.message = "Export failed";
		job.files = undefined;
	}
	/** Freeze a saved revision before releasing the editor for further changes. */
	async function snapshot(job, document) {
		try {
			job.status = "snapshotting";
			job.message = "Preparing export…";
			job.revision = document.revision;
			job.files = await freezeResources(
				dirname(file),
				document.html,
				runtimeDir,
				manifest,
			);
			job.controller.signal.throwIfAborted();
		} catch (error) {
			job.files = undefined;
			fail(job, error);
			throw error;
		}
	}
	/** Run the Sandbox engine against the direct SDK export document, never the editor iframe. */
	async function run(job) {
		try {
			const cache =
				process.env.CAPCUT_PPT_STATE_DIR ||
				join(homedir(), ".cache", "capcut-ppt");
			await mkdir(join(cache, "exports"), { recursive: true, mode: 0o700 });
			job.directory = await mkdtemp(join(cache, "exports", `${job.id}-`));
			await writeFile(
				join(job.directory, "snapshot.html"),
				job.files.get("deck.html"),
				{ mode: 0o600 },
			);
			job.controller.signal.throwIfAborted();
			const root = join(homedir(), ".cache", "capcut-ppt", "export-python-v1");
			const python = join(root, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
			let browser;
			try {
				const runtime = JSON.parse(await readFile(join(root, "capcut-runtime.json"), "utf8"));
				const requirements = await readFile(new URL("../references/capture-html/scripts/requirements.txt", import.meta.url));
				if (runtime.requirements !== createHash("sha256").update(requirements).digest("hex") ||
					runtime.python !== python || typeof runtime.browser !== "string")
					throw new Error("Runtime initialization is outdated.");
				browser = process.env.CAPCUT_PPT_CHROMIUM || runtime.browser;
			} catch {
				const initialize = fileURLToPath(new URL("../references/capture-html/scripts/initialize-runtime.mjs", import.meta.url));
				throw new Error(`CapCut capture/export environment is not initialized. Run node "${initialize}", then retry export.`);
			}
			job.controller.signal.throwIfAborted();
			job.status = "running";
			job.message = "Exporting…";
			const args = [
				worker,
				"export",
				"--url",
				artifactUrl(job.id),
				"--format",
				job.format,
				"--quality",
				job.quality,
				"--deliver",
				"--export-fallback",
				"none",
				"--output",
				join(job.directory, "render"),
				"--budget-ms",
				"300000",
			];
			if (browser) args.push("--browser-executable", browser);
			if (job.pages) args.push("--pages", job.pages);
			const scratch = join(job.directory, "scratch");
			await mkdir(scratch, { mode: 0o700 });
			job.controller.signal.throwIfAborted();
			let stdout = "",
				stderr = "",
				progressLines = "";
			const code = await new Promise((accept, reject) => {
				const child = spawn(python, args, {
					cwd: job.directory,
					stdio: ["ignore", "pipe", "pipe"],
					windowsHide: true,
					env: {
						...process.env,
						SANDBOX_CAPTURE_PROXY_MODE: "direct",
						PYTHONUNBUFFERED: "1",
						PYTHONDONTWRITEBYTECODE: "1",
						TMPDIR: scratch,
						TMP: scratch,
						TEMP: scratch,
					},
				});
				job.child = child;
				const deadline = setTimeout(() => {
					job.timedOut = true;
					stop();
				}, 330000);
				/** Cancel the browser worker gracefully, escalating only if shutdown stalls. */
				function stop() {
					child.kill("SIGTERM");
					job.killTimer = setTimeout(() => child.kill("SIGKILL"), 5000);
					job.killTimer.unref();
				}
				job.controller.signal.addEventListener("abort", stop, { once: true });
				child.stdout.on("data", (chunk) => {
					stdout = (stdout + chunk).slice(-20 * 1024 * 1024);
				});
				child.stderr.on("data", (chunk) => {
					stderr = (stderr + chunk).slice(-200000);
					progressLines += chunk;
					const lines = progressLines.split("\n");
					progressLines = lines.pop().slice(-20000);
					for (const line of lines)
						if (
							line.startsWith("[local_export_progress] ") &&
							!job.controller.signal.aborted
						) {
							try {
								const event = JSON.parse(
									line.slice("[local_export_progress] ".length),
								);
								if (Number.isFinite(event.progress))
									job.progress = Math.max(
										job.progress,
										Math.min(99, Math.floor(event.progress)),
									);
							} catch {}
						}
				});
				child.on("error", reject);
				child.on("close", (exitCode) => {
					clearTimeout(deadline);
					clearTimeout(job.killTimer);
					job.controller.signal.removeEventListener("abort", stop);
					job.child = undefined;
					accept(exitCode);
				});
			});
			await writeFile(join(job.directory, "diagnostics.log"), stderr, {
				mode: 0o600,
			});
			job.controller.signal.throwIfAborted();
			let result;
			try {
				result = JSON.parse(stdout);
			} catch {
				throw new Error(
					`Export worker failed${job.timedOut ? " (timeout)" : ""}: ${stderr.slice(-1600)}`,
				);
			}
			await writeFile(
				join(job.directory, "result.json"),
				JSON.stringify(result, null, 2),
				{ mode: 0o600 },
			);
			const exported = result.export;
			const packaged = exported?.package;
			if (
				code !== 0 ||
				result.fatal ||
				!exported?.defined ||
				packaged?.error ||
				!packaged?.path ||
				exported.skipped?.length ||
				exported.entries?.some((entry) => entry.error)
			)
				throw new Error(
					result.fatal ||
						packaged?.error ||
						exported?.entries?.find((entry) => entry.error)?.error ||
						"Export did not produce every selected page. See diagnostics in the export directory.",
				);
			if (
				job.requestedPages.some((page) => page > exported.entryCount) ||
				(job.requestedPages.length &&
					job.requestedPages.length !== packaged.entryCount)
			)
				throw new Error(
					`Page selection exceeds the document's ${exported.entryCount} pages.`,
				);
			const output = resolve(job.directory, packaged.path);
			if (
				relative(job.directory, output).startsWith("..") ||
				!(await stat(output)).size
			)
				throw new Error("Export output is missing or invalid.");
			if (
				packaged.entryCount !== exported.selectedEntryCount ||
				packaged.entryCount < 1
			)
				throw new Error("Export page count mismatch.");
			job.controller.signal.throwIfAborted();
			job.pageCount = packaged.entryCount;
			job.outputFile = output;
			job.download = downloadUrl(job.id, job.readKey);
			job.warnings = [
				...(exported.status === "degraded"
					? ["Some resources were exported with placeholders."]
					: []),
				...(exported.entries || [])
					.filter((entry) => entry.pptx?.error)
					.map((entry) => `Page ${entry.index + 1}: raster fallback.`),
			];
			job.status = "succeeded";
			job.progress = 100;
			job.message = "Ready to download";
		} catch (error) {
			if (job.controller.signal.aborted) {
				job.status = "cancelled";
				job.message = "Export cancelled";
			} else fail(job, error);
		} finally {
			job.files = undefined;
		}
	}
	/** Cancel flush, installation or rendering; cancelled jobs never publish partial output. */
	function cancel(job) {
		if (!job) throw new Error("Export job not found.");
		if (!terminal.has(job.status)) {
			job.status = "cancelled";
			job.message = "Export cancelled";
			job.controller.abort();
			job.files = undefined;
		}
		return view(job);
	}
	return {
		jobs,
		create,
		view,
		fail,
		snapshot,
		run,
		cancel,
		/** Cancel outstanding conversions when their project service closes. */
		close() {
			for (const job of jobs.values()) cancel(job);
		},
	};
}
