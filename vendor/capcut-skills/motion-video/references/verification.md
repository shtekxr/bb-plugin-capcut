# Video verification

Verify every shot's accepted footage or rendered output, and the HyperFrames source of authored/hybrid shots. Use HyperFrames snapshots for authored source and decoded footage for direct clips; static capture-html export disables motion and is not this gate. No CapCut Base/PPT scripts or `deliver_design` operation is required for shot HTML.

Apply the [HyperFrames integration](hyperframes-integration.md) when reading the bundled [check/snapshot reference](hyperframes/skills/hyperframes-cli/references/lint-validate-inspect.md) and [film review](hyperframes/skills/hyperframes/references/review.md). Use their technical detail and visual review methods for the shared HyperFrames timeline and CapCut sequence.

## Key-shot sample

With the direction established and any required [Brief confirmation](project-and-draft.md#brief-and-confirmation) complete, render or select a short playable sample with the selected production method, representative assets and actual copy. Use the planned subject, states and visible cue to decide what the sample needs to establish. If the decisive change, subject identity or causal action depends on a cut, join the outgoing action, the cut itself and enough of the incoming shot to see the result. If the decision is contained in one shot, sample that interval. Include actual sound timing when it affects the cue. A low-cost preview or retained interval of an existing clip can suffice when it preserves the framing, action and timing under review.

Inspect the actual sample before developing the rest of the film. Watch the action at intended speed when supported. If the host can only show frames, inspect ordered decoded frames at known times across the key action, reading window and payoff. Pass only decisions those observations can establish, and keep unresolved motion or pacing pending. Apply the [creative assessment](#creative-assessment) to the sample: judge the composition and type, the quality of the subject and assets, what changes during the action, and whether the result expresses the intended idea. A storyboard, a render log or one attractive still cannot pass this check.

When recognition is critical, inspect the rendered frame at the intended viewing size as well as at full size. Check that the subject's identifying features and essential type stay distinct from the ground and clear of any known platform overlays. When the viewer is meant to follow the same subject across a change of treatment, inspect intermediate transition frames for an identifiable cue such as a contour, position or action. Let the treatment change where it serves the idea.

Record the sample path or clip, time range, what was meant to read, the cue actually observed and the pass/pending decision in `review/REVIEW.md`. If a viewer would need a label to infer an action the pictures were meant to show, or the cut loses the subject they were meant to follow, revise the action or framing and check the affected sample again. Author the remaining shots and acquire dependent assets only after it passes. Reuse a successful sample in the final sequence where appropriate.

## Planned-element completeness

Reconcile the plan's [audiovisual requirements](project-and-draft.md#audiovisual-intent) with the actual delivery: pictures, captions, narration, music and effects. For every needed element, verify a usable source and its intended placement in the local export or saved draft; for omissions, retain the reasoned design decision. Track names, a planned script and successful file acquisition do not prove the element reached the film. A generic audio stream or a passed `film_silent` check does not establish that both required narration and music exist.

Check independent roles, cue ranges and mix relationships without duplicating baked sound. For a cloud draft, reconcile the saved read-back with the plan; for local MP4 delivery, inspect its actual audio/caption composition too. Catalog-only audio cannot be counted as present in a local MP4. Required elements still pending or blocked must be reported as unfinished rather than accepted as creative silence. Record any explicitly agreed plan change before judging completion. This is a production review; the existing inspector does not automatically enforce every human-plan requirement.

## Before rendering

Run the pinned launcher's `check --json` from the HyperFrames root. Verify the mounted sub-compositions and any root effects across their shot boundaries. Direct footage has no invented HTML/check requirement; it follows the footage checks below and the same media inspection/assembly contract. Fix authored/runtime errors and inspect the report's sampled scope; a skipped layout audit is not a pass. Treat warnings as questions: resolve their visible cause or record a justified exception. Do not silence an entire scene's audit to permit one intentional bleed.

Check [project resources](media.md#project-resources-and-restricted-catalog): required retrieved/generated render assets are saved locally with their provenance and applicable usage terms, not temporary URLs. Keep restricted CapCut catalog contents out of the source and local mix; verify those planned elements only after track application in the saved Web draft. Permitted generated media, supplied recordings and local narration remain valid local ingredients.

For authored/hybrid source, create snapshots with `snapshot --review --describe false --json`, or choose actual times/ranges appropriate to a short shot. Inspect the reported images with the available image viewer. Review first/last retained frames, payoff/readable frames and meaningful intermediate action. For a moving subject or custom transition, sample its motion range; a clean middle frame does not establish a clean entrance or exit.

Judge separately:

- whether the actual subject, factual copy and planned asset are present;
- whether composition, type and shape visibly express the chosen idea;
- whether imagery has useful resolution, consistent identity and coherent treatment;
- whether readable text settles long enough and important content avoids platform UI/caption regions;
- whether actions lead attention with intentional pacing rather than uniform fades or unrelated effects;
- whether adjacent shot boundaries have a credible handoff, without a blank frame or unintended jump.

Keep the technical result distinct from the creative assessment. Passing runtime, layout and contrast checks establishes usability, not whether the intended film is realised. Review the sequence as well as attractive frames. Batch related fixes, then regenerate evidence for the changed scope; do not loop unchanged screenshots. Image viewing is not a claim that continuous playback or sound was experienced.

## Footage checks

For direct footage and footage used inside a hybrid shot, inspect the actual retained interval, including its opening, evolving action, payoff and boundaries. Judge required subject motion, identity/physical continuity, factual role and match to adjacent shots. A moving image plane does not prove a subject performed the requested action. For a generation-selected shot, retain the actual settled task/result mapping; a prompt, card or unrelated generated still does not fulfil the footage requirement. Report a pending generation step without fabricating success.

Check source/normalized dimensions, frame rate and decoded range before assembly, and inspect any crop or conversion. Do not loop, freeze or stretch insufficient footage merely to meet the shot budget. Check intentional embedded sound against the independent tracks. These checks also apply to footage composited by HyperFrames; a clean DOM audit does not establish that the underlying generated action is correct.

## Whole-film continuity

Once the draft sequence is complete enough to judge, review its progression before finalizing affected shot exports. Use existing shot renders, suitably scoped draft renders or another supported low-cost view of the intended sequence. Choose evidence to answer the actual uncertainty; do not prescribe an extra full-quality render or both a local and editor playback round for unchanged content.

Review the intended sequence and timing together:

- Does the film deliver its core message/experience, with required content and supported factual claims intact? Do later shots build on what the viewer has already learned rather than restart the explanation?
- Is time allocated according to real action, reading and sound? Check the total duration against the brief as well as rushed passages, unnecessary holds, padding and monotonous pacing. Equal clip lengths do not establish rhythm.
- Do neighbouring shots transfer attention and preserve the spatial/subject relationships that matter? Inspect relevant frames around the boundary and the next action, including authored bridges or native transition decisions.
- Is repetition meaningful, and do visual variations belong to one system? Several individually attractive shots can still repeat the same title/image arrangement or fragment the film's identity.
- Where sound/captions are present, do their intended ranges and continuity support the pictures without duplication, missing speech, abrupt cuts or conflicting reading? Native catalog audio is checked in the cloud context, not fabricated as a local file.

### Creative assessment

Read the sequence as a first-time viewer, then identify its weakest consequential interval or handoff with a time range and visible cause:

- **Treatment and pictures:** describe what the viewer follows without quoting the plan's adjectives. Do the pictures develop the chosen idea, or does all explanation live in successive headings? A typographic film may carry meaning in its words and their changing composition; labels above interchangeable specimens do not establish that form. Compare supplied references for narrative, framing, type and motion grammar without copying their subject-specific solution.
- **Art direction and type:** compare the actual principal masses, contours, word blocks and material/colour relationships to the chosen direction. Do they create its intended character, or could unrelated content occupy the same frame unchanged? Judge the real-language display glyphs and supporting hierarchy together. Resource loading alone is not proof of the selected face. When a direction remains habitual, revisit its consequential spatial/type choice using the shared method, not a new list of prohibited colours, fonts or effects.
- **Development and framing:** inspect what happens after the entrance and how visual weight changes through the run. Does the changing content require a different viewing scale, hierarchy or spatial relationship? Repeated framing can serve comparison or continuous action; when it does not, revise the affected composition rather than merely moving new objects into fixed slots. Incidental animation or a changed ground cannot by itself repair a monotonous sequence.
- **Time and handoff:** assess the content actually read or observed during the hold, and the outgoing focus against the next incoming state. A `data-hold` annotation records intent, not proof of pacing. A clip can begin with an established subject to continue an action; restarting every subject's entrance is not required by independent rendering. Plain cuts can work when their framing and progression do the job.

Record the creative finding separately from technical passes in the existing review notes: `interval · visible problem → intended change · what stays`, followed by the affected evidence after repair. Prioritise a weak organising idea, hero composition or main action before secondary polish. Do not call a material mismatch resolved merely because the render succeeds or a small unrelated effect was added. Preserve useful reading and deliberate restraint; do not impose constant motion, new layouts per second or transition quotas. If available evidence cannot settle a quality question, retain that limit rather than inventing a creative pass.

To test a pacing repair, compare a short before/after excerpt around the same action at intended speed. Identify when the viewer can first recognise the setup, when the action pays off and what time remains to read its consequence. If you shorten a hold, check that required text still reads and that picture and sound cues stay in sync.

Use the shared root to review cross-shot motion and cuts. Where a question depends on direct footage or separate CapCut tracks, a temporary low-resolution joined preview may help. Keep it under `review/` as internal evidence, preserve independent shot files, and never upload it as a replacement for those clips or present it as the requested final export. It is optional, not a second delivery format. If a transition/audio source exists only in CapCut, identify that local-preview limitation and check the corresponding assembled output when supported.

When playback is unavailable, use ordered frames, actual timeline ranges and boundary/action samples for the questions they can answer, and state that continuous pace/playback was not observed. A contact sheet alone cannot establish full-speed reading or motion. Record a specific weak interval/handoff and a proportionate repair in the existing review notes. Update the plan/timing, regenerate only affected evidence/exports, and retain successful unchanged shots. Do not claim a missing preview/mix check passed.

## Shot outputs and sound

Inspect decoded frames of every accepted shot file, including an early frame and the last retained frame. For rendered shots, compare them to the reviewed source. When extracting ranges from a shared render, confirm exact decoded frame counts and compare the last and first retained frames across each join with the corresponding root frames. For direct clips, compare the retained action with the selected footage and planned use. Run the bundled `assemble.py inspect` before uploading; it checks decoded frame count, resolution/fps, actual local audio range and project/media-file hashes. It does not establish that the latest HTML/assets were rendered, enforce a requested whole-film duration, or prove visual appeal/audible sound. Reconcile source changes and the duration budget through the production workflow.

When sound is required, confirm real audio sources exist and the plan does not duplicate baked audio on another track. Use an audio review tool only when it explicitly supports audio analysis in the current session. Keep local audio as files for inspection and assembly. Do not encode it as Base64 or emit it into the model context to test listening. Measure local audio if audibility is in doubt, for example:

```bash
ffmpeg -hide_banner -i "<audio-file>" -af volumedetect -f null -
```

Use these source checks to diagnose missing or silent audio. Required music also needs the [final mix listening check](#final-mix-listening-check) with the other tracks active.

For native captions, compare actual transcript wording/language and source-time ranges to the bound audio, then check project timing after trim/placement. Do not generate timing from graphics copy and call it recognised speech.

## Assembled draft

Read the final locally validated draft against the requested sequence before push. Check each shot's source, order, retained interval and layer; independent audio range and volume; caption bindings; and native transition targets. Keep mapping outside the draft.

After save, inspect warnings and the returned read-back baseline for conversion changes or missing planned content. Reconcile shot order, retained ranges and whole-film length with the current plan, including the effect of native transitions and independent audio/captions. Open the returned editor when supported and check the remaining assembled-output questions and affected boundaries. Apply the listening check below when music is required; if audio perception is unavailable, follow its documented review limitation instead of leaving the generation lifecycle open.

## Whole-film MP4

Verify the delivered file itself. Probe dimensions, frame rate, decoded frame count, total duration, and expected audio streams. Decode through the end with FFmpeg and inspect the first/last frames and representative cuts. Verify the placement and display of required captions and the sync of speech and sound cues. Confirm the actual output mix carries all required audio roles and use the listening check below when music is required. A silent picture master or an internal review render with missing elements is not a final MP4.

## Final mix listening check

When the approved plan calls for music, listen to the actual assembled mix before marking the listening check complete. Use the saved editor mix or the delivered MP4. A short internal mix from the real sources can serve for a draft only when its sources, placements, gains, mute states, fades and any sound processing match the saved timeline. Use the editor for catalog-only audio or other processing unavailable locally. A screenshot, playback timer, waveform, track reference, or isolated source audition cannot establish that music is audible in the mix.

Listen where the music should be heard, including a representative passage with overlapping narration, effects or source sound, and any important music entrance or ending. Confirm that music is perceptible at the intended balance and that speech remains clear. If the music is missing or masked, check source playback, track range, mute and gain, then adjust the relative balance or timing and listen again on the corrected output. Choose levels for the actual material. Record the version, checked ranges and what was heard in the existing review notes.

If the current tools cannot provide audible playback, continue file-based checks and finish the selected route with the planned audio. Share the saved draft or exported MP4 with the specific listening limitation and useful time ranges. Keep the mix check pending until it has been heard and verified; this is a review note, not a mandatory human approval stage. A measured or present track alone cannot clear it. Once the usable requested artifact is generated and delivered, close [production tracking](tracking.md#finish-from-the-actual-result) independently of that unavailable subjective assessment. Do not claim to have listened or leave the generation event at `start` while waiting for a person. A known missing audio role, corrupt stream or other detected production defect still requires repair and is not merely pending listening. Skip this check when the confirmed plan intentionally omits music.

Record concise evidence and unresolved limits in `review/REVIEW.md`: which shots/ranges were rendered and viewed, measured media facts, caption checks, delivery outcome, and what was not heard or observed. A local inspection, a successful upload, a successful cloud save and a whole-film export are different stages.
