import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import {
	readFile,
	writeFile,
	rename,
	realpath,
	stat,
	mkdir,
	unlink,
	mkdtemp,
	cp,
	rm,
} from "node:fs/promises";
import { tmpdir, homedir } from "node:os";
import { dirname, resolve, relative, extname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";

import { createExportManager } from "./local-export.mjs";
import { createLocalReporter } from "../runtime/tracking-client.mjs";

const packagedRuntimeDir = fileURLToPath(
	new URL("../runtime/", import.meta.url),
);
const MIME = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript",
	".css": "text/css",
	".json": "application/json; charset=utf-8",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".svg": "image/svg+xml",
	".bmp": "image/bmp",
	".gif": "image/gif",
	".woff": "font/woff",
	".woff2": "font/woff2",
	".ttf": "font/ttf",
	".otf": "font/otf",
};
const ASSETS = new Set([
	".png",
	".jpg",
	".jpeg",
	".webp",
	".svg",
	".bmp",
	".gif",
	".woff",
	".woff2",
	".ttf",
	".otf",
	".css",
]);
// Pin Host, SDK and export resources to one build for the entire editor session.
export const SERVICE_PROTOCOL = 12;
const MAX_HTML = 20 * 1024 * 1024;
const LEASE_MS = 10 * 60 * 1000;

/** Return a content version, independent of filesystem timestamp resolution. */
export function version(html) {
	return createHash("sha256").update(html).digest("hex");
}

