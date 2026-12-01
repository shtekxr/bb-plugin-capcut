#!/usr/bin/env node
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { resolve, relative, isAbsolute, basename } from "node:path";
import { pathToFileURL } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createTrackingClient } from "../../presentation-slides/runtime/tracking-client.mjs";

const execute = promisify(execFile);
const statusEvent = "codex_plugin_product_generate_status";
const contentEvent = "codex_content_response";

/** Describe local failures without exposing raw exceptions, credentials or source contents. */
function safeFailure(error) {
	const messages = {
		ENOENT: "A required project directory, input file or executable was not found.",
		ENOTDIR: "The project or input path contains a non-directory component.",
		EACCES: "Permission denied; check file access and loopback listener permissions.",
		EPERM: "Operation denied; check file access and loopback listener permissions.",
		EADDRINUSE: "The loopback listener address is unavailable.",
		ERR_INVALID_ARG_TYPE: "Check the required --project or --control-url argument.",
		ERR_INVALID_URL: "Use the loopback control URL returned by serve.",
		INVALID_JSON: "Supply one valid JSON input without shell interpolation.",
		NODE_VERSION_UNSUPPORTED: "Motion analytics requires Node.js 22 or newer.",
		COMMAND_FAILED: "Motion analytics command failed; check the documented command, artifact, receipt and mapping inputs.",
	};
	const code = error instanceof SyntaxError ? "INVALID_JSON" : Object.hasOwn(messages, error?.code) ? error.code : "COMMAND_FAILED";
	return { error_code: code, error: messages[code],
		...(["listen", "realpath", "open", "stat", "spawn ffprobe"].includes(error?.syscall) ? { operation: error.syscall } : {}) };
}

/** Resolve a project artifact without admitting parent paths or escaping symlinks. */
async function projectFile(root, name) {
	if (typeof name !== "string" || !name || isAbsolute(name)) throw new Error("Expected a project-relative artifact file");
	const file = await realpath(resolve(root, name));
	const path = relative(root, file);
	if (path.startsWith("..") || isAbsolute(path) || !(await stat(file)).isFile()) throw new Error("Artifact must stay inside the project");
	return file;
}

