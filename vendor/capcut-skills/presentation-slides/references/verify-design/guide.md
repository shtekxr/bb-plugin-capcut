---
name: verify-design
description: "Verify the rendered deck and its generated assets before final delivery. Check for visual defects, failed resources, runtime errors and export behavior. Run content verification first when the user supplied sources."
---

# Verify Design

## Codex host operations

Apply [Codex host integration](../codex-runtime.md) for file/image readers, delivery operations and capture paths. For SDK slides, the local host's pinned Base/PPT runtime fulfills the runtime dependency below; inspect its actual load errors instead of adding online SDK tags to authored HTML. Use the presentation skill's export-only creation audit; SDK navigation/playback tests remain outside this gate.

You wrote it, so you are the worst judge of it. This gate replaces "it should be fine" with evidence.

Verify the final saved deck for both first delivery and revisions. Fix blocking defects and recapture the affected slides before sharing the editor link.

Two things produce that evidence: **rendering** the page to see what the browser actually did with it, and **looking at** each generated asset rather than trusting the prompt you sent. Everything below turns that evidence into a pass or a fix.

**Precondition — if the user supplied source material, has `verify-content` already run?** This gate reads pixels: it cannot tell a sourced figure from an invented one, and a page of fabricated numbers passes every sweep below. When sources exist and that audit has not run, read [content verification](../verify-content/guide.md) and finish it first. Nothing here substitutes for it.

## Route To The Right Section

| Deliverable                       | Sections to run                                       |
| --------------------------------- | ----------------------------------------------------- |
| HTML only (Route 1)               | A, then C                                             |
| HTML + generated assets (Route 3) | B for each asset, then A on the composed page, then C |

The composed page is the real deliverable. An asset that looks good alone can still ruin the layout it sits in, so section A always runs last and always wins.

**A standalone generated image (Route 2) does not come here.** It was displayed to the user the moment it was generated, so they are already looking at the thing this gate would audit. Judge it as you produce it and move on.

---

# A. HTML deliverables

## A1. Capture the evidence

Read the internal [capture instructions](../capture-html/guide.md) and use their scripts to render the page. Start with one smoke capture, no states:

```bash
python "<capture-html>/scripts/capture.py" \
  --entry p/{subject-name}/{subject}-{style}.html
```

Read that skill's SKILL.md when you need multiple states, per-section clips, or viewport switching. The rules below refer to fields in the JSON it prints on stdout.

Then add one state per behaviour the artifact promises. A page with a menu, a tab bar and a mobile layout needs three more states — otherwise you are only verifying the part that happened to render first.

**A production skill may define its own capture plan, and when it does, that plan replaces the two paragraphs above.** Some deliverables are rendered by a runtime that owns navigation between states; driving those states by hand tests the runtime rather than the artifact, and the skill for that surface names the capture that does test it. Everything else in this section still applies to whichever capture you ran: the same blocking rows, the same runtime contract, and the same obligation to look at every screenshot. If a plan like that leaves a field out of the report, the skill says which one and what replaces it.

### What this gate is for

Two things, in this order:

1. **The page loaded and ran without errors** — failed requests, dead scripts, missing local files. A2 through A4.
2. **The rendered result is not visibly broken** — content out of its container, elements colliding, text that ran out of room. A5.

**That order is causal, not just a ranking.** A failed webfont reflows text until it overruns its box. A 404 image leaves an empty frame. A script that threw leaves a whole section unrendered. Read the error fields first and you know whether a defect on screen has an off-screen cause; look at pixels first and you can spend a fix on a layout that was never wrong.

**What this gate deliberately does not do is grade the design.** Composition variety, type scale, surface interest, whether the deck is visually monotonous — none of that is judged here. Those belong to the plan, where changing them is cheap, and ultimately to the user, whose reaction is worth more than yours on your own work. Do not spend this pass forming an opinion; spend it finding breakage.

### Reading the images

**After the error fields, `read_file` the capture images — every one of them reaches your eyes or the gate did not happen.**