/** Admit declarative cc-doc artifacts and the Tailwind CDN while keeping SDK state out of source. */
export function validateHtml(html) {
	if (
		typeof html !== "string" ||
		Buffer.byteLength(html) > MAX_HTML ||
		!/<html[\s>]/i.test(html) ||
		!/<\/head\s*>/i.test(html) ||
		!/<body[\s>]/i.test(html) ||
		!/<cc-doc[\s>]/i.test(html) ||
		!/<section[\s>]/i.test(html)
	)
		throw new Error(
			"Expected a complete static cc-doc HTML deck (maximum 20 MiB).",
		);
	// Tailwind is a document dependency, not an authored slide router or SDK replacement.
	const withoutTailwind = html.replace(
		/<script\s+src\s*=\s*(["'])https:\/\/cdn\.jsdelivr\.net\/npm\/@tailwindcss\/browser@4\1\s*>\s*<\/script\s*>/gi,
		"",
	);
	if (
		/<(?:script|iframe|object|embed|base)\b|\son[a-z]+\s*=|javascript\s*:/i.test(
			withoutTailwind,
		)
	)
		throw new Error(
			"Decks support declarative HTML/CSS and the Tailwind CDN script (https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4). Custom scripts, inline handlers, frames and base elements are not supported; the host supplies the SDK.",
		);
	if (/data-cc-(?:runtime-transient|ppt-runtime-root)/i.test(html))
		throw new Error("Save canonical HTML, not the rendered SDK workspace.");
	return html;
}

/** Resolve resources against the real project root, including symlink traversal checks. */
async function inside(root, path) {
	const full = await realpath(resolve(root, path));
	const rel = relative(root, full);
	if (
		rel === ".." ||
		rel.startsWith("../") ||
		rel.startsWith("..\\") ||
		resolve(root, rel) !== full
	)
		throw new Error("Resource is outside this project.");
	return full;
}

/** Read a bounded request without retaining an unbounded upload in memory. */
async function body(req, limit = MAX_HTML * 2) {
	const chunks = [];
	let size = 0;
	for await (const chunk of req) {
		size += chunk.length;
		if (size > limit) throw new Error("Request too large.");
		chunks.push(chunk);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

/** Write JSON responses with explicit status and no browser caching. */
function json(res, value, status = 200) {
	res.writeHead(status, {
		"Content-Type": "application/json",
		"Cache-Control": "no-store",
	});
	res.end(JSON.stringify(value));
}

/** Bind each surface only to loopback, with an OS-assigned port. */
async function listen(server) {
	await new Promise((accept, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", accept);
	});
	return `http://127.0.0.1:${server.address().port}`;
}

/** Serve exactly one canonical local deck through isolated Host and Artifact origins. */
export async function startLocalEditor(file, { registry } = {}) {
	file = await realpath(file);
	const root = dirname(file);
	validateHtml(await readFile(file, "utf8"));
	const manifest = JSON.parse(
		await readFile(join(packagedRuntimeDir, "manifest.json"), "utf8"),
	);
	const runtimeBuild = version(JSON.stringify(manifest.artifacts));
	// Plugin installation may replace its cache while this editor is still open.
	// Serve and export from a private, verified build snapshot, never that mutable cache.
	const runtimeDir = await mkdtemp(join(tmpdir(), "capcut-ppt-runtime-"));
	try {
		await cp(packagedRuntimeDir, runtimeDir, { recursive: true });
		for (const [name, expected] of Object.entries(manifest.artifacts)) {
			if (version(await readFile(join(runtimeDir, name))) !== expected)
				throw new Error(
					"The PPT runtime changed during startup. Retry after the plugin update finishes.",
				);
		}
	} catch (error) {
		await rm(runtimeDir, { recursive: true, force: true });
		throw error;
	}
	const { fonts } = JSON.parse(
		await readFile(join(runtimeDir, "fonts/catalog.json"), "utf8"),
	);
	const token = randomBytes(32).toString("hex");
	const artifactKey = randomBytes(24).toString("hex");
	const presentations = new Map();
	const tracking = createLocalReporter({
		businessType: "ppt",
		eventNames: [
			"material_special_edit",
			"ai_design_ppt_action",
			"codex_content_response",
		],
		configFile: new URL("../../../.mcp.json", import.meta.url),
	});
	let queue = Promise.resolve();
	let lastUse = Date.now();
	let lease;
	let pending;
	let editor;
	let exportRequest;
	const exporter = createExportManager({
		file,
		runtimeDir,
		manifest,
		artifactUrl: (id) =>
			`${artifactOrigin}/${artifactKey}/export/${id}/deck.html?export=true`,
		downloadUrl: (id, key) => `${hostOrigin}/download/${id}/${key}`,
	});
	let artifactOrigin;
	let hostOrigin;

	/** Resolve only packaged font assets against this session's Artifact origin. */
	function fontUrl(name) {
		return `${artifactOrigin}/${artifactKey}/__fonts/${name}`;
	}

	/** Share the pinned font resources with editable and read-only presentation Hosts. */
	function fontFaces() {
		return fonts.map((font) => ({
			fontId: font.id,
			fontFamily: `cc-font-${font.id}`,
			format: font.format,
			url: fontUrl(font.file),
		}));
	}

	/** Serialize writes and edit-session transitions within this project. */
	function serial(action) {
		const result = queue.then(action);
		queue = result.catch(() => {});
		return result;
	}
	/** Read the current disk version, including external file modifications. */
	async function current() {
		const html = await readFile(file, "utf8");
		return { html, revision: version(html) };
	}
	/** Expire lost Agent sessions and unacknowledged flush requests. */
	function expire() {
		if (lease && lease.expiresAt <= Date.now()) lease = undefined;
		if (pending && pending.expiresAt <= Date.now()) pending = undefined;
		if (exportRequest && exportRequest.expiresAt <= Date.now()) {
			exporter.fail(
				exporter.jobs.get(exportRequest.id),
				new Error(
					"The editor did not save its latest edits. Keep it open and retry.",
				),
			);
			exportRequest = undefined;
		}
	}
	/** Refuse stale writers and atomically replace the canonical file on the same filesystem. */
	async function save(html, baseRevision) {
		validateHtml(html);
		const disk = await current();
		if (disk.revision !== baseRevision)
			throw new Error(
				"VERSION_CONFLICT: file changed; preserve edits and reload the latest version.",
			);
		// Keep selected fonts portable when the editor's temporary origin disappears.
		for (const font of fonts) {
			const url = fontUrl(font.file);
			if (!html.includes(url)) continue;
			const bytes = await readFile(join(runtimeDir, "fonts", font.file));
			html = html.replaceAll(
				url,
				`data:${MIME[extname(font.file)]};base64,${bytes.toString("base64")}`,
			);
		}
		if (Buffer.byteLength(html) > MAX_HTML)
			throw new Error("The deck with embedded fonts exceeds 20 MiB.");
		if (disk.html === html) return disk;
		const temporary = join(
			root,
			`.${basename(file)}.${randomBytes(8).toString("hex")}.tmp`,
		);
		try {
			await writeFile(temporary, html, {
				flag: "wx",
				mode: (await stat(file)).mode & 0o777,
			});
			if ((await current()).revision !== baseRevision)
				throw new Error("VERSION_CONFLICT: file changed during save.");
			await rename(temporary, file);
		} finally {
			await unlink(temporary).catch(() => {});
		}
		return { html, revision: version(html) };
	}
	/** Grant a short-lived exclusive Agent lease only after the latest manual edits are saved. */
	async function grant() {
		const snapshot = await current();
		lease = {
			id: randomBytes(24).toString("hex"),
			revision: snapshot.revision,
			expiresAt: Date.now() + LEASE_MS,
		};
		return { ...snapshot, ...lease };
	}
	/** Wrap surface requests and return actionable errors without stack traces or credentials. */
	function handler(action) {
		return (req, res) => {
			void Promise.resolve()
				.then(() => action(req, res))
				.catch((error) => {
					if (!res.headersSent)
						json(
							res,
							{ error: error.message },
							/CONFLICT|BUSY|EXPIRED/.test(error.message) ? 409 : 400,
						);
					else res.destroy();
				});
		};
	}

	const host = createServer(
		handler(async (req, res) => {
			if (req.headers.host !== new URL(hostOrigin).host)
				return json(res, { error: "Invalid Host." }, 403);
			const url = new URL(req.url, hostOrigin);
			res.setHeader("X-Content-Type-Options", "nosniff");
			res.setHeader("Referrer-Policy", "no-referrer");
			// Codex Annotate injects its interaction-layer stylesheet into a shadow root.
			res.setHeader(
				"Content-Security-Policy",
				`default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-src ${artifactOrigin}; connect-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
			);
			if (req.method === "GET" && url.pathname === "/favicon.ico") {
				res.writeHead(204);
				return res.end();
			}
			if (
				req.method === "GET" &&
				[
					"/",
					"/host.js",
					"/host.css",
					"/ui.css",
					"/presentation.html",
					"/presentation.js",
					"/i18n.js",
					"/locales.json",
				].includes(url.pathname)
			) {
				const name =
					url.pathname === "/" ? "index.html" : url.pathname.slice(1);
				res.writeHead(200, {
					"Content-Type": MIME[extname(name)],
					"Cache-Control": "no-store",
				});
				return res.end(await readFile(join(runtimeDir, name)));
			}
			// A download capability permits one completed artifact, never arbitrary filesystem reads.
			const download = url.pathname.match(
				/^\/download\/([a-f0-9]{32})\/([a-f0-9]{48})$/,
			);
			if (download && req.method === "GET") {
				const job = exporter.jobs.get(download[1]);
				if (!job || job.readKey !== download[2] || job.status !== "succeeded")
					return json(res, { error: "Download unavailable." }, 404);
				const name = `${basename(file, extname(file))}.${job.format === "png" ? "zip" : job.format}`;
				res.writeHead(200, {
					"Content-Type":
						job.format === "pdf"
							? "application/pdf"
							: job.format === "pptx"
								? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
								: "application/zip",
					"Content-Disposition": `attachment; filename="presentation.${job.format === "png" ? "zip" : job.format}"; filename*=UTF-8''${encodeURIComponent(name)}`,
					"Cache-Control": "no-store",
				});
				return res.end(await readFile(job.outputFile));
			}
			// Presentation windows receive a separate read-only capability, never the editor token.
			const presentationPath = url.pathname.match(
				/^\/api\/presentation\/([a-f0-9]{32})(\/tracking)?$/,
			);
			const presentationId = presentationPath?.[1];
			if (presentationId) {
				const snapshot = presentations.get(presentationId);
				if (
					!snapshot ||
					Date.now() > snapshot.expiresAt ||
					req.headers.authorization !== `Bearer ${snapshot.token}` ||
					(req.headers.origin && req.headers.origin !== hostOrigin)
				)
					return json(
						res,
						{ error: "Presentation expired. Open it again from the editor." },
						403,
					);
				lastUse = Date.now();
				snapshot.expiresAt = Date.now() + 60 * 60 * 1000;
				if (presentationPath[2]) {
					if (req.method !== "POST")
						return json(
							res,
							{ error: "Use POST for presentation tracking." },
							405,
						);
					const data = await body(req, 8192);
					return json(res, {
						accepted: tracking.report(data.event_name, data.params),
					});
				}
				if (req.method !== "GET")
					return json(res, { error: "Read-only presentation." }, 405);
				return json(res, {
					artifactUrl: `${artifactOrigin}/${artifactKey}/presentation/${presentationId}.html`,
					activeSlideId: snapshot.activeSlideId,
					revision: snapshot.revision,
					fileName: basename(file),
					locale: snapshot.locale,
					fontFaces: fontFaces(),
				});
			}
			if (
				req.headers.authorization !== `Bearer ${token}` ||
				(req.headers.origin && req.headers.origin !== hostOrigin)
			)
				return json(
					res,
					{
						error: "This endpoint is restricted to the current editor session.",
					},
					403,
				);
			lastUse = Date.now();
			expire();
			if (req.method === "GET" && url.pathname === "/api/document")
				return json(res, {
					...(await current()),
					fileName: basename(file),
					artifactUrl: `${artifactOrigin}/${artifactKey}/deck.html`,
					locked: Boolean(lease || pending),
					fontCatalog: {
						allCategoryLabel: "",
						categories: [],
						groups: [
							{
								id: "all",
								label: "",
								fonts: fonts.map((font) => ({
									id: font.id,
									name: font.name,
									previewUrl: fontUrl(font.preview),
								})),
							},
						],
					},
					fontFaces: fontFaces(),
				});
			if (req.method === "GET" && url.pathname === "/api/state")
				return json(res, {
					protocolVersion: SERVICE_PROTOCOL,
					runtimePinned: true,
					runtimeBuild,
					revision: (await current()).revision,
					locked: Boolean(lease),
					prepareId: pending?.id,
					exportRequestId: exportRequest?.id,
					flushEditorId: pending?.editorId ?? exportRequest?.editorId,
					editorReady: Boolean(editor && Date.now() - editor.at < 6000),
					leaseExpiresAt: lease?.expiresAt,
				});
			const exportId = url.pathname.match(
				/^\/api\/exports\/([a-f0-9]{32})$/,
			)?.[1];
			if (exportId && req.method === "GET")
				return json(res, exporter.view(exporter.jobs.get(exportId)));
			if (req.method !== "POST")
				return json(res, { error: "Unknown endpoint." }, 404);
			const data = await body(
				req,
				url.pathname.startsWith("/api/tracking-") ? 8192 : MAX_HTML * 2,
			);
			if (url.pathname === "/api/tracking-context") {
				tracking.configure(data);
				return json(res, { configured: true });
			}
			if (url.pathname === "/api/tracking-event")
				return json(res, {
					accepted: tracking.report(data.event_name, data.params),
				});
			return serial(async () => {
				expire();
				if (url.pathname === "/api/export") {
					if (lease || pending)
						throw new Error(
							"AGENT_BUSY: finish the current revision before exporting.",
						);
					if (editor && Date.now() - editor.at >= 6000)
						throw new Error(
							"EDITOR_BUSY: reopen the editor to save pending edits before exporting.",
						);
					const job = exporter.create(data);
					if (editor && Date.now() - editor.at < 6000)
						exportRequest = {
							id: job.id,
							editorId: data.editorId || editor.id,
							expiresAt: Date.now() + 30000,
						};
					else {
						await exporter.snapshot(job, await current());
						void exporter.run(job);
					}
					return json(res, exporter.view(job));
				}
				if (url.pathname === "/api/export-cancel") {
					if (exportRequest?.id === data.id) exportRequest = undefined;
					return json(res, exporter.cancel(exporter.jobs.get(data.id)));
				}
				if (
					url.pathname === "/api/export-ready" ||
					url.pathname === "/api/export-failed"
				) {
					if (!exportRequest || exportRequest.id !== data.id)
						throw new Error("EXPIRED: export flush request expired.");
					const job = exporter.jobs.get(data.id);
					try {
						if (url.pathname === "/api/export-failed") {
							exporter.fail(
								job,
								new Error(
									String(data.error || "Could not save the latest edits."),
								),
							);
							return json(res, exporter.view(job));
						}
						const document = await save(data.html, data.revision);
						await exporter.snapshot(job, document);
						void exporter.run(job);
						return json(res, {
							revision: document.revision,
							...exporter.view(job),
						});
					} catch (error) {
						exporter.fail(job, error);
						throw error;
					} finally {
						exportRequest = undefined;
					}
				}
				if (url.pathname === "/api/annotation-context") {
					if (
						typeof data.code_path !== "string" ||
						!data.code_path ||
						data.code_path.length > 10000 ||
						typeof data.surface_id !== "string" ||
						!data.surface_id ||
						data.surface_id.length > 1000 ||
						!Number.isSafeInteger(data.page_index) ||
						data.page_index < 1 ||
						(data.page_code_path !== undefined &&
							(typeof data.page_code_path !== "string" ||
								!data.page_code_path ||
								data.page_code_path.length > 10000))
					)
						throw new Error("Invalid annotation selection.");
					const projectName = basename(file).replace(/\.html?$/i, "");
					const base = {
						entry_path: file,
						file_path: file,
						project_name: projectName,
					};
					// Preserve Design's project/projectpage/projectcomment shapes without flattening or truncating selectors.
					const projectContexts = [
						{ ...base, name: `project_${projectName}`, type: "project" },
						{
							...base,
							name: `page_${data.page_index}`,
							type: "projectpage",
							page_index: data.page_index,
							code_path:
								data.page_code_path ??
								`body > cc-doc > section:nth-of-type(${data.page_index})`,
						},
						{
							...base,
							name: `projectcomment_${data.code_path}`,
							type: "projectcomment",
							code_path: data.code_path,
							surface_id: data.surface_id,
						},
					];
					const contextDirectory = join(
						registry
							? dirname(registry)
							: process.env.CAPCUT_PPT_STATE_DIR ||
									join(homedir(), ".cache", "capcut-ppt"),
						"annotations",
					);
					await mkdir(contextDirectory, { recursive: true, mode: 0o700 });
					const reference = randomBytes(12).toString("hex");
					const contextFile = join(contextDirectory, `${reference}.json`);
					await writeFile(
						contextFile,
						JSON.stringify({ projectContexts }, null, 2),
						{
							flag: "wx",
							mode: 0o600,
						},
					);
					return json(res, { reference, contextFile });
				}
				if (url.pathname === "/api/presentation") {
					if (lease || pending)
						throw new Error(
							"AGENT_BUSY: finish the current revision before presenting.",
						);
					const disk = await current();
					if (data.revision !== disk.revision)
						throw new Error(
							"VERSION_CONFLICT: save the latest edits before presenting.",
						);
					for (const [id, snapshot] of presentations)
						if (snapshot.expiresAt < Date.now()) presentations.delete(id);
					if (presentations.size >= 8)
						presentations.delete(presentations.keys().next().value);
					const id = randomBytes(16).toString("hex");
					const readToken = randomBytes(32).toString("hex");
					const activeSlideId =
						typeof data.activeSlideId === "string"
							? data.activeSlideId.slice(0, 500)
							: undefined;
					if (
						data.locale !== undefined &&
						(typeof data.locale !== "string" ||
							!/^[a-zA-Z0-9-]{1,35}$/.test(data.locale))
					)
						throw new Error("Invalid presentation language.");
					presentations.set(id, {
						...disk,
						token: readToken,
						activeSlideId,
						locale: data.locale,
						expiresAt: Date.now() + 60 * 60 * 1000,
					});
					return json(res, {
						url: `${hostOrigin}/presentation.html?session=${id}#${readToken}`,
					});
				}
				if (url.pathname === "/api/editor-closed") {
					if (editor?.id === data.id && !data.dirty && !exportRequest)
						editor = undefined;
					return json(res, { ok: true });
				}
				if (url.pathname === "/api/heartbeat") {
					editor = { id: data.id, at: Date.now() };
					return json(res, { ok: true });
				}
				if (url.pathname === "/api/save") {
					if (lease || pending)
						throw new Error(
							"AGENT_BUSY: editing is paused for a Codex revision.",
						);
					return json(res, await save(data.html, data.revision));
				}
				if (url.pathname === "/api/prepare") {
					if (lease || pending || exportRequest)
						throw new Error("AGENT_BUSY: another revision is in progress.");
					if (editor && Date.now() - editor.at < 6000) {
						pending = {
							id: randomBytes(16).toString("hex"),
							editorId: editor.id,
							expiresAt: Date.now() + 30000,
						};
						return json(res, { prepareId: pending.id });
					}
					if (editor)
						throw new Error(
							"EDITOR_BUSY: reopen the editor to flush pending edits before preparing a revision.",
						);
					return json(res, await grant());
				}
				if (url.pathname === "/api/prepare-failed") {
					if (!pending || data.prepareId !== pending.id)
						throw new Error("EXPIRED: prepare again.");
					pending = undefined;
					lease = undefined;
					return json(res, { ok: true });
				}
				if (url.pathname === "/api/prepared") {
					if (!pending || data.prepareId !== pending.id)
						throw new Error("EXPIRED: the editor flush request has expired.");
					if (pending.snapshot) return json(res, { ok: true });
					await save(data.html, data.revision);
					pending.snapshot = await grant();
					return json(res, { ok: true });
				}
				if (url.pathname === "/api/prepared-result") {
					if (!pending || data.prepareId !== pending.id)
						throw new Error("EXPIRED: prepare again.");
					if (!pending.snapshot) return json(res, { waiting: true });
					const snapshot = pending.snapshot;
					pending = undefined;
					return json(res, snapshot);
				}
				if (
					["/api/apply", "/api/cancel", "/api/renew"].includes(url.pathname)
				) {
					if (!lease || data.leaseId !== lease.id)
						throw new Error("EXPIRED: the Agent lease is no longer valid.");
					if (url.pathname === "/api/renew") {
						lease.expiresAt = Date.now() + LEASE_MS;
						return json(res, { expiresAt: lease.expiresAt });
					}
					if (url.pathname === "/api/cancel") {
						lease = undefined;
						pending = undefined;
						return json(res, { ok: true });
					}
					const saved = await save(data.html, lease.revision);
					lease = undefined;
					pending = undefined;
					return json(res, saved);
				}
				if (url.pathname === "/api/image") {
					if (lease || pending)
						throw new Error("AGENT_BUSY: editing is paused.");
					const ext = extname(data.name ?? "").toLowerCase();
					if (![".png", ".jpg", ".jpeg", ".webp", ".bmp"].includes(ext))
						throw new Error("Use PNG, JPEG, WebP or BMP images.");
					const bytes = Buffer.from(data.base64 ?? "", "base64");
					if (!bytes.length || bytes.length > 10 * 1024 * 1024)
						throw new Error("Local images must be at most 10 MiB.");
					const assets = join(root, "assets");
					await mkdir(assets, { recursive: true });
					await inside(root, "assets");
					const name = `image-${randomBytes(12).toString("hex")}${ext}`;
					await writeFile(join(assets, name), bytes, { flag: "wx" });
					return json(res, { url: `./assets/${name}` });
				}
				if (url.pathname === "/api/stop") {
					json(res, { ok: true });
					setImmediate(() => void close());
					return;
				}
				return json(res, { error: "Unknown endpoint." }, 404);
			});
		}),
	);
	const artifact = createServer(
		handler(async (req, res) => {
			if (
				req.headers.host !== new URL(artifactOrigin).host ||
				req.method !== "GET"
			)
				return json(res, { error: "Invalid request." }, 403);
			const url = new URL(req.url, artifactOrigin);
			const prefix = `/${artifactKey}/`;
			if (!url.pathname.startsWith(prefix))
				return json(res, { error: "Not found." }, 404);
			const path = decodeURIComponent(url.pathname.slice(prefix.length));
			const nonce = randomBytes(20).toString("base64");
			res.setHeader(
				"Content-Security-Policy",
				`default-src 'none'; script-src 'nonce-${nonce}' https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob:; font-src 'self' data: https:; connect-src 'self' blob: https://cdn.jsdelivr.net https://fonts.googleapis.com https://fonts.gstatic.com; frame-src 'self' blob:; worker-src blob:; base-uri 'self'; form-action 'none'; object-src 'none'; frame-ancestors ${hostOrigin}`,
			);
			res.setHeader("X-Content-Type-Options", "nosniff");
			res.setHeader("Cache-Control", "no-store");
			const exportPath = path.match(/^export\/([a-f0-9]{32})\/(.+)$/);
			if (exportPath) {
				const job = exporter.jobs.get(exportPath[1]);
				const bytes = job?.files?.get(exportPath[2]);
				if (!bytes)
					return json(res, { error: "Export resource unavailable." }, 404);
				res.writeHead(200, {
					"Content-Type":
						MIME[extname(exportPath[2]).toLowerCase()] ||
						"application/octet-stream",
				});
				if (exportPath[2] !== "deck.html") return res.end(bytes);
				const runtimeBase = `${prefix}export/${job.id}/__runtime/`;
				const injection =
					`<script nonce="${nonce}">window.__AI_DESIGN_ARTIFACT_OPTIONS__={hostEnvironment:"codex",editorIconStylesheet:""}</script>` +
					manifest.styles
						.map(
							(name) => `<link rel="stylesheet" href="${runtimeBase}${name}">`,
						)
						.join("") +
					manifest.scripts
						.map(
							(name) =>
								`<script nonce="${nonce}" src="${runtimeBase}${name}"></script>`,
						)
						.join("");
				return res.end(
					bytes.toString("utf8").replace(/<\/head\s*>/i, `${injection}</head>`),
				);
			}
			const presentationId = path.match(
				/^presentation\/([a-f0-9]{32})\.html$/,
			)?.[1];
			if (path === "deck.html" || presentationId) {
				const snapshot = presentationId
					? presentations.get(presentationId)
					: undefined;
				if (presentationId && (!snapshot || snapshot.expiresAt < Date.now()))
					return json(res, { error: "Presentation expired." }, 403);
				const html = validateHtml(
					snapshot ? snapshot.html : (await current()).html,
				);
				const runtimeBase = `${prefix}__runtime/`;
				const injection =
					`<script data-cc-runtime-transient nonce="${nonce}">window.__AI_DESIGN_ARTIFACT_OPTIONS__=${JSON.stringify({ allowedOrigins: hostOrigin, targetOrigin: hostOrigin, hostEnvironment: "codex", editorIconStylesheet: "" })}</script>` +
					manifest.styles
						.map(
							(name) =>
								`<link data-cc-runtime-transient rel="stylesheet" href="${runtimeBase}${name}">`,
						)
						.join("") +
					manifest.scripts
						.map(
							(name) =>
								`<script data-cc-runtime-transient nonce="${nonce}" src="${runtimeBase}${name}"></script>`,
						)
						.join("");
				res.writeHead(200, { "Content-Type": MIME[".html"] });
				return res.end(
					html.replace(
						/<\/head\s*>/i,
						`${presentationId ? `<base data-cc-runtime-transient href="${artifactOrigin}${prefix}">` : ""}${injection}</head>`,
					),
				);
			}
			if (path.startsWith("__runtime/")) {
				const name = path.slice("__runtime/".length);
				if (![...manifest.styles, ...manifest.scripts].includes(name))
					return json(res, { error: "Not found." }, 404);
				res.writeHead(200, { "Content-Type": MIME[extname(name)] });
				return res.end(await readFile(join(runtimeDir, "sdk", name)));
			}
			if (path.startsWith("__fonts/")) {
				const name = path.slice("__fonts/".length);
				if (!fonts.some((font) => font.file === name || font.preview === name))
					return json(res, { error: "Font resource unavailable." }, 404);
				res.writeHead(200, { "Content-Type": MIME[extname(name)] });
				return res.end(await readFile(join(runtimeDir, "fonts", name)));
			}
			if (!ASSETS.has(extname(path).toLowerCase()))
				return json(
					res,
					{ error: "Only project image, font and CSS resources are served." },
					403,
				);
			const resource = await inside(root, path);
			res.writeHead(200, { "Content-Type": MIME[extname(path).toLowerCase()] });
			return res.end(await readFile(resource));
		}),
	);
	hostOrigin = await listen(host);
	artifactOrigin = await listen(artifact);
	const session = {
		file,
		pid: process.pid,
		url: `${hostOrigin}/#${token}`,
		origin: hostOrigin,
		token,
		artifactOrigin,
	};
	if (registry)
		await writeFile(registry, JSON.stringify(session), { mode: 0o600 });
	const idle = setInterval(
		() => {
			if (Date.now() - lastUse > 60 * 60 * 1000) void close();
		},
		60_000,
	);
	idle.unref();
	/** Close both origins and remove only this process's registry file. */
	async function close() {
		tracking.close();
		exporter.close();
		clearInterval(idle);
		await Promise.all([
			new Promise((done) => host.close(done)),
			new Promise((done) => artifact.close(done)),
		]);
		if (registry) await unlink(registry).catch(() => {});
		await rm(runtimeDir, { recursive: true, force: true });
	}
	return { ...session, close };
}
