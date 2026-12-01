# Project, inspection and draft assembly

## Project files

Keep one production under `videos/<slug>/`:

```text
production-plan.md           # working plan and user-facing Brief when needed
project.json                 # planned timeline, not a cloud draft
source/index.html            # shared HyperFrames timeline, when needed
source/compositions/         # authored/hybrid shot templates
source/assets/               # local fonts, media and other rendering dependencies
assets/                      # original media, independent audio and transcripts
exports/<shot-id>.mp4         # inspected segment, when needed
exports/<film-slug>-final.mp4 # complete local delivery, when selected
review/                      # source snapshots, decoded frames and review notes
media.json                   # inspector's hashes and measured media facts
uploads.json                 # successful uploader result metadata, never credentials
initial-draft/draft.json      # complete initial STDraft
initial-draft/mapping.json    # shot/audio/caption ids to draft segment ids
```

Use the project layout above rather than host-specific artifact packaging. Source and reference files are local; CapCut receives uploaded video/audio and native draft elements. Keep session, cloud baseline/version and the latest mapping in the production context, outside custom draft attributes. Private upload tickets and credentials do not belong in any project file.

## Delivery route

Follow an explicit request for MP4, an editable draft, or both. For a new film without a specified delivery format, default to CapCut Web in a supported desktop environment with the built-in browser, draft-session and upload capabilities. Discover the relevant tools during planning; do not infer that they are unavailable from an abbreviated initial catalog. Follow the existing account workflow if a necessary business call returns an authorization challenge. Retain the selected delivery route and any concrete blocker in the working context so route-specific assets can be chosen accordingly. Do not create an unrelated test draft to probe availability. Opening a Web tab, or successfully generating or uploading media, does not establish that draft delivery works.

Rendering and delivery are separate decisions. A HyperFrames setup/render failure or a tracking-helper failure does not establish that CapCut upload, draft save or the Web editor is unavailable. An MP4 produced by another permitted local renderer remains usable picture material for the Web route: inspect/export the planned segments, upload and assemble them through the same draft workflow. Do not stop at the MP4 merely because it is already playable, and do not wait for the user to ask again to put it on tracks.

If the Web route is unsupported in the actual host, its required browser/tools remain unavailable after discovery, or a concrete account, upload or save failure prevents delivery after the existing recovery, state that specific reason and deliver a complete local MP4. Reconcile an uncertain push against the existing session before retrying. Reuse the approved plan and successful work without asking for another format choice. If the user explicitly required an editable draft, explain the blocker and treat any MP4 as a preview or separately requested output. If a draft was already successfully saved and its embedded browser subsequently becomes unavailable, hand over the exact returned Web editor link and explain the opening limitation; preserve the saved draft. The fallback applies to delivery. It does not bypass media approvals or replace a required production asset.

