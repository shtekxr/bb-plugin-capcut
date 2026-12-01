import { setupPresentationControls } from "./presentation-controls.js";
import { createPptTracker } from "./tracking.js";
import {
	createTranslationSync,
	initializeI18n,
	t,
	translateDocument,
} from "./i18n.js";
import { createIframeBridge } from "@design-sdk/bridge";
import { EDITOR_RUNTIME_REQUESTS } from "@design-sdk/protocol/editor";
import { PPT_EVENTS, PPT_REQUESTS } from "@design-sdk/protocol/ppt";
import { RUNTIME_REQUESTS } from "@design-sdk/protocol/runtime";

const params = new URLSearchParams(location.search);
const id = params.get("session");
const token = location.hash.slice(1);
const speaker = params.get("role") === "speaker";
const tracker = createPptTracker(
	(event_name, params) =>
		fetch(`/api/presentation/${id}/tracking`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ event_name, params }),
		}),
	speaker ? "presenter_view" : "full_screen_preview",
);
const frame = document.querySelector("#artifact");
setupPresentationControls(frame);
const launch = document.querySelector("#presentation-launch");
const message = document.querySelector("#presentation-message");
const fullscreen = document.querySelector("#presentation-fullscreen");
const speakerButton = document.querySelector("#presentation-speaker");
const channel = new BroadcastChannel(`capcut-presentation:${id}:${token}`);
let bridge,
	snapshot,
	ready = false,
	started = false,
	disposed = false;
let lastMainAt = Date.now(),
	mainSeen = false,
	remoteSequence = -1;
let commandQueue = Promise.resolve(),
	syncQueue = Promise.resolve();
let state = {
	activeSlideId: null,
	slideIndex: 0,
	slideCount: 0,
	isEndScreen: false,
	sequence: 0,
};
let desiredState;
let elapsed = 0,
	timerRunning = false,
	timerAt = 0;
const seen = new Set();

document.body.dataset.presentation = "true";
if (speaker) {
	document.body.dataset.speaker = "true";
	document
		.querySelector("#presentation-exit")
		.setAttribute("aria-label", "Exit presenter view");
}
for (const element of document.querySelectorAll(
	".presentation-top, .presentation-bottom",
))
	element.hidden = speaker && element.classList.contains("presentation-bottom");
document.querySelector("#blocking").hidden = true;
document.querySelector(".presentation-timer").hidden = !speaker;
document.querySelector("#presentation-restart").hidden = speaker;
speakerButton.hidden = true;