- **When the capture wrote `overview` sheets, read those, one sheet per turn.** Not in parallel, not several in a turn. Open one, work through the four pages on it and state a verdict for each, then open the next. The sheets tile at most 2×2 and stay under the height at which `read_file` would shrink them, so for a fixed-canvas set each tile is already the full-size image, four to a sheet.
- **When there is no overview, `read_file` every screenshot**, again one at a time, saying what you found in each before opening the next.
- **Open an individual `screenshots` path only when a tile actually leaves you unsure** — small type you cannot resolve, a suspected collision, a colour you cannot judge at tile scale. It is an escape hatch, not a second pass over everything.

**One image per turn is the whole mechanism, and it is worth the round trips.** Four pages is about as much as you can actually examine before the earlier ones become an impression rather than a memory. Open five sheets at once and you will produce twenty confident lines about twenty pages you summarised instead of read — which is exactly the failure this gate keeps having, dressed up as thoroughness.

That tool returns an image as something you can actually see, and it is the only way a screenshot reaches your eyes — a path in the JSON is not a look at the design. Nobody has to ask you to do this; auditing your own output is the whole point of this gate.

**Clean error fields are a precondition for looking, never a substitute for it.** This is the most common way this gate fails: the JSON comes back with empty arrays, that reads like a verdict, and the deliverable ships without anyone having seen it. Empty arrays mean the page did not crash. They say nothing about what it looks like.

## A2. Blocking defects — fix, then capture again

Every row here is a defect even when the screenshot looks perfect. Do not weigh these against how good the design looks; a page that throws on load is broken regardless of how it photographs.

| Signal                                                                                            | What it means                                                            | What to do                                                                              |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `pageErrors` non-empty                                                                            | Real uncaught exception or unhandled rejection                           | Read the stack, fix the code                                                            |
| A dependency mandated by the selected production skill appears in `network.failed` / `httpErrors` | Required styling, icons, fonts, or runtime did not load                  | See A3 and validate against the dependency contract of the skill that produced the page |
| `network.httpErrors` with `external: false`                                                       | A local path is wrong or the file was never created                      | Correct the path, or generate the missing asset                                         |
| `network.failed` with `external: false`                                                           | Local resource unreachable                                               | Same as above                                                                           |
| `dom.brokenImages` non-empty                                                                      | An `<img>` resolved to nothing                                           | Fix `src`, or produce the asset — never ship a placeholder                              |
| `visiblePointRatio < 0.05` and `innerTextLength < 20`                                             | Blank page                                                               | Check `pageErrors` first; a script almost always died before render                     |
| `actions[].ok: false`                                                                             | The selector is wrong or the element never became interactive            | Fix the selector, or fix the interaction it was meant to prove                          |
| `waitSatisfied: false`                                                                            | The expected state never appeared — the interaction silently did nothing | Open that screenshot to see where it stalled                                            |
| `states[].error` present                                                                          | That state could not be captured                                         | Usually a bad `clip` selector                                                           |

## A3. Validate The Selected Runtime Contract

The dependency stack comes from the production skill that created the artifact. Do not impose one stack on every HTML surface.

For a website or other plain HTML page, whose stack the system prompt's HTML Design Standards define:

| Host                                        | Carries                                    | If it fails                                                                       |
| ------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------- |
| `cdn.jsdelivr.net`                          | Tailwind browser build and optional Lucide | A requested dependency failing is blocking                                        |
| `sf16-web-login-neutral.capcutstatic.com`   | CapCut Base Runtime                        | Editing and export break downstream. Blocking                                     |
| `fonts.googleapis.com`, `fonts.gstatic.com` | Optional web fonts                         | If requested, fallback changes the intended type design. Fix it and deliver again |

For `presentation-slides`:

- CapCut Base Runtime and PPT Runtime are both required — the deck does not render at all if either is missing. Blocking.
- Anything else the deck genuinely uses, such as a CDN animation library or web fonts, is legitimate. Judge it by whether the page needs it, not against a fixed allowlist.
- Local CSS, icons, fonts, images, audio, and video must resolve successfully.

For another runtime-specific skill, use that skill's declared dependency contract.

`network.external` may therefore be non-empty and valid, but its expected contents differ by surface. What matters is that every required request succeeded and every prohibited request is absent.

**Icons can fail with a perfectly clean network list.** Lucide ships every icon inside that one script, so a 200 on it proves the library arrived and nothing more. The page still has to call `lucide.createIcons()` after the markup exists, and each `data-lucide` name still has to be one that exists. Miss either and the `<i>` stays empty — no request, no error, no console output, no gap in the layout. Nothing in this JSON reports it. The screenshot is the only place that failure is visible, which is why A5 asks you to look at the icons specifically.

