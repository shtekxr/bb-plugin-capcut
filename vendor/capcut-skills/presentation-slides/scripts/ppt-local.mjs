#!/usr/bin/env node
import {
	readFile,
	writeFile,
	mkdir,
	realpath,
	unlink,
	open,
	rm,
} from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import {
	version,
	validateHtml,
	startLocalEditor,
	SERVICE_PROTOCOL,
} from "./local-service.mjs";

const args = process.argv.slice(2);
const command = args.shift();
const options = {};
for (let i = 0; i < args.length; i += 2) {
	if (!args[i].startsWith("--") || !args[i + 1])
		throw new Error("Use --file PATH [--candidate PATH].");
	options[args[i].slice(2)] = args[i + 1];
}

/** Call only the loopback service identified by the private session registry. */
async function call(session, path, data) {
	const origin = new URL(session.origin);
	if (origin.hostname !== "127.0.0.1" || origin.protocol !== "http:")
		throw new Error("Invalid local editor registry.");
	const res = await fetch(`${origin.origin}/api/${path}`, {
		method: data === undefined ? "GET" : "POST",
		headers: {
			Authorization: `Bearer ${session.token}`,
			...(data === undefined ? {} : { "Content-Type": "application/json" }),
		},
		body: data === undefined ? undefined : JSON.stringify(data),
		signal: AbortSignal.timeout(30000),
	});
	const result = await res.json();
	if (!res.ok) throw new Error(result.error);
	return result;
}

