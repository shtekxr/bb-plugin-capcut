import { setupPresentationControls } from "./presentation-controls.js";
import { createTranslationSync, getLocale, initializeI18n, t, translateDocument } from "./i18n.js";
import { setupExport } from "./export.js";
import { createPptTracker } from "./tracking.js";
import { createIframeBridge } from "@design-sdk/bridge";
import {
	EDITOR_EVENTS,
	EDITOR_REQUESTS,
	EDITOR_HOST_REQUESTS,
	EDITOR_RUNTIME_REQUESTS,
} from "@design-sdk/protocol/editor";
import { PPT_EVENTS, PPT_REQUESTS } from "@design-sdk/protocol/ppt";
import { RUNTIME_EVENTS, RUNTIME_REQUESTS } from "@design-sdk/protocol/runtime";

const token = location.hash.slice(1);
const frame = document.querySelector("#artifact");
const showPresentationControls = setupPresentationControls(frame);
const status = document.querySelector("#status");
const blocking = document.querySelector("#blocking");
const reload = document.querySelector("#reload");
const undo = document.querySelector("#undo");
const redo = document.querySelector("#redo");
const present = document.querySelector(".present-main");
const presentToggle = document.querySelector(".present-toggle");
const presentMenu = document.querySelector("#present-menu");
const playerPrevious = document.querySelector("#presentation-previous");
const playerNext = document.querySelector("#presentation-next");
const playerRestart = document.querySelector("#presentation-restart");
const playerFullscreen = document.querySelector("#presentation-fullscreen");
// A duplicated browser tab may inherit sessionStorage, but needs its own flush identity.
const editorId = crypto.randomUUID();
const tracker = createPptTracker((event_name, params) =>
	api("tracking-event", { event_name, params }),
);
let exportPanel;
let syncTranslations;
let exportFlushing;
let bridge,
	revision,
	dirty = false,
	locked = false,
	ready = false,
	conflict = false,
	hydrating = false,
	preparing;
let saveTimer,
	pollTimer,
	disposed = false,
	saveQueue = Promise.resolve(),
	changeId = 0;
let editing = false,
	presentationPending = false,
	historyPending = false,
	historyState = { canUndo: false, canRedo: false };

let presentationPhase = "idle",
	presentationReady = false,
	presentationTask = Promise.resolve(),
	presentationExit,
	presentationExpand,
	presentationClock,
	presentationTimeout,
	presentationResumeEditing = false,
	ownsBrowserFullscreen = false,
	activeSlideId,
	activeSlideCodePath,
	slideIndex = 0,
	slideCount = 0,
	isEndScreen = false;
let speakerSession;
let preservePresentationOnFullscreenExit = false;
let presenterNavigation;

/** Publish the audience Runtime cursor to the separate SDK presenter view. */
function publishSpeakerState() {
	if (!speakerSession || presentationPhase !== "playing") return;
	speakerSession.channel.postMessage({
		from: "audience",
		kind: "state",
		state: {
			activeSlideId,
			slideIndex,
			slideCount,
			isEndScreen,
			sequence: ++speakerSession.sequence,
		},
	});
}
/** Dispose the presentation pair while keeping the editable HTML and SDK history intact. */
function closeSpeakerSession() {
	if (!speakerSession) return;
	const session = speakerSession;
	speakerSession = undefined;
	clearTimeout(session.timeout);
	clearInterval(session.heartbeat);
	session.channel.postMessage({ from: "audience", kind: "closed" });
	session.channel.close();
	session.popup.close();
}