Check the `status` on each `network.external` entry, and check whether any of these hosts appears in `network.failed` or `httpErrors` instead. Either list can carry the failure: a dead CDN URL sometimes returns a 404 and sometimes gets blocked outright, so read both.

**A missing required stylesheet can pass every other check.** The page may still have no `pageErrors`, no broken images, and no overflow while rendering as unstyled text. This is why the selected skill's dependency contract, network result, and screenshot are all mandatory evidence.

Note that each mandated host is only requested on the first navigation — later states reuse the cached response and emit no event. Judge the stack from the state that navigated, normally `load`.

Any external host **beyond** the mandated stack and your own deliberate choices deserves a question: where did it come from, and does the design still work when it is slow or blocked?

## A4. Judge in context

| Signal                                   | How to judge                                                                                                                                                                                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `console` non-empty                      | **A conformant page is silent** — the mandated CDN stack produces no console output at all, so anything here is signal rather than background noise. Errors from your own code must be fixed; genuine third-party noise may be dismissed, but only after you have read it |
| `dom.overflowing`                        | Open the screenshot at that element. Text or imagery cut mid-stroke is a defect; a deliberately masked decoration is not. States captures only — it reports content clipped by `overflow: hidden` and by design says nothing about `overflow: visible`                     |
| `export.entries[].layout.overlaps`       | Two text blocks measurably sit on top of each other. Go to `box` in that page's image and look: a block that outgrew its box and landed on its neighbour is a defect, a display heading deliberately locked into a caption is composition. **Judge on the image**          |
| `export.entries[].layout.overflowsFrame` | Text reaches past the export target's edge, so those pixels are missing from the exported image. Go to `box` and check the named side: a sentence losing its ending is a defect, a decorative word deliberately bled off the frame is not. **Judge on the image**          |
| `runtime.budgetExceeded`                 | Some states never ran, so the capture is incomplete. Narrow `clip` or split into two runs, then judge                                                                                                                                                                     |
| `runtime.notes` mentions settle timeouts | Assets were still loading when the shot was taken. Re-capture before concluding anything about layout                                                                                                                                                                     |

**Both `layout` rows point; neither one rules.** Geometry is measurable, intent is not, so an overlap the designer chose measures exactly like an accident. That is why each finding carries `box` — `x` / `y` / `width` / `height` in CSS pixels from the top-left of that page's exported image. Use it to go straight to the spot in the screenshot you already opened, and decide there. Never rewrite a layout on the strength of these rows alone; never wave one away without having looked either.

The rows are always present and usually empty. **An empty pair means the scan ran and measured nothing, which is not the same as the field being absent — and neither is a reason to skip A5.** The scan compares text against text only, so type colliding with an image, an icon or a decorative shape does not appear here at all, and nothing about contrast, truncation by `text-overflow`, or a caption in the wrong place does either. Those are yours to catch by looking.

## A5. Scan every page for breakage — this is the part nothing else can do

### What counts as a defect

**Something is broken when the rendered result contradicts the layout's own evident intent.** That is the whole test, and it is deliberately narrow. Spacing that disagrees with the rhythm of the rest of the page is a defect; spacing that is uniformly generous is a decision. Text sitting on other text because a block outgrew its box is a defect; a display line deliberately locked into a caption is a composition. Judge against what the page was clearly trying to do, not against what you would have done.

If you catch yourself forming an opinion about the design, you have left this section. Come back and look for breakage.

### How to look

Do not scan for a list of named defects — you will find exactly the ones on the list and walk past everything else. Scan **by location**. Each sweep below covers a place where things break, and the examples in it are illustrations, not the definition:

