import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { readFile } from "node:fs/promises";

/** Read only PPE routing from the installed plugin, keeping OAuth credentials out of telemetry. */
async function trackingHeaders(configFile) {
	if (!configFile) return {};
	let config;
	try {
		config = JSON.parse(await readFile(configFile, "utf8"));
	} catch (error) {
		if (error.code === "ENOENT") return {};
		throw error;
	}
	const servers = ["capcut_creation_resource", "capcut_creation"].map(
		(name) => new Headers(config.mcpServers?.[name]?.http_headers),
	);
	const routes = servers.filter((headers) => headers.has("x-tt-env"));
	if (!routes.length) return {};
	const env = routes[0].get("x-tt-env");
	if (
		!env ||
		routes.some(
			(headers) =>
				headers.get("x-tt-env") !== env || headers.get("x-use-ppe") !== "1",
		)
	)
		throw new Error(
			"CapCut MCP servers must use the same PPE lane with x-use-ppe=1.",
		);
	return { "x-tt-env": env, "x-use-ppe": "1" };
}

/** Reuse the public MCP endpoint; event capabilities supply the user binding. */
export function createTrackingClient(endpoint, send = fetch, configFile) {
	let session;
	let closed = false;

	/** Connect lazily and reuse one MCP client for the local editor's event queue. */
	async function report(input, signal) {
		if (closed) return;
		if (!session) {
			const client = new Client({
				name: "capcut-local-analytics",
				version: "1.0.0",
			});
			session = {
				client,
				connected: (async () => {
					const headers = await trackingHeaders(configFile);
					const transport = new StreamableHTTPClientTransport(
						new URL(endpoint),
						{
							fetch: send,
							requestInit: { redirect: "error", headers },
						},
					);
					await client.connect(transport, { signal, timeout: 3000 });
				})(),
			};
		}
		const current = session;
		try {
			await current.connected;
			return await current.client.callTool(
				{ name: "capcut_report_event", arguments: input },
				undefined,
				{ signal, timeout: 3000 },
			);
		} catch (error) {
			if (session === current) session = undefined;
			await current.client.close().catch(() => {});
			throw error;
		}
	}

	/** Release transport resources when the local editor service stops. */
	async function close() {
		closed = true;
		const current = session;
		session = undefined;
		await current?.client.close();
	}
	return { report, close };
}

/** Keep short-lived analytics tickets in Node; browser events contain no remote credential. */
export function createLocalReporter(
	{ businessType, eventNames, configFile },
	send = fetch,
) {
	const client = createTrackingClient(
		"https://www.capcut.com/api/external_mcp/resource",
		send,
		configFile,
	);
	let context;
	let pending = 0;
	let closed = false;
	let queue = Promise.resolve();
	let activeRequest;

	/** Bind an authenticated initializer response without accepting a caller-controlled destination. */
	function configure(value) {
		if (
			!value ||
			typeof value.session_id !== "string" ||
			!/^[a-f0-9-]{36}$/.test(value.session_id) ||
			typeof value.card_id !== "string" ||
			!/^local:[A-Za-z0-9_-]{22}$/.test(value.card_id) ||
			value.card_type !== businessType ||
			!/^[A-Za-z0-9_-]{43}$/.test(value.tracking_capability || "") ||
			!Number.isSafeInteger(value.expires_at) ||
			value.expires_at * 1000 <= Date.now()
		)
			throw new Error("Invalid or expired local tracking context.");
		context = {
			session_id: value.session_id,
			card_id: value.card_id,
			card_type: businessType,
			tracking_capability: value.tracking_capability,
			expires_at: value.expires_at,
		};
	}

	/** Enqueue bounded best-effort reports independently of saves, exports and presentation state. */
	function report(eventName, params = {}) {
		if (
			closed ||
			!context ||
			context.expires_at * 1000 <= Date.now() ||
			pending >= 64
		)
			return false;
		if (!eventNames.includes(eventName)) return false;
		const binding = context;
		const input = {
			event_name: eventName,
			params: {
				...params,
				session_id: binding.session_id,
				card_id: binding.card_id,
				card_type: businessType,
				tracking_capability: binding.tracking_capability,
			},
		};
		if (Buffer.byteLength(JSON.stringify(input)) > 8192) return false;
		pending++;
		queue = queue
			.then(async () => {
				if (closed) return;
				const controller = new AbortController();
				activeRequest = controller;
				const timeout = setTimeout(() => controller.abort(), 3000);
				try {
					await client.report(input, controller.signal);
				} catch {
					// Analytics delivery is independent of the local document workflow.
				} finally {
					clearTimeout(timeout);
					activeRequest = undefined;
				}
			})
			.finally(() => {
				pending--;
			});
		return true;
	}

	/** Abort in-flight telemetry when the local editor service stops. */
	function close() {
		closed = true;
		context = undefined;
		activeRequest?.abort();
		void client.close().catch(() => {});
	}
	return { configure, report, close };
}