/** Update playback controls from Runtime events, never from a second document model. */
function updatePresentation() {
	publishSpeakerState();
	const available = presentationPhase === "playing" && presentationReady;
	playerPrevious.disabled = !available || (slideIndex === 0 && !isEndScreen);
	playerNext.disabled = playerRestart.disabled = !available;
	document.querySelector("#presentation-counter").textContent = slideCount
		? `${Math.min(slideIndex + 1, slideCount)} / ${slideCount}`
		: "0 / 0";
	const label = document.fullscreenElement
		? t("Exit fullscreen")
		: t("Enter fullscreen");
	for (const svg of playerFullscreen.querySelectorAll("svg"))
		svg.toggleAttribute(
			"hidden",
			svg.hasAttribute("data-exit-icon") !==
				Boolean(document.fullscreenElement),
		);
	playerFullscreen.setAttribute("aria-label", label);
	playerFullscreen.querySelector("span").textContent = label;
	if (!document.fullscreenEnabled) {
		playerFullscreen.disabled = true;
		playerFullscreen.title = "Fullscreen is unavailable in this host";
	}
}
/** Ask for real fullscreen inside the click gesture; sandbox refusal keeps windowed playback usable. */
function enterBrowserFullscreen() {
	if (document.fullscreenElement || !document.fullscreenEnabled)
		return Promise.resolve(Boolean(document.fullscreenElement));
	return document.documentElement
		.requestFullscreen()
		.then(() => {
			ownsBrowserFullscreen = true;
			return true;
		})
		.catch(() => {
			playerFullscreen.disabled = false;
			playerFullscreen.title = "Fullscreen was declined. Click to try again.";
			return false;
		});
}
/** Flush editing in the same iframe, save the canonical HTML, then expose playback controls. */
function enterPresentation(functionName = "present") {
	if (
		!ready ||
		locked ||
		conflict ||
		hydrating ||
		historyPending ||
		presentationPending ||
		presentationPhase !== "idle"
	)
		return;
	if (functionName) tracker.click(functionName);
	presentationPhase = "entering";
	presentationResumeEditing = editing;
	presentationReady = false;
	isEndScreen = false;
	presentMenu.hidden = true;
	presentToggle.setAttribute("aria-expanded", "false");
	document.body.dataset.presentation = "true";
	showPresentationControls();
	clearTimeout(saveTimer);
	block("Starting presentation…");
	// Fullscreen API activation must happen before the first asynchronous save or Bridge call.
	presentationExpand = enterBrowserFullscreen();
	presentationTimeout = setTimeout(() => {
		if (presentationPhase !== "idle" && !presentationReady) {
			report("The presentation did not become ready. Try again.", true);
			void exitPresentation();
		}
	}, 15000);
	presentationTask = (async () => {
		try {
			await bridge.request(EDITOR_REQUESTS.CANCEL_IMAGE_REPLACEMENT);
			await bridge.request(PPT_REQUESTS.SET_VIEW_MODE, { mode: "fullscreen" });
			const html = await save();
			if (!html)
				throw new Error(
					status.textContent ||
						"Save the current edits successfully before presenting.",
				);
			if (presentationPhase !== "entering" || locked || conflict) return;
			presentationPhase = "playing";
			if (presentationReady) block("");
			// Editing settles animations; replay after switching surfaces and saving the canonical source.
			await bridge.request(PPT_REQUESTS.REPLAY_ANIMATIONS);
			if (presentationPhase !== "playing") return;
			frame.focus({ preventScroll: true });
			/** Match the online player's local wall clock. */
			const updateClock = () => {
				const now = new Date();
				const clock = document.querySelector("#presentation-clock");
				clock.textContent = now.toLocaleTimeString([], {
					hour: "2-digit",
					minute: "2-digit",
					hour12: false,
				});
				clock.dateTime = now.toISOString();
			};
			updateClock();
			presentationClock = setInterval(updateClock, 1000);
			showPresentationControls(2500);
			updatePresentation();
		} catch (error) {
			report(`Could not start presentation: ${error.message}`, true);
			void exitPresentation();
		}
	})();
	for (const zone of document.querySelectorAll(
		".presentation-top, .presentation-bottom",
	))
		zone.hidden = false;
	return presentationTask;
}
/** Match Design: keep the audience here and reserve only the presenter window in the click gesture. */
async function openBrowserPresentation() {
	if (
		!ready ||
		locked ||
		conflict ||
		presentationPending ||
		hydrating ||
		["entering", "exiting"].includes(presentationPhase)
	)
		return;
	if (speakerSession && !speakerSession.popup.closed) {
		speakerSession.popup.focus();
		return;
	}
	closeSpeakerSession();
	// Match the online player: opening a native presenter window may exit fullscreen.
	// Keep the audience running through that transition instead of cancelling the pair.
	const wasFullscreen = Boolean(document.fullscreenElement);
	preservePresentationOnFullscreenExit = wasFullscreen;
	// Match ccweb's current-screen popup placement, including negative monitor origins.
	const currentScreen = window.screen;
	const popupFeatures = ["popup=yes"];
	for (const [name, value, fallback] of [
		["left", currentScreen?.availLeft, 0],
		["top", currentScreen?.availTop, 0],
		["width", currentScreen?.availWidth, 1440],
		["height", currentScreen?.availHeight, 900],
	]) {
		const valid = typeof value === "number" && Number.isFinite(value) &&
			(name === "left" || name === "top" || value > 0);
		popupFeatures.push(`${name}=${Math.round(valid ? value : fallback)}`);
	}
	const popup = window.open(
		"about:blank",
		"_blank",
		popupFeatures.join(","),
	);
	if (!popup) {
		preservePresentationOnFullscreenExit = false;
		report(
			"Unable to open presenter view. Please allow pop-ups and try again.",
			true,
		);
		return;
	}
	tracker.click("enter_presenter_view");
	const restoreFullscreen = wasFullscreen
		? (async () => {
			if (document.fullscreenElement)
				await document.exitFullscreen().catch(() => {});
			if (presentationPhase === "playing") await enterBrowserFullscreen();
		})()
		: Promise.resolve();
	// Enter immediately; fullscreen activation cannot be deferred until after saving.
	const playback =
		presentationPhase === "idle" ? enterPresentation(null) : presentationTask;
	presentationPending = true;
	presentMenu.hidden = true;
	presentToggle.setAttribute("aria-expanded", "false");
	updateHistory();
	try {
		await playback;
		if (presentationPhase !== "playing")
			throw new Error("The slideshow could not start.");
		const result = await api("presentation", { revision, activeSlideId, locale: getLocale() });
		if (presentationPhase !== "playing" || popup.closed)
			throw new Error("Presentation cancelled.");
		const url = new URL(result.url);
		url.searchParams.set("role", "speaker");
		// Native Codex popups do not receive the editor's injected annotation API.
		if (document.documentElement.hasAttribute("data-codex-browser"))
			url.searchParams.set("host", "codex");
		const channel = new BroadcastChannel(
			`capcut-presentation:${url.searchParams.get("session")}:${url.hash.slice(1)}`,
		);
		const session = {
			popup,
			channel,
			sequence: 0,
			commands: Promise.resolve(),
			seen: new Set(),
		};
		speakerSession = session;
		channel.onmessage = ({ data }) => {
			if (speakerSession !== session || data?.from !== "speaker") return;
			if (data.kind === "state-request") {
				clearTimeout(session.timeout);
				report("");
				publishSpeakerState();
			} else if (data.kind === "closed") void exitPresentation();
			else if (data.kind === "command" && !session.seen.has(data.id)) {
				session.seen.add(data.id);
				if (session.seen.size > 100)
					session.seen.delete(session.seen.values().next().value);
				session.commands = session.commands
					.then(async () => {
						if (speakerSession !== session || presentationPhase !== "playing")
							return;
						presenterNavigation = {
							type: ["next", "previous", "select"].includes(data.action)
								? (data.data?.type ?? "click_cursor")
								: undefined,
						};
						try {
							if (["next", "previous", "restart"].includes(data.action))
								await navigatePresentation(
									data.action,
									presenterNavigation.type,
								);
							else if (data.action === "select") {
								await bridge.request(PPT_REQUESTS.SET_END_SCREEN, {
									isEndScreen: false,
								});
								await bridge.request(PPT_REQUESTS.SELECT_SLIDE, {
									slideId: data.data.slideId,
								});
							} else if (data.action === "end")
								await bridge.request(PPT_REQUESTS.SET_END_SCREEN, {
									isEndScreen: data.data.isEndScreen,
								});
							publishSpeakerState();
						} finally {
							presenterNavigation = undefined;
						}
					})
					.catch((error) =>
						report(
							`Could not synchronize presenter view: ${error.message}`,
							true,
						),
					);
			}
		};
		session.timeout = setTimeout(() => {
			void exitPresentation().then(() =>
				report(
					"Presenter view did not connect. Check whether the browser opened the new window.",
					true,
				),
			);
		}, 10000);
		session.heartbeat = setInterval(() => {
			if (popup.closed) void exitPresentation();
			else publishSpeakerState();
		}, 1000);
		popup.location.replace(url.href);
	} catch (error) {
		popup?.close();
		closeSpeakerSession();
		void exitPresentation();
		report(`Could not open presentation: ${error.message}`, true);
	} finally {
		await restoreFullscreen;
		preservePresentationOnFullscreenExit = false;
		presentationPending = false;
		updateHistory();
	}
}
/** Restore preview once, including interrupted entry, file reloads and Codex ownership changes. */
function exitPresentation() {
	if (presentationPhase === "idle") return Promise.resolve();
	if (presentationExit) return presentationExit;
	presentationPhase = "exiting";
	closeSpeakerSession();
	clearInterval(presentationClock);
	clearTimeout(presentationTimeout);
	updatePresentation();
	presentationExit = (async () => {
		try {
			await presentationTask;
			await bridge.request(PPT_REQUESTS.SET_VIEW_MODE, { mode: "preview" });
			if (presentationResumeEditing && !locked && !conflict)
				await bridge.request(EDITOR_REQUESTS.ENABLE);
		} catch (error) {
			report(`Could not restore the editor: ${error.message}`, true);
		} finally {
			await presentationExpand;
			if (ownsBrowserFullscreen && document.fullscreenElement)
				await document.exitFullscreen().catch(() => {});
			ownsBrowserFullscreen = false;
			presentationPhase = "idle";
			tracker.show("edit");
			presentationExit = undefined;
			delete document.body.dataset.presentation;
			delete document.body.dataset.presentationControls;
			for (const zone of document.querySelectorAll(
				".presentation-top, .presentation-bottom",
			))
				zone.hidden = true;
			if (!locked) block("");
			updateHistory();
			present.focus({ preventScroll: true });
		}
	})();
	return presentationExit;
}
/** Run Host toolbar page turns and restart actions, then refocus the SDK stage. */
async function navigatePresentation(direction, type = "click_cursor") {
	if (presentationPhase !== "playing" || !presentationReady) return;
	try {
		if (direction === "restart") {
			if (!presenterNavigation) tracker.click("start_from_scratch");
			const manifest = await bridge.request(
				RUNTIME_REQUESTS.GET_RENDER_MANIFEST,
			);
			const firstSlide = manifest.units.reduce(
				(first, unit) => (!first || unit.index < first.index ? unit : first),
				undefined,
			);
			if (!firstSlide) throw new Error("No presentation slides are available.");
			await bridge.request(PPT_REQUESTS.SET_END_SCREEN, { isEndScreen: false });
			await bridge.request(PPT_REQUESTS.SELECT_SLIDE, {
				slideId: firstSlide.id,
			});
			await bridge.request(PPT_REQUESTS.REPLAY_ANIMATIONS);
		} else
			await bridge.request(PPT_REQUESTS.NAVIGATE_SLIDE, {
				direction,
				type,
			});
		frame.focus({ preventScroll: true });
	} catch (error) {
		report(`Could not control presentation: ${error.message}`, true);
		void exitPresentation();
	}
}

