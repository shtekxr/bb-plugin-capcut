import { createTranslationSync as e, initializeI18n as t, t as n, translateDocument as r } from "./i18n.js";
function i(e) {
	let t, n = !1;
	function r() {
		let e = new URLSearchParams(location.search);
		document.documentElement.toggleAttribute("data-codex-browser", typeof document.oai?.annotation?.request == "function" || e.get("role") === "speaker" && e.get("host") === "codex");
	}
	r(), document.addEventListener("fullscreenchange", r);
	function i(e) {
		r(), clearTimeout(t), document.body.dataset.presentationControls = "true", e && !n && (t = setTimeout(() => {
			delete document.body.dataset.presentationControls;
		}, e));
	}
	function a() {
		document.body.hasAttribute("data-presentation") && (n = !1, clearTimeout(t), t = setTimeout(() => {
			delete document.body.dataset.presentationControls;
		}, 350));
	}
	for (let e of document.querySelectorAll(".presentation-top, .presentation-bottom")) e.addEventListener("mouseenter", () => {
		n = !0, i();
	});
	return e.addEventListener("mouseenter", a), window.addEventListener("pagehide", () => clearTimeout(t)), i;
}
function a(e, t = "edit") {
	let n = t, r = !1, i = !1, a = !1, o;
	function s(t, n) {
		Promise.resolve().then(() => e(t, n)).catch(() => {});
	}
	function c(e, t = {}) {
		s("ai_design_ppt_action", {
			action: "click",
			section_model: n,
			function_name: e,
			...t
		});
	}
	function l(e = n) {
		r && n === e || (n = e, r = !0, s("ai_design_ppt_action", {
			action: "show",
			section_model: n
		}));
	}
	function u(e) {
		let t = e.action ?? "function_click", n = {
			action: t,
			material_type: e.materialType,
			select_material_cnt: 1
		};
		e.toolName && (t === "function_click" || t === "second_tab_show") && (n.tool_name = e.toolName, n.tool_id = e.toolName), s("material_special_edit", n);
	}
	function d(e, t, r, i = n) {
		let a = r ?? e.type;
		if (!a || e.previousSlideId === null || t === e.slideIndex) return;
		let o = {
			action: "page_turn",
			section_model: i,
			direction: e.slideIndex > t ? "down" : "up",
			page_rank: t + 1
		};
		[
			"click_page",
			"click_cursor",
			"key_up",
			"key_down",
			"key_left",
			"key_right"
		].includes(a) && (o.type = a), s("ai_design_ppt_action", o);
	}
	function f() {
		clearTimeout(o), a && !i && document.visibilityState === "visible" && (o = setTimeout(() => {
			document.visibilityState !== "visible" || i || (i = !0, s("codex_content_response", { action: "show" }));
		}, 1e3));
	}
	function p() {
		a || (a = !0, l("edit"), f());
	}
	function m() {
		clearTimeout(o), document.removeEventListener("visibilitychange", f);
	}
	return document.addEventListener("visibilitychange", f), window.addEventListener("pagehide", m, { once: !0 }), {
		click: c,
		show: l,
		tool: u,
		page: d,
		mounted: p,
		download: () => s("codex_content_response", { action: "click_download" })
	};
}
var o = class extends Error {
	constructor(e, t, n) {
		super(t), this.code = e, this.details = n, this.name = "ArtifactBridgeError";
	}
}, s = class extends Error {
	constructor(e, t) {
		super(t), this.code = e, this.name = "ArtifactBridgeRemoteError";
	}
}, c = "@byted-image/ai-design-artifact-sdk/bridge", l = /* @__PURE__ */ new Set([
	"cancel",
	"disconnect",
	"event",
	"handshake",
	"handshake-ack",
	"request",
	"response"
]);
function u(e) {
	if (!e || typeof e != "object") return !1;
	let t = e;
	return t.protocol === "@byted-image/ai-design-artifact-sdk/bridge" && t.protocolVersion === 1 && typeof t.channel == "string" && typeof t.id == "string" && typeof t.sourceId == "string" && typeof t.kind == "string" && l.has(t.kind);
}
var d = 1e4, f = 250, p = 1e4, m = 0;
function h() {
	let e = globalThis.crypto;
	return typeof e?.randomUUID == "function" ? e.randomUUID() : (m += 1, `${Date.now().toString(36)}-${m.toString(36)}-${Math.random().toString(36).slice(2)}`);
}
function g(e, t, n) {
	if (e === void 0) return t;
	if (!Number.isFinite(e) || e <= 0) throw new o("INVALID_OPTIONS", `${n} must be a positive finite number`, { [n]: e });
	return e;
}
function _(e) {
	if (!e || e.trim() !== e) throw new o("INVALID_OPTIONS", "Bridge message names must be non-empty and cannot have leading or trailing whitespace", { name: e });
}
function v(e, t) {
	if (!e || e.trim() !== e) throw new o("INVALID_OPTIONS", `${t} contains an invalid origin`, { [t]: e });
	if (e === "*" || e === "null") return e;
	try {
		let t = new URL(e).origin;
		if (t === "null") throw Error("Opaque origin");
		return t;
	} catch {
		throw new o("INVALID_OPTIONS", `${t} contains an invalid origin`, { [t]: e });
	}
}
function ee(e, t) {
	let n = typeof t == "string" ? [t] : t ? [...t] : e === "*" ? [] : [e];
	if (n.length === 0) throw new o("INVALID_OPTIONS", "allowedOrigins is required when targetOrigin is \"*\"");
	return new Set(n.map((e) => v(e, "allowedOrigins")));
}
function te(e) {
	if (e instanceof Error) {
		let t = e;
		return {
			code: typeof t.code == "string" ? t.code : "REQUEST_HANDLER_FAILED",
			message: e.message || "The remote request handler failed"
		};
	}
	return {
		code: "REQUEST_HANDLER_FAILED",
		message: "The remote request handler failed"
	};
}
function y(e) {
	return new o("REQUEST_ABORTED", `Bridge request "${e}" was aborted`, { name: e });
}
async function ne(e, t, n) {
	if (!t) return e;
	if (t.aborted) throw y(n);
	await new Promise((r, i) => {
		let a = () => {
			o(), i(y(n));
		}, o = () => t.removeEventListener("abort", a);
		t.addEventListener("abort", a, { once: !0 }), e.then(() => {
			o(), r();
		}, (e) => {
			o(), i(e);
		});
	});
}
var re = class {
	constructor(e) {
		this.endpointId = h(), this._handlers = /* @__PURE__ */ new Map(), this._incomingRequests = /* @__PURE__ */ new Map(), this._listeners = /* @__PURE__ */ new Map(), this._pendingRequests = /* @__PURE__ */ new Map(), this._state = "idle", this._messageListener = (e) => this._handleMessage(e);
		let t = typeof window > "u" ? void 0 : window, n = e.selfWindow ?? t;
		if (!n || typeof n.addEventListener != "function") throw new o("INVALID_OPTIONS", "selfWindow must be a browser Window");
		if (!e.targetWindow || typeof e.targetWindow.postMessage != "function") throw new o("INVALID_OPTIONS", "targetWindow must be a browser Window");
		if (!e.targetOrigin) throw new o("INVALID_OPTIONS", "targetOrigin is required");
		let r = e.channel ?? "ai-design-artifact";
		if (!r || r.trim() !== r) throw new o("INVALID_OPTIONS", "channel must be non-empty and cannot have leading or trailing whitespace");
		if (this.channel = r, this._selfWindow = n, this._targetWindow = e.targetWindow, this._targetOrigin = v(e.targetOrigin, "targetOrigin"), this._targetOrigin === "null") throw new o("INVALID_OPTIONS", "Use targetOrigin \"*\" when sending to an opaque origin");
		this._allowedOrigins = ee(this._targetOrigin, e.allowedOrigins), this._connectTimeout = g(e.connectTimeout, d, "connectTimeout"), this._handshakeInterval = g(e.handshakeInterval, f, "handshakeInterval"), this._requestTimeout = g(e.requestTimeout, p, "requestTimeout"), this._selfWindow.addEventListener("message", this._messageListener);
	}
	get state() {
		return this._state;
	}
	get peerId() {
		return this._peerId;
	}
	get peerOrigin() {
		return this._peerOrigin;
	}
	get ready() {
		return this.connect();
	}
	withContract() {
		return this;
	}
	connect() {
		if (this._assertNotDestroyed(), this._state === "connected") return Promise.resolve();
		if (this._connectPromise) return this._connectPromise;
		this._state = "connecting", this._handshakeId = h();
		let e = new Promise((e, t) => {
			this._resolveConnect = e, this._rejectConnect = t;
		});
		return this._connectPromise = e, this._handshakeIntervalId = globalThis.setInterval(() => this._sendHandshake(), this._handshakeInterval), this._handshakeTimeoutId = globalThis.setTimeout(() => {
			this._failConnection(new o("CONNECT_TIMEOUT", `Bridge handshake timed out after ${this._connectTimeout}ms`, {
				channel: this.channel,
				timeout: this._connectTimeout
			}));
		}, this._connectTimeout), this._sendHandshake(), e;
	}
	async send(e, t) {
		_(e), await this.connect(), this._post({
			kind: "event",
			name: e,
			payload: t
		});
	}
	on(e, t) {
		this._assertNotDestroyed(), _(e);
		let n = this._listeners.get(e) ?? /* @__PURE__ */ new Set();
		return n.add(t), this._listeners.set(e, n), () => this.off(e, t);
	}
	once(e, t) {
		let n = this.on(e, (e, r) => {
			n(), t(e, r);
		});
		return n;
	}
	off(e, t) {
		let n = this._listeners.get(e);
		n?.delete(t), n?.size === 0 && this._listeners.delete(e);
	}
	handle(e, t) {
		if (this._assertNotDestroyed(), _(e), this._handlers.has(e)) throw new o("HANDLER_CONFLICT", `A request handler is already registered for "${e}"`, { name: e });
		return this._handlers.set(e, t), () => {
			this._handlers.get(e) === t && this._handlers.delete(e);
		};
	}
	async request(e, t, n = {}) {
		if (_(e), n.signal?.aborted) throw y(e);
		let r = g(n.timeout, this._requestTimeout, "timeout");
		if (await ne(this.connect(), n.signal, e), this._assertNotDestroyed(), n.signal?.aborted) throw y(e);
		let i = h();
		return new Promise((a, s) => {
			let c = {
				name: e,
				reject: s,
				resolve: (e) => a(e),
				timeoutId: globalThis.setTimeout(() => {
					let t = this._takePendingRequest(i);
					t && (this._safePost({
						kind: "cancel",
						replyTo: i
					}), t.reject(new o("REQUEST_TIMEOUT", `Bridge request "${e}" timed out after ${r}ms`, {
						name: e,
						timeout: r
					})));
				}, r)
			};
			if (n.signal) {
				let t = () => {
					let t = this._takePendingRequest(i);
					t && (this._safePost({
						kind: "cancel",
						replyTo: i
					}), t.reject(y(e)));
				};
				c.abortListener = t, c.abortSignal = n.signal, n.signal.addEventListener("abort", t, { once: !0 });
			}
			this._pendingRequests.set(i, c);
			try {
				this._post({
					id: i,
					kind: "request",
					name: e,
					payload: t
				}, n.transfer);
			} catch (e) {
				this._takePendingRequest(i)?.reject(e);
			}
		});
	}
	destroy(e = "Bridge destroyed") {
		if (this._state === "destroyed") return;
		this._state === "connected" && this._safePost({
			kind: "disconnect",
			payload: e
		});
		let t = new o("BRIDGE_DESTROYED", e);
		this._clearHandshakeTimers(), this._rejectConnect?.(t), this._connectPromise = void 0, this._rejectConnect = void 0, this._resolveConnect = void 0, this._handshakeId = void 0, this._rejectPendingRequests(t), this._abortIncomingRequests(), this._selfWindow.removeEventListener("message", this._messageListener), this._listeners.clear(), this._handlers.clear(), this._peerId = void 0, this._peerOrigin = void 0, this._state = "destroyed";
	}
	_assertNotDestroyed() {
		if (this._state === "destroyed") throw new o("BRIDGE_DESTROYED", "The bridge has been destroyed");
	}
	_sendHandshake() {
		if (this._state === "connecting" && this._handshakeId) try {
			this._post({
				id: this._handshakeId,
				kind: "handshake",
				targetId: void 0
			});
		} catch (e) {
			this._failConnection(e);
		}
	}
	_failConnection(e) {
		if (this._state !== "connecting") return;
		let t = this._rejectConnect;
		this._clearHandshakeTimers(), this._connectPromise = void 0, this._rejectConnect = void 0, this._resolveConnect = void 0, this._handshakeId = void 0, this._state = "idle", t?.(e);
	}
	_markConnected(e, t) {
		this._peerId && this._peerId !== e && (this._rejectPendingRequests(new o("PEER_DISCONNECTED", "The bridge peer was replaced")), this._abortIncomingRequests());
		let n = this._resolveConnect;
		this._peerId = e, this._peerOrigin = t, this._clearHandshakeTimers(), this._connectPromise = void 0, this._rejectConnect = void 0, this._resolveConnect = void 0, this._handshakeId = void 0, this._state = "connected", n?.();
	}
	_clearHandshakeTimers() {
		this._handshakeIntervalId !== void 0 && (globalThis.clearInterval(this._handshakeIntervalId), this._handshakeIntervalId = void 0), this._handshakeTimeoutId !== void 0 && (globalThis.clearTimeout(this._handshakeTimeoutId), this._handshakeTimeoutId = void 0);
	}
	_handleMessage(e) {
		if (this._state === "destroyed" || e.source !== this._targetWindow || !this._isAllowedOrigin(e.origin) || !u(e.data) || e.data.channel !== this.channel) return;
		let t = e.data;
		if (!(t.targetId && t.targetId !== this.endpointId)) {
			if (t.kind !== "handshake") {
				if (t.targetId !== this.endpointId) return;
				if (t.kind === "handshake-ack") {
					if (this._peerId && t.sourceId !== this._peerId) return;
				} else if (!this._peerId || t.sourceId !== this._peerId) return;
			}
			switch (t.kind) {
				case "handshake":
					this._markConnected(t.sourceId, e.origin), this._safePost({
						kind: "handshake-ack",
						replyTo: t.id,
						targetId: t.sourceId
					});
					break;
				case "handshake-ack":
					t.replyTo === this._handshakeId && this._markConnected(t.sourceId, e.origin);
					break;
				case "event":
					this._handleEvent(t, e.origin);
					break;
				case "request":
					this._handleRequest(t, e.origin);
					break;
				case "response":
					this._handleResponse(t);
					break;
				case "cancel":
					this._handleCancel(t);
					break;
				case "disconnect": this._handleDisconnect(t);
			}
		}
	}
	_isAllowedOrigin(e) {
		return this._allowedOrigins.has("*") || this._allowedOrigins.has(e);
	}
	_handleEvent(e, t) {
		if (!e.name) return;
		let n = {
			origin: t,
			peerId: e.sourceId
		};
		for (let t of Array.from(this._listeners.get(e.name) ?? [])) try {
			t(e.payload, n);
		} catch (e) {
			globalThis.setTimeout(() => {
				throw e;
			});
		}
	}
	async _handleRequest(e, t) {
		if (!e.name || this._incomingRequests.has(e.id)) return;
		let n = this._handlers.get(e.name);
		if (!n) {
			this._safePost({
				error: {
					code: "HANDLER_NOT_FOUND",
					message: `No request handler is registered for "${e.name}"`
				},
				kind: "response",
				ok: !1,
				replyTo: e.id
			});
			return;
		}
		let r = new AbortController();
		this._incomingRequests.set(e.id, r);
		let i = {
			origin: t,
			peerId: e.sourceId,
			signal: r.signal
		};
		try {
			let t = await n(e.payload, i);
			!r.signal.aborted && this._state !== "destroyed" && this._post({
				kind: "response",
				ok: !0,
				payload: t,
				replyTo: e.id
			});
		} catch (t) {
			!r.signal.aborted && this._state !== "destroyed" && this._safePost({
				error: te(t),
				kind: "response",
				ok: !1,
				replyTo: e.id
			});
		} finally {
			this._incomingRequests.delete(e.id);
		}
	}
	_handleResponse(e) {
		if (!e.replyTo) return;
		let t = this._takePendingRequest(e.replyTo);
		if (t) {
			if (e.ok) {
				t.resolve(e.payload);
				return;
			}
			t.reject(new s(e.error?.code ?? "REMOTE_ERROR", e.error?.message ?? `Remote request "${t.name}" failed`));
		}
	}
	_handleCancel(e) {
		e.replyTo && (this._incomingRequests.get(e.replyTo)?.abort(), this._incomingRequests.delete(e.replyTo));
	}
	_handleDisconnect(e) {
		let t = new o("PEER_DISCONNECTED", typeof e.payload == "string" ? e.payload : "The bridge peer disconnected");
		this._rejectPendingRequests(t), this._abortIncomingRequests(), this._peerId = void 0, this._peerOrigin = void 0, this._state = "idle";
	}
	_takePendingRequest(e) {
		let t = this._pendingRequests.get(e);
		if (t) return this._pendingRequests.delete(e), globalThis.clearTimeout(t.timeoutId), t.abortListener && t.abortSignal && t.abortSignal.removeEventListener("abort", t.abortListener), t;
	}
	_rejectPendingRequests(e) {
		for (let t of this._pendingRequests.keys()) this._takePendingRequest(t)?.reject(e);
	}
	_abortIncomingRequests() {
		for (let e of this._incomingRequests.values()) e.abort();
		this._incomingRequests.clear();
	}
	_post(e, t = []) {
		let n = e.targetId ?? this._peerId;
		if (e.kind !== "handshake" && !n) throw new o("PEER_DISCONNECTED", "The bridge peer is not connected");
		let r = {
			channel: this.channel,
			id: e.id ?? h(),
			kind: e.kind,
			protocol: c,
			protocolVersion: 1,
			sourceId: this.endpointId,
			targetId: n,
			...e.error ? { error: e.error } : {},
			...e.name ? { name: e.name } : {},
			...e.ok === void 0 ? {} : { ok: e.ok },
			..."payload" in e ? { payload: e.payload } : {},
			...e.replyTo ? { replyTo: e.replyTo } : {}
		};
		try {
			this._targetWindow.postMessage(r, this._targetOrigin, [...t]);
		} catch (e) {
			throw new o("SEND_FAILED", "Failed to send bridge message", {
				cause: e instanceof Error ? e.message : String(e),
				kind: r.kind
			});
		}
	}
	_safePost(e) {
		try {
			this._post(e);
		} catch {}
	}
};
function ie(e, t = {}) {
	let n = e.contentWindow;
	if (!n) throw new o("INVALID_OPTIONS", "The iframe must be attached before creating its bridge");
	let r = t.selfWindow ?? e.ownerDocument.defaultView ?? void 0, i = t.targetOrigin ?? ae(e);
	return new re({
		...t,
		selfWindow: r,
		targetOrigin: i,
		targetWindow: n
	});
}
function ae(e) {
	let t = e.getAttribute("src"), n = e.ownerDocument.baseURI, r = new URL(t || "about:blank", n);
	if (r.protocol === "about:") return new URL(n).origin;
	if (r.origin === "null") throw new o("INVALID_OPTIONS", "targetOrigin must be provided for an iframe with an opaque origin");
	return r.origin;
}
var oe = {
	GET_FONT_CATALOG: "editor:get-font-catalog",
	RESOLVE_FONT_FACES: "editor:resolve-font-faces"
}, b = {
	ACTIVE_SLIDE_CHANGED: "ppt:active-slide-changed",
	EDIT_SELECTION_REQUESTED: "ppt:edit-selection-requested",
	END_SCREEN_CHANGED: "ppt:end-screen-changed",
	EXIT_REQUESTED: "ppt:exit-requested",
	PRESENTATION_READY: "ppt:presentation-ready",
	SIDEBAR_COLLAPSED_CHANGED: "ppt:sidebar-collapsed-changed",
	VIEW_MODE_CHANGED: "ppt:view-mode-changed"
}, x = {
	FINISH_ANIMATIONS: "ppt:finish-animations",
	GET_DOCUMENT_HTML: "ppt:get-document-html",
	HYDRATE_DOCUMENT: "ppt:hydrate-document",
	NAVIGATE_SLIDE: "ppt:navigate-slide",
	REPLAY_ANIMATIONS: "ppt:replay-animations",
	SELECT_SLIDE: "ppt:select-slide",
	SET_END_SCREEN: "ppt:set-end-screen",
	SET_READ_ONLY: "ppt:set-read-only",
	SET_VIEW_MODE: "ppt:set-view-mode"
};
({
	CONTENT_RENDERED: "runtime:content-rendered",
	DOCUMENT_CHANGED: "runtime:document-changed",
	HOST_CLOSE_REQUESTED: "runtime:host-close-requested"
}).CONTENT_RENDERED;
var se = {
	EXECUTE_JAVASCRIPT: "runtime:execute-javascript",
	GET_RENDER_MANIFEST: "runtime:get-render-manifest",
	RENDER_UNIT: "runtime:render-unit"
}, S = new URLSearchParams(location.search), C = S.get("session"), w = location.hash.slice(1), T = S.get("role") === "speaker", E = a((e, t) => fetch(`/api/presentation/${C}/tracking`, {
	method: "POST",
	headers: {
		Authorization: `Bearer ${w}`,
		"Content-Type": "application/json"
	},
	body: JSON.stringify({
		event_name: e,
		params: t
	})
}), T ? "presenter_view" : "full_screen_preview"), D = document.querySelector("#artifact");
i(D);
var O = document.querySelector("#presentation-launch"), k = document.querySelector("#presentation-message"), A = document.querySelector("#presentation-fullscreen"), ce = document.querySelector("#presentation-speaker"), j = new BroadcastChannel(`capcut-presentation:${C}:${w}`), M, N, P = !1, F = !1, I = !1, L = Date.now(), R = !1, z = -1, B = Promise.resolve(), V = Promise.resolve(), H = {
	activeSlideId: null,
	slideIndex: 0,
	slideCount: 0,
	isEndScreen: !1,
	sequence: 0
}, U, W = 0, G = !1, K = 0, q = /* @__PURE__ */ new Set();
document.body.dataset.presentation = "true", T && (document.body.dataset.speaker = "true", document.querySelector("#presentation-exit").setAttribute("aria-label", "Exit presenter view"));
for (let e of document.querySelectorAll(".presentation-top, .presentation-bottom")) e.hidden = T && e.classList.contains("presentation-bottom");
document.querySelector("#blocking").hidden = !0, document.querySelector(".presentation-timer").hidden = !T, document.querySelector("#presentation-restart").hidden = T, ce.hidden = !0;
function J(e) {
	e && !O.hidden && (O.textContent = e), k.textContent = e, k.hidden = !e;
}
function Y(e, t = {}) {
	j.postMessage({
		kind: e,
		from: T ? "speaker" : "audience",
		...t
	});
}
function X() {
	!T && F && Y("state", { state: H });
}
function Z() {
	document.querySelector("#presentation-counter").textContent = `${H.isEndScreen ? H.slideCount : H.slideIndex + 1} / ${H.slideCount}`, document.querySelector("#presentation-previous").disabled = !P || H.slideIndex === 0 && !H.isEndScreen, document.querySelector("#presentation-next").disabled = !P, document.querySelector("#presentation-restart").disabled = !P, A.querySelector("span").textContent = document.fullscreenElement ? n("Exit fullscreen") : n("Enter fullscreen"), A.setAttribute("aria-label", A.querySelector("span").textContent), A.disabled = !document.fullscreenEnabled;
	for (let e of A.querySelectorAll("svg")) e.toggleAttribute("hidden", e.hasAttribute("data-exit-icon") !== !!document.fullscreenElement);
}
function le() {
	if (!document.fullscreenEnabled) {
		J("Fullscreen is unavailable in this browser. The slideshow can continue in this window.");
		return;
	}
	document.documentElement.requestFullscreen().then(() => J("")).catch(() => J("Use Enter fullscreen in the slideshow window."));
}
function ue() {
	P && (F = !0, E.show(), O.hidden = !0, T && (R = !1, L = Date.now(), Y("state-request")), D.focus({ preventScroll: !0 }), X());
}
function Q() {
	F && (F = !1, Y("closed"), document.fullscreenElement && document.exitFullscreen().catch(() => {}), T ? (window.close(), J("Presenter view closed.")) : (O.hidden = !1, O.textContent = "Presentation ended. Return to the editor to present again."));
}
function de(e, t = {}) {
	return B = B.then(async () => {
		if (P && F) {
			if (e === "restart") {
				let e = (await M.request(se.GET_RENDER_MANIFEST)).units.reduce((e, t) => !e || t.index < e.index ? t : e, void 0);
				if (!e) throw Error("No presentation slides are available.");
				await M.request(x.SET_END_SCREEN, { isEndScreen: !1 }), await M.request(x.SELECT_SLIDE, { slideId: e.id }), await M.request(x.REPLAY_ANIMATIONS);
			} else e === "select" ? (await M.request(x.SET_END_SCREEN, { isEndScreen: !1 }), await M.request(x.SELECT_SLIDE, { slideId: t.slideId })) : e === "end" ? await M.request(x.SET_END_SCREEN, { isEndScreen: t.isEndScreen }) : (e === "next" || e === "previous") && await M.request(x.NAVIGATE_SLIDE, {
				direction: e,
				type: t.type ?? "click_cursor"
			});
			X();
		}
	}).catch((e) => J(`Could not change slide: ${e.message}`)), B;
}
function $(e, t = {}) {
	e === "restart" && E.click("start_from_scratch"), T ? Y("command", {
		id: crypto.randomUUID(),
		action: e,
		data: t
	}) : de(e, t);
}
function fe(e) {
	!P || e.sequence <= z || (z = e.sequence, U = e, V = V.then(async () => {
		P && !I && (e.activeSlideId && e.activeSlideId !== H.activeSlideId && await M.request(x.SELECT_SLIDE, { slideId: e.activeSlideId }), e.isEndScreen !== H.isEndScreen && await M.request(x.SET_END_SCREEN, { isEndScreen: e.isEndScreen }), H = { ...e }, Z());
	}).catch((e) => J(`Could not synchronize presenter view: ${e.message}`)));
}
j.onmessage = ({ data: e }) => {
	e && e.from !== (T ? "speaker" : "audience") && (T && e.from === "audience" ? (L = Date.now(), R = !0, e.kind === "state" && (J(""), fe(e.state)), e.kind === "closed" && (F = !1, window.close(), J("The slideshow has ended."))) : e.kind === "state-request" ? (J(""), X()) : e.kind === "command" && !q.has(e.id) && (q.add(e.id), q.size > 100 && q.delete(q.values().next().value), de(e.action, e.data)));
};
async function pe() {
	let i = await fetch(`/api/presentation/${C}`, { headers: { Authorization: `Bearer ${w}` } });
	if (N = await i.json(), !i.ok) throw Error(N.error);
	await t(N.locale), r(), document.title = `${N.fileName.replace(/\.html?$/i, "")} · ${T ? n("Presenter view") : "Slideshow"}`;
	let a = new URL(N.artifactUrl).origin;
	M = ie(D, {
		allowedOrigins: a,
		targetOrigin: a
	}), M.handle(oe.RESOLVE_FONT_FACES, ({ fontIds: e }) => ({
		fonts: N.fontFaces.filter((t) => e.includes(t.fontId)),
		missingFontIds: e.filter((e) => !N.fontFaces.some((t) => t.fontId === e))
	}));
	let o = e(M);
	M.on(b.PRESENTATION_READY, (e) => {
		o(e.slideCount).catch((e) => J(e.message)), H = {
			...H,
			...e,
			sequence: H.sequence + 1
		}, Z(), X();
	}), M.on(b.ACTIVE_SLIDE_CHANGED, (e) => {
		T || E.page(e, H.slideIndex), o(e.slideCount).catch((e) => J(e.message)), H = {
			...H,
			...e,
			sequence: H.sequence + 1
		}, T && e.type && $("select", {
			slideId: e.activeSlideId,
			type: e.type
		}), Z(), X();
	}), M.on(b.END_SCREEN_CHANGED, (e) => {
		H.isEndScreen = e.isEndScreen, H.sequence++, T && e.isEndScreen !== U?.isEndScreen && $("end", { isEndScreen: e.isEndScreen }), Z(), X();
	}), M.on(b.EXIT_REQUESTED, Q), D.src = `${N.artifactUrl}#cc-ppt-boot=${T ? "speaker" : "fullscreen"}`, await M.connect(), await o(), await M.request(x.SET_READ_ONLY, { readOnly: !0 }), await M.request(x.SET_VIEW_MODE, { mode: T ? "speaker" : "fullscreen" }), N.activeSlideId && await M.request(x.SELECT_SLIDE, { slideId: N.activeSlideId }), P = !0, Z(), ue();
}
document.querySelector("#presentation-exit").addEventListener("click", () => {
	E.click("exit_fullscreen"), Q();
}), document.querySelector("#presentation-restart").addEventListener("click", () => $("restart")), document.querySelector("#presentation-previous").addEventListener("click", () => $("previous")), document.querySelector("#presentation-next").addEventListener("click", () => $("next")), A.addEventListener("click", () => {
	E.click(document.fullscreenElement ? "exit_fullscreen" : "enter_fullscreen"), document.fullscreenElement ? document.exitFullscreen() : le();
});
var me = !1;
document.addEventListener("fullscreenchange", () => {
	let e = !!document.fullscreenElement;
	me && !e && !T && Q(), me = e, Z();
}), window.addEventListener("keydown", (e) => {
	e.key === "Escape" && Q(), !T && F && !e.target.closest("button") && ([
		"ArrowRight",
		"ArrowDown",
		"PageDown",
		" "
	].includes(e.key) && (e.preventDefault(), $("next", { type: e.key === "ArrowRight" ? "key_right" : "key_down" })), [
		"ArrowLeft",
		"ArrowUp",
		"PageUp"
	].includes(e.key) && (e.preventDefault(), $("previous", { type: e.key === "ArrowLeft" ? "key_left" : "key_up" })));
}), document.querySelector("#presentation-timer-toggle").addEventListener("click", (e) => {
	G ? W += Date.now() - K : K = Date.now(), G = !G, E.click("timer", { timer_type: G ? "start" : "pause" });
	let t = e.currentTarget;
	t.setAttribute("aria-label", G ? "Pause timer" : "Start timer");
	for (let e of t.querySelectorAll("svg")) e.toggleAttribute("hidden", e.hasAttribute("data-pause-icon") !== G);
}), document.querySelector("#presentation-timer-reset").addEventListener("click", () => {
	W = 0, E.click("timer", { timer_type: "reset" }), K = Date.now();
});
var he = setInterval(() => {
	document.querySelector("#presentation-clock").textContent = (/* @__PURE__ */ new Date()).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
		hour12: !1
	});
	let e = Math.floor((W + (G ? Date.now() - K : 0)) / 1e3);
	document.querySelector("#presentation-elapsed").textContent = `${e >= 3600 ? String(Math.floor(e / 3600)).padStart(2, "0") + ":" : ""}${String(Math.floor(e / 60) % 60).padStart(2, "0")}:${String(e % 60).padStart(2, "0")}`, T && F && Date.now() - L > 6e3 && J(R ? "The slideshow window is disconnected." : "Waiting for the slideshow window…"), X();
}, 1e3), ge = setInterval(() => {
	fetch(`/api/presentation/${C}`, { headers: { Authorization: `Bearer ${w}` } }).then((e) => {
		if (!e.ok) throw Error("Presentation expired. Reopen it from the editor.");
	}).catch((e) => J(e.message));
}, 3e4);
window.addEventListener("pagehide", () => {
	I = !0, Y("closed"), clearInterval(he), clearInterval(ge), j.close(), M?.destroy();
}), pe().catch((e) => {
	O.textContent = e.message;
});