/** Show a recoverable message without hiding the running presentation. */
function report(text) {
	if (text && !launch.hidden) launch.textContent = text;
	message.textContent = text;
	message.hidden = !text;
}
/** Send only presentation state over an isolated same-origin channel. */
function publish(kind, data = {}) {
	channel.postMessage({
		kind,
		from: speaker ? "speaker" : "audience",
		...data,
	});
}
/** Keep the audience window authoritative for both page selection and the end screen. */
function publishState() {
	if (!speaker && started) publish("state", { state });
}
/** Reflect Runtime state in the audience toolbar. */
function updateControls() {
	document.querySelector("#presentation-counter").textContent =
		`${state.isEndScreen ? state.slideCount : state.slideIndex + 1} / ${state.slideCount}`;
	document.querySelector("#presentation-previous").disabled =
		!ready || (state.slideIndex === 0 && !state.isEndScreen);
	document.querySelector("#presentation-next").disabled = !ready;
	document.querySelector("#presentation-restart").disabled = !ready;
	fullscreen.querySelector("span").textContent = document.fullscreenElement
		? t("Exit fullscreen")
		: t("Enter fullscreen");
	fullscreen.setAttribute(
		"aria-label",
		fullscreen.querySelector("span").textContent,
	);
	fullscreen.disabled = !document.fullscreenEnabled;
	for (const svg of fullscreen.querySelectorAll("svg"))
		svg.toggleAttribute(
			"hidden",
			svg.hasAttribute("data-exit-icon") !==
				Boolean(document.fullscreenElement),
		);
}
/** Request browser fullscreen during the actual button gesture, before any asynchronous work. */
function requestFullscreen() {
	if (!document.fullscreenEnabled) {
		report(
			"Fullscreen is unavailable in this browser. The slideshow can continue in this window.",
		);
		return;
	}
	void document.documentElement
		.requestFullscreen()
		.then(() => report(""))
		.catch(() => report("Use Enter fullscreen in the slideshow window."));
}
/** Start automatically once the SDK snapshot is ready; the editor owns the launch gesture. */
function begin() {
	if (!ready) return;
	started = true;
	tracker.show();
	launch.hidden = true;
	if (speaker) {
		mainSeen = false;
		lastMainAt = Date.now();
		publish("state-request");
	}
	frame.focus({ preventScroll: true });
	publishState();
}
/** Close only the presentation pair; the editable canonical document is untouched. */
function exit() {
	if (!started) return;
	started = false;
	publish("closed");
	if (document.fullscreenElement)
		void document.exitFullscreen().catch(() => {});
	if (speaker) {
		window.close();
		report("Presenter view closed.");
	} else {
		launch.hidden = false;
		launch.textContent =
			"Presentation ended. Return to the editor to present again.";
	}
}
/** Serialize audience commands so rapid turns and remote selections cannot reorder. */
function run(action, data = {}) {
	commandQueue = commandQueue
		.then(async () => {
			if (!ready || !started) return;
			if (action === "restart") {
				const manifest = await bridge.request(RUNTIME_REQUESTS.GET_RENDER_MANIFEST);
				const firstSlide = manifest.units.reduce(
					(first, unit) => (!first || unit.index < first.index ? unit : first),
					undefined,
				);
				if (!firstSlide) throw new Error("No presentation slides are available.");
				await bridge.request(PPT_REQUESTS.SET_END_SCREEN, {
					isEndScreen: false,
				});
				await bridge.request(PPT_REQUESTS.SELECT_SLIDE, {
					slideId: firstSlide.id,
				});
				await bridge.request(PPT_REQUESTS.REPLAY_ANIMATIONS);
			} else if (action === "select") {
				await bridge.request(PPT_REQUESTS.SET_END_SCREEN, {
					isEndScreen: false,
				});
				await bridge.request(PPT_REQUESTS.SELECT_SLIDE, {
					slideId: data.slideId,
				});
			} else if (action === "end") {
				await bridge.request(PPT_REQUESTS.SET_END_SCREEN, {
					isEndScreen: data.isEndScreen,
				});
			} else if (action === "next" || action === "previous") {
				await bridge.request(PPT_REQUESTS.NAVIGATE_SLIDE, {
					direction: action,
					type: data.type ?? "click_cursor",
				});
			}
			publishState();
		})
		.catch((error) => report(`Could not change slide: ${error.message}`));
	return commandQueue;
}
/** Route presenter gestures to the audience rather than evolving a second playback cursor. */
function command(action, data = {}) {
	if (action === "restart") tracker.click("start_from_scratch");
	if (speaker) publish("command", { id: crypto.randomUUID(), action, data });
	else void run(action, data);
}
/** Apply the newest audience state to the original SDK speaker view without feedback loops. */
function sync(remote) {
	if (!ready || remote.sequence <= remoteSequence) return;
	remoteSequence = remote.sequence;
	desiredState = remote;
	syncQueue = syncQueue
		.then(async () => {
			if (!ready || disposed) return;
			if (remote.activeSlideId && remote.activeSlideId !== state.activeSlideId)
				await bridge.request(PPT_REQUESTS.SELECT_SLIDE, {
					slideId: remote.activeSlideId,
				});
			if (remote.isEndScreen !== state.isEndScreen)
				await bridge.request(PPT_REQUESTS.SET_END_SCREEN, {
					isEndScreen: remote.isEndScreen,
				});
			state = { ...remote };
			updateControls();
		})
		.catch((error) =>
			report(`Could not synchronize presenter view: ${error.message}`),
		);
}
channel.onmessage = ({ data }) => {
	if (!data || data.from === (speaker ? "speaker" : "audience")) return;
	if (speaker && data.from === "audience") {
		lastMainAt = Date.now();
		mainSeen = true;
		if (data.kind === "state") {
			report("");
			sync(data.state);
		}
		if (data.kind === "closed") {
			started = false;
			window.close();
			report("The slideshow has ended.");
		}
	} else if (data.kind === "state-request") {
		report("");
		publishState();
	} else if (data.kind === "command" && !seen.has(data.id)) {
		seen.add(data.id);
		if (seen.size > 100) seen.delete(seen.values().next().value);
		void run(data.action, data.data);
	}
};

