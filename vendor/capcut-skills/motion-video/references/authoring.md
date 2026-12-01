# Shot pictures and seekable motion

Follow the shot's [selected production method](media.md#choose-each-shots-production-method). For authored/hybrid shots, read the [HyperFrames integration](hyperframes-integration.md), then the bundled [composition format](hyperframes/skills/hyperframes/references/format.md), [animation runtimes](hyperframes/skills/hyperframes/references/runtimes.md) and [motion guidance](hyperframes/skills/hyperframes/references/motion.md) relevant to the shot. These notes define the CapCut shot boundary rather than replacing the official technical references.

## Direct footage

Suitable supplied, retrieved or CapCut-generated video can be the shot itself. Inspect its actual action and usable range, then use its local file in `project.json` without a HyperFrames `entry`. Do not initialize/render an HTML project solely to pass a complete clip through it. Retain the original source and provenance, and normalize with available local tools only when the project canvas/fps or required edit demands it. Preserve aspect ratio and purposeful framing; frame-rate conversion does not create missing action or extra usable time. Use source trimming only when the retained interval still contains the planned development and payoff.

Make an explicit keep/mute decision for embedded audio; separate soundtrack/captions continue through the existing workflow. An original/generated clip's incidental speech, music or effects must not accidentally duplicate or contradict the planned tracks. Verify decoded frames and actual media ranges through [verification](verification.md); HyperFrames source checks apply only when the shot actually has authored source.

## Shared project and shot compositions

When a film needs authored pictures, default to one HyperFrames project under `source/`. Mount authored/hybrid shots from `compositions/<shot-id>.html` using the root `index.html` and `data-composition-src`. Give each sub-composition a local clock starting at zero and use the same composition ID in the host, scene and registered timeline. Keep its template, styles and script together and use unique element IDs across scenes. Use timed footage in the root when it helps preview an adjoining direct-footage cut. Deliver that footage through its original or normalized source range. Separate projects are useful for independently produced or delivered chapters, or when a large project becomes impractical to preview.

Share locally resolved fonts, media and visual styles in the project. Download the actual Google Fonts files and load them with `@font-face`. Verify CJK coverage in the rendered picture.

Implement the shot's developing relationship and reading/action windows from the [production plan](project-and-draft.md#production-plan). Keep local shot time distinct from global project placement, and revise the plan plus executable ranges when a new action, bridge or reading need changes timing. A static object list with generic entrances does not resolve the shot's communicative purpose.

Frame the visible subject, not merely its image element: black margins or transparent padding inside a large file can leave the actual subject tiny. Use the inspected asset's useful area, appropriate cropping and purposeful scale. Preserve identity, protected details and factual geometry. Scientific or explanatory illustration is a valid chosen medium when its conventions and limitations are clear; authentic assets need not be presented only as flat specimens.

Use HyperFrames' scaffold/runtime rather than CapCut's H5 or slide SDK. This is video source, so do not load html-design, presentation-slides or their static export protocol. Author real timed HTML elements with stable IDs; expose useful copy, brand colours and replaceable media as HyperFrames variables. Rendering these elements into a clip does not make them native cloud-editor layers.

Follow the bundled render contract for deterministic seeking, visibility and nested compositions. The root owns canvas, fps and global timing. Use `project.json` picture frame boundaries to place the root's shots and direct footage. Give each mounted shot the duration it occupies in the sequence. The runtime seeks child timelines independently. Mark the host of a static child with `data-no-timeline` so the renderer can skip its timeline wait. Use the root for subjects, camera moves and overlays that continue across scene boundaries.

Inspect the first and last retained frame, not just the middle. The inspector permits longer exports when `in_frame` selects a retained range; it rejects too few frames, a different canvas/fps, or a truncated local audio source.

## Implement the chosen expression

Develop motion character, attention, reading windows, shape transformation and rhythm through the shared [time-based aesthetics](../../presentation-slides/references/design-aesthetics/references/time-based-design.md). Record those decisions in the existing shot plan, then implement them with the seekable contract above. This file owns runtime mechanics rather than a second aesthetic checklist.

Use the bundled [registry skill](hyperframes/skills/hyperframes-registry/guide.md) for search, mounting blocks and wiring components. Run its examples through the pinned launcher. Inspect downloaded source and adapt its visual system, copy, IDs and timing. Registry source does not supply the brief's factual images or justify placeholders. Search failure does not require telemetry or a different provider.

## Shot handoffs

Plan the visual handoff through [time-based aesthetics](../../presentation-slides/references/design-aesthetics/references/time-based-design.md#handoffs-and-editing). Use the root preview to inspect the outgoing and incoming states together. Continue the subject's position, direction and velocity when the shot is meant to carry one action across the cut. Choose delivery boundaries where clips can be moved or replaced sensibly. A composite transition can occupy its own short clip when splitting through it would make editing awkward.

Apply native CapCut transitions after picture import, following the [restricted catalog rules](media.md#project-resources-and-restricted-catalog). Use contiguous same-layer videos, a real material URI and a duration that fits both clips. Where the rendered pictures already contain the handoff, join them in CapCut at the verified frame boundary.

## Render for CapCut

Render a self-contained shot with `render --composition <file>` only when its standalone output matches the approved root preview, including shared assets and variables. A `--composition` export cannot carry the root's camera, overlays or cross-shot animation. For shots depending on the root, render the assembled timeline once and extract the planned frame ranges from that render. If only a shorter section needs the shared effects, use a project entry that preserves the section's evaluated time, layers and dependencies and verify its edges against the full preview. Use the [runtime export commands](runtime.md#segment-exports) and inspect the decoded files side by side at each retained boundary. Keep narration, music, effects and native subtitles in their own CapCut tracks. Retain source sound separately when a picture-only export would omit required footage audio.