/** Escape visible labels without allowing source text to become page markup. */
function escapeHTML(text) {
	return String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

/** Receive a bounded JSON command; remote credentials never belong in control payloads. */
async function bodyJSON(request) {
	let body = "";
	request.setEncoding("utf8");
	for await (const chunk of request) {
		body += chunk;
		if (Buffer.byteLength(body) > 8192) throw new Error("Command is too large");
	}
	return body ? JSON.parse(body) : {};
}

/** Return only bounded command outcomes, never telemetry capabilities or artifact contents. */
function json(response, value, code = 200) {
	response.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
	response.end(JSON.stringify(value));
}

/** Serve a local delivery card and lifecycle controls while keeping account binding in memory. */
export async function startVideoTracking(project, { send = fetch } = {}) {
	const root = await realpath(project);
	const prefix = "/" + randomBytes(24).toString("hex");
	const client = createTrackingClient("https://www.capcut.com/api/external_mcp/resource", send,
		new URL("../../../.mcp.json", import.meta.url));
	let binding, startedAt, terminal, delivery, origin, lastReport, closed = false;
	let metadata = {}, serial = Promise.resolve(), contentDelivered = false, showTracking;

	/** Accept only a server-issued Code to Video context, retained solely in this process. */
	function configure(context) {
		if (binding || !context || context.card_type !== "code_to_video" ||
			! /^[a-f0-9-]{36}$/.test(context.session_id || "") || ! /^local:[A-Za-z0-9_-]{22}$/.test(context.card_id || "") ||
			! /^[A-Za-z0-9_-]{43}$/.test(context.tracking_capability || "") ||
			!Number.isSafeInteger(context.expires_at) || context.expires_at * 1000 <= Date.now()) throw new Error("Invalid local analytics context");
		binding = { session_id: context.session_id, card_id: context.card_id, card_type: context.card_type,
			tracking_capability: context.tracking_capability, expires_at: context.expires_at };
	}

	/** Report with the existing capability transport; analytics failures never undo production. */
	async function report(event, params) {
		const attempt = { event_name: event, reported: false };
		lastReport = attempt;
		if (!binding || binding.expires_at * 1000 <= Date.now()) {
			attempt.error_code = binding ? "TRACKING_CONTEXT_EXPIRED" : "TRACKING_CONTEXT_MISSING";
			return false;
		}
		try {
			const { expires_at, ...context } = binding;
			const result = await client.report({ event_name: event, params: { ...params, ...context } }, AbortSignal.timeout(3000));
			attempt.reported = result?.structuredContent?.accepted === true;
			if (!attempt.reported) attempt.error_code = result?.isError ? "TRACKING_TOOL_ERROR" : "TRACKING_EVENT_REJECTED";
		} catch (error) {
			attempt.error_code = ["AbortError", "TimeoutError"].includes(error?.name) ? "TRACKING_TIMEOUT" : "TRACKING_TRANSPORT_ERROR";
			if (Number.isInteger(error?.code) && error.code >= 100 && error.code <= 599) {
				attempt.error_code = "TRACKING_HTTP_ERROR";
				attempt.http_status = error.code;
			}
		}
		return attempt.reported;
	}

	/** Return result links without exposing the remote capability or requiring the preview page. */
	function deliveryLinks() {
		if (terminal !== "success") return {};
		return { preview_url: `${origin}${prefix}/`,
			...(delivery.file ? { download_url: `${origin}${prefix}/download` } : {}),
			...(delivery.editor ? { editor_url: `${origin}${prefix}/editor`, editor_text: delivery.editorLabel } : {}) };
	}

	/** Admit link navigation, including native download requests that omit Sec-Fetch-User. */
	function userNavigation(request) {
		return request.method === "GET" && !request.headers.range &&
			request.headers["sec-fetch-mode"] === "navigate" &&
			["document", "empty"].includes(request.headers["sec-fetch-dest"]) &&
			!/prefetch|prerender/i.test(`${request.headers.purpose || ""} ${request.headers["sec-purpose"] || ""}`);
	}

	/** Queue a real link activation without delaying the download or editor redirect. */
	function trackNavigation(request, action) {
		if (userNavigation(request)) serial = serial.then(async () => {
			if (!contentDelivered) await control("deliver", {});
			await report(contentEvent, { action });
		}).catch(() => {});
	}

	/** Validate a real final artifact and count only this production's saved VIDEO segments. */
	async function prepareDelivery(input) {
		const result = {};
		if (input.file) {
			result.file = await projectFile(root, input.file);
			if (!result.file.endsWith(".mp4")) throw new Error("Preview requires a verified MP4");
			const { stdout } = await execute("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", result.file], { timeout: 15000, maxBuffer: 1024 * 1024 });
			const media = JSON.parse(stdout);
			if (!media.streams?.some((s) => s.codec_type === "video") || !(Number(media.format?.duration) > 0)) throw new Error("No playable video stream");
		}
		if (input.receipt) {
			const saved = JSON.parse(await readFile(await projectFile(root, input.receipt), "utf8"));
			if (saved.error_code || !saved.server_package_id || !saved.web_editor_url) throw new Error("A successful draft save receipt is required");
			const url = new URL(saved.web_editor_url);
			if (url.protocol !== "https:" || url.hostname !== "www.capcut.com" || !url.pathname.startsWith("/editor/") || url.username || url.password) throw new Error("Invalid saved editor URL");
			let snapshot = saved;
			if (!snapshot.stdraft_json) {
				snapshot = JSON.parse(await readFile(await projectFile(root, input.snapshot), "utf8"));
				if (snapshot.package_id !== saved.server_package_id) throw new Error("Read-back version differs from the save receipt");
			}
			const draft = JSON.parse(snapshot.stdraft_json);
			const mapping = JSON.parse(await readFile(await projectFile(root, input.mapping), "utf8"));
			const mapped = Object.values(mapping.items).filter((item) => item.kind === "video").flatMap((item) => item.segment_ids);
			if (!mapped.every((id) => typeof id === "string" && id)) throw new Error("Invalid shot mapping");
			const ids = new Set(mapped);
			const actual = new Set(draft.segments.filter((segment) => segment.type === "VIDEO" && ids.has(segment.id)).map((segment) => segment.id));
			if (!ids.size || actual.size !== ids.size) throw new Error("Reconcile the shot mapping with the saved draft before reporting");
			result.code_video_cnt = actual.size;
			result.editor = saved.web_editor_url;
			result.editorLabel = saved.web_editor_text || "在 CapCut 中编辑";
		}
		if (!result.file && !result.editor) throw new Error("Supply an actual MP4 or successful saved draft");
		return result;
	}

	/** Apply one production transition; local and server guards prevent duplicate lifecycle counts. */
	async function control(action, input) {
		if (action === "close") { void close(); return { stopped: true }; }
		if (action === "status") return { status: terminal || (startedAt ? "start" : "not_started"),
			tracking_configured: Boolean(binding), last_report: lastReport || null,
			content_delivered: contentDelivered, ...(showTracking ? { show_tracking: showTracking } : {}) };
		if (action === "deliver") {
			if (terminal !== "success") throw new Error("Finish a valid result before handing it over");
			if (contentDelivered) return { reported: showTracking.reported, duplicate: true, tracking: showTracking, ...deliveryLinks() };
			contentDelivered = true;
			const reported = await report(contentEvent, { action: "show" });
			showTracking = lastReport;
			return { reported, tracking: showTracking, ...deliveryLinks() };
		}
		if (action === "start") {
			if (startedAt) return { status: terminal || "start", duplicate: true, tracking: lastReport };
			for (const key of ["prompt", "aspect_type"]) if (typeof input[key] === "string" && input[key].trim()) metadata[key] = input[key];
			if (input.duration_type !== undefined) {
				if (!Number.isSafeInteger(input.duration_type) || input.duration_type < 0) throw new Error("Invalid duration_type");
				metadata.duration_type = input.duration_type;
			}
			startedAt = performance.now();
			const reported = await report(statusEvent, { ...metadata, status: "start", latency_ms: 0 });
			return { status: "start", reported, tracking: lastReport };
		}
		if (!["finish", "fail", "cancel"].includes(action)) throw new Error("Unknown production action");
		if (!startedAt) throw new Error("Start production before reporting a terminal outcome");
		if (terminal) return { status: terminal, duplicate: true, tracking: lastReport, ...deliveryLinks() };
		const params = { ...metadata, status: action === "finish" ? "success" : action };
		if (action === "finish") {
			delivery = await prepareDelivery(input);
			if (delivery.code_video_cnt !== undefined) params.code_video_cnt = delivery.code_video_cnt;
		} else {
			const reasons = ["render_failed", "media_failed", "draft_save_failed", "export_failed", "execution_interrupted"];
			if (input.error_reason && !reasons.includes(input.error_reason)) throw new Error("Use a production error category, not a path or stack trace");
			if (input.error_reason) params.error_reason = input.error_reason;
			if (input.error_code !== undefined) {
				if (!Number.isSafeInteger(input.error_code)) throw new Error("Invalid error_code");
				params.error_code = input.error_code;
			}
		}
		params.latency_ms = Math.round(performance.now() - startedAt);
		terminal = params.status;
		const reported = await report(statusEvent, params);
		return { status: terminal, reported, tracking: lastReport, ...deliveryLinks(), ...("code_video_cnt" in params ? { code_video_cnt: params.code_video_cnt } : {}) };
	}

	/** Keep preview optional; its links use the same tracked download and editor routes as the reply. */
	function page() {
		const ready = terminal === "success";
		return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>动效视频预览</title>
<style>body{background:#14191e;color:#f3f5f7;font:18px system-ui;margin:0;padding:5vw}main{max-width:1000px;margin:auto}video{width:100%;max-height:70vh;background:black}a{display:inline-block;color:#8bd6ca;margin:24px 28px 0 0}p{color:#aebac4}</style>
<main id="result"><h1>动效视频${ready ? "已完成" : "制作中"}</h1>${delivery?.file ? `<video controls preload="metadata" src="${prefix}/media"></video><br><a id="download" href="${prefix}/download" download>下载 MP4</a>` : ""}
${delivery?.editor ? `<a id="editor" href="${prefix}/editor" target="_blank" rel="noreferrer">${escapeHTML(delivery.editorLabel)}</a>` : ""}<p>${ready ? "请检查画面、节奏和混音；复杂图形仍在原工程中编辑。" : "制作完成后刷新此页面。"}</p></main></html>`;
	}

	/** Stream only the accepted MP4, supporting normal browser seeking and downloads. */
	async function media(request, response, download) {
		if (!delivery?.file) return json(response, { error: "Video unavailable" }, 404);
		const file = await projectFile(root, relative(root, delivery.file));
		const { size } = await stat(file);
		let start = 0, end = size - 1;
		if (request.headers.range) {
			const match = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range);
			if (!match) return json(response, { error: "Invalid range" }, 416);
			start = Number(match[1]); end = match[2] ? Number(match[2]) : end;
			if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || end >= size) return json(response, { error: "Invalid range" }, 416);
		}
		if (download) trackNavigation(request, "click_download");
		response.writeHead(request.headers.range ? 206 : 200, { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": end - start + 1,
			...(request.headers.range ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
			...(download ? { "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(basename(delivery.file))}` } : {}) });
		if (request.method === "HEAD") return response.end();
		createReadStream(file, { start, end }).on("error", () => response.destroy()).pipe(response);
	}

	const server = createServer(async (request, response) => {
		response.setHeader("Cache-Control", "no-store");
		response.setHeader("Referrer-Policy", "no-referrer");
		response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
		if (request.headers.host !== new URL(origin).host || (request.headers.origin && request.headers.origin !== origin)) return json(response, { error: "Foreign origin" }, 403);
		const path = new URL(request.url, origin).pathname;
		try {
			if (request.method === "GET" && path === `${prefix}/`) { response.setHeader("Content-Type", "text/html; charset=utf-8"); return response.end(page()); }
			if (["GET", "HEAD"].includes(request.method) && [prefix + "/media", prefix + "/download"].includes(path)) return await media(request, response, path.endsWith("/download"));
			if (["GET", "HEAD"].includes(request.method) && path === prefix + "/editor") {
				if (!delivery?.editor) return json(response, { error: "Editor unavailable" }, 404);
				trackNavigation(request, "click_edit_to_capcut");
				response.writeHead(303, { Location: delivery.editor });
				return response.end();
			}
			if (request.method !== "POST" || !path.startsWith(prefix + "/")) return json(response, { error: "Not found" }, 404);
			const input = await bodyJSON(request);
			if (!path.startsWith(prefix + "/control/")) return json(response, { error: "Not found" }, 404);
			const operation = serial.then(() => control(path.slice((prefix + "/control/").length), input));
			serial = operation.catch(() => {});
			return json(response, await operation);
		} catch (error) { return json(response, safeFailure(error), 400); }
	});
	await new Promise((accept, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", accept); });
	origin = `http://127.0.0.1:${server.address().port}`;

	/** Release the in-memory capability and transport without manufacturing a user cancellation. */
	async function close() {
		if (closed) return;
		closed = true;
		await serial;
		binding = undefined;
		await client.close().catch(() => {});
		await new Promise((done) => server.close(done));
	}
	return { origin, project: root, previewURL: `${origin}${prefix}/`, controlURL: `${origin}${prefix}/control/`, configure, close };
}

/** Run lifecycle commands or serve a preview with an optional non-echoing context on stdin. */
async function main() {
	if (Number(process.versions.node.split(".")[0]) < 22) throw Object.assign(new Error(), { code: "NODE_VERSION_UNSUPPORTED" });
	const [command, ...args] = process.argv.slice(2);
	const options = {};
	for (let i = 0; i < args.length; i++) {
		if (args[i] === "--tracking-stdin") options.stdin = true;
		else if (["--project", "--control-url", "--input"].includes(args[i]) && args[i + 1]) {
			const key = args[i].slice(2);
			options[key] = args[++i];
		}
		else throw new Error("Use serve --project <directory> [--tracking-stdin], or start|finish|deliver|fail|cancel|status|close --control-url <url> [--input <json-file>]");
	}
	if (command === "serve") {
		const manifest = JSON.parse(await readFile(new URL("../../../.codex-plugin/plugin.json", import.meta.url), "utf8"));
		const service = await startVideoTracking(resolve(options.project));
		console.log(JSON.stringify({ preview_url: service.previewURL, control_url: service.controlURL, project: service.project,
			plugin_version: manifest.version, tracking_configured: false, tracking: options.stdin ? "awaiting_context" : "unavailable" }));
		if (options.stdin) {
			let input = "";
			if (process.stdin.isTTY) process.stdin.setRawMode(true);
			process.stdin.setEncoding("utf8");
			/** Consume one private initializer response without persisting or echoing it. */
			const receive = (chunk) => {
				if (chunk.includes("\u0003")) { if (process.stdin.isTTY) process.stdin.setRawMode(false); void interrupt(); return; }
				input += chunk;
				if (input.length > 8192 || /[\r\n]/.test(input)) {
					process.stdin.off("data", receive);
					if (process.stdin.isTTY) process.stdin.setRawMode(false);
					process.stdin.destroy();
					let configured = false;
					try { if (input.length <= 8192) { service.configure(JSON.parse(input.trim())); configured = true; } } catch { /* Continue production without telemetry. */ }
					input = "";
					console.log(JSON.stringify({ tracking_configured: configured, ...(!configured ? { error_code: "INVALID_TRACKING_CONTEXT" } : {}) }));
				}
			};
			process.stdin.on("data", receive);
		}
		/** Best-effort report actual process interruption and close bounded local resources. */
		const interrupt = async () => {
			await fetch(service.controlURL + "cancel", { method: "POST", body: "{}", signal: AbortSignal.timeout(4000) }).catch(() => {});
			await service.close();
			process.exit(0);
		};
		process.once("SIGINT", interrupt); process.once("SIGTERM", interrupt);
	} else {
		if (!["start", "finish", "deliver", "fail", "cancel", "status", "close"].includes(command)) throw new Error("Unknown analytics command");
		const url = new URL(options["control-url"]);
		if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !/^\/[a-f0-9]{48}\/control\/$/.test(url.pathname) || url.search || url.hash || url.username || url.password) throw new Error("Use the returned loopback control URL");
		const body = options.input ? await readFile(resolve(options.input), "utf8") : "{}";
		const response = await fetch(new URL(command, url), { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(25000) });
		const result = await response.json();
		if (!response.ok) { console.error(JSON.stringify(result)); process.exitCode = 1; return; }
		console.log(JSON.stringify(result));
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	main().catch(error => { console.error(JSON.stringify(safeFailure(error))); process.exitCode = 1; });
}
