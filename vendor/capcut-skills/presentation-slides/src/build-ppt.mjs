#!/usr/bin/env node
import { resolve, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readFile, writeFile, mkdir, cp, readdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { HOST_MESSAGES } from "./i18n-messages.mjs";

const editorSource = fileURLToPath(new URL("./", import.meta.url));
const plugin = fileURLToPath(new URL("../../../", import.meta.url));
if (!process.argv[2] && !process.env.CCWEB_ROOT)
	throw new Error("Usage: node build-ppt.mjs /path/to/ccweb");
const ccweb = resolve(process.argv[2] || process.env.CCWEB_ROOT);
const sdk = join(ccweb, "packages/ai-design-artifact-sdk");
const require = createRequire(join(sdk, "package.json"));
const { build, transformWithOxc } = await import(
	pathToFileURL(require.resolve("vite"))
);
const out = join(editorSource, "../runtime");
const { build: buildNode } = await import(pathToFileURL(require.resolve("esbuild")));
const bundleOptions = { experimental: { attachDebugInfo: "none" } };
/** Load standalone TypeScript catalogs with the build toolchain, including on Node 22. */
async function catalog(file) {
	const { code } = await transformWithOxc(await readFile(file, "utf8"), file);
	return import(
		`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
	);
}
const { SUPPORT_LOCALE } = await catalog(
	join(ccweb, "libs/constants/src/locale.ts"),
);
const { EDITOR_UI_MESSAGES } = await catalog(
	join(sdk, "src/protocol/editor/translations.ts"),
);
const supported = Object.values(SUPPORT_LOCALE)
	.filter((entry) => !entry.disable)
	.map((entry) => ({ locale: entry.key, matcher: entry.matcher.source }));
const translationKeys = [
	...new Set([
		...Object.values(HOST_MESSAGES),
		...Object.values(EDITOR_UI_MESSAGES).map((message) => message.key),
	]),
];
const translations = {};
for (const { locale } of supported) {
	const dictionary = JSON.parse(
		await readFile(
			join(ccweb, "apps/ai-design/locales", `${locale}.json`),
			"utf8",
		),
	);
	translations[locale] = Object.fromEntries(
		translationKeys
			.filter((key) => dictionary[key])
			.map((key) => [key, dictionary[key]]),
	);
}
for (const key of translationKeys)
	if (!translations.en[key])
		throw new Error(`Missing English editor translation: ${key}`);
const provenanceFile = join(editorSource, "build-provenance.json");
const buildProvenance = JSON.parse(await readFile(provenanceFile, "utf8"));
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await buildNode({
	entryPoints: [join(editorSource, "local-tracking-client.mjs")],
	outfile: join(out, "tracking-client.mjs"),
	bundle: true,
	platform: "node",
	target: "node22",
	format: "esm",
	minify: true,
	legalComments: "eof",
	banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' },
});
await cp(join(editorSource, "node_modules/@modelcontextprotocol/sdk/LICENSE"), join(out, "mcp-client.LICENSE"));
await writeFile(
	join(out, "locales.json"),
	JSON.stringify({ supported, translations }) + "\n",
);
const scripts = [],
	styles = [];
for (const runtime of ["base-runtime", "ppt"]) {
	process.env.CDN_RUNTIME_DIRECTORY = runtime;
	const directory = runtime === "ppt" ? "ppt" : "base";
	const runtimeOut = join(out, "sdk", directory);
	await build({
		root: sdk,
		configFile: join(sdk, "vite.config.ts"),
		mode: "production",
		plugins: [
			{
				name: "omit-internal-style-notes",
				/** Remove development directory notes embedded in the SDK's CSS template. */
				transform(code, id) {
					if (id !== join(sdk, "src/runtime/ppt/components/styles.ts")) return;
					return code.replace(/\/\*(?![!*])[\s\S]*?\*\//g, (comment) =>
						comment.includes("apps/ai-design") ? "" : comment,
					);
				},
			},
		],
		build: {
			outDir: runtimeOut,
			emptyOutDir: true,
			rolldownOptions: bundleOptions,
		},
	});
	for (const name of await readdir(runtimeOut)) {
		if (name.endsWith(".js")) scripts.push(`${directory}/${name}`);
		if (name.endsWith(".css")) styles.push(`${directory}/${name}`);
	}
}
delete process.env.CDN_RUNTIME_DIRECTORY;
// Share the translation engine between the Host and standalone presenter bundles.
await build({
	configFile: false,
	root: plugin,
	resolve: {
		alias: {
			"@design-sdk": join(sdk, "src"),
			"@starling-intl": createRequire(
				join(ccweb, "apps/ai-design/package.json"),
			).resolve("@ies/starling_intl"),
		},
	},
	define: {
		IS_DEV: "false",
		"process.env.NODE_ENV": JSON.stringify("production"),
	},
	build: {
		outDir: out,
		emptyOutDir: false,
		minify: true,
		rolldownOptions: bundleOptions,
		lib: {
			entry: join(editorSource, "i18n.js"),
			formats: ["es"],
			fileName: () => "i18n.js",
		},
	},
});
await build({
	configFile: false,
	root: plugin,
	resolve: {
		alias: {
			"@design-sdk": join(sdk, "src"),
			"@online-message": join(
				ccweb,
				"apps/ai-design/node_modules/@byted-image/lv-components/es/Message",
			),
		},
	},
	define: {
		IS_DEV: "false",
		"process.env.NODE_ENV": JSON.stringify("production"),
	},
	build: {
		outDir: out,
		emptyOutDir: false,
		minify: true,
		sourcemap: false,
		rolldownOptions: { ...bundleOptions, external: ["./i18n.js"] },
		lib: {
			entry: join(editorSource, "host.js"),
			cssFileName: "ui",
			formats: ["es"],
			fileName: () => "host.js",
		},
	},
});
// The separate browser presentation uses the same toolbar markup and original SDK.
await build({
	configFile: false,
	root: plugin,
	resolve: { alias: { "@design-sdk": join(sdk, "src") } },
	define: { IS_DEV: "false" },
	build: {
		outDir: out,
		emptyOutDir: false,
		minify: true,
		rolldownOptions: { ...bundleOptions, external: ["./i18n.js"] },
		lib: {
			entry: join(editorSource, "presentation.js"),
			formats: ["es"],
			fileName: () => "presentation.js",
		},
	},
});
const iconRoot = join(
	ccweb,
	"apps/ai-design/node_modules/@byted-image/icons/src",
);
/** Copy the exact online toolbar icons instead of approximating their geometry. */
async function icon(name, group = "ai-design", attributes = "") {
	return (
		await readFile(
			join(iconRoot, `react-icons-${group}`, `${name}.svg`),
			"utf8",
		)
	).replace("<svg", `<svg aria-hidden="true" ${attributes}`);
}
const presenterTimer = `<div class="presentation-timer" hidden><button id="presentation-timer-toggle" class="presentation-close" aria-label="Start timer">${await icon("IconAiDesignPresentationPlay")}${await icon("LvIconPause", "lv", "data-pause-icon hidden")}</button><time id="presentation-elapsed">00:00</time><button id="presentation-timer-reset" class="presentation-close" aria-label="Reset presentation timer">${await icon("IconAiDesignPresentationFromStart")}</button></div>`;
let presentationHtml = (
	await readFile(join(editorSource, "index.html"), "utf8")
)
	.replace('src="/host.js"', 'src="/presentation.js"')
	.replace(
		'<div class="presentation-actions">',
		`${presenterTimer}<div class="presentation-actions">`,
	)
	.replace(
		'<div id="blocking"',
		'<div id="presentation-launch" role="status">Loading presentation…</div><div id="presentation-message" role="status" hidden></div><div id="blocking"',
	);
await writeFile(join(out, "presentation.html"), presentationHtml);
for (const file of ["index.html", "host.css"])
	await cp(join(editorSource, file), join(out, file));
const fontSource = join(editorSource, "fonts");
const fontFiles = await readdir(fontSource);
await cp(fontSource, join(out, "fonts"), { recursive: true });
const sourceFiles = [
	"src/index.ts",
	"src/runtime/shared/install.ts",
	"src/runtime/shared/index.ts",
	"src/runtime/base-runtime/install.ts",
	"src/runtime/editor/controller.ts",
	"src/runtime/editor/font/runtime-font-service.ts",
	"src/runtime/editor/core/features/text.ts",
	"src/runtime/editor/core/ui/font-family-control/index.tsx",
	"src/runtime/editor/core/ui/font-family-control/index.scss",
	"src/runtime/editor/core/types.ts",
	"src/runtime/editor/core/editor-core.ts",
	"src/runtime/editor/core/session/controller.ts",
	"src/runtime/editor/core/ui/overlay/controller.tsx",
	"src/runtime/editor/core/ui/overlay/lui.ts",
	"src/runtime/editor/core/ui/root/index.tsx",
	"src/runtime/editor/core/ui/image-types.ts",
	"src/runtime/editor/core/ui/image-toolbar/index.tsx",
	"src/runtime/editor/core/ui/image-inspector/index.tsx",
	"src/runtime/editor/core/ui/local-image-picker/index.tsx",
	"src/runtime/editor/core/ui/canvas-lui/index.tsx",
	"src/runtime/ppt/controller.tsx",
	"src/protocol/ppt/events.ts",
	"src/protocol/editor/events.ts",
	"src/protocol/editor/requests.ts",
	"src/protocol/editor/maps.ts",
	"src/protocol/editor/index.ts",
];
const sourceHash = createHash("sha256");
for (const file of sourceFiles)
	sourceHash.update(await readFile(join(sdk, file)));
const captureScripts = join(editorSource, "../references/capture-html/scripts");
const exportEngine = JSON.parse(
	await readFile(join(captureScripts, "provenance.json"), "utf8"),
);
for (const [name, expected] of Object.entries(exportEngine.files)) {
	const bytes = await readFile(join(captureScripts, name));
	if (createHash("sha256").update(bytes).digest("hex") !== expected)
		throw new Error(`Export engine differs from its recorded source: ${name}`);
}
const artifacts = {};
for (const name of [
	...scripts.map((x) => `sdk/${x}`),
	...styles.map((x) => `sdk/${x}`),
	"host.js",
	"presentation.js",
	"presentation.html",
	"host.css",
	"ui.css",
	"index.html",
	"i18n.js",
	"locales.json",
	"tracking-client.mjs",
	"mcp-client.LICENSE",
	...fontFiles.map((name) => `fonts/${name}`),
])
	artifacts[name] = createHash("sha256")
		.update(await readFile(join(out, name)))
		.digest("hex");
await writeFile(
	join(out, "manifest.json"),
	JSON.stringify(
		{
			sdkVersion: JSON.parse(await readFile(join(sdk, "package.json"))).version,
			sourceHash: sourceHash.digest("hex"),
			exportEngine,
			scripts,
			styles,
			artifacts,
		},
		null,
		2,
	) + "\n",
);
await writeFile(
	provenanceFile,
	JSON.stringify(
		{
			...buildProvenance,
			ccwebCommit: execFileSync("git", ["rev-parse", "HEAD"], {
				cwd: ccweb,
				encoding: "utf8",
			}).trim(),
		},
		null,
		2,
	) + "\n",
);
console.log(`PPT runtime packaged in ${out}`);