/** Match HtmlArtifactLocalRenderService's cover selection and PNG rendering options. */
async function renderExportCover(signal) {
	const manifest = await bridge.request(RUNTIME_REQUESTS.GET_RENDER_MANIFEST, undefined, { signal });
	const cover = manifest.units.reduce((first, unit) => !first || unit.index < first.index ? unit : first, undefined);
	if (!cover || manifest.artifactFormat !== "ppt") throw new Error("No presentation cover is available.");
	const result = await bridge.request(RUNTIME_REQUESTS.RENDER_UNIT, {
		animation: "settled", expectedRevision: manifest.revision,
		output: { backgroundColor: "#fff", format: "png", maxPixels: 16000000, maxWidth: 2048, pixelRatio: 2 },
		scope: cover.defaultScope, unitId: cover.id,
	}, { signal, timeout: 10000 });
	return { result, count: manifest.units.length };
}

/** Display persistence errors without discarding the user's in-memory edits. */
function report(message, error = false) {
	status.textContent = error ? message : "";
	status.hidden = !error;
	status.dataset.error = String(error);
}
/** Call the Host-only file adapter using the current session capability. */
async function api(path, data) {
	const response = await fetch(`/api/${path}`, {
		method: data === undefined ? "GET" : "POST",
		headers: {
			Authorization: `Bearer ${token}`,
			...(data === undefined ? {} : { "Content-Type": "application/json" }),
		},
		body: data === undefined ? undefined : JSON.stringify({ ...data, editorId }),
	});
	const result = await response.json();
	if (!response.ok) throw new Error(result.error);
	return result;
}
/** Pause interaction while preserving the SDK's current document and selection. */
function block(message) {
	blocking.textContent = message;
	blocking.hidden = !message;
	updateHistory();
}
/** Keep toolbar availability in sync with SDK history and exclusive editing sessions. */
function updateHistory(state = historyState) {
	historyState = state;
	const unavailable =
		!ready ||
		locked ||
		conflict ||
		historyPending ||
		hydrating ||
		presentationPhase !== "idle" || Boolean(exportFlushing);
	present.disabled = presentToggle.disabled =
		unavailable || presentationPending;
	exportPanel?.setAvailable(!unavailable);
	undo.disabled = unavailable || !state.canUndo;
	redo.disabled = unavailable || !state.canRedo;
}
/** Apply SDK document history serially, then persist the restored canonical HTML. */
async function changeHistory(request) {
	if (
		!ready ||
		locked ||
		conflict ||
		historyPending ||
		presentationPhase !== "idle"
	)
		return;
	historyPending = true;
	updateHistory();
	clearTimeout(saveTimer);
	try {
		await saveQueue;
		if (locked || conflict) return;
		const state = await bridge.request(request);
		updateHistory(state);
		clearTimeout(saveTimer);
		await save();
	} catch (error) {
		report(`Could not restore edit history: ${error.message}`, true);
	} finally {
		historyPending = false;
		updateHistory();
	}
}
/** Serialize complete canonical snapshots so older autosaves cannot overwrite newer ones. */
function save() {
	const result = saveQueue.then(async () => {
		if (!ready || locked || conflict) return;
		report(t("Saving…"));
		const id = changeId;
		const { html } = await bridge.request(PPT_REQUESTS.GET_DOCUMENT_HTML);
		const saved = await api("save", {
			html: html,
			revision,
		});
		revision = saved.revision;
		if (changeId === id) dirty = false;
		report(dirty ? "Unsaved changes" : t("Saved locally"));
		return html;
	});
	saveQueue = result.catch((error) => {
		if (error.message.includes("VERSION_CONFLICT")) {
			conflict = true;
			reload.hidden = false;
			updateHistory();
		}
		report(`Could not save: ${error.message}`, true);
	});
	return saveQueue;
}
/** Read the latest disk HTML and hydrate without introducing a second document model. */
async function hydrate() {
	await exitPresentation();
	const document = await api("document");
	const resumeEditing = editing;
	hydrating = true;
	try {
		await bridge.request(PPT_REQUESTS.HYDRATE_DOCUMENT, {
			html: document.html,
			mode: "preview",
			preserveActiveSlide: true,
			replayAnimations: false,
		});
		if (resumeEditing) await bridge.request(EDITOR_REQUESTS.ENABLE);
		revision = document.revision;
		dirty = false;
		conflict = false;
		updateHistory();
		reload.hidden = true;
		report("Loaded the latest file");
	} finally {
		hydrating = false;
	}
}
/** Flush manual edits before acknowledging the exclusive Codex editing session. */
async function prepare(id) {
	preparing = id;
	locked = true;
	await exitPresentation();
	clearTimeout(saveTimer);
	block("Codex is editing. The presentation will refresh when ready.");
	try {
		await saveQueue;
		const { html } = await bridge.request(PPT_REQUESTS.GET_DOCUMENT_HTML);
		await api("prepared", {
			prepareId: id,
			html: html,
			revision,
		});
		dirty = false;
	} catch (error) {
		await api("prepare-failed", { prepareId: id }).catch(() => {});
		locked = false;
		preparing = undefined;
		conflict = true;
		reload.hidden = false;
		block("");
		throw error;
	}
}