1. **Around the frame edge.** Anything crossing it, cut by it, or jammed against it with no margin where the rest of the page keeps one. On a fixed canvas the frame is a hard boundary: whatever crosses it is gone from the exported image.
2. **Along every container boundary.** Content escaping its own box, whatever that content is — a paragraph past its column, an image past its card, a list past its panel, a table past its grid cell, a caption hanging below the figure that was meant to hold it.
3. **Between adjacent elements.** Collisions, obviously, but also gaps that disagree with the page's own rhythm: two blocks crammed until they read as one, or a hole wide enough to read as content that failed to arrive. Something out of alignment with a grid the page otherwise keeps belongs here too.
4. **Through every run of text, to its last word.** Truncation, a final line sliced in half, a headline broken at an absurd point, a stray placeholder or lorem ipsum, copy that turned out to be unreadable over whatever ended up behind it. **This is the defect most likely to survive every other check in this document**, because text that got cut off looks exactly like text that happened to end there.
5. **At every slot that should hold something.** Icons, images, backgrounds, avatars, logos. An empty slot is invisible to every other check here — a design missing half its icons still photographs as a plausible layout. A coloured native emoji standing in for an icon is a defect however good it looks, and so is text baked into a generated image, since on Routes 1 and 3 all copy belongs to the HTML.

`export.entries[].layout` gives you a head start on sweeps 2 and 4 by handing you coordinates, but it measures text against text only: an image escaping its card, a caption over a photo, an empty icon slot — none of that reaches it, and an empty result is not permission to skim.

### Say it page by page

**Write one line per page, before you open the next image — "page 7: clean" counts.** This is not bookkeeping. A pass that owes only a verdict at the end gets skimmed, because skimming twenty pages and reading twenty pages produce the same closing sentence; a pass that owes a line per page, written while that page is still on screen, cannot be skimmed without the gap showing. Name the page, say what you found or that it is clean, move on.

Check responsive states against their own standard. A mobile capture is not judged by whether it resembles the desktop one; it is judged by whether it works at 390px.

### One thing worth checking that is not breakage

**Does this answer what the user actually asked for?** Not whether it is good — whether it is the thing they asked for, on the subject they named, in the form they wanted. A flawless deck about the wrong topic fails this gate, and no amount of pixel-level scanning surfaces that.

## A5b. Design quality is not audited here

Composition variety, type hierarchy, surface interest, whether a multi-page set feels monotonous — none of that is judged at this gate, and trying to judge it costs you the pass that matters.

Two reasons, and the second is the stronger one. The cheap place to fix monotony is the plan, where changing a page costs a line of spec instead of a re-render; that contract lives in `design-aesthetics` and is settled before any markup exists. And you are the wrong judge of it anyway: you chose these compositions half an hour ago, so asking yourself whether they are varied enough is asking you to overrule a decision you have already been convinced by. Breakage has no such problem — whether text is clipped does not depend on who wrote it. Past the plan, design quality belongs to the user, whose reaction is worth more here than yours.

**One mechanical check survives**, because it is a search rather than a judgement. On a multi-page deliverable, grep your own source for `clip-path`, negative margins, `grid-area: 1 / 1`, polygon or diagonal cuts, and full-bleed media. A file containing **none** of these has collapsed into ordinary flow layout and all-rectangles whatever the plan claimed — worth a look at `{skill-dir:design-aesthetics}/references/css-recipes.md` before you finish. Not blocking, and the reverse proves nothing: every page wearing the same `clip-path` is its own kind of monotony.

## A6. Animation audit — read your own source

The capture script freezes animations on purpose so screenshots are reproducible, and the export engine disables transitions before capturing. **Neither can tell you whether motion was implemented.** The only way to verify it is to read the file you wrote.

Confirm in the source:

- Staggered entrance exists on multi-state designs and on scroll-triggered section reveals
- **No `transition: all` and no `transition-all`** — properties are declared explicitly
- Only `opacity` and `transform` are animated; never `height`, `width`, `top` or `left`
- Durations are in the 300–600ms range with 80–150ms stagger, not so slow they get in the way

## A7. Export audit — fixed-canvas deliverables only

Applies to posters, cards, certificates, invitations, slide decks, covers, menus, badges, printable resumes — anything with one intended frame the user would download as an image.

Skip this entire section for landing pages, dashboards, prototypes and other flow deliverables. The export protocol is **not** a universal requirement: a page with no fixed frame to capture has nothing to export, so it should not define `window.__capcut_export__` at all, and its absence is not a defect. Only run the `export` command once you have decided the deliverable is fixed-canvas.

When it does apply, run the capture script in export mode:

