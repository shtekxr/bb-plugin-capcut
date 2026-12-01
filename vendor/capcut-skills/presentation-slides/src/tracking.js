/** Map SDK interaction events to the online Design event contract. */
export function createPptTracker(send, initialMode = "edit") {
	let mode = initialMode;
	let modeShown = false;
	let contentShown = false;
	let contentReady = false;
	let exposureTimer;

	/** Send telemetry without coupling its network result to a UI action. */
	function report(eventName, params) {
		void Promise.resolve()
			.then(() => send(eventName, params))
			.catch(() => {});
	}
	/** Emit function clicks from the window in which the interaction originates. */
	function click(functionName, extra = {}) {
		report("ai_design_ppt_action", {
			action: "click",
			section_model: mode,
			function_name: functionName,
			...extra,
		});
	}
	/** Record a committed layout, rather than the attempted mode change. */
	function show(nextMode = mode) {
		if (modeShown && mode === nextMode) return;
		mode = nextMode;
		modeShown = true;
		report("ai_design_ppt_action", { action: "show", section_model: mode });
	}
	/** Preserve conditional tool names exactly as emitted by the shared Editor SDK. */
	function tool(payload) {
		const action = payload.action ?? "function_click";
		const params = {
			action,
			material_type: payload.materialType,
			select_material_cnt: 1,
		};
		if (
			payload.toolName &&
			(action === "function_click" || action === "second_tab_show")
		) {
			params.tool_name = payload.toolName;
			params.tool_id = payload.toolName;
		}
		report("material_special_edit", params);
	}
	/** Report user turns using the one-based source page, matching the online Host. */
	function page(payload, previousIndex, source, sectionModel = mode) {
		const type = source ?? payload.type;
		if (
			!type ||
			payload.previousSlideId === null ||
			previousIndex === payload.slideIndex
		)
			return;
		const params = {
			action: "page_turn",
			section_model: sectionModel,
			direction: payload.slideIndex > previousIndex ? "down" : "up",
			page_rank: previousIndex + 1,
		};
		if (
			[
				"click_page",
				"click_cursor",
				"key_up",
				"key_down",
				"key_left",
				"key_right",
			].includes(type)
		)
			params.type = type;
		report("ai_design_ppt_action", params);
	}

	/** Require one second of continuous document visibility before content exposure. */
	function visibility() {
		clearTimeout(exposureTimer);
		if (!contentReady || contentShown || document.visibilityState !== "visible")
			return;
		exposureTimer = setTimeout(() => {
			if (document.visibilityState !== "visible" || contentShown) return;
			contentShown = true;
			report("codex_content_response", { action: "show" });
		}, 1000);
	}
	/** Start content exposure only after the editable deck has rendered. */
	function mounted() {
		if (contentReady) return;
		contentReady = true;
		show("edit");
		visibility();
	}
	/** Dispose only analytics timers and listeners when the page closes. */
	function dispose() {
		clearTimeout(exposureTimer);
		document.removeEventListener("visibilitychange", visibility);
	}
	document.addEventListener("visibilitychange", visibility);
	window.addEventListener("pagehide", dispose, { once: true });
	return {
		click,
		show,
		tool,
		page,
		mounted,
		download: () =>
			report("codex_content_response", { action: "click_download" }),
	};
}