/** Flush canonical HTML for an export without hydrating or resetting manual undo history. */
async function flushExport(id) {
	exportFlushing = id;
	clearTimeout(saveTimer);
	block("Preparing export…");
	try {
		await saveQueue;
		if (conflict || locked || !ready) throw new Error("Resolve the current save conflict before exporting.");
		await bridge.request(EDITOR_REQUESTS.CANCEL_IMAGE_REPLACEMENT);
		const { html } = await bridge.request(PPT_REQUESTS.GET_DOCUMENT_HTML);
		const saved = await api("export-ready", { id, html, revision });
		revision = saved.revision;
		dirty = false;
	} catch (error) {
		await api("export-failed", { id, error: error.message }).catch(() => {});
		report(`Could not export: ${error.message}`, true);
	} finally {
		exportFlushing = undefined;
		block("");
	}
}

/** Poll file versions and lease state; notifications refresh UI without invoking a model. */
async function poll() {
	if (disposed) return;
	try {
		await api("heartbeat", { id: editorId });
		const state = await api("state");
		const ownsFlush = !state.flushEditorId || state.flushEditorId === editorId;
		if (state.exportRequestId && ownsFlush && !exportFlushing) {
			await flushExport(state.exportRequestId);
		} else if (state.prepareId && ownsFlush && state.prepareId !== preparing) {
			await prepare(state.prepareId);
		} else if (!state.prepareId && !state.locked && locked) {
			await hydrate();
			locked = false;
			preparing = undefined;
			block("");
		} else if (!locked && state.revision !== revision) {
			await saveQueue;
			if (state.revision !== revision) {
				if (dirty || conflict || editing) {
					conflict = true;
					await exitPresentation();
					reload.hidden = false;
					updateHistory();
					report(
						"The file changed outside the editor. Your edits are preserved. Resolve the conflict before saving.",
						true,
					);
				} else await hydrate();
			}
		}
	} catch (error) {
		report(error.message, true);
	} finally {
		if (!disposed) pollTimer = setTimeout(poll, 700);
	}
}
/** Convert transferred image bytes to the service's bounded JSON upload payload. */
function base64(buffer) {
	let result = "";
	const bytes = new Uint8Array(buffer);
	for (let i = 0; i < bytes.length; i += 8192)
		result += String.fromCharCode(...bytes.subarray(i, i + 8192));
	return btoa(result);
}
/** Map the SDK selection into a visible top-level DOM target for the browser annotation API. */
async function requestElementAnnotation(target) {
	const annotation = document.oai?.annotation;
	if (typeof annotation?.request !== 'function') {
		report('Open this editor in the Codex browser to use annotations.', true);
		return { accepted: false };
	}
	try {
		const context = await api('annotation-context', {
			code_path: target.code_path,
			surface_id: target.surface_id,
			page_index: slideIndex + 1,
			page_code_path: activeSlideCodePath,
		});
		const bounds = frame.getBoundingClientRect();
		const scaleX = bounds.width / target.viewport.width;
		const scaleY = bounds.height / target.viewport.height;
		const left = Math.max(0, bounds.left, bounds.left + target.rect.left * scaleX);
		const top = Math.max(0, bounds.top, bounds.top + target.rect.top * scaleY);
		const right = Math.min(innerWidth, bounds.right, bounds.left + target.rect.right * scaleX);
		const bottom = Math.min(innerHeight, bounds.bottom, bounds.top + target.rect.bottom * scaleY);
		if (right <= left || bottom <= top)
			throw new Error('The selected element is outside the editor viewport.');
		window.document.querySelector('[data-annotation-target]')?.remove();
		const anchor = window.document.createElement('div');
		// Native annotations carry the target selector into chat, preserving context without visible metadata.
		anchor.id = `annotation-target-${context.reference}`;
		anchor.dataset.annotationTarget = '';
		anchor.className = 'annotation-target';
		anchor.setAttribute('oai-annotatable', target.label);
		anchor.setAttribute('aria-label', `Page ${slideIndex + 1} · ${target.code_path}`);
		Object.assign(anchor.style, {
			left: `${left}px`,
			top: `${top}px`,
			width: `${right - left}px`,
			height: `${bottom - top}px`,
		});
		window.document.body.append(anchor);
		const result = annotation.request(anchor);
		if (!result.accepted) {
			anchor.remove();
			throw new Error('Close any open annotation and retry when Codex is idle.');
		}
		report('');
		return { accepted: true };
	} catch (error) {
		report(`Could not annotate: ${error.message}`, true);
		return { accepted: false };
	}
}

