---
name: presentation-slides
description: Codex Desktop local tasks only. Create and edit HTML presentations using the CapCut Slide Deck SDK.
---
# Presentation production

## Desktop availability

Use this skill only when the current task is in Codex Desktop and runs locally on the same computer as the desktop app. If either condition cannot be confirmed from the host context, ask the user to continue in a local task in Codex Desktop and stop before any CapCut account check or presentation work. The presence of a shell or browser alone does not establish local Desktop execution.

## Account connection before creation

Confirm the CapCut account authorization before starting a new deck's clarification, outline, asset preparation or HTML production, including HTML-only decks. Reuse a successful protected `capcut_creation` tool result from this task unless a later authentication failure invalidated it.

Otherwise, call `capcut_get_profile` with empty arguments (`{}`) to verify the current CapCut authorization:

- Success: continue the PPT workflow in this task.
- An MCP authorization challenge: follow the sibling [mcp-auth](../mcp-auth/SKILL.md) skill's **Plugin Version Check Before Login Diagnosis** and **In-App Browser Login**, including its error recovery and completion checks. After successful OAuth completion, retry `capcut_get_profile` once and resume the original PPT request on success; retain the brief and any confirmed answers.
- An unavailable profile tool after native discovery, or a lookup failure without an authorization challenge: report the concrete blocker and pause deck creation. Tool availability and profile service failures do not establish that reauthorization is required.

Discover other protected business tools when the deck actually needs them, such as for image generation. Do not invoke material search solely to test login or enter New-Task Handoff solely because unrelated account tools are absent. Local editor capabilities do not establish CapCut account authorization.

## Codex host operations

Before production, read [Codex host integration](references/codex-runtime.md) for clarification, local editor commands, and capture setup.

