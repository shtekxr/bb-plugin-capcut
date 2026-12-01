/** Keep controls visible across native browser chrome; hide after returning to the slide. */
export function setupPresentationControls(frame) {
	let timer;
	let hovering = false;
	/** Identify Codex through its page API or the editor marker forwarded to native popups. */
	function updateBrowserHost() {
		const params = new URLSearchParams(location.search);
		document.documentElement.toggleAttribute(
			"data-codex-browser",
			typeof document.oai?.annotation?.request === "function" ||
				(params.get("role") === "speaker" && params.get("host") === "codex"),
		);
	}
	updateBrowserHost();
	document.addEventListener("fullscreenchange", updateBrowserHost);
	/** Show both control zones and optionally expire the initial presentation hint. */
	function show(duration) {
		updateBrowserHost();
		clearTimeout(timer);
		document.body.dataset.presentationControls = "true";
		if (duration && !hovering)
			timer = setTimeout(() => {
				delete document.body.dataset.presentationControls;
			}, duration);
	}
	/** Returning to the slide ends a native-chrome visit, including across the iframe boundary. */
	function hideAfterReturn() {
		if (!document.body.hasAttribute("data-presentation")) return;
		hovering = false;
		clearTimeout(timer);
		timer = setTimeout(() => {
			delete document.body.dataset.presentationControls;
		}, 350);
	}
	for (const zone of document.querySelectorAll(
		".presentation-top, .presentation-bottom",
	)) {
		zone.addEventListener("mouseenter", () => {
			hovering = true;
			show();
		});
	}
	// Browser chrome may intercept hover; only returning to our iframe schedules hiding.
	frame.addEventListener("mouseenter", hideAfterReturn);
	window.addEventListener("pagehide", () => clearTimeout(timer));
	return show;
}