/** Load one immutable local snapshot and reuse the existing SDK fullscreen/speaker renderers. */
async function init() {
	const response = await fetch(`/api/presentation/${id}`, {
		headers: { Authorization: `Bearer ${token}` },
	});
	snapshot = await response.json();
	if (!response.ok) throw new Error(snapshot.error);
	await initializeI18n(snapshot.locale);
	translateDocument();
	document.title = `${snapshot.fileName.replace(/\.html?$/i, "")} · ${speaker ? t("Presenter view") : "Slideshow"}`;
	const origin = new URL(snapshot.artifactUrl).origin;
	bridge = createIframeBridge(frame, {
		allowedOrigins: origin,
		targetOrigin: origin,
	});
	bridge.handle(EDITOR_RUNTIME_REQUESTS.RESOLVE_FONT_FACES, ({ fontIds }) => ({
		fonts: snapshot.fontFaces.filter((font) => fontIds.includes(font.fontId)),
		missingFontIds: fontIds.filter(
			(id) => !snapshot.fontFaces.some((font) => font.fontId === id),
		),
	}));
	const syncTranslations = createTranslationSync(bridge);
	bridge.on(PPT_EVENTS.PRESENTATION_READY, (payload) => {
		void syncTranslations(payload.slideCount).catch((error) => report(error.message));
		state = { ...state, ...payload, sequence: state.sequence + 1 };
		updateControls();
		publishState();
	});
	bridge.on(PPT_EVENTS.ACTIVE_SLIDE_CHANGED, (payload) => {
		if (!speaker) tracker.page(payload, state.slideIndex);
		void syncTranslations(payload.slideCount).catch((error) =>
			report(error.message),
		);
		state = { ...state, ...payload, sequence: state.sequence + 1 };
		if (speaker && payload.type)
			command("select", { slideId: payload.activeSlideId, type: payload.type });
		updateControls();
		publishState();
	});
	bridge.on(PPT_EVENTS.END_SCREEN_CHANGED, (payload) => {
		state.isEndScreen = payload.isEndScreen;
		state.sequence++;
		if (speaker && payload.isEndScreen !== desiredState?.isEndScreen)
			command("end", { isEndScreen: payload.isEndScreen });
		updateControls();
		publishState();
	});
	bridge.on(PPT_EVENTS.EXIT_REQUESTED, exit);
	frame.src = `${snapshot.artifactUrl}#cc-ppt-boot=${speaker ? "speaker" : "fullscreen"}`;
	await bridge.connect();
	await syncTranslations();
	await bridge.request(PPT_REQUESTS.SET_READ_ONLY, { readOnly: true });
	await bridge.request(PPT_REQUESTS.SET_VIEW_MODE, {
		mode: speaker ? "speaker" : "fullscreen",
	});
	if (snapshot.activeSlideId)
		await bridge.request(PPT_REQUESTS.SELECT_SLIDE, {
			slideId: snapshot.activeSlideId,
		});
	ready = true;
	updateControls();
	begin();
}
document.querySelector("#presentation-exit").addEventListener("click", () => {
	tracker.click("exit_fullscreen");
	exit();
});
document
	.querySelector("#presentation-restart")
	.addEventListener("click", () => command("restart"));
document
	.querySelector("#presentation-previous")
	.addEventListener("click", () => command("previous"));
document
	.querySelector("#presentation-next")
	.addEventListener("click", () => command("next"));
fullscreen.addEventListener("click", () => {
	tracker.click(
		document.fullscreenElement ? "exit_fullscreen" : "enter_fullscreen",
	);
	if (document.fullscreenElement) void document.exitFullscreen();
	else requestFullscreen();
});
let wasFullscreen = false;
document.addEventListener("fullscreenchange", () => {
	const inside = Boolean(document.fullscreenElement);
	if (wasFullscreen && !inside && !speaker) exit();
	wasFullscreen = inside;
	updateControls();
});

window.addEventListener("keydown", (event) => {
	if (event.key === "Escape") exit();
	if (!speaker && started && !event.target.closest("button")) {
		if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(event.key)) {
			event.preventDefault();
			command("next", {
				type: event.key === "ArrowRight" ? "key_right" : "key_down",
			});
		}
		if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) {
			event.preventDefault();
			command("previous", {
				type: event.key === "ArrowLeft" ? "key_left" : "key_up",
			});
		}
	}
});
document
	.querySelector("#presentation-timer-toggle")
	.addEventListener("click", (event) => {
		if (timerRunning) elapsed += Date.now() - timerAt;
		else timerAt = Date.now();
		timerRunning = !timerRunning;
		tracker.click("timer", { timer_type: timerRunning ? "start" : "pause" });
		const button = event.currentTarget;
		button.setAttribute(
			"aria-label",
			timerRunning ? "Pause timer" : "Start timer",
		);
		for (const svg of button.querySelectorAll("svg"))
			svg.toggleAttribute(
				"hidden",
				svg.hasAttribute("data-pause-icon") !== timerRunning,
			);
	});
document
	.querySelector("#presentation-timer-reset")
	.addEventListener("click", () => {
		elapsed = 0;
		tracker.click("timer", { timer_type: "reset" });
		timerAt = Date.now();
	});
const clock = setInterval(() => {
	document.querySelector("#presentation-clock").textContent =
		new Date().toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
			hour12: false,
		});
	const seconds = Math.floor(
		(elapsed + (timerRunning ? Date.now() - timerAt : 0)) / 1000,
	);
	document.querySelector("#presentation-elapsed").textContent =
		`${seconds >= 3600 ? String(Math.floor(seconds / 3600)).padStart(2, "0") + ":" : ""}${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
	if (speaker && started && Date.now() - lastMainAt > 6000)
		report(
			mainSeen
				? "The slideshow window is disconnected."
				: "Waiting for the slideshow window…",
		);
	publishState();
}, 1000);
const keepalive = setInterval(() => {
	void fetch(`/api/presentation/${id}`, {
		headers: { Authorization: `Bearer ${token}` },
	})
		.then((response) => {
			if (!response.ok)
				throw new Error("Presentation expired. Reopen it from the editor.");
		})
		.catch((error) => report(error.message));
}, 30000);
window.addEventListener("pagehide", () => {
	disposed = true;
	publish("closed");
	clearInterval(clock);
	clearInterval(keepalive);
	channel.close();
	bridge?.destroy();
});
void init().catch((error) => {
	launch.textContent = error.message;
});
