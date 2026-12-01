---
name: capture-html
description: Renders an HTML file or a URL in a headless browser and reports what actually happened — screenshots of one or more interaction states, JavaScript errors, failed resources, DOM measurements, and the page's rendered text. This is the capture tool the `verify-design` gate runs on HTML deliverables, and it is also how you read the content behind a link the user gave you, including pages whose text only appears once their scripts run; it observes only and never returns a verdict.
---

# Capture HTML

## Codex execution environment

Before the first capture, follow the shared [capture and export environment](../codex-runtime.md#capture-and-export-environment) check. Reuse a usable environment; initialize separately only when it is missing or invalid. Invoke this skill's `scripts/capture.py` directly with the prepared interpreter; do not install dependencies in a capture command. Use actual installed paths instead of sandbox placeholders. For SDK presentations, use only `export --url` with the local editor's returned `artifactUrl`; the generic non-SDK slide-state example below does not apply to CapCut decks. Local entry capture runs from the project root. User-requested native downloads follow the presentation skill's local export commands.

The scripts here are the shared capture/export engine, including PDF and PPTX conversion. The presentation editor's export worker imports this same engine; `requirements.txt` and `provenance.json` record its dependencies and script checksums. Verification still runs without `--deliver`, preserving screenshots for inspection.

`scripts/capture.py` renders a page and reports facts: screenshots, runtime errors, network outcomes, DOM measurements. It never decides whether the artifact passes.

**The pass/fail rules live in the internal [visual verification guide](../verify-design/guide.md).** Read it to interpret the numbers and choose the next action. This document covers only how to drive the capture and what each output field contains.

## Commands

Four commands share one browser engine. The first three differ only in who decides what gets captured; the fourth returns words instead of pixels.

| Command | Who decides | Use for |
| --- | --- | --- |
| `states` (default) | You, via `--states` | Verifying interactions, responsive layouts, page sections |
| `export` | The page, via `window.__capcut_export__()` | Checking what the user will actually download |
| `meta` | The page, one region only | One cover image plus the design's title and type |
| `text` | The page's own markup, or `--text-selector` | Reading what a page says, including pages that render their content with JavaScript |

The command is a positional argument and **must come first**. Omitting it means `states`, so a plain `capture.py --entry ...` invocation still works.

There is a fifth command, `warm`, which captures nothing. The sandbox runs it once at boot to fill the browser cache; see [Warm-up](#warm-up-sandbox-boot-only) at the end. Never call it yourself — running it while a capture is in flight makes both of them slower.

```bash
python {skill-dir}/scripts/capture.py meta --entry p/pet-store-poster/pet-store-poster-modern.html
```

## When To Use

- As step 1 of the `verify-design` gate for any HTML deliverable
- To check a page in several states: menu opened, tab switched, form submitted, slide advanced
- To check responsive behaviour across desktop / pad / mobile
- To find out why a page looks wrong or blank
- To read the content of a URL the user gave you, via the `text` command

Do not use it for non-HTML assets — an image deliverable is audited by looking at it, per `verify-design`.

## How To Run

Run the script with the Python interpreter in the sandbox, from the working directory. Playwright must be importable from Python. All paths are relative to the working directory.

```bash
python {skill-dir}/scripts/capture.py \
  --entry p/{subject-name}/{subject}-{style}.html
```

`--entry` is the only path you pass, and it is relative to the working directory, exactly like every other path in this system. The static server is rooted at the working directory too, so local references such as `./assets/bg.png` resolve the way the browser expects.

Common forms:

```bash
# 1. Smoke check — one desktop screenshot, all errors collected
--entry p/pet-store-poster/pet-store-poster-modern.html

# 2. Multiple states
--entry p/pet-store-poster/pet-store-poster-modern.html --states '[{"name":"initial"},{"name":"menu","actions":[{"type":"click","selector":"#menu"}]}]'

# 3. Slide deck — never freeze animations, they drive slide visibility
--entry p/product-deck/product-deck-minimal.html --motion preserve --states '[{"name":"s1"},{"name":"s2","actions":[{"type":"script","expression":"Reveal.next()"}],"waitFor":{"ms":700}}]'

# 4. Mobile
--entry p/coffeeshop-landing-page/coffeeshop-landing-page-warm.html --viewport mobile

# 5. Retina rendering
--entry p/pet-store-poster/pet-store-poster-modern.html --deviceScaleFactor 2
```

### Where the images land

You never pass an output directory. Images are written into a hidden `.capture/` beside the HTML, and every path you need comes back in the output — read `screenshots[].path`, `meta.cover` or `target.outDir` instead of reconstructing them.

**Paths are never reused between runs**, so a path you saw earlier in this conversation does not point at what the latest run produced. Each verification run writes into a fresh timestamped directory and deletes the previous one; each delivery file carries a digest of its own content, so it keeps its name while the design is unchanged and gets a new one the moment it is not. Reconstructing a path from memory therefore gets you a deleted file or a stale one. Always read the path back out of the run you just made.

Under `export --deliver`, only the three newest deliverables for a given stem are kept (by mtime); older zip/pdf/single-image versions are deleted after a successful write. Cover images from `meta --deliver` are not pruned this way — cards may still point at them.

Everything under `.capture/` is throwaway verification evidence, not part of the deliverable. Never hand those paths to the user or reference them from the design.

### Options

| Flag | Default | Notes |
| --- | --- | --- |
| `--entry` | `index.html` | Entry file, path relative to the working directory; it must live inside it |
| `--url` | — | Capture a remote URL instead of `--entry` |
| `--states` | one `initial` state | JSON array string, or `@path/to/states.json` relative to the working directory; ignored outside the `states` command |
| `--text-selector` | auto | `text` only — scope extraction to one element. Empty means auto, described under [The `text` command](#the-text-command) |
| `--viewport` | `laptop`, or `desktop` under `--deliver` | `laptop` 1728x972, `desktop` 1920x1080, `pad` 820x1180, `mobile` 390x844, or `1280x720` |
| `--motion` | `freeze` | `states` only — `freeze` flattens animations, `preserve` keeps them running for slide decks |
| `--deviceScaleFactor` | `1`, or `2` under `--deliver` | Multiplies output pixels; on a twenty-page deck in the sandbox, 2 cost 35% more wall time than 1 and 3.4x the bytes |
| `--image-format` | `png` | `png`, `jpeg` or `webp` — the encoding of every image this run writes |
| `--image-quality` | `90` | 1-100, for `jpeg` and `webp` only; ignored by `png`, which is lossless |
| `--concurrency` | `auto` | `export` only — how many browser tabs share the work, up to 8; `auto` is one tab per two cores, so a two-core machine stays serial |

`--concurrency` trades memory for wall time on multi-page exports. Each extra tab loads the page again and renders the whole document a second time, so it only pays when capturing costs more than loading does: on a slow machine capturing twenty slides, shots are most of the run and splitting them across tabs roughly halves it, while on a fast machine where loading dominates the extra loads cost more than they save. Check `runtime.timing`: raise it when `captureShotMs` dwarfs `gotoMs`, leave it alone otherwise. `auto` allows one tab per two cores rather than one per core, because a tab needs more than one thread to itself — rendering, compositing and rasterising all want a core — and one-to-one oversubscribes them; measured on a two-core sandbox, two tabs came out a shade slower than serial on average and wildly inconsistent run to run. What you get back does not depend on the setting: the same images, in the same order, framed identically. Rasterising across tabs can leave a handful of pixels a shade apart on a gradient, far below anything a reader or a reviewer would see, and never a difference in layout, type or content.

Raising it also stretches the per-item timeout in step, because tabs capturing at the same time compete for the same cores and every shot takes correspondingly longer in wall time; a fixed timeout would make a high setting fail itself.

Asking for a number is not the same as getting it. The script stays serial when the export list declares actions, since those advance the deck and only mean something in order, and it never opens more tabs than half the entry count, because a tab that captures one page does not earn back the load it cost. Eight is a hard ceiling on memory grounds — one runaway tab count would take the whole run down with it, while a few tabs too few merely leave time on the table. Every one of these reductions leaves a note saying which one applied, and `runtime.timing.captureConcurrency` reports what actually ran.

`--image-format` is about cost, not looks. PNG is lossless, so its encoder gets slower as the pixel count grows, and past a certain size it costs more than drawing the page did — on a ten-slide deck at `--deviceScaleFactor 3`, PNG spends around 490ms per slide against 90ms for JPEG and 280ms for WebP, at 2.4 MB per image against 0.5 MB and 0.3 MB. At the default 1x the gap is small enough to ignore. Leave it on `png` unless you are capturing many pages at a raised scale factor, and prefer `webp` when you do: it holds text edges better than JPEG at a comparable size. Note that `--format` is a different flag about packaging, and the two are unrelated.

`--motion` has no effect under `export` and `meta`. The real export engine disables animations before it captures, so those commands always freeze in order to show what the user actually downloads.

For additional options, including reveal handling, export page selection and delivery quality, consult `capture.py --help`. Use `--browser-executable` as described in the Codex environment mapping. `--deliver` and its companion `--format` produce files for delivery; use them only for requested downloads, since packaging removes the loose images needed for verification.

## States

A JSON array. Each entry drives the page then takes one screenshot.

| Field | Default | Meaning |
| --- | --- | --- |
| `name` | `state-<i>` | Screenshot filename and error bucket; must be unique |
| `reload` | `false` | Re-navigate before this state |
| `viewport` | inherits CLI | Preset name or `{width, height}` |
| `query` | `{}` | URL query parameters; changing it re-navigates automatically |
| `actions` | `[]` | Executed in order |
| `waitFor` | — | `{selector}`, `{function}`, `{ms}` — readiness condition before the screenshot |
| `clip` | `viewport` | `viewport`, `full`, or `{"selector": "#hero"}` |

Action types: `click`, `hover`, `fill`, `select`, `press`, `scroll`, `scrollTo`, `script`, `wait`, `waitForSelector`, `waitForFunction`. Each needs `selector` except `press` (`key`), `script` / `waitForFunction` (`expression`), `wait` (`ms`), and `scroll` (`x`/`y`).

Use `script` as the escape hatch for framework APIs that semantic actions cannot express, for example `{"type":"script","expression":"Reveal.slide(3)"}`. Read the HTML first to find the real API name.

### Execution semantics

- **States share one page and effects accumulate.** After a state opens a menu, the next state still has it open. Set `reload: true` for a clean start.
- **Prefer `waitFor.selector` or `waitFor.function` over `waitFor.ms`.** Fixed sleeps fail intermittently on slow machines.
- **If a page uses transitions, `waitFor.ms` must exceed the transition duration** plus about 100ms, or the screenshot catches a mid-animation frame. Read the CSS or JS to find the real duration.
- **A failed action skips the rest of that state's actions but still takes a screenshot,** so the image shows where it got stuck. Later states still run.
- **A wrong selector costs a full 10s timeout.** Verify selectors against the HTML before writing many states.

### Examples

```json
[
  { "name": "hero",     "clip": { "selector": "#hero" } },
  { "name": "features", "clip": { "selector": "#features" } },
  { "name": "pricing",  "clip": { "selector": "#pricing" } }
]
```

```json
[
  { "name": "form-empty" },
  { "name": "form-filled", "actions": [
      { "type": "fill", "selector": "#email", "text": "a@b.com" }] },
  { "name": "form-error", "actions": [{ "type": "click", "selector": "#submit" }],
    "waitFor": { "selector": ".error-message" } }
]
```

```json
[
  { "name": "desktop", "viewport": "desktop", "clip": "full" },
  { "name": "mobile",  "viewport": "mobile",  "clip": "full", "reload": true }
]
```

For long scrollable pages, prefer per-section `clip: {"selector": ...}` over `clip: "full"`. Named sections make defects reportable as "the pricing block overflows" instead of "segment 3, middle". Use `clip: "full"` only when the page structure is unknown; it writes `<name>.1.png`, `<name>.2.png`, … each with a `yRange`.

## The `export` command

Captures what the user will actually download, rather than what the page looks like in a browser.

```bash
export --entry p/pet-store-poster/pet-store-poster-modern.html
```

It navigates with `?export=true`, calls `window.__capcut_export__()`, and for each entry it returns: runs that entry's `action` in the page, waits `waitMs` (default 300), then screenshots the element named by `selector`. One image per entry, named after its `label`.

Run a second invocation under `states` if you also need normal-mode screenshots.

When it captures more than one entry it also writes contact sheets to `overview`: images tiled in export order, left to right then top to bottom, at most **2 rows × 2 columns** per sheet (4 tiles). Sheet height is capped at **1536px** so `read_file` does not shrink the collage further and wash out each tile. Larger sets split across several sheets rather than packing more columns or rows; `entryRange` says which entries each covers. The sheets are inspection aids, not deliverables, so delivery runs do not write them.

**The sheets are the primary read, not a preview of one — and they are read one at a time.** `read_file` one sheet, work through the four pages on it and state a verdict for each, then open the next. Not in parallel, not several per turn: four pages is about as much as can actually be examined before the earlier ones become an impression, and five sheets opened at once yields twenty confident lines about twenty pages that were summarised rather than read.

The tiling is sized so the sheet can carry that weight. Height is capped below the point where `read_file` would rescale, and the row limit is what buys it: a 16:9 slide at 648px tall fits two rows inside the cap with no downscale at all, so each tile is the same pixels the individual screenshot would have handed you, four to an image. Taller sources do shrink — a full-height viewport capture lands around 0.75× — and that is where opening the individual screenshot earns its round trip. Otherwise treat `screenshots` as an escape hatch for a tile that genuinely leaves you unsure, not as a second pass over the set.

Whichever you are looking at, the pass is a **scan for breakage**, not a design review: content escaping its container, elements colliding or spaced against the page's own rhythm, text past its box or cut off mid-sentence, empty slots where an icon or image belongs.

Each shot is clipped to its export target, so it contains exactly the pixels the export engine would produce. Chrome positioned outside the target never appears in it; chrome *inside* the target does, which is the case worth catching.

| Field | Meaning |
| --- | --- |
| `export.defined` | Whether `window.__capcut_export__` exists and is callable |
| `export.error` | Why the descriptor was unusable: undefined, threw, or did not return an array |
| `export.entryCount` | How many entries the protocol declared |
| `export.entries[].label` | Export name, also the screenshot filename; duplicates get a numeric suffix |
| `export.entries[].hasAction` | Whether the entry declared an `action` |
| `export.entries[].error` | The entry's `action` threw |
| `export.entries[].matched` | Whether `selector` resolved to an element |
| `export.entries[].matchCount` | How many elements the selector hit; the first one is captured |
| `export.entries[].size` | Rendered size of the target in CSS pixels |
| `export.entries[].background` | Computed `color` and `image` of the target, plus `opaque` |
| `export.entries[].layout` | Layout defects found inside this entry: `textBlocks`, `overflowsFrame`, `overlaps` |
| `export.entries[].screenshots` | Same shape as a state's screenshots; empty once the run packaged its images |
| `export.package` | Null unless the images were packaged, otherwise `format`, `path` and `entryCount` — or an `error` if packaging failed and the loose images were kept |

`background.opaque` is false when the target resolves to a transparent colour and carries no background image. A background image counts as opaque because its coverage cannot be measured from computed style.

### `layout` — where to look, not what to conclude

Every matched entry carries a `layout` block, scanned inside that entry's own subtree so each finding names one page. It is always present, both arrays empty when nothing was measured: an absent field and a clean one must not look alike, because this is the defect class that is hardest to catch by eye.

| Field | Meaning |
| --- | --- |
| `layout.textBlocks` | How many visible text-bearing elements were scanned |
| `layout.overflowsFrame[]` | Text reaches past the export target's edge: `selector`, the `left` / `right` / `top` / `bottom` overshoot in CSS pixels, and `box`. The element screenshot is clipped to the target, so those pixels are gone from the exported image |
| `layout.overlaps[]` | Two text blocks measurably overlap: `a` and `b` selectors, `ratio` — the worst line-pair intersection as a fraction of the smaller line — and `box` |
| `…[].box` | `x` / `y` / `width` / `height` in CSS pixels **from the top-left of that entry's exported image**, so the coordinate points straight at the spot in the screenshot |

**Why this is not covered by `dom.overflowing`.** That field (states only) reports content clipped by `overflow: hidden`, and deliberately ignores `overflow: visible` because on a scrollable page nothing is lost there. A fixed canvas does not scroll, so text that outgrows its box lands on top of the next block instead — plainly visible in the image, invisible to every other JSON field, and very easy to read past.

**These are pointers, not verdicts.** Geometry is measurable; intent is not. A display heading deliberately locked into a caption, or a word bled off the frame on purpose, measures exactly like an accident — so go to `box` in the screenshot and decide there. Equally, two empty arrays mean nothing was *measured*, not that the page is clean: the scan compares **text against text only**, so type colliding with an image, an icon or a shape never appears here.

Measurements are taken on **line boxes** (`Range.getClientRects`), not element boxes. An element box carries the empty space left by a short last line, and matching those flags paragraphs that never touch. Blocks below `opacity: 0.5` are skipped as deliberate watermarks, nested pairs are skipped as containment rather than collision, and intersections under 15% of the smaller line are skipped as touching rather than colliding. Rotated text is a known weak spot: a line box is still axis-aligned, so a single rotated line reports the same inflated rectangle either way.

When anything is measured, `runtime.notes` names the affected entries, so the finding does not sit unread at the bottom of a long `entries` array.

Each entry also carries its own `console`, `pageErrors`, `network` and `dialogs`, scoped to the time that entry was being driven.

Exit status is 1 when the protocol is missing or unusable, since nothing could be captured. An empty array is a valid answer — it means the page declares nothing to export — and exits 0.

### Packaging (delivery only)

Under `--deliver`, `--format` decides what the user ends up downloading. `png` is the default and leaves a single export as a plain `.png`; two or more become one `.zip`. `pdf` uses native browser printing, `flatten_pdf` packages rasterized pages into a PDF, and `pptx` converts the page into layered PowerPoint objects. For SDK presentations, use the presentation skill's local export commands so pending editor changes are saved first. Consult `capture.py export --help` for the full option set.

Delivery resolution follows `--quality` unless `--deviceScaleFactor` is explicitly supplied. See `capture.py export --help` for the available tiers; higher resolution increases rendering time and file size.

A delivery run that could not capture every entry is never packaged. Dropping pages into an archive would hide the loss behind a file nobody opens, so the loose images are kept instead, `export.package.error` names the reason, and the exit status is 1.

Whenever a package is written the loose images are removed, so the delivery directory holds exactly one artifact and nobody has to guess which file to hand over. That also empties `screenshots` and every `entries[].screenshots` — the names that went into the archive are preserved in `entries[].packagedAs`. Conversion dependencies are prepared during plugin initialization from `scripts/requirements.txt`. If packaging fails, inspect the retained diagnostics and `export.package.error`; the exit status is 1 because the deliverable was not produced.

Successful delivery also prunes older exports for the same stem: only the three newest final artifacts (the versioned zip, pdf, or single image) remain. Failed packaging does not prune.

## The `meta` command

Produces one cover image plus the design's declared title and type, for use in a design card rather than in verification.

```bash
meta --entry p/pet-store-poster/pet-store-poster-modern.html
```

For a deck the cover is the first export entry's target — the first slide — with that entry's `action` applied first. For a webpage it is the first screen instead, because a webpage's export target is the whole document: a card scales its cover to fit, so a page-height strip arrives as an unreadable sliver, and any section that animates in on scroll shows up as blank space. The first screen is both the page's own front door and the shape a card wants.

The split follows `window.__capcut_design_type__`. When the page declares no type, a target of `body`, `html` or `:root` means the same thing and gets the same treatment; so does a page that declares no export protocol at all, or one whose selector is unusable. Either way `runtime.notes` records which region the cover came from.

This is the cheapest command: one navigation, one screenshot, no per-state diagnostics. Like `export`, it navigates with `?export=true`, so toolbars and pagers that hide in export mode stay out of the cover.

It also reports `meta.exportCount`, so a caller can tell how many files a later `export` run would produce without paying for that run. The count is 0 both when the page declares no protocol and when it declares an empty list; only the second case leaves a note in `runtime.notes`.

## The `text` command

Returns the page's rendered text instead of a picture of it. Use it when the user hands you a link and the *content* is what you need — an article to summarise, a spec to follow, a product page whose copy should inform the design.

```bash
text --url https://example.com/article
text --entry p/{subject-name}/{subject}.html
```

**Why not just fetch the URL.** A plain HTTP fetch returns the first packet of HTML. On anything built with a front-end framework that packet is an empty shell, and the words arrive later, when the browser executes the scripts. This command navigates with the same engine and the same settling as a screenshot run — scripts execute, lazy content loads, scroll-triggered sections reveal, boot overlays and consent gates get dismissed — and only then reads the text. What you get is what a reader would see, not what the server first sent.

It reads `innerText`, so hidden elements are excluded and block boundaries become line breaks. Runs of whitespace collapse; paragraph breaks survive.

**Scoping.** With `--text-selector` empty, the command looks for `main`, `article` and `[role="main"]`. If one of them holds at least half the page's text it wins, and the navigation and footer stay out of the result; otherwise the whole `body` is returned, because an element that small is a wrapper rather than the content, and losing half an article is worse than carrying some menu items. `text.source` always reports which one was used, and `text.bodyCharCount` says how much the whole page had. Pass `--text-selector` to override when you know the page's structure and the automatic choice is wrong.

**Reading the result.** The text is written to a file *and* the first 4000 characters come back inline in `text.preview`. When `text.complete` is true the preview is the entire page and there is nothing further to open. When it is false, `read_file` the path in `text.path` for the rest. `nextStep` says which case you are in.

A `charCount` of 0 means the page rendered but produced no text — normally a login wall, a consent gate or a bot check. Report that the page could not be read; do not describe its content from the URL.

This command is not part of the verification gate. It takes no screenshot and says nothing about how a page looks.

## Reading The Output

stdout is a single JSON object. Screenshots are written to disk rather than embedded in it, so **the output does not contain the thing you asked for** — `screenshots` is a flat list of every image this run produced, and reading those files is the point of running the script at all. The paths are relative to the working directory and can be passed straight to a file-reading tool.

Nothing else in this JSON describes how the page looks. Empty `pageErrors`, `console` and `network` arrays mean the page did not crash; they carry no information about layout, typography, colour or whether the design answers the request. Treating them as a verdict is the single most common way a broken design gets delivered.

The `meta` block is present in every response, including fatal ones, so a caller that only needs the cover can check `meta.cover` for null without handling two JSON shapes. `meta.type` and `meta.title` are filled under all three commands, not just `meta`.

A non-zero exit status means the capture itself could not run — a missing entry file, malformed `--states`, no usable browser, or a navigation that never completed. In that case `runtime.notes` carries the reason; fix the invocation or the page's ability to load before reading anything else into the result. The exit status reports only whether the capture ran, never whether the page is any good.

| Field | Meaning |
| --- | --- |
| `command` | Which command ran |
| `screenshots` | Flat list of every image path this run wrote — open all of them |
| `overview` | Contact sheets tiling those images, when `export` produced more than one. At most 2×2 per sheet, height ≤1536, so tiles stay full size for short sources. Read these one per turn; open a single screenshot only when a tile leaves you unsure |
| `overview[].entryRange` | Which export entries a sheet covers, 1-based and inclusive |
| `overview[].columns`, `overview[].rows` | Grid shape actually used on that sheet |
| `nextStep` | What to do with this result before judging the page |
| `meta.type` | `window.__capcut_design_type__`, or null |
| `meta.title` | `window.__capcut_design_title__`, falling back to `document.title` |
| `meta.cover` | The first screenshot this run produced, or null if it produced none |
| `meta.coverWidth`, `meta.coverHeight` | Pixel size of that cover, both 0 when there is none |
| `meta.exportCount` | How many entries `window.__capcut_export__` declared. Filled by `export` and `meta`; always 0 under `states`, which never reads the protocol |
| `text.path` | Where the full extracted text was written, or null when none was |
| `text.preview` | First 4000 characters, inline |
| `text.complete` | Whether `preview` is the whole text, so no file read is needed |
| `text.charCount` | Characters extracted; 0 means the page yielded no readable text |
| `text.source` | Which element the text came from: a selector, `body`, or null |
| `text.bodyCharCount` | Characters the whole `body` held, so you can see how much site chrome was dropped |
| `text.error` | Present only when extraction could not run or the selector matched nothing |
| `target.outDir` | Resolved screenshot directory for this run |
| `load` | Errors during initial page load, separate from any state |
| `states[].screenshots[].path` | Path of the image to open, e.g. `p/pet-store-poster/.capture/states/pet-store-poster-modern/20260811-152700-a1b2/initial.png` |
| `screenshots[].width`, `screenshots[].height` | Pixel size of each image. Under `--deliver` these are the dimensions the user actually downloads; omitted if the file could not be read |
| `states[].actions[].ok` | Whether each action succeeded |
| `states[].waitSatisfied` | Whether `waitFor` was met |
| `states[].error` | The state could not be captured at all |
| `*.pageErrors` | Uncaught JavaScript exceptions, including unhandled Promise rejections |
| `*.console` | `console.error` / `console.warn` from page code |
| `*.network.httpErrors` | Requests that returned 4xx/5xx; `external: false` means a local file |
| `*.network.failed` | Requests that never connected; anything already listed in `httpErrors` is not repeated here |
| `*.network.external` | Cross-origin requests observed on the wire; resources served from cache emit no event, so this is not a complete inventory of external references |
| `*.dialogs` | `alert` / `confirm` encountered and auto-dismissed |
| `dom.brokenImages` | `<img>` elements that finished loading at zero width |
| `dom.overflowing` | Elements that cut their own content off with `overflow: hidden`; scroll containers, the document root, and screen-reader-only text are already excluded |
| `dom.visiblePointRatio` | Fraction of a 19x19 grid covered by real content |
| `dom.innerTextLength` | Visible text length |
| `runtime.budgetExceeded` | Some states were skipped |
| `runtime.timing` | Where the run spent its time; see below |
| `runtime.notes` | Degradations such as a `load` event that never arrived, or images that never finished decoding |

`runtime.timing` always carries the same keys, with `null` for anything a failed navigation never reached. It exists to answer "why was this slow", which the total elapsed time cannot:

| Field | Meaning |
| --- | --- |
| `browserProfile` | `reused` when this run inherited a warm cache from an earlier one, `fresh` on the session's first capture, `throwaway` when another capture held the profile lock, `unusable` when the profile had to be discarded |
| `cachedResources` / `externalResources` | How many CDN resources came from cache. `0` on a `reused` profile means the cache is not working |
| `launchMs` | Browser startup, paid once per run |
| `gotoMs` | Navigation until `DOMContentLoaded` |
| `firstContentfulPaintMs` / `domContentLoadedMs` / `loadEventMs` | Browser-side milestones. A large gap between paint and load means scripts kept working long after the page was already visible — that work is not waited for |
| `loadWaitMs` / `waitMediaMs` / `fontsReadyMs` | The three waits after navigation. Any of them sitting at its ceiling means that condition was never met and the capture went ahead anyway, which the notes also say |
| `captureItems` | How many states or export entries were captured. Everything below is a total across them, so divide by this for the per-item cost |
| `captureConcurrency` | How many tabs shared the capturing, `null` when it ran serially. Above 1 the totals below add up across tabs and so exceed the wall time they occupied |
| `captureActionMs` | Driving the page between items — export actions and their settling wait, or a state's actions and `waitFor` |
| `captureSettleMs` | Re-checking media and fonts before each shot. This scan walks every element in the document, so it grows with page size rather than with what is being captured |
| `captureProbeMs` | Measuring the target element and the DOM checks |
| `captureShotMs` | Rasterising and writing the images. Headless Chromium has no GPU, so this is CPU work and scales with pixel area |
| `overviewMs` | Tiling the contact sheet, which happens after the last item and is pure CPU |

On a multi-page export these five usually outweigh everything above them. When they do, `captureSettleMs` and `captureShotMs` are the two to compare: the first grows with how much page there is, the second with how many pixels each shot covers, and they call for opposite fixes.

`truncated` appears wherever a list was capped, with the number omitted.

## Interpreting The Result

Deliberately not covered here. `verify-design` holds the thresholds, the blocking-vs-judgement split, and the fix-and-recapture loop — including the parts this script structurally cannot check, such as whether animations were implemented at all.

Two facts about the output are easy to misread, so they belong with the schema:

- **Judge `network.external` against the selected production skill.** A website built to the system prompt's HTML Design Standards normally loads Tailwind and CapCut Base Runtime, and may load Lucide or Google Fonts. `presentation-slides` requires CapCut Base Runtime and PPT Runtime, plus whatever that deck itself pulls in for motion or type.
- **A clean report proves only that nothing crashed.** Layout, typography, colour and intent are visible solely in the screenshots.

## Pitfalls

- **Slide decks need `--motion preserve`.** Freezing animations breaks frameworks that hide inactive slides with opacity or transform, and every slide ends up stacked on top of the others.
- **If the capture shows duplicated content, every nav item highlighted at once, or a collapsed carousel,** suspect the scroll-reveal default. To keep entrance elements from being captured while still `opacity: 0`, the script both makes every `IntersectionObserver` fire immediately and forces common scroll-reveal classes (`.reveal` → `.active`, and similar) through a one-shot page sweep — which can also trip pages that use the same API for lazy loading, scrollspy or slide tracking. Re-run with `--reveal natural` and judge the page from that capture instead.
- **A full-page / `body` export that is blank below the fold usually means scroll-reveal.** Those sections start at `opacity: 0` until a scroll listener adds `.active`; capturing from the top never trips them. The default `--reveal force` is meant to finish them before the shot — if you turned it off, turn it back on.
- **Changing `viewport` between states does not re-run page scripts.** Responsive logic that reads the width once at startup needs `reload: true`.
- **Raising `deviceScaleFactor` costs roughly what the extra pixels suggest, and how much depends on the page.** Delivery defaults to 2 because 1 looks soft on a high-density screen; the price on a twenty-page deck in the sandbox was 41.9s and a 7.9 MB zip at 1 against 56.4s and 27.1 MB at 2. A lighter deck measured almost no difference between the two, so do not assume either result transfers — read `captureShotMs` from the run in front of you.
- **A deck's export target is sized to fit the viewport, not to its authored size.** The Slide Deck SDK wraps each slide in a stage that shrinks to fit, so a deck authored at 1920x1080 comes out smaller than that under either default viewport — already downsampled before `--deviceScaleFactor` applies. Pass `--viewport 2560x1440` to let the stage reach its native size when the extra pixels matter more than the render time.
- **One export entry failing does not cost you the others.** A shot times out when its target never holds still, since the capture waits for two consecutive frames with the element in the same place. That entry ends up with an empty `screenshots` and an `error`, and the run carries on. A `no screenshot for N of M export entries` note names the missing labels. Read it before treating the set as complete: a deck missing its fourth slide looks exactly like a whole one otherwise.
- **A capture still happens when navigation times out.** The script waits for `domcontentloaded`; if that never arrives it notes `navigation did not reach domcontentloaded within Nms` and captures whatever had rendered, because a page stalled on one blocking script is usually still worth looking at. Treat that note as a strong hint that anything missing from the image is missing because the page never finished, not because it was built wrong. A navigation that fails outright — connection refused, bad address — still aborts with no screenshot, since there would be nothing on the page to see.
- **A cold browser start can take several seconds.** The first state always runs even if the budget is already spent, so a slow start degrades rather than produces nothing.
- **The first capture of a session is the slow one.** Runs share a browser profile in the system temp directory, so the CDN stack is downloaded and compiled once and reused afterwards. Nothing needs to be passed in to get this, and nothing breaks without it: a locked or unusable profile silently degrades to an uncached run. `runtime.timing.browserProfile` says which happened, and a `browser profile not shared` note gives the reason whenever it degrades. The profile keys on the browser binary and on the user running the script, so upgrading the image starts a new one rather than feeding stale compiled code to a different engine, and two identities sharing one temp directory do not lock each other out.
- **If the script reports `playwright unavailable`,** install it in the sandbox with `python -m playwright install chromium`, or pass `--browser-executable` to an existing Chromium binary.

## Warm-up (sandbox boot only)

This section is for whoever builds the sandbox image. **The agent never runs this command.**

`capture.py warm` pays the cold-start cost up front instead of charging it to the user's first design. It opens a handful of pages on the same shared profile a capture would use, waits for them to load, and exits without writing a single image — what it leaves behind is the browser's HTTP cache and V8 code cache, which is the whole point. Measured locally, a first `export` of a ten-slide deck drops from 4.6s to 3.0s after a 2.8s warm-up, with `gotoMs` falling from 629ms to 282ms.

```bash
python {skill-dir}/scripts/capture.py warm \
  --fixtures /opt/capcut/warmup-html \
  --workspace /workspace --latest 3
```

| Flag | Default | Notes |
| --- | --- | --- |
| `--fixtures` | — | A directory of warm-up pages baked into the image; repeat the flag for several |
| `--workspace` | — | Root to scan for recently edited pages; ignored when absent or empty |
| `--latest` | `3` | How many of the workspace's most recently modified pages to open |
| `--page-timeout-ms` | `15000` | Navigation ceiling per page |
| `--budget-ms` | `60000` | Ceiling for the whole warm-up; remaining pages are reported as `skipped` |

Fixtures come first and the workspace second, so a tight budget drops the pages that matter least. Fixtures are the ones worth curating: they should request every CDN origin a real deliverable does — the CapCut runtime, Tailwind, Google Fonts, Lucide — because a page that only exercises the browser leaves the network stack as cold as it found it. They do not need to look like anything.

Warming is deliberately serial and takes no `--concurrency`. Parallel tabs only pay off during rasterising, and this command never rasterises.

Read `warm.ok` to know whether it worked; exit code 1 says the same thing, so an entrypoint that must not fail should end the line with `|| true`. Two things turn it false. One is warming a throwaway profile, which happens when a capture already holds the shared profile or its root is not writable — nothing gets cached and the notes name the reason. The other is a fixture that requests its own files and does not get them, counted in `brokenFixtures`: a `404` still counts as a successful navigation, so without this check a mistyped path would warm nothing and report success forever.

Resources that fail are split by origin, because the two cases call for different reactions. `failedLocal` counts a page's own files and means the image was assembled wrong — always actionable, so fixtures failing this way fail the run. `failedRemote` counts CDN resources that never arrived, which leaves them uncached and is worth investigating, but it does not fail the run: a flaky origin would otherwise turn every boot red. Workspace pages never fail the run either — half-finished work is what a workspace is for.

Missing directories are not failures: an empty workspace on a fresh sandbox is the normal case, and the command says so in the notes and exits 0.

Run it to completion before accepting traffic. It holds the shared profile lock while it runs, so a capture that starts too early gets pushed onto a throwaway profile and loses the very cache being built for it. Confirm it took by checking the next capture's `runtime.timing`: `browserProfile` should read `reused` and `cachedResources` should be above zero.