```bash
python "<capture-html>/scripts/capture.py" export \
  --entry p/{subject-name}/{subject}-{style}.html
```

This drives the protocol exactly as the export engine will: it loads the page with `?export=true`, calls `window.__capcut_export__()`, runs each entry's `action`, and clips one screenshot per entry. **Those images are the deliverable the user downloads**, so they are the ones to judge — not the browser view.

The export engine re-runs this protocol at download time, so the images you produce here are evidence rather than shipped files — they stay in `.capture/` and never get presented as the deliverable.

Blocking, from the `export` block:

| Signal                                     | What it means                                                                                                                                                                                                                                                          |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defined: false`                           | Nothing mounted the protocol; where to look depends on the route — see below                                                                                                                                                                                           |
| `error` on the descriptor                  | `__capcut_export__` threw, or returned something that is not an array                                                                                                                                                                                                  |
| `entries[].error`                          | That entry's `action` threw — the state it was meant to produce never happened                                                                                                                                                                                         |
| `matched: false`                           | The `selector` hit nothing. Usually the `data-export-target` attribute was never added, or the label and the attribute disagree                                                                                                                                        |
| `background.opaque: false`                 | The target has no opaque background, so the export composites whatever sits behind it. Set an explicit background colour on the element                                                                                                                                |
| Entry count below what the design contains | On a deck the entries come from the slides themselves, so a short count means some slides are not proper `section` children of `cc-doc`. A hand-written array must be static and exhaustive — declare one entry for a three-slide design and one slide is what exports |

**A missing protocol means different things on different routes.** A deck built on the Slide Deck SDK never declares the protocol itself: the SDK mounts `window.__capcut_export__` after render, so export is guaranteed and hand-writing it is wrong. `defined: false` there means the `ppt-runtime` script never loaded — look for it in `network.failed` and `network.httpErrors`, and fix the script tag rather than the page. On a hand-authored fixed-canvas deliverable such as a poster, card or certificate, implement the protocol per Step 3, or reconsider whether the design really has a fixed frame at all.

Read the export images the way A1 describes — the `overview` sheets when there are any, individual screenshots when a tile leaves you unsure — run A5's five sweeps over each page, and check these on top:

| Check                                       | Why it matters                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| No toolbar, pager or control UI is visible  | Anything inside the target gets baked into the downloaded image. Hide it under `?export=true`                                        |
| The frame is the whole intended composition | A target set on the wrong element exports a fragment, or swallows the page chrome around it                                          |
| Multi-state designs differ between entries  | Two identical shots for `card-front` and `card-back` mean the `action` did not actually change anything, even though nothing errored |
| Size is right for the medium                | A poster exported at a few hundred pixels is unusable in print                                                                       |

That last row is the one nothing else catches: a no-op `action` produces a clean report and two perfectly valid screenshots that happen to be the same picture. Compare them.

---

# B. Generated assets

An image cannot be interrogated with a JSON report. Open it and look, with these failure modes in mind — they are the ones generation models actually produce.

## B1. Defects the model introduced

| Check                     | Blocking when                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| **Anatomy and structure** | Extra or fused fingers, warped faces, broken perspective, objects merging into each other |
| **Duplication**           | A subject that should appear once appears twice, often at the frame edge                  |
| **Subject fidelity**      | For edits: the thing that was supposed to stay the same did not stay the same             |
| **IP**                    | Any protected character or brand the user did not explicitly name                         |

## B2. Fitness for the slot it will fill

These are judged against the slot they will occupy, not on their own merits.

| Check                   | Blocking when                                                                                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Text-free**           | Any letter, number, logo or watermark is visible. HTML owns all copy — a background with baked-in text cannot be used |
| **Negative space**      | The area where HTML text will sit is busy or high-contrast, so the copy will be unreadable over it                    |
| **Cutout transparency** | A cutout still carries its original background                                                                        |
| **Ratio**               | The asset's shape does not match the CSS slot, so it will be cropped or letterboxed                                   |
| **Resolution**          | Visibly soft when scaled to fill its slot — run `image_super_resolution` for large full-bleed slots                   |
| **Restraint**           | A strong focal subject sits dead-centre behind where the headline goes                                                |

**Verify a cutout in situ, not in isolation.** A transparent PNG viewed alone tells you very little — many viewers composite it onto white, which is exactly what a failed cutout also looks like. Place it on the HTML background it is meant for, capture the page, and look: a rectangle of foreign colour around the object means the segmentation failed and the asset needs regenerating.

The same logic applies to every other check here. The asset is only correct if the composed page is correct, so section A on the finished page is the verdict that counts.

---

# C. Closing the gate

## The loop

1. `read_file` each generated asset and audit it against B, before it goes into the page
2. Smoke capture the page with no states — unless the production skill defines its own capture plan, in which case run that instead
3. Read the error fields first (A2–A4): a failed request or a dead script explains defects you would otherwise try to fix in CSS
4. Clear every blocking defect, re-capturing after each round — never batch a fix with a judgement call
5. Add states for every behaviour and viewport the artifact promises, then capture again. Skip this step when the production skill's plan already covers every state the runtime owns
6. `read_file` the images one at a time — the `overview` sheets if there are any, every screenshot if there are not — scanning each page against A5's five sweeps and writing its verdict line before opening the next image
7. Read your own source for the animation audit
8. Run the export audit if the deliverable is fixed-canvas
9. Follow the [PPT delivery steps](../../SKILL.md#production-and-delivery) for the audited file and share its editor link.

Steps 4 and 5 are ordered on purpose. Adding states to a page that still throws on load just multiplies the same error across more screenshots.

## What "passed" means

Inspect every page as a full-size tile on a contact sheet or as its own screenshot. Record each verdict while the page is visible, resolve every blocking issue, and confirm the result matches the brief.

If something is wrong and you cannot fix it — a required asset does not exist, or the user's intent is genuinely ambiguous — say so plainly instead of leaving the delivered draft to speak for itself. Letting a known defect stand silently in something the user is already looking at is the worst outcome this gate exists to prevent.

## Reporting

**The audit is internal — all of it.** The user asked for a design, not for evidence that you inspected one. Describe what you checked by what it means for the deliverable, and name the deliverable by what it is ("the dark version", "the pricing page"), not by its path. Volunteering a file path is against the system prompt's communication rules; give one only when the user asks where something lives.

**Quoting diagnostics is not proof that you audited — it is a symptom that you did not.** Those numbers come from the JSON, and reading the JSON is the part of this gate that proves nothing. What proves the audit happened is that you can say something about the pages themselves, because that could only have come from looking at them. A summary built out of counts is a summary written from the report, which is exactly the failure the section above describes.

The rule is not a list of banned words, it is a test: **could the user see the thing you are naming, and could they do anything with it?** Translating a field name into prose does not pass that test — "the automated layout measurement report shows no script errors in the underlying runtime" names nothing the user can look at, and leaves them nothing to decide.

| 🚫 | ✅ |
| --- | --- |
| `capture.py` reported 0 `pageErrors` and 4 external requests | Everything loads cleanly and nothing errors on the page |
| The automated layout scan found no `overflowsFrame` or `overlaps` entries | I went through the slides one by one — no text is clipped and nothing collides |
| `dom.overflowing` was empty at both breakpoints | I checked it at desktop and mobile; the layout holds at both |
| Saved and verified `p/pet-store-poster/pet-store-poster-modern.html` | The warm autumn version is updated on the card |
| All 12 export entries captured successfully | All twelve slides rendered |

When something **is** wrong, the same test applies in reverse: name the thing the user can see. "The heading on the pricing slide runs past the edge" is actionable; "entry 7 reported a 34px right overshoot" is not.

## Pitfalls

- **A clean report is not a passing grade.** It only proves nothing crashed. The page-by-page scan still has to happen, and it only happens by looking
- **Reviewing the design is not the same as scanning it.** An opinion about the composition is not evidence that nothing is clipped, and this pass owes only the second one
- **Screenshots cannot verify motion.** Animations are frozen by design; audit them in the source
- **`network.external` is supposed to be non-empty.** The mandated CDN stack lives there. Judge the status codes, not the length of the list
- **Fix one class of defect at a time.** Bundling an error fix with a layout tweak makes the next capture ambiguous about which change did what
- **Verify the states you promised.** If the design has a hover effect, a second tab, or a mobile layout, an unverified one is an unverified deliverable — unless a runtime owns that navigation and its skill's capture plan already covers it
