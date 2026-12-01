# HyperFrames technical dependency in CapCut

Read this before the bundled upstream skills. Their complete four-skill core set is retained under [`references/hyperframes`](hyperframes/provenance.json) from the same `v0.8.185` release as the CapCut launcher. The original file contents, scripts, assets and license are unmodified. The four upstream `SKILL.md` entries are named `guide.md` here so recursive skill discovery does not expose extra entry points; resolve upstream mentions of `SKILL.md` to the corresponding `guide.md`. The provenance records these filename mappings and the original content hashes. This integration defines how their guidance applies to a CapCut production; it replaces upstream product orchestration, installation, provider and delivery instructions, not its HTML/animation contract.

## Read the official guidance for the work

Read the [official HyperFrames entry](hyperframes/skills/hyperframes/guide.md) before authoring. Follow its type-specific and technical references as needed; do not substitute the short CapCut authoring notes for them. Resolve references and slash-skill names inside this bundled release, even when global HyperFrames skills are installed.

| Upstream skill | Use here |
| --- | --- |
| [hyperframes](hyperframes/skills/hyperframes/guide.md) | Render contract, story, look, sound, film types, composition format, animation runtimes, motion, captions and review. Read the applicable type during treatment, then format/runtimes/motion for implementation and review for inspection. |
| [hyperframes-cli](hyperframes/skills/hyperframes-cli/guide.md) | Read the relevant command reference before checking, capturing, rendering or diagnosing a failure. |
| [hyperframes-registry](hyperframes/skills/hyperframes-registry/guide.md) | Search named effects and primitives before hand-building; inspect and adapt installed source. |
| [media-use](hyperframes/skills/media-use/guide.md) | Media handling, treatment and local audio/mixing techniques, under the CapCut provider and audio mapping below. |

The upstream story/look/motion references are available in full. Use their creative methods together with [design-aesthetics](../../presentation-slides/references/design-aesthetics/guide.md), choosing what serves the actual brief. Their illustrative timings, word counts and named style bans are heuristics, not a new universal prohibition or a reason to alter supplied design requirements. Preserve required duration, language and aspect ratio; a per-shot duration or model parameter card does not replace the whole-film goal.

## CapCut owns the production

| Upstream convention | CapCut integration |
| --- | --- |
| Three storylines, user selection, `SPEC.md` and other planning artifacts | Reuse the [production plan](project-and-draft.md#production-plan) and established decisions; `project.json` remains the executable film timeline. Apply [Brief and confirmation](project-and-draft.md#brief-and-confirmation) only as needed. Neither upstream planning artifacts nor an agent-authored storyboard add a mandatory approval round. |
| One whole-film root containing scene sub-compositions | Select the [production method per shot](media.md#choose-each-shots-production-method). Default to one root and mount authored/hybrid shots as sub-compositions. Align the root with the picture boundaries in project.json. Export the approved [segments](authoring.md#render-for-capcut) for a Web draft or use the root for [local MP4 delivery](project-and-draft.md#local-mp4-delivery). Suitable existing/generated footage can enter the sequence directly. |
| Voice, music and captions placed in the HyperFrames whole-film root | Use [CapCut media and sound](media.md). Preserve independent audio and native captions in a Web draft. For MP4, include the approved mix and required captions in the file. Upstream audio/sound guidance still informs timing and mixing. |
| Optional voice/captions by default; no music source means silent delivery, without coded music | Decide [audiovisual needs](project-and-draft.md#audiovisual-intent) from the brief before source acquisition. Reuse supplied recordings or create [local narration](media.md#local-narration). Obtain local music through [supplied/local → public free audio → local code synthesis](media.md#music-acquisition-and-last-resort-synthesis). CapCut catalog materials are [post-import track references only](media.md#project-resources-and-restricted-catalog). A missing source remains pending/blocked, not an automatic silence decision. |
| HeyGen discovery, login, usage or credit commands, generated media helpers | For images/video, follow the [asset channels](media.md#asset-channels), using [generate-media](../../generate-media/SKILL.md) for CapCut generation and the selected provider's own tools for an authorised alternative. New narration uses only the local workflow above. Respect image/video channel choices and allow available alternatives when CapCut credits are insufficient. Preserve each provider's approvals; a Brief does not suppress a required quote card. Do not install models or add provider login/billing flows merely to satisfy an upstream example. |
| Studio preview approval, desktop-app promotion, publishing or cloud rendering | Check and inspect shots locally, then follow the [delivery route](project-and-draft.md#delivery-route). Prefer a saved CapCut Web draft when available. Deliver a complete MP4 when Web delivery is unavailable or the user asks for MP4. A local HyperFrames preview can help debug source without adding an approval gate. |
| Upstream history/undo/catch-up | Preserve existing project work and inspect relevant history when available. Cloud draft changes follow the current CapCut snapshot, mapping and version-conflict workflow; upstream history does not describe or undo the user's CapCut edits. |

`/slideshow`, `/figma` and `/remotion-to-hyperframes` are optional upstream skills, outside this bundled core. Their names do not authorize installing another plugin or changing the deliverable. Presentations requested as the deliverable continue through the existing CapCut presentation skill.

## Execution and updates

Use the existing [local runtime](runtime.md). Replace upstream `npx hyperframes ...` examples with:

```bash
node "<motion-video>/scripts/hyperframes.mjs" <command> <args...>
```

Prepare once with `setup`, then run supported commands in the user's HyperFrames source directory. This CapCut launcher replaces upstream `scripts/plugin-cli.mjs`, plugin detection and standalone freshness/bootstrap recipes. Do not use upstream launchers to infer the CapCut plugin version as a HyperFrames version. Do not run `skills update`, `upgrade`, hosted rendering, provider login or feedback/telemetry commands during production. An unsupported command is a capability boundary; report it rather than bypassing the launcher with `npx`.

Upstream helper scripts and their resources are retained as source, not a second dependency installer or automatically enabled service. Inspect a helper before using it; its dependencies and external actions must already fit this runtime and the CapCut media workflow. A helper requiring unavailable packages, a provider or an unsupported command is not made usable merely by being bundled. Prefer a supported pinned CLI operation or already available local tool, and retain the specific limitation when neither works.

Do not alter the vendored files during a production. During plugin development, update the CLI pin and this release together, preserve the license, regenerate the provenance hashes, and recheck the affected authoring/render path. The core directories remain reference material beneath `motion-video`, not separate entries in the plugin's discoverable `skills/` root; `motion-video` is the HTML animation-video entry point.