/** Initialize the isolated iframe and the exact-origin Artifact Bridge. */
async function start() {
	await initializeI18n();
	translateDocument();
	exportPanel = setupExport(api, renderExportCover, tracker);
	const document = await api("document");
	revision = document.revision;
	const title = document.fileName.replace(/\.html?$/i, "");
	window.document.querySelector("#filename").textContent = title;
	window.document.title = `${title} · CapCut`;
	await api("heartbeat", { id: editorId });
	const origin = new URL(document.artifactUrl).origin;
	bridge = createIframeBridge(frame, {
		allowedOrigins: origin,
		targetOrigin: origin,
	});
	syncTranslations = createTranslationSync(bridge);
	frame.src = document.artifactUrl;
	bridge.handle(EDITOR_HOST_REQUESTS.REQUEST_ANNOTATION, requestElementAnnotation);
	bridge.handle(EDITOR_RUNTIME_REQUESTS.GET_FONT_CATALOG, () => ({
		...document.fontCatalog,
		noResultsLabel: t("No fonts found"),
	}));
	bridge.handle(EDITOR_RUNTIME_REQUESTS.RESOLVE_FONT_FACES, ({ fontIds }) => ({
		fonts: document.fontFaces.filter((font) => fontIds.includes(font.fontId)),
		missingFontIds: fontIds.filter(
			(id) => !document.fontFaces.some((font) => font.fontId === id),
		),
	}));
	bridge.handle(EDITOR_HOST_REQUESTS.LIST_IMAGE_REPLACEMENT_SOURCES, () => ({
		sources: ["device"],
	}));
	bridge.handle(EDITOR_HOST_REQUESTS.LIST_CANVAS_IMAGES, () => ({
		images: [],
	}));
	bridge.handle(
		EDITOR_HOST_REQUESTS.SELECT_IMAGE_REPLACEMENT,
		async ({ source, file }) => {
			if (source !== "device" || !file)
				return { replacement: null, status: "cancelled" };
			if (file.buffer.byteLength > 10 * 1024 * 1024)
				throw new Error("Choose a local image smaller than 10 MiB");
			return {
				replacement: {
					kind: "url",
					...(await api("image", {
						name: file.name,
						base64: base64(file.buffer),
					})),
				},
			};
		},
	);
	bridge.on(EDITOR_EVENTS.HISTORY_STATE_CHANGED, (state) => {
		editing = state.enabled;
		updateHistory(state);
	});
	bridge.on(EDITOR_EVENTS.TOOL_ACTION, (payload) => tracker.tool(payload));
	bridge.on(PPT_EVENTS.SIDEBAR_COLLAPSED_CHANGED, (payload) =>
		tracker.click(payload.collapsed ? "close" : "expand"),
	);
	bridge.on(PPT_EVENTS.EDIT_SELECTION_REQUESTED, async (payload) => {
		if (locked || conflict || presentationPhase !== "idle") return;
		await bridge.request(PPT_REQUESTS.FINISH_ANIMATIONS);
		await bridge.request(EDITOR_REQUESTS.ENABLE_SELECTION, {
			surfaceId: payload.surfaceId,
			elementId: payload.elementId,
		});
		editing = true;
	});
	bridge.on(PPT_EVENTS.PRESENTATION_READY, (payload) => {
		void syncTranslations(payload.slideCount).catch((error) => report(error.message, true));
		if (payload.mode !== "fullscreen" || presentationPhase === "idle") return;
		if (!presentationReady) tracker.show("full_screen_preview");
		presentationReady = true;
		clearTimeout(presentationTimeout);
		slideIndex = payload.slideIndex ?? 0;
		slideCount = payload.slideCount;
		if (presentationPhase === "playing") {
			block("");
			frame.focus({ preventScroll: true });
		}
		updatePresentation();
	});
	bridge.on(PPT_EVENTS.ACTIVE_SLIDE_CHANGED, (payload) => {
		tracker.page(
			payload,
			slideIndex,
			presenterNavigation?.type,
			presenterNavigation ? "presenter_view" : undefined,
		);
		void syncTranslations(payload.slideCount).catch((error) =>
			report(error.message, true),
		);
		activeSlideId = payload.activeSlideId;
		activeSlideCodePath = payload.codePath;
		slideIndex = payload.slideIndex;
		slideCount = payload.slideCount ?? slideCount;
		updatePresentation();
	});
	bridge.on(PPT_EVENTS.END_SCREEN_CHANGED, (payload) => {
		isEndScreen = payload.isEndScreen;
		updatePresentation();
	});
	bridge.on(PPT_EVENTS.EXIT_REQUESTED, () => void exitPresentation());
	bridge.on(RUNTIME_EVENTS.DOCUMENT_CHANGED, (payload) => {
		exportPanel.invalidatePreview();
		if (hydrating || locked) return;
		const functionName = {
			"slide-remove": "delete_page",
			"slide-reorder": "sort",
			"speaker-note": "edit_speech",
		}[payload.reason];
		if (functionName) tracker.click(functionName);
		dirty = true;
		changeId++;
		report("Unsaved changes");
		clearTimeout(saveTimer);
		saveTimer = setTimeout(save, 600);
	});
	bridge.on(RUNTIME_EVENTS.CONTENT_RENDERED, (payload) => {
		tracker.mounted();
		void syncTranslations(payload.slideCount).catch((error) =>
			report(error.message, true),
		);
		exportPanel.setPageCount(payload.slideCount);
		exportPanel.invalidatePreview();
		ready = true;
		if (!locked && presentationPhase === "idle") block("");
		report("Loaded · Autosave enabled");
	});
	await bridge.connect();
	await syncTranslations();
	ready = true;
	locked = document.locked;
	block(
		locked ? "Codex is editing. The presentation will refresh when ready." : "",
	);
	void poll();
}
present.addEventListener("click", () => void enterPresentation());
presentToggle.addEventListener("click", () => {
	presentMenu.hidden = !presentMenu.hidden;
	presentToggle.setAttribute("aria-expanded", String(!presentMenu.hidden));
});
document
	.querySelector("#present-speaker")
	.addEventListener("click", () => void openBrowserPresentation("presenter"));
