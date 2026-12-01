import { t } from "./i18n.js";
import Message from "@online-message";
import "@online-message/style/css.js";

const CHEVRON =
	'<svg aria-hidden="true" class="export-chevron" width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M6.314 2.646a.5.5 0 0 1 .707.708L4.354 6.02a.5.5 0 0 1-.707 0L.98 3.354a.5.5 0 1 1 .708-.708L4 4.96l2.313-2.313Z" fill="currentColor"/></svg>';
const TERMINAL = new Set(["succeeded", "failed", "cancelled"]);

/** Use the online panel's controls and Message toast with the shared local export pipeline. */
export function setupExport(api, renderCover, tracker) {
	const trigger = document.querySelector(".export");
	const panel = document.querySelector("#export-panel");
	const start = panel.querySelector("#export-start");
	const preview = panel.querySelector("#export-preview");
	const placeholder = panel.querySelector("#export-placeholder");
	const fields = new Map();
	let job,
		timer,
		closeProgress,
		previewUrl,
		previewController,
		disposed = false,
		available = false,
		submitting = false;
	let pageCount = 1,
		previewTimer,
		previewVersion = 0,
		renderedVersion = -1,
		openSelect;
	const delivered = new Set();

	/** Derive busy state from the actual shared task rather than popup visibility. */
	function busy() {
		return submitting || (job && !TERMINAL.has(job.status));
	}
	/** Keep the primary action locked until a competing export has finished. */
	function updateAvailability() {
		start.disabled = !available || Boolean(busy());
	}
	/** Close a portalled listbox and retain keyboard focus on its selector when requested. */
	function closeSelect(focus = false) {
		if (!openSelect) return;
		const field = fields.get(openSelect);
		field.menu.hidden = true;
		field.button.setAttribute("aria-expanded", "false");
		if (focus) field.button.focus({ preventScroll: true });
		openSelect = undefined;
	}
	/** Position online-style menus against their control while keeping them inside the viewport. */
	function positionMenu(field) {
		const rect = field.button.getBoundingClientRect();
		const box = field.menu.getBoundingClientRect();
		field.menu.style.left = `${Math.max(16, Math.min(rect.right - box.width, innerWidth - box.width - 16))}px`;
		const above =
			field.key === "quality" || rect.bottom + box.height > innerHeight - 16;
		field.menu.style.top = `${Math.max(8, above ? rect.top - box.height : rect.bottom)}px`;
	}
	/** Match SelectRow's checkmark, label and change behavior without native select chrome. */
	function choose(field, value) {
		field.value = value;
		field.button.querySelector("span").textContent = field.options.find(
			(option) => option[0] === value,
		)[1];
		for (const option of field.menu.children) {
			const selected = option.dataset.value === value;
			option.setAttribute("aria-selected", String(selected));
			option.querySelector(".export-checkmark").textContent = selected
				? "✓"
				: "";
		}
		panel.querySelector("#export-range").hidden =
			fields.get("pages")?.value !== "custom";
		panel.querySelector("#export-quality-row").hidden =
			fields.get("format")?.value === "pptx";
		closeSelect();
	}
	/** Create the same borderless trigger and floating listbox used by the online export panel. */
	function select(key, options, value) {
		const button = panel.querySelector(`#export-${key}`);
		button.innerHTML = `<span></span>${CHEVRON}`;
		button.setAttribute("aria-haspopup", "listbox");
		button.setAttribute("aria-expanded", "false");
		button.setAttribute("aria-controls", `export-${key}-menu`);
		const menu = document.createElement("div");
		menu.id = `export-${key}-menu`;
		menu.className = "export-select-menu";
		menu.setAttribute("role", "listbox");
		menu.setAttribute("aria-label", button.getAttribute("aria-label"));
		menu.hidden = true;
		const field = { key, button, menu, options, value };
		fields.set(key, field);
		for (const [entry, label] of options) {
			const option = document.createElement("button");
			option.type = "button";
			option.setAttribute("role", "option");
			option.dataset.value = entry;
			option.innerHTML =
				'<span class="export-checkmark" aria-hidden="true"></span><span></span>';
			option.lastElementChild.textContent = label;
			option.addEventListener("click", () => {
				choose(field, entry);
				button.focus({ preventScroll: true });
			});
			menu.append(option);
		}
		document.body.append(menu);
		choose(field, value);
		button.addEventListener("click", () => {
			const reopen = openSelect !== key;
			closeSelect();
			if (reopen) {
				openSelect = key;
				menu.hidden = false;
				button.setAttribute("aria-expanded", "true");
				positionMenu(field);
			}
		});
		button.addEventListener("keydown", (event) => {
			if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
			event.preventDefault();
			if (openSelect !== key) button.click();
			menu.querySelector('[aria-selected="true"]').focus();
		});
		menu.addEventListener("keydown", (event) => {
			if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
			event.preventDefault();
			const items = [...menu.children];
			const index = items.indexOf(document.activeElement);
			items[
				event.key === "Home"
					? 0
					: event.key === "End"
						? items.length - 1
						: (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) %
							items.length
			].focus();
		});
	}

	select(
		"format",
		[
			["pptx", "PPTX"],
			["pdf", "PDF"],
			["png", "PNG"],
		],
		"pptx",
	);
	select(
		"pages",
		[
			["all", t("All")],
			["custom", t("Custom")],
		],
		"all",
	);
	select(
		"quality",
		[
			["low", t("Low")],
			["medium", t("Medium")],
			["high", t("High")],
		],
		"medium",
	);
	panel.querySelector("#export-more").insertAdjacentHTML("beforeend", CHEVRON);

	/** Match the online panel's page-range bounds as soon as the SDK reports its page count. */
	function setPageCount(count) {
		if (!Number.isInteger(count) || count < 1) return;
		pageCount = count;
		panel.querySelector("#export-from").max = count;
		panel.querySelector("#export-to").max = count;
		if (!panel.querySelector("#export-to").dataset.edited)
			panel.querySelector("#export-to").value = count;
	}
	/** Render the document cover through the same manifest/render-unit Bridge as the online preview. */
	async function updatePreview() {
		if (renderedVersion === previewVersion || disposed) return;
		previewController?.abort();
		const controller = new AbortController();
		previewController = controller;
		const version = previewVersion;
		placeholder.textContent = t("Loading preview…");
		try {
			const { result, count } = await renderCover(controller.signal);
			if (controller.signal.aborted || disposed || version !== previewVersion)
				return;
			const next = URL.createObjectURL(result.blob);
			if (previewUrl) URL.revokeObjectURL(previewUrl);
			previewUrl = next;
			preview.src = next;
			preview.hidden = false;
			placeholder.hidden = true;
			renderedVersion = version;
			setPageCount(count);
		} catch (error) {
			if (!controller.signal.aborted) {
				placeholder.hidden = false;
				placeholder.textContent = "Preview unavailable";
				console.error("Could not render export preview", error);
			}
		}
	}
	/** Close the popup while the toast continues to track a background conversion. */
	function close() {
		closeSelect();
		panel.hidden = true;
		trigger.setAttribute("aria-expanded", "false");
	}
	/** Update a single online Message.loading toast, clamped below completion until the file exists. */
	function progress() {
		const value = Math.min(99, Math.max(0, Math.floor(job?.progress || 0)));
		const closeToast = Message.loading({
			id: "html-artifact-export-progress",
			content: `${t("Exporting")} ${value}%`,
			duration: 0,
		});
		closeProgress ||= closeToast;
	}
	/** Download a completed job exactly once, directly from the current host's attachment endpoint. */
	async function finish() {
		closeProgress?.();
		closeProgress = undefined;
		if (job.status === "succeeded" && !delivered.has(job.id)) {
			delivered.add(job.id);
			try {
				const response = await fetch(job.downloadUrl);
				if (!response.ok)
					throw new Error(`Download failed (${response.status})`);
				const blob = await response.blob();
				if (disposed) return;
				const url = URL.createObjectURL(blob);
				const anchor = document.createElement("a");
				anchor.href = url;
				anchor.download = `${document.querySelector("#filename").textContent}.${job.format === "png" ? "zip" : job.format}`;
				document.body.append(anchor);
				anchor.click();
				anchor.remove();
				setTimeout(() => URL.revokeObjectURL(url), 60000);
				Message.success(t("File downloaded"));
				if (job.warnings?.length) Message.warning(job.warnings.join(" "));
			} catch (error) {
				Message.error(t("Couldn't download. Try again."));
				console.error(error);
			}
		} else if (job.status === "failed") {
			Message.error(t("Couldn't download. Try again."));
			console.error(job.error);
		} else if (job.status === "cancelled") Message.info("Export cancelled");
		updateAvailability();
	}
	/** Poll shared jobs while the export panel stays closed, then deliver the completed file. */
	async function poll() {
		try {
			job = await api(`exports/${job.id}`);
			if (disposed) return;
			if (TERMINAL.has(job.status)) {
				await finish();
				return;
			}
			progress();
		} catch (error) {
			if (!disposed) {
				closeProgress?.();
				closeProgress = undefined;
				Message.error(t("Couldn't download. Try again."));
				console.error(error);
			}
			return;
		}
		if (!disposed) timer = setTimeout(poll, 700);
	}
	trigger.addEventListener("click", () => {
		if (!panel.hidden) {
			close();
			return;
		}
		panel.hidden = false;
		tracker?.click("download");
		trigger.setAttribute("aria-expanded", "true");
		void updatePreview();
	});
	panel.querySelector("#export-more").addEventListener("click", (event) => {
		closeSelect();
		const settings = panel.querySelector("#export-settings");
		settings.hidden = !settings.hidden;
		event.currentTarget.setAttribute("aria-expanded", String(!settings.hidden));
	});
	panel.querySelector("#export-to").addEventListener("input", (event) => {
		event.currentTarget.dataset.edited = "true";
	});
	start.addEventListener("click", async () => {
		if (busy()) return;
		tracker?.download();
		submitting = true;
		job = undefined;
		close();
		updateAvailability();
		progress();
		try {
			const first = Math.max(
				1,
				Math.min(
					pageCount,
					Number(panel.querySelector("#export-from").value) || 1,
				),
			);
			const last = Math.max(
				first,
				Math.min(
					pageCount,
					Number(panel.querySelector("#export-to").value) || pageCount,
				),
			);
			panel.querySelector("#export-from").value = first;
			panel.querySelector("#export-to").value = last;
			job = await api("export", {
				format: fields.get("format").value,
				quality: fields.get("quality").value,
				pages: fields.get("pages").value === "custom" ? `${first}-${last}` : "",
			});
			void poll();
		} catch (error) {
			closeProgress?.();
			closeProgress = undefined;
			Message.error(t("Couldn't download. Try again."));
			console.error(error);
		} finally {
			submitting = false;
			updateAvailability();
		}
	});
	document.addEventListener("pointerdown", (event) => {
		if (openSelect && fields.get(openSelect).menu.contains(event.target))
			return;
		if (!panel.contains(event.target) && !trigger.contains(event.target))
			close();
		else if (
			openSelect &&
			!fields.get(openSelect).button.contains(event.target)
		)
			closeSelect();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			if (openSelect) {
				event.stopImmediatePropagation();
				closeSelect(true);
			} else if (!panel.hidden) {
				close();
				trigger.focus();
			}
		}
	});
	window.addEventListener("resize", () => {
		if (openSelect) positionMenu(fields.get(openSelect));
	});
	panel.addEventListener("scroll", () => closeSelect());
	window.addEventListener("blur", () => {
		if (document.activeElement?.tagName === "IFRAME") close();
	});
	window.addEventListener("pagehide", () => {
		disposed = true;
		clearTimeout(timer);
		clearTimeout(previewTimer);
		previewController?.abort();
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		closeProgress?.();
	});
	return {
		/** Update authoring availability without coupling the background job to popup state. */
		setAvailable(value) {
			available = value;
			trigger.disabled = !value;
			updateAvailability();
		},
		setPageCount,
		/** Invalidate cover caching when canonical content changes. */
		invalidatePreview() {
			previewVersion++;
			clearTimeout(previewTimer);
			if (!panel.hidden) previewTimer = setTimeout(updatePreview, 250);
		},
	};
}
