import I18n from "@starling-intl";
import {
	EDITOR_HOST_EVENTS,
	EDITOR_UI_MESSAGES,
} from "@design-sdk/protocol/editor";
import { HOST_MESSAGES } from "./i18n-messages.mjs";

let locale = "en";
let resources;
let initialized = false;

/** Match browser preferences using the same language keys and matchers as AI Design. */
export function resolveLocale(preferences, supported) {
	for (const candidate of preferences) {
		if (typeof candidate !== "string") continue;
		const exact = supported.find(
			(entry) => entry.locale.toLowerCase() === candidate.toLowerCase(),
		);
		const match =
			exact ||
			supported.find((entry) => new RegExp(entry.matcher, "i").test(candidate));
		if (match) return match.locale;
	}
	return "en";
}

/** Read the current window's resolved UI locale without changing the authored deck. */
export function getLocale() {
	return locale;
}

/** Reuse Starling's ICU formatting and the original English text for missing keys. */
export function t(message, params = {}) {
	if (!initialized)
		return message.replace(
			/\{(\w+)\}/g,
			(match, name) => params[name] ?? match,
		);
	const key = HOST_MESSAGES[message] || message;
	const translated = I18n.t(key, params, message);
	return translated && translated !== key
		? translated
		: message.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
}

/** Translate only the Host's initial UI leaves and attributes, before loading any user data. */
export function translateDocument(document = window.document) {
	const walker = document.createTreeWalker(document.body, 4);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		const message = node.textContent.trim();
		if (Object.hasOwn(HOST_MESSAGES, message))
			node.textContent = node.textContent.replace(message, t(message));
	}
	for (const element of document.querySelectorAll(
		"[aria-label], [title], [placeholder], [alt]",
	)) {
		for (const attribute of ["aria-label", "title", "placeholder", "alt"]) {
			const message = element.getAttribute(attribute);
			if (Object.hasOwn(HOST_MESSAGES, message))
				element.setAttribute(attribute, t(message));
		}
	}
	document.documentElement.lang = locale;
}

/** Load the packaged translation snapshot and finish initialization before creating controls. */
export async function initializeI18n(preferredLocale) {
	if (!resources) {
		const response = await fetch("/locales.json");
		if (!response.ok)
			throw new Error("Could not load the editor language resources.");
		resources = await response.json();
	}
	const preferences = preferredLocale
		? [preferredLocale]
		: [...(navigator.languages || []), navigator.language];
	locale = resolveLocale(preferences, resources.supported);
	await I18n.init({
		lng: locale,
		fallbackLng: ["en"],
		thirdParamFallback: true,
		initImmediate: false,
		resources: {
			en: { translation: resources.translations.en },
			[locale]: { translation: resources.translations[locale] },
		},
	});
	initialized = true;
}

/** Resolve SDK message IDs into strings, formatting the page count in the Host. */
export function editorTranslations(pageCount) {
	const translations = {};
	for (const [id, message] of Object.entries(EDITOR_UI_MESSAGES)) {
		if (id === "pptPageCount") {
			if (pageCount === undefined) continue;
			const fallback = `${pageCount} ${pageCount === 1 ? "page" : "pages"}`;
			const translated = I18n.t(
				message.key,
				{ num: pageCount, number: pageCount },
				fallback,
			);
			translations[id] =
				translated && translated !== message.key ? translated : fallback;
		} else {
			const translated = I18n.t(message.key, {}, message.fallback);
			translations[id] =
				translated && translated !== message.key
					? translated
					: message.fallback;
		}
	}
	return translations;
}

/** Deduplicate translation events because the SDK rerenders when it receives them. */
export function createTranslationSync(bridge) {
	let count;
	let previous;
	return async (pageCount) => {
		if (Number.isInteger(pageCount) && pageCount >= 0) count = pageCount;
		const key = `${locale}:${count ?? ""}`;
		if (key === previous) return;
		previous = key;
		try {
			await bridge.send(EDITOR_HOST_EVENTS.UI_TRANSLATIONS_CHANGED, {
				translations: editorTranslations(count),
			});
		} catch (error) {
			if (previous === key) previous = undefined;
			throw error;
		}
	};
}