document
	.querySelector("#presentation-speaker")
	.addEventListener("click", () => void openBrowserPresentation("presenter"));
document
	.querySelector("#present-fullscreen")
	.addEventListener("click", () => void enterPresentation("enter_fullscreen"));
document.addEventListener("pointerdown", (event) => {
	if (!event.target.closest(".present, #present-menu")) {
		presentMenu.hidden = true;
		presentToggle.setAttribute("aria-expanded", "false");
	}
});
document.querySelector("#presentation-exit").addEventListener("click", () => {
	tracker.click("exit_fullscreen");
	void exitPresentation();
});
playerPrevious.addEventListener(
	"click",
	() => void navigatePresentation("previous"),
);
playerNext.addEventListener("click", () => void navigatePresentation("next"));
playerRestart.addEventListener(
	"click",
	() => void navigatePresentation("restart"),
);
playerFullscreen.addEventListener("click", () => {
	tracker.click(
		document.fullscreenElement ? "exit_fullscreen" : "enter_fullscreen",
	);
	if (document.fullscreenElement)
		void document.exitFullscreen().catch(() => {});
	else void enterBrowserFullscreen();
	frame.focus({ preventScroll: true });
});
document.addEventListener("fullscreenchange", () => {
	updatePresentation();
	if (ownsBrowserFullscreen && !document.fullscreenElement && !preservePresentationOnFullscreenExit)
		void exitPresentation();
});
undo.addEventListener("click", () => void changeHistory(EDITOR_REQUESTS.UNDO));
redo.addEventListener("click", () => void changeHistory(EDITOR_REQUESTS.REDO));
window.addEventListener("keydown", (event) => {
	if (event.key === "Escape") {
		presentMenu.hidden = true;
		presentToggle.setAttribute("aria-expanded", "false");
		if (presentationPhase !== "idle") void exitPresentation();
	}
	if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
		event.preventDefault();
		if (event.shiftKey) void openBrowserPresentation("presenter");
		else void enterPresentation();
	}
	if (
		presentationPhase === "playing" &&
		!event.target.closest("button, input, textarea, [contenteditable]")
	) {
		if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(event.key)) {
			event.preventDefault();
			void navigatePresentation(
				"next",
				event.key === "ArrowRight" ? "key_right" : "key_down",
			);
		} else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) {
			event.preventDefault();
			void navigatePresentation(
				"previous",
				event.key === "ArrowLeft" ? "key_left" : "key_up",
			);
		}
	}
	if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
		event.preventDefault();
		void save();
	}
});
reload.addEventListener("click", () => {
	if (confirm("Reloading will discard unsaved edits. Continue?"))
		void hydrate().catch((error) => report(error.message, true));
});
window.addEventListener("beforeunload", (event) => {
	if (dirty || editing) {
		event.preventDefault();
		event.returnValue = "";
	}
});
window.addEventListener("pagehide", () => {
	void fetch("/api/editor-closed", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ id: editorId, dirty: dirty || Boolean(exportFlushing) }), keepalive: true }).catch(() => {});
	disposed = true;
	closeSpeakerSession();
	clearInterval(presentationClock);
	clearTimeout(presentationTimeout);
	clearTimeout(pollTimer);
	clearTimeout(saveTimer);
	bridge?.destroy();
});
void start().catch((error) => {
	block(`Could not load: ${error.message}`);
	report(error.message, true);
});