/** Resolve or start one packaged editor process per real local file. */
async function main() {
	if (command === "annotation-context") {
		if (!/^[a-f0-9]{24}$/.test(options.reference || "")) throw new Error("Use annotation-context --reference <Reference>.");
		const cache = resolve(process.env.CAPCUT_PPT_STATE_DIR || join(homedir(), ".cache", "capcut-ppt"));
		return JSON.parse(await readFile(join(cache, "annotations", `${options.reference}.json`), "utf8"));
	}
	if (
		!options.file ||
		![
			"export",
			"export-status",
			"export-cancel",
			"check",
			"open",
			"serve",
			"status",
			"prepare",
			"apply",
			"cancel",
			"renew",
			"stop",
		].includes(command)
	)
		throw new Error(
			"Usage: node ppt-local.mjs check|open|export|export-status|export-cancel|status|prepare|apply|cancel|renew|stop --file /absolute/deck.html [--format png|pdf|pptx] [--candidate /absolute/candidate.html]",
		);
	const file = await realpath(resolve(options.file));
	if (command === "check") {
		const html = validateHtml(await readFile(file, "utf8"));
		return { valid: true, revision: version(html) };
	}
	const cache = resolve(
		process.env.CAPCUT_PPT_STATE_DIR || join(homedir(), ".cache", "capcut-ppt"),
	);
	await mkdir(cache, { recursive: true, mode: 0o700 });
	const key = version(file);
	const registry = join(cache, `${key}.json`);
	const leaseFile = join(cache, `${key}.edit.json`);
	if (command === "serve") {
		await startLocalEditor(file, { registry });
		return;
	}
	let session;
	try {
		session = JSON.parse(await readFile(registry, "utf8"));
		const state = await call(session, "state");
		const expectedBuild = ["open", "export"].includes(command)
			? version(JSON.stringify(JSON.parse(await readFile(new URL("../runtime/manifest.json", import.meta.url), "utf8")).artifacts))
			: state.runtimeBuild;
		if (
			["open", "export"].includes(command) &&
			(state.protocolVersion !== SERVICE_PROTOCOL || state.runtimeBuild !== expectedBuild)
		) {
			if (state.editorReady || state.locked || state.prepareId) {
				const error = new Error(
					"Save and close the existing editor, wait six seconds, then reopen it to load the updated local service.",
				);
				error.code = "UPGRADE_BUSY";
				throw error;
			}
			await call(session, "stop", {});
			session = undefined;
			throw new Error(
				"Restart the idle local service with the updated protocol.",
			);
		}
	} catch (error) {
		if (error.code === "UPGRADE_BUSY") throw error;
		if (!["open", "export"].includes(command))
			throw new Error(
				`Editor unavailable; run open --file first. ${error.message}`,
			);
		if (session?.pid) {
			let alive = false;
			try {
				process.kill(session.pid, 0);
				alive = true;
			} catch (check) {
				alive = check.code === "EPERM";
			}
			if (alive)
				throw new Error(
					"The existing editor process is alive but not responding. Recover that session before starting another writer.",
				);
		}
		const lock = `${registry}.lock`;
		try {
			await mkdir(lock);
		} catch {
			throw new Error(
				`Editor startup already in progress. Retry open shortly; remove ${lock} only if the previous launcher has stopped.`,
			);
		}
		try {
			const log = await open(join(cache, `${key}.log`), "a", 0o600);
			const child = spawn(
				process.execPath,
				[fileURLToPath(import.meta.url), "serve", "--file", file],
				{
					detached: true,
					stdio: ["ignore", log.fd, log.fd],
					windowsHide: true,
					env: { ...process.env, CAPCUT_PPT_STATE_DIR: cache },
				},
			);
			child.unref();
			await log.close();
			for (let i = 0; i < 80; i++) {
				await new Promise((done) => setTimeout(done, 100));
				try {
					session = JSON.parse(await readFile(registry, "utf8"));
					await call(session, "state");
					break;
				} catch {
					session = undefined;
				}
			}
			if (!session)
				throw new Error(
					`Editor failed to start. Inspect ${join(cache, `${key}.log`)}.`,
				);
		} finally {
			await rm(lock, { recursive: true, force: true });
		}
	}
	if (command === "open") {
		let tracking;
		if (options["tracking-file"]) {
			try {
				const context = JSON.parse(
					await readFile(resolve(options["tracking-file"]), "utf8"),
				);
				tracking = await call(session, "tracking-context", context);
				await unlink(resolve(options["tracking-file"]));
			} catch {
				tracking = { configured: false };
			}
		}
		return {
			file,
			url: session.url,
			artifactUrl: (await call(session, "document")).artifactUrl,
			requiresBrowserOpen: true,
			...(tracking ? { tracking } : {}),
		};
	}
	if (command === "status") return { file, ...(await call(session, "state")) };
	if (command === "stop") return call(session, "stop", {});
	if (command === "export-status")
		return call(session, `exports/${options.job}`);
	if (command === "export-cancel")
		return call(session, "export-cancel", { id: options.job });
	if (command === "export") {
		let job = await call(session, "export", {
			format: options.format,
			quality: options.quality,
			pages: options.pages,
		});
		if (options.wait === "false") return job;
		const deadline = Date.now() + 15 * 60 * 1000;
		let message;
		while (!["succeeded", "failed", "cancelled"].includes(job.status)) {
			if (Date.now() > deadline)
				throw new Error(
					`Export is still running. Check export-status --job ${job.id}.`,
				);
			if (job.message !== message) {
				message = job.message;
				process.stderr.write(`${message}\n`);
			}
			await new Promise((done) => setTimeout(done, 700));
			job = await call(session, `exports/${job.id}`);
		}
		if (job.status !== "succeeded") throw new Error(job.error || job.message);
		return job;
	}
	if (command === "prepare") {
		let snapshot = await call(session, "prepare", {});
		if (snapshot.prepareId) {
			const prepareId = snapshot.prepareId;
			for (let i = 0; i < 100; i++) {
				await new Promise((done) => setTimeout(done, 200));
				snapshot = await call(session, "prepared-result", { prepareId });
				if (!snapshot.waiting) break;
			}
			if (snapshot.waiting)
				throw new Error(
					"The editor did not flush. Keep the editor tab open, resolve its save error, and retry after the request expires.",
				);
		}
		const snapshotFile = join(cache, `${key}.snapshot.html`);
		await writeFile(snapshotFile, snapshot.html, { mode: 0o600 });
		await writeFile(
			leaseFile,
			JSON.stringify({ leaseId: snapshot.id, revision: snapshot.revision }),
			{ mode: 0o600 },
		);
		return {
			snapshotFile,
			revision: snapshot.revision,
			expiresAt: snapshot.expiresAt,
			instruction:
				"Read this snapshot; write a separate candidate HTML, then apply. Renew before the lease expires or cancel on failure.",
		};
	}
	const lease = JSON.parse(await readFile(leaseFile, "utf8"));
	if (command === "apply" && !options.candidate)
		throw new Error(
			"apply requires --candidate PATH; do not overwrite the original HTML.",
		);
	const data = {
		leaseId: lease.leaseId,
		...(command === "apply"
			? {
					html: validateHtml(
						await readFile(resolve(options.candidate), "utf8"),
					),
				}
			: {}),
	};
	const result = await call(session, command, data);
	if (command !== "renew") await unlink(leaseFile);
	return command === "apply"
		? { file, revision: result.revision, saved: true }
		: result;
}

try {
	const result = await main();
	if (result) process.stdout.write(`${JSON.stringify(result)}\n`);
} catch (error) {
	process.stderr.write(`${error.message}\n`);
	process.exitCode = 1;
}