Before the first verification capture or a user-requested native file export, follow the shared [capture and export environment](references/codex-runtime.md#capture-and-export-environment) check; reuse the same environment for both operations. In commands, resolve `<capture-html>` to the [capture guide's directory](references/capture-html/guide.md).

HTML is the default deck format. Claim native PPTX only when a delivery/export tool produced it.

Before planning visuals, read the internal [design guidance](references/design-aesthetics/guide.md). Reuse already-read guidance. Complete the content outline before creating the design charter or slide compositions.

### Default delivery and optional file export

Deliver the editable HTML deck through the local editor. A request to create a PPT or presentation does not itself request a `.pptx` file. Native file export is optional: the user can trigger it in the editor, or explicitly ask the agent for a PPTX/PDF/PNG download. Do not run a native export automatically after writing HTML, as delivery preparation, or to complete verification. An audited HTML deck opened in the editor is a complete delivery without a native file.

Before first opening the editor, initialize analytics using `prepare_local_tracking({"business_type":"ppt"})` and the private context-file handoff in [Editor analytics initialization](references/local-editing.md#editor-analytics-initialization). Revisions reuse the running editor's context; analytics availability does not block local creation or editing.

## Required runtime contract

Every deck uses the CapCut Base/PPT runtimes. In this Codex plugin the local editor injects the pinned runtimes; omit online SDK script tags from authored HTML to avoid duplicate loading. Before delivery, inspect the complete saved source for the `cc-doc` structure and use the local artifact capture to check runtime loading. A thumbnail alone does not verify integration or playback. If preview fails, report it as unverified instead of claiming the deck is ready to present.

## Resume before restarting

Reuse confirmed intent, source ledger, outline, charter, assets and target path. Reuse completed clarification and planning. Focused edits update only affected work; new variants use separate files and relevant identity anchors.

## Establish content before design

Read supplied text, files and accessible links before proposing a count. Record claims, source locations, numbers/units/dates, certainty, required points and attribution restrictions in a compact ledger. Preserve qualifications and exact user copy. Never invent facts, quotes, capabilities, metrics or sources. Without evidence, use qualitative creative copy or obtain sources; a topic alone does not support technical claims. Report unreadable sources without claiming inspection.

## Clarify once

For a new deck, resolve slide count, aspect ratio and copy language before planning or production. Use the host's [native clarification form](references/codex-runtime.md#native-clarification-form). Reuse supplied values and previous answers. Ask once for unresolved information that materially changes the work. Skip a new form for a complete brief, focused edits, an already completed clarification, or an explicit request to proceed without questions. Wait for required answers before dependent planning, then resume without repeating the form.

Ask additional questions only about unresolved content, audience, or style; do not repeat supplied information. Follow the active host tool's schema and keep the form concise. Offer short choices where useful and allow the user to delegate soft preferences. Infer optional choices when appropriate, but do not treat a blank response as an answer to a required question. Do not ask users to choose universal masks or layout devices.

Support only 16:9 and 4:3; default to 16:9. Language controls slide copy, not conversation. Honor confirmed values. If sources cannot support the requested count, first restructure existing facts without padding; if still blocked, ask one question about fewer slides or additional sources, not another creative form. Never fabricate content or silently change the count.

## Content outline

Plan each slide's message, required copy and ledger evidence in narrative order, without layout or typography decisions. Honor count, ratio and language; covers, chapters and closings count toward the total. Do not force an agenda into a short deck. Share the outline in commentary before planning the visual direction.

## Design around approved content

Apply the already-loaded design guidance to the charter, per-slide composition, diversity, CJK typography and design recipes. Choose composition and pacing from each slide’s message and the requested style. Repetition is valid for comparisons and coherent series; there is no quota for masks, shapes, color changes or hero numbers. Numeric leads must already appear in the outline. Prefer meaningful photography, product imagery, illustrations or diagrams when the subject needs them; do not replace the subject with generic geometric decoration merely to avoid asset generation. HTML-only decks remain appropriate for typographic or data-led briefs. Read CSS recipes only for planned treatments. Before writing HTML, share a concise visual direction and per-slide composition summary in commentary. Continue after each planning update unless the user requested approval. Reuse completed planning on resume or focused edits.

## Local assets and HTML composition

### Files and paths

#### Design directory and filenames
Keep each complete deck in `p/{subject}/`, using a descriptive lowercase-kebab-case subject name. Store requested independent variants as separate `{subject}-{style}.html` files; do not use `index.html` or overwrite another variant. Direct edits update the selected existing file. Reuse code while making the requested creative differences substantive; explicitly requested comparisons or theme switching remain allowed.
Standalone image generation or editing outside a complete design requires no subject directory. Keep authored CSS/JS in the design HTML while preserving the scene's required runtime/CDN contract.

#### Runtime assets versus generation references
Keep required local runtime or packaged dependencies in the design's `assets/`. Copy dependencies reused from other subjects, including relevant historical assets; the finished design must not depend on another subject's local files. Copy only what the current design needs.
Generation-only references need no copying: pass the supplied source path directly. An identity anchor used only as a generation reference may remain in its original location. When editing an asset loaded by the design, edit its local copy; a reference-only tool may still read the original.

#### HTML resource paths
Resolve local resource URLs relative to the HTML file, not the tool's working directory. Use `./assets/{filename}` only when `assets/` is beside the HTML file. Tool arguments use actual paths in the format accepted by that tool; never construct upload paths.
For `p/pet-store-poster/pet-store-poster-modern.html`, a sibling asset at `p/pet-store-poster/assets/bg.png` is referenced in HTML as `./assets/bg.png`. Recompute the relative path if the HTML moves into a subdirectory. Verify required local resources resolve before delivery.

#### Creating directories
Do not create a directory separately when the actual write operation already creates its parents. If a copy operation requires the destination directory to exist, create it within that operation. Do not assume every tool creates parent directories.

### Image ingredients
Choose HTML-only or image-assisted composition within the requested deck; these are implementation choices, not extra deliverables.
Follow the shared [image coverage and reuse](references/image-ingredients.md#coverage-and-reuse) rules when planning and checking image-bearing slides; keep the page-to-asset mapping through generation-card continuations.
HTML/CSS renders authored page copy. Generate backgrounds/decorations without text, letters, numbers, watermarks or signage; leave clear space where page copy will sit. Preserve requested final logos, screenshots and product photos with their existing text. Do not replace an approved wordmark with arbitrary HTML typography, or place a reference-only wrong subject as a final asset.
Choose generated image dimensions from the layout slot and current tool parameters. Use supported segmentation when a transparent cutout is needed; do not silently substitute white for transparency. Upscale only when needed.
Mark ingredient-only generations is_intermediate_asset: true when supported. Explicitly requested image outputs remain final (false or unset), even when also used by the page/video. Follow the user's output count and the tool's batching capabilities; the requested number of decks or directions does not set the number of image ingredients needed within them. Do not bind one direction to one call or add unrequested group shots.
Reuse identity anchors as references for continuity across the needed images; create missing anchors before dependent generation. Multiple dependency levels are possible: batch only ready independent work, not a mandatory two-wave pipeline. Prepare an asset before markup that needs its actual output; unrelated work may proceed. Before delivery, all required image slots must be fulfilled and local resources must resolve, or their blocker must be reported without claiming completion.
When editing a page asset, operate on the copy the page consumes; a reference-only tool can still use the original source. Do not regenerate unaffected assets just because an HTML edit was requested.

## HTML standards for slide deck

- Every deck is built on the **Slide Deck SDK**. The local host injects it; do not embed another copy in the HTML file.
- All slides MUST be wrapped in the `cc-doc` label, the Slide Deck SDK will parse and render them.
- Each `section` in the `cc-doc` is a slide, write the speaker notes in literal text to the `data-speak-note` property.
- Use vanilla HTML and CSS only, each slide MUST be written in static DOM elements, no custom JavaScript, no variables.
- **You write slides, not a deck.** Paging, chrome and export all belong to the SDK — see below.
- Declare the deck's aspect ratio with `data-aspect-ratio` on `cc-doc` — **only `"16/9"` and `"4/3"` are supported**.
- **Design every slide against the fixed canvas** for that ratio — see below.
- **Scope all CSS to your own slides.** Never write bare tag selectors like `section { … }` — see below.

### What the SDK does, and what you must not build

At runtime the SDK reads your slides out of `cc-doc`, renders **one at a time** into its own stage, and supplies everything around them: the prev/next controls, the pager, keyboard navigation, the thumbnail strip, fullscreen presentation, and the export protocol. A deck arrives complete the moment the sections are on the page.

So your file contains slides and nothing else. Each of these is already provided, and building your own does not add to the SDK's — it collides with it:

🚫 **No navigation UI.** No prev/next buttons, no pager dots, no toolbar, no keyboard handlers. Yours renders on top of the SDK's, and both are visible at once.

🚫 **No slide router.** Never toggle an `active` class, never track a current index, never expose a state setter like `window.setPage`. The SDK decides which slide is showing; a second owner of that decision fights it every time the user navigates.

🚫 **No visibility state on the slide `section`.** No `opacity: 0`, `display: none`, `visibility: hidden`, or `position: absolute; inset: 0` waiting to be switched on by a class. The SDK never adds your class, so every slide styled that way is permanently blank — in the stage, in thumbnails, and in the exported file.

🚫 **No export protocol.** Do not declare `window.__capcut_export__`, do not add `data-export-target`, do not read `?export=true`, do not write `body.export-mode` rules. The SDK mounts the protocol itself after render. A deck is fixed-canvas and therefore looks like it qualifies for the export protocol you know from the general HTML standards — it is the one surface exempt from it, because the work is already done.

🚫 **No wrapper around `cc-doc`.** It goes directly inside `<body>`, with no sizing, centring, background, shadow or rounded-corner container around it. The SDK re-parents your sections into its own tree, so a wrapper keeps its styling and loses its contents — you get an empty decorated box next to the real deck.

The pattern all five come from — a fixed-size stage holding absolutely-positioned pages, an `active` class, arrow-key handlers, dots along the bottom — is how a standalone HTML deck works. It is the right answer to a question nobody is asking here. The SDK is the presentation framework; write only what it renders.

**Re-read your own source before you call the deck done**, looking for those five specifically. None of them shows up in a screenshot of the first slide: a hand-built router keeps slide 1 visible, custom controls look deliberate, and a wrapper looks like framing. They surface later — as a deck that will not advance, slides that export blank, or two sets of controls on screen at once.

### Aspect ratio & fixed canvas

Set the ratio once, on the `cc-doc` wrapper. It applies to the whole deck; slides cannot have individual ratios.

```html
<cc-doc data-aspect-ratio="16/9"></cc-doc>
```

Only `"16/9"` and `"4/3"` are accepted. Declare it explicitly on every deck rather than relying on the default, and pick it up front — switching later means re-laying out every slide.

The SDK renders each slide into a container of that ratio and scales it to fit. The container's pixel size differs per surface — editor stage, thumbnail strip, fullscreen presentation, export — so **the slide is never the size of the viewport**.

Design against the fixed canvas for the declared ratio, and express every dimension, font size, and spacing value in `px` against it. The SDK's scaling keeps the whole composition proportional.

| `data-aspect-ratio` | Canvas        |
| ------------------- | ------------- |
| `"16/9"`            | 1152 × 648 px |
| `"4/3"`             | 1152 × 864 px |

Both canvases are 1152 px wide, so only the vertical space changes: switching to `4/3` gives you 216 px more height, not a wider stage. Horizontal type scale and column widths carry over between the two; vertical rhythm does not.

🚫 **Never use viewport units** (`vw`, `vh`, `vmin`, `vmax`) or viewport-dependent percentage height chains anywhere in a slide. A `section` styled `width: 100vw; height: 100vh` matches the browser window, not the SDK's container: it overflows in thumbnails and leaves the stage half-empty in fullscreen.

🚫 **Never set `width`/`height` on the slide `section`** — the SDK owns those. And skip media queries and responsive breakpoints entirely: there is one fixed canvas and it does not reflow.

### Scope every selector with a slide class

Two facts drive this rule:

1. `cc-doc` is a **parse-time wrapper only**. The SDK reads your slides out of it and re-parents them into its own render tree, so `cc-doc` does not exist in the final DOM — it is useless as a CSS scope, and so is any selector that depends on ancestors above the `section`.
2. The SDK's own render tree uses `section` and other generic tags for non-slide content, so a bare type selector leaks out of your deck and restyles the SDK's UI.

The only reliable hook is a class **on the slide `section` itself**, because it travels with the element when the SDK re-parents it.

🚫 `section { padding: 64px }` — leaks into SDK internals.
🚫 `cc-doc section { padding: 64px }` — matches nothing after render.

✅ Class on every slide, every selector rooted at it:

```html
<section class="slide" data-speak-note="..."></section>
```

```css
.slide {
  padding: 64px;
  background: #111;
}
.slide h1 {
  font-size: 56px;
}
.slide *,
.slide *::before,
.slide *::after {
  box-sizing: border-box;
}
```

Every rule you write must start with `.slide` (or another class you put inside the slide). Never write a bare `*` reset, and never style `html` / `body` — those reach the SDK's own chrome. That last one covers utility classes too: `<body class="flex items-center justify-center min-h-screen bg-slate-900">` styles the body just as surely as a CSS rule does. Leave `<body>` bare.

Example:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    ...

    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
    <!-- Codex local editor injects the packaged Base/PPT runtimes. -->

    ...
  </head>
  <body>
    <!-- Wrap all slides in `cc-doc`, the Slide Deck SDK will parse and render them. Each `section` is a slide, write the speaker notes in literal text to `data-speak-note` property -->
    <!-- `data-aspect-ratio` sets the ratio for the whole deck: only "16/9" or "4/3" -->
    <cc-doc data-aspect-ratio="16/9">
      <section
        id="slide-0"
        class="slide"
        data-speak-note="speaker notes for this slide"
      >
        <!-- slide content -->
      </section>

      <section
        id="slide-1"
        class="slide"
        data-speak-note="speaker notes for this slide"
      >
        <!-- slide content -->
      </section>

      ...
    </cc-doc>
    <!-- Nothing else belongs in `body`: no wrapper around `cc-doc`, no controls, no scripts -->
  </body>
</html>
```

Load only chosen Google Fonts families/weights, at most two families; embed supplied fonts with base64 `@font-face`. Use inline SVG icons, without Lucide initialization JS.

## Slide animation

Use suitable SDK entrance motion for new decks or motion-affecting edits. Honor static/no-motion and reduced-motion settings; do not use website motion.

Slides are animated **declaratively** through the SDK's animation protocol. Never hand-roll a JS toggler or custom timeline, and never add or remove animation classes from script — the artifact stays static DOM, the runtime drives playback.

### CSS-first ownership

**The artifact owns all motion**: `@keyframes`, `transform`, `opacity`, `animation-name`, `duration`, `delay`, `timing-function`, `direction`, `fill-mode`, `iteration-count`. The runtime owns **only orchestration** — it activates targets when their step becomes current and sequences the resulting `CSSAnimation` handles.

So: **an element will not move unless you define the motion yourself**, either as `@keyframes` in the deck's `<style>` or via a CDN library like animate.css. To change an effect, edit the CSS — there are no runtime timing knobs.

### Attribute protocol

| Attribute                 | Required | Meaning                                              |
| ------------------------- | -------- | ---------------------------------------------------- |
| `data-cc-animation-class` | Yes      | Classes the runtime adds when the element activates. |

Name the effect in `data-cc-animation-class` and define that class in CSS. That is the whole protocol:

```html
<style>
  @keyframes fade-in-up {
    from {
      opacity: 0;
      transform: translateY(24px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  .fade-in-up {
    animation: fade-in-up 600ms ease-out both;
  }
</style>

<h1 data-cc-animation-class="fade-in-up">Quarterly results</h1>
```

🚫 **Never pre-apply animation classes in the element's own `class`.** They play at DOM parse, so the motion burns off in thumbnails and on un-navigated slides. Activating at the right moment is the runtime's entire job.

### The element must be visible without the animation

**Put the hidden state inside the `@keyframes`, never on the element itself.** Write `opacity: 0`, `visibility: hidden`, `display: none` or an off-canvas transform in a rule that applies to the element, and the content is one missed activation away from being invisible for good — animations do not play under `prefers-reduced-motion: reduce`, and export and thumbnail rendering disable them outright.

```css
/* ✅ transparent only for as long as the animation is running it */
.fade-in-up {
  animation: fade-in-up 600ms ease-out both;
}

/* 🚫 transparent whenever the animation does not play, which is most of the
   ways this deck gets rendered */
.fade-in-up {
  opacity: 0;
  animation: fade-in-up 600ms ease-out both;
}
```

Titles, body text, charts and key images must be legible the moment the slide renders, with or without motion. Reserve entrance animation for how content _arrives_, never for whether it is there.

## Writing a long HTML file in batches

Apply when the planned file may exceed a single reply/tool argument limit.
Estimate size before writing. For more than roughly twelve slides/sections, six to ten units per pass is a starting estimate, not a fixed quota; reduce it for dense units or smaller limits.
Write a valid first document with the planned styles, initial units, one unique <!-- BATCH-ANCHOR --> immediately after the last unit, and closing tags. Keep the file syntactically valid throughout.
Append serially by replacing the known anchor with the next units followed by the anchor. Omit the anchor in the last pass. Do not issue multiple passes in one reply when they share the output budget that required batching.
Do not reread a known unchanged anchor merely to confirm it. After an edit failure or evidence of external change, inspect and recover only the failed part. Do not restart with an overwrite that discards successful batches. Additional necessary styles may be edited safely rather than being omitted to preserve the initial plan.
Deliver and audit only after all requested units are present and the anchor is removed. Progress messages follow the shared communication policy, not a sentence before every batch.

## Production and delivery

Keep the confirmed count, ratio and language. Prepare assets before dependent markup; finish all slides before delivery or audit. Apply the SDK, animation, asset and batching rules above.

### First delivery
Check the complete HTML and start the local editor service using the [Codex delivery steps](references/codex-runtime.md#ppt-runtime-and-delivery). Use the returned `artifactUrl` for verification. Fix confirmed defects and verify the final file, then open the returned editor `url` for the user.

### Editing an already delivered deck
Reuse the existing plan and update only the affected content and compositions. Apply the revision through the [local editor commands](references/local-editing.md) so the editor refreshes from the saved file. Verify that file and include its current editor link in the reply.

### Completion
Complete delivery when the final file passes the required checks and the user has its editor link. Report any missing verification dependency or editor failure that prevents delivery.

## Verification

Verify a deck with the `export` capture only. **Do not run the `states` capture on a deck.** Here `export` means rendering slide screenshots and diagnostics for inspection. Run the command below without delivery/packaging flags; it does not require or authorize generating a PPTX.

```bash
"<python>" "<capture-html>/scripts/capture.py" export \
  --url "<artifactUrl returned by ppt-local.mjs open>"
```

The deck's frame — paging, the stage, which slide is visible — belongs to the SDK, not to you. Driving those states by hand tests the SDK rather than the thing you wrote, and it needs `--motion preserve` plus hand-written actions to do badly what export does correctly: export enumerates one entry per slide, loads under `?export=true`, and renders one inspection image per slide. This checks the slides on the SDK export surface; it does not by itself prove interactive navigation works. Check SDK integration and authored animation in source. Do not test SDK editor navigation or playback during creation; integration replay belongs to runtime development tests.

That single run still carries the diagnostics the general gate asks for. The `load` block holds `pageErrors`, `console` and the whole `network` result, so a dead script or a missing local asset surfaces there as usual. Two signals are specific to this surface:

- `export.defined: false` means the expected export protocol is unavailable at capture time; inspect runtime loading/initialization and capture diagnostics, including `network.failed` and `network.httpErrors`. It never means you forgot to declare the protocol; declaring it yourself is prohibited.
- An entry count below your slide count requires checking direct `section` children of `cc-doc`, runtime initialization, capture diagnostics and capture completeness; the count alone does not establish the cause.

**When the user supplied source material, read and complete the internal [content verification](references/verify-content/guide.md) before the visual gate opens.** The export screenshots show you a slide that renders correctly; they cannot show you that its numbers came from somewhere.

Then read and follow the internal [visual verification](references/verify-design/guide.md): read the `overview` contact sheets **one sheet per turn**, scanning the four slides on each against its five sweeps and writing their verdict lines before opening the next sheet. A 16:9 slide tiles at full size on those sheets, so the sheet is the real read rather than a preview of one — open an individual export screenshot only when a tile actually leaves you unsure. Scan for breakage, then check the rendered slide against the brief: style fidelity, focal hierarchy, readable body copy, useful imagery and continuity. A composition plan does not prove the output looks right. Correct weak hierarchy or missing subject imagery without replacing the accepted direction.

One field is genuinely absent in export mode — `states[].dom` — so a broken image shows up only in the screenshot itself and in `network.httpErrors` with `external: false`. Text overflow does not depend on it: `export.entries[].layout` scans each slide for text reaching past the slide edge and for two text blocks landing on top of each other, which is what an overrunning block does on a canvas that cannot scroll. Each finding carries a `box` in the exported image's own coordinates — go there in the screenshot and judge. It is a pointer, not a verdict: a heading you deliberately locked into a caption measures the same as an accident, and two empty arrays mean nothing was measured rather than that the slide is clean.

The animation audit still happens in your own source, because export freezes motion by design.

Before delivery, remove unsupported quantitative claims, dates, commitments and invented citations even when no source file was supplied. Use qualitative wording for unknown facts; label illustrative data explicitly only when the user requested examples. Check confirmed slide count, ratio, mandatory copy, resources and overflow. Complete [content verification](references/verify-content/guide.md) for supplied sources before [visual verification](references/verify-design/guide.md).

## Dependency failure

Read required guidance from the linked packaged files with the available file tools. Reuse guidance already read; after truncation or task-scoped reload, restore required content only.