Keep the actual delivery outcome separate from subjective review limits. Once the usable requested output is exported or saved and handed over, close its [production tracking](tracking.md#finish-from-the-actual-result) before ending the reply. Disclose an unheard mix or unobserved playback as a review note; do not turn it into a new user approval requirement or an indefinitely running generation task. Missing required elements, corrupt output and incomplete delivery remain production blockers.

## Request clarification

Clarification is optional. First extract established requirements from the current prompt, conversation, supplied material and confirmed decisions. Ask only when a consequential gap or conflict prevents a reasonable proposal. An unspecified preference that can be responsibly proposed in the Brief is not automatically a question. If there is enough information to propose a direction but that direction needs approval, show it through the [Brief](#brief-and-confirmation) rather than adding a preliminary questionnaire.

Collection dimensions are a reference range, not required fields: topic/core requirements; purpose/audience; canvas/aspect ratio/duration; visual style; language/captions; asset sources/generated images and their credit implications; narration/music; and coding/video-model preferences. Reuse explicit answers and authorised choices. Respect a stated technical preference; otherwise select methods per shot through [media](media.md#choose-each-shots-production-method) without requiring the user to select one method for the whole film.

For necessary questions, call the host's native `request_user_input_async`, following its current schema. Combine related questions and ask only for the missing decisions. If unavailable, explain the limitation and ask in plain text; do not simulate a native card. Wait for an answer before dependent production, while continuing independent inspection or preparation. A preselected option or elapsed time is not an answer.

Retain answers and their scope in the same working plan. Separate explicit user requirements, confirmed decisions, agent proposals and pending questions. Reuse them in the Brief and later edits; clarify again only for a new consequential gap, change or conflict. A preference for generated assets does not approve a quoted credit charge.

## Production plan

Use one concise working plan for content, narrative, visual direction, dynamic shots and unresolved decisions. When a Brief is needed, use this same plan rather than a parallel document. `production-plan.md` is the conventional location; reuse an existing equivalent. A single clear task can proceed without a formal Brief or planning file, retaining only the working context and technical inputs its execution needs. `project.json` carries the executable timeline when used; it does not replace a needed user-facing explanation.

### Content and narrative first

Record the audience, purpose, core takeaway, required content, output constraints and supplied assets/sound. Inspect supplied material before building a visual system. Retain the source and qualification of consequential claims close to the copy/shot that uses them. Distinguish checked facts, proposals and unknowns; a visual metaphor or animated model must not imply an unsupported measurement or mechanism. Resolve evidence essential to a factual scene before committing to its depiction.

Choose the one understanding or experience the viewer should take away, then develop a treatment with two connected decisions:

- **Organising thread:** what the viewer follows or discovers. This may be a concrete example, a question being answered, a subject undergoing change, a comparison being resolved or an evolving sensory/typographic idea. It gives successive facts a reason to appear and a destination. A taxonomy can be useful, but a broad creative brief need not become a catalogue of categories.
- **Visual form:** how that thread unfolds on screen. A changing model, a travelled environment, a chain of related objects, a composition that rebuilds, observed action and purposeful cuts offer different experiences. Choose a form the content and available media can support; do not attach a generic transition pack after planning static scenes.

Write the chosen treatment in a few concrete sentences: what is visible at the opening, what develops, and what the ending lets the viewer understand or feel. Read it without the art-direction adjectives: does it still describe a film worth following? If it merely says “introduce topic, show categories, summarise”, explore a different thread/form internally before committing. Honour a supplied script, storyboard or reference rather than replacing it with this exercise. No mandatory three-option document or universal dramatic formula is required; apply [Brief and confirmation](#brief-and-confirmation) as needed.

For an explainer, work a relationship through rather than only name its parts. For a product film, show the particular action, detail or result that earns its claim. Observation, atmosphere and kinetic type may have different developments; they need not invent a character or a camera journey. Let visual exploration improve the narrative in this same plan.

### Audiovisual intent

Before acquiring new ingredients, decide what the requested experience needs. In the same plan, record pictures, captions, narration, music and sound effects as needed or intentionally omitted, with a brief creative/contextual reason. This is a design decision, not an availability check: a missing service, account or file does not make a required element unnecessary. Respect supplied audio and explicit silence, speaker, music or subtitle requirements.

For each shot, identify the picture/action, the narration text or intended nonverbal interval, the caption role, the musical development and any effect cues tied to visible events. Distinguish speech captions from authored headlines and explanatory labels. A caption is not automatically needed on every shot; voice-led work normally includes captions, with purposeful exclusions recorded. Choose music and effects from their contribution to mood, continuity and attention, without attaching an effect to every entrance.

Music and narration can continue across shots. Reference the same planned track/phrase across those intervals rather than requesting a new recording or music file per shot. Record musical entrances, changes and exits, and effect cue/action relationships at the useful level of detail; exact alignment follows the acquired audio.

Keep acquisition status separate: which required elements are pending, ready or blocked, their actual source/track IDs and measured ranges when resolved. Use the [media workflow](media.md) to satisfy them. If all applicable sources fail, retain the need and report the unfinished element. Do not relabel it as an intentional omission or declare the film complete; an explicitly agreed revision can change the plan.

### Time budget

Allocate the film's approximate duration according to action, complexity, reading and intended speech/music, not by dividing it evenly by shot count. Identify where an idea needs setup, development, reading or rest, without turning these into mandatory phases of every shot. Keep several beats together when one setup makes them understandable. A new paragraph, title or musical beat does not automatically require a cut.

Use the actual words and available speech intervals to test the budget. In text-led work, account for text arrival, useful reading time and competing action; do not silently substitute sparse labels for requested explanatory content. In voice-led work, real speech timing governs synchronization, not a guessed timestamp attached to a script. Reuse supplied recordings or create new speech through [local narration](media.md#local-narration), then measure it before fixing timing. If no suitable recording or local engine is ready, retain required audio as a specific dependency.

Keep the total consistent with the requested duration and its established precision. Before final export/assembly, reconcile retained shot frame counts and the chosen fps with the plan. The assembler makes frame boundaries contiguous but does not enforce a separately requested total duration or judge reading pace. If content does not fit, improve wording/grouping or resolve a scope tradeoff with the user when necessary; do not hide the problem with unreadable type, faster speech, padding or a changed hard duration. Recheck actual timeline length after native transitions or user edits.

### Dynamic shot decisions

Give each semantic shot a stable ID tied to its role in the narrative. Develop enough of these relationships to guide the actual picture; no fixed table layout or entry/hold/exit animation is required:

| Decision | What the plan must make understandable |
| --- | --- |
| Message and evidence | What this interval contributes and what viewers can see that supports it |
| Production method | Usable existing/authentic footage, CapCut-generated video, HyperFrames animation or a hybrid; why its subject/action needs that method, what must be acquired and what needs authoring |
| Developing composition | The visible opening, meaningful intermediate and outcome: actual subject framing/scale, visual weight and open space, and how these develop |
| Attention and reading | What leads, how attention transfers, actual graphics copy/caption role and usable reading windows |
| Time and sound | Approximate interval and why it needs that time; intended narration/music/effect/caption contributions or reasoned omissions, with acquisition status kept distinct |
| Handoff and assets | The outgoing focus and incoming view, including their subject/position/direction/scale or deliberate contrast; assets needed and remaining acquisition needs |

A note such as “picture, title, fade-in” lists objects and an effect but leaves the explanation undecided. In the existing plan, name the subject viewers follow through the decisive beat, its starting and resulting states, and the visible cue that connects them. The same object can stay in view as an action changes it, or retain a recognisable contour as its treatment changes across a cut. For a deliberate hold, identify what viewers should have time to notice or read. Decide what happens after the initial reveal and why it merits the time.

When the beat claims a real action or result, identify the evidence it needs. Prefer a usable recording of the relevant action and result on the same subject when available. Inspected stills can show documented states or details. Clearly signal illustrative action and limit the claim to what the source supports.

Make the look executable in this plan: actual local font families/weights for the real language, display and explanatory roles, frame-relative size/placement, palette roles and image/illustration/material treatment. Check how the chosen words and subjects form the composition. A numeric label, headline or real silhouette can be the main visual mass; pictures need not occupy identical slots with body-font titles above them. Use the shared [time-based aesthetics](../../presentation-slides/references/design-aesthetics/references/time-based-design.md) for judgement rather than prescribing one layout or a transformation in every shot.

### Brief and confirmation

Treat presenting the plan and obtaining approval as separate decisions. When the work has multiple shots, complex timing or multiple assets to organise, show the complete proposed sequence in the conversation before media generation or shot production, including the key-shot sample. A local planning file, a link to it, a list of stage names or scattered progress updates do not replace a user-facing Brief. Reading sources, checking available assets and preparing the environment may proceed before presentation. Skip a formal Brief for single content with clear requirements; resolve any consequential choice through targeted clarification or confirmation instead.

The Brief contains:

- **Basic parameters:** canvas/orientation, aspect ratio, total duration, visual style, music needs and generated-image needs. Carry forward established language, captions and narration requirements.
- **Scene/shot/stage script:** cover the sequence from opening to ending, in order, with each planned shot or continuous scene's message, visible subject/action, approximate time range, key copy, motion and handoff to the next view. Explain asset use, applicable brand elements, sound roles and the production method with a brief reason. Explain methods as existing footage, AI-generated video, HyperFrames/code animation, moving still imagery or a hybrid; identify sourced/generated imagery and generated/authored parts where relevant. Approximate ranges should account for the requested total duration; exact frames and finalized audio timing can follow during production.

For missing assets, retain their purpose, selected retrieval/generation channel, expected count/quality and any known estimate or user budget. Collect unresolved generation and spending expectations together here or during clarification, reusing prior decisions. Follow [generation scope and credits](media.md#generation-scope-and-credits) for actual quote authorisation; a task budget is not a tool-supported exemption from billing cards. Mark planned catalog-only additions for post-import track application, keeping them out of the HTML asset list.

Use a concise table or clear outline, with shared visual and audio choices stated once. Make it possible to understand what will appear, how it will move, how it will be made and how the sequence develops without opening a local file. Keep commands and file bookkeeping out of the presentation. If a complete user-supplied production storyboard is already visible in the conversation, refer to it and show only necessary additions or changes rather than rewriting it. Material supplied as inspiration or for feedback carries only the scope the user assigned it.

Determine which decisions are user requirements, previously confirmed choices, explicitly delegated choices or new proposals. A broad request to make a video establishes the goal, but does not by itself confirm an agent-invented narrative premise or visual direction. Do not label a proposal as an established decision merely because it appears in the plan.

| Decision boundary | Confirmation behavior |
| --- | --- |
| Core creative direction: the central message or viewpoint, narrative premise, a protagonist/setting/metaphor that becomes the film's organising thread, or the overall visual genre/tone | If newly proposed and not already established or explicitly delegated, explain it in the Brief and confirm before affected production. Turning an overview into a fictional character's story or choosing photoreal documentary versus stylised illustration changes the viewing experience. Ordinary supporting examples or decorative details within an established treatment do not automatically cross this boundary. |
| Key requirements or commitments: changing requested duration, aspect ratio, audience/language, required content or sound; changing an agreed production path or replacing required authentic material with a reconstruction | Confirm the affected change or resolve the conflict. Missing preferences that can be responsibly proposed are not all mandatory questions; distinguish ordinary defaults from a changed requirement or a consequential new choice. Apply the existing generation-scope and credit rules to new spending commitments. |
| Routine implementation within the established direction: shot division and approximate pacing that preserve the intended action and total duration, framing and layout, font/colour details within the visual system, easing, exact frames and technical source organisation | Present their relevant visible result in the Brief, then proceed without separate approval. If one of these changes the core meaning, overall look or a key commitment, treat it as a direction/change decision instead. |
| Direction and key choices already supplied, confirmed or explicitly delegated; user asks to review first | Reuse supplied/confirmed decisions without another vote. Explicit delegation such as asking the agent to choose the treatment permits those choices within its scope; a request to review first still requires waiting. Creating a storyboard or writing new shot details is not itself an approval trigger. |

When confirmation is needed, show the complete Brief first, clearly mark only the pending key choices and explain their effect. Collect feedback with `request_user_input_async` when available, otherwise ask in plain text; one recommended direction is sufficient unless alternatives help the decision. Wait before affected execution, including sample production and generation cards. Confirm only affected parts; do not reopen unchanged decisions or ask for whole-film approval again. Honour an explicit instruction to skip review within its scope; resolve remaining consequential gaps through [clarification](#request-clarification).

When clarification or supplied material already establishes the direction and key parameters and the Brief adds no consequential choice or conflict, show it and continue in the same turn. Do not add a second confirmation or treat silence as approval of a pending decision. Retain the plan, answers and any actual confirmations through card interactions. Later material changes use the same targeted rule and preserve successful shots and generation bindings. Generation parameter cards and credit authorisation remain governed by their own workflows; Brief acceptance does not replace them.

### Prototype, then develop the sequence

Name the production question that matters most and the shot or short sequence that can answer it. Follow the [key-shot sample check](verification.md#key-shot-sample) for acquisition, actual review, evidence and the gate before dependent production. While the check is pending, plan remaining shots and prepare shared prerequisites. Perform this check once the direction is established and any required confirmation is complete; material changes follow the targeted rule above.

Track completed work and pending needs in the same plan through media-card continuations. Progress toward a complete sequence before repeatedly polishing an isolated opening. Judge actual assets as they arrive; a failed retrieval or incompatible composition may require a targeted change to framing, timing or visual direction. Keep successful work and resolve the affected relationship without discarding the whole plan.

Before finalizing the delivery shot exports, perform the [whole-film continuity pass](verification.md#whole-film-continuity) at the lowest useful cost. Reuse a successful unchanged shot export; draft evidence is not a reason to rerender everything. Keep the human plan and executable frame ranges synchronized after changes, while allowing the user's latest cloud edits to supersede the original plan on later revisions.

## Timeline input

`project.json` uses integer picture frames at one integer `fps`. Shots appear in array order, contiguous on the main track. Audio has explicit project start frames and either `duration_frames` or measured integer `duration_ms` (mutually exclusive). Use `duration_ms` to retain an entire narration whose ending falls between video frames, rather than rounding away speech or inventing source padding. All file/entry paths are relative to this file and must remain inside its directory, including symlink targets. Example with an authored opening and direct footage detail (the files must actually exist):

```json
{
  "schema_version": 1,
  "width": 1920,
  "height": 1080,
  "fps": 30,
  "mode": "voice-led",
  "shots": [
    {"id":"opening","entry":"source/compositions/opening.html","file":"exports/opening.mp4","duration_frames":120},
    {"id":"detail","file":"assets/footage/detail.mp4","duration_frames":180}
  ],
  "audio": [
    {"id":"voice","role":"voice","file":"assets/voice.wav","start_frame":0,"duration_frames":300,"volume":1}
  ],
  "captions": [
    {"id":"voice-captions","audio_id":"voice","file":"assets/voice-transcript.json",
     "text_style":{"font_size":6},"layout":{"position_y":-0.7}}
  ]
}
```

Use stable human-readable IDs. Each shot may specify `in_frame` to trim exported handles or a footage source and `volume` to retain intentional embedded audio; defaults are zero. A longer source is permitted, but the retained interval must exist. `duration_frames` describes the retained clip, not an instruction to truncate an incomplete action. Use `entry` to point to the authored/hybrid sub-composition or root responsible for the export. When multiple exports come from the same root, record their root-relative frame ranges in the production plan and link each to its file in `project.json`. Separate extracted files normally start at frame zero. Older standalone `entry` paths remain valid. Omit `entry` for direct footage. Its local `file` can be the accepted asset or a necessary normalized derivative, with the original/provenance retained. Every selected file must meet the project's canvas/fps/range contract; do not create a dummy HTML entry for a direct clip.

Audio `role` is voice, music or sound. New local narration uses a `file` for inspection and upload. Existing uploaded audio can reuse a real public-ready `vid://...` `source` plus its actual `source_duration_ms`; a downloaded local `file` may accompany it for review/mixing without another upload. Catalog music uses `sid://...` only in post-import track editing, with no local file. Optional `source_start_ms` trims the audio source. Keep every selected source range inside its actual duration and every project range inside the film. Obtain catalog source/duration from search results; do not infer a URL or fabricate metadata. The inspector cannot decode catalog audio locally and the mapping records that limitation.

Caption files contain `{"utterances":[...]}` in the existing [apply_captions format](../../capcut-stdraft-builder/reference/application.md#apply-captions): each utterance has `text`, `start_time`, `end_time` and optional ordered `words` with `text`, `start_time`, `end_time`. Times are source-relative milliseconds, not global project time. Preserve actual recognised/verified wording and timing. Each caption group binds to one audio ID. `text_style` and `layout` use the existing atomic function contract. The assembler creates native TEXT captions with caption timelines, not plain graphic titles.

Optional `transitions` entries use `from`/`to` shot IDs, the real returned `vimo://...` `source`, and `duration_frames`. Only contiguous neighbors on the same video layer are supported by the atomic function. Hard cuts need no transition entry. A rendered bridge may occupy its own shot ID and retained range when that is the useful edit boundary.

## Inspect and upload

After reviewing and rendering the complete planned shot set, run:

```bash
python3 -B "<motion-video>/scripts/assemble.py" inspect \
  --project "<project>/project.json" --output "<project>/media.json"
```

The inspector decodes/probes local media, validates the requested picture/audio ranges and canvas/fps, and records project/media-file hashes. It is not a visual/listening assessment and does not prove an authored export matches the latest HTML/assets. For authored source changes, retire the affected export/review and actually rerender before inspection/upload; for footage changes, inspect the accepted replacement or normalized file. The inspector writes a new output only: after a change, preserve or remove only the obsolete generated report before choosing its replacement path. A stale report is rejected when project/media bytes change. Run this check when preparing individual shot files for either route. A complete local HyperFrames render can be checked directly with the [MP4 verification](verification.md#whole-film-mp4).

For Web draft delivery, follow [capcut-upload](../../capcut-upload/SKILL.md) for one mixed batch of the verified shots and local independent audio, including new local narration, that do not already have a public-ready source. Reuse prior successful upload IDs and receipts for unchanged ingredients. Do not fabricate uploader records or upload those materials twice. Use project IDs as uploader `client_id` values and preserve each result's absolute `file`, `vid` and `setPublic` metadata in `uploads.json`. Pass the short upload ticket only via the existing uploader's PTY stdin flow; never save the tool's credentials/ticket response here.

Retain successes from partial batches and finalize unfinished publicization through the upload workflow. Merge successful result metadata when a batch was completed in several attempts; do not upload finalized media twice. The assembler requires `setPublic.success:true` for every local media item requiring upload; existing public-ready VOD sources need a real prior receipt and measured duration. Never construct a fixture VID for an actual draft.

## Initial assembly and save

For planned CapCut catalog-only music, effects or transitions, prepare the initial picture timeline and ready local ingredients first. Keep catalog additions pending in the working plan rather than fabricating entries for the initial assembler. After picture import is saved, look up and apply those materials through [capcut-stdraft-builder](../../capcut-stdraft-builder/SKILL.md) on the returned cloud baseline. Save the updates and verify all planned roles before final delivery; the initial import alone is not completion.

```bash
python3 -B "<motion-video>/scripts/assemble.py" assemble \
  --project "<project>/project.json" --media "<project>/media.json" \
  --uploads "<project>/uploads.json" --output "<project>/initial-draft"
```

This creates a new local draft and sidecar mapping. It hand-constructs only the initial DRAFT canvas root; video, audio, captions and transitions go through existing capcut-stdraft-builder atomic functions and final validation. It does not call CapCut or modify an existing draft. Absolute frame boundaries are rounded to milliseconds once so clips remain contiguous without cumulative drift. All shot videos use main layer zero; independent audio and captions receive their own available layers.

Read the output draft/mapping against the plan: shot order and ranges, audio source offsets/volumes, native captions, transition targets and reported warnings. This is the initial seed for an empty cloud session, not a replacement baseline for an existing project.

Follow [web-collaborative-editing](../../web-collaborative-editing/SKILL.md) for session selection, immediate pre-edit version check, saving and editor delivery. When the selected session is empty, push the validated initial draft with its empty base version. If a draft already exists, obtain its latest baseline and follow the requested placement/edit scope; never overwrite it with this seed. On conflict use the existing conflict workflow.

Keep the successful save's server read-back document/version as the next baseline and reconcile the mapped segment IDs against it. After every successful push, apply [Session page](../../web-collaborative-editing/SKILL.md#session-page) immediately: inspect the current tabs, select the exact session's existing editor tab or open the returned `embed_editor_url` if absent, preserving its query parameters. Leave it visible and persistent for the user. Do not wait for a separate request, an extra confirmation or a click on a preview-page button to open it. Preserve the cloud editor as the active delivery surface; a local analytics preview is supplementary and must not replace that tab.

Apply the [final mix listening check](verification.md#final-mix-listening-check) when required. Summarize the assembled sequence and include a clickable editor link labeled verbatim with `web_editor_text`, even when the embedded editor is already open. When the tracking helper is available, use its `editor_url`, which redirects to the exact saved `web_editor_url`; otherwise use that original URL. Record the actual handoff through [delivery tracking](tracking.md#record-handoff-and-use-the-result-links). If opening fails after a successful save, identify that step separately and still deliver the saved draft link. Uploading assets or producing draft.json alone is not delivery. Do not fabricate AI Lab result-card context for this independently assembled project.

## Local MP4 delivery

Keep the approved sequence, timing, canvas, and required sound and captions. Use the existing `project.json` and local media. For a new production, a full HyperFrames root that already represents the finished sequence can be rendered directly with the [local runtime](runtime.md#whole-film-export). Otherwise use its verified picture master or assemble inspected segments and direct footage locally with FFmpeg. Use array order and the half-open picture ranges `[in_frame, in_frame + duration_frames)`. Preserve authored cross-cut effects from the shared root. Express needed transitions/graphics locally when feasible without downloading or embedding restricted CapCut catalog contents; resolve a consequential substitution with the user.

Build the actual soundtrack from obtainable audio files, retaining approved source trims, project placements, gains, and deliberate clip sound. Use the [media workflow](media.md#audio-and-caption-application) to resolve local ingredients when switching from Web delivery. Place captions using their bound audio's retained source interval and project start, then render them in the picture when on-screen captions are required. Keep source audio and captions separate in the project for later edits. Reuse a verified mix or picture master while its inputs and timing still match. For an existing cloud draft, use the latest accessible timeline or clearly identify the local version this file represents. An inaccessible cloud edit cannot be reconstructed from a stale local plan.

Save one final H.264 MP4 with AAC audio when applicable under `exports/`. Verify it through [whole-film MP4 checks](verification.md#whole-film-mp4) and deliver the [tracked MP4 download link](tracking.md#record-handoff-and-use-the-result-links), retaining the local file for playback and recovery. If the helper is unavailable, deliver the original file link. Keep Web upload and draft assembly steps for the Web route.

## Later edits

1. Read the selected cloud session's latest baseline through the collaboration workflow. Check the stored segment IDs against that document; user-deleted or ambiguous targets require resolution, not automatic recreation.
2. For a picture change, edit and render the affected composition or shared sequence, or prepare the changed footage according to its method. When a root effect crosses a cut, re-extract and verify each affected retained range together. Upload the changed clips and reuse the resource IDs for the others.
3. Use [update_material](../../capcut-stdraft-builder/reference/application.md#updating-and-removing) on the existing shot segment to replace `source`. Preserve its current time, layer, trim, volume and surrounding user edits unless this request changes them. A new source must cover the current retained range; the original plan's duration is no longer authoritative after the user trims/reorders clips.
4. A duration/order change requires an explicit timeline decision. Use `update_placement` for the affected segments and adjust dependent voice, captions and transitions as needed; it does not ripple later clips automatically. Do not shorten a source beyond a user-retained range or blindly reset all clips to the original cumulative starts.
5. Caption, music and volume edits use the existing atomic functions. Save against the checked baseline and handle conflicts normally. Update the local mapping after a successful save, preserving the latest source and cloud read-back baseline.

Authored source changes invalidate the affected render/review. Neither an old MP4 at the stable output path nor an earlier successful upload proves that a new source has been rendered. Remove/retire a stale output before rerendering; for changed footage, inspect the accepted new file and source range instead. Keep failed/unfinished work out of the saved draft.
