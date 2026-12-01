# Validation and Cleanup

This page covers local draft validation, error severity, and cleanup rules. For field definitions see [STDraft Protocol](STDraft_Protocol.md); for incremental edits and difference checks see [Merge and Diff](merge_diff.md).

## When to Use

- The user asks for `check_result`.
- A generated draft needs a structural sanity check.
- The draft structure, attachments, and layers need confirming before or after a Merge.

## Validation Entry Points

Ordinary calls read the `check_result` returned by `apply_*`: the atomic functions have already run local validation, so there is no need to repeat restore → check → dump on the outside. Validation covers the whole draft, but only errors newly introduced by this operation make the call fail; see the severity rules below.

When first importing or diagnosing a complete draft supplied from outside, use the local `STDraftModel.restore(draft)` and `check()` to inspect the structure; a restore return code of 0 only means that operation succeeded, not that the full check passed. Round-trip the dump result through a fresh model only when investigating serialization or normalization problems.

These checks diagnose input or output only. They do not pick a repair strategy, reorder segments, or clean up existing content on their own.

## check() Rule List

`check_result.rules` is keyed by rule name, and each entry carries `valid` / `errors` / `warnings`:

| Rule | Purpose | Failure level |
| --- | --- | --- |
| `structure` | Structure, types, ID uniqueness, exactly one DRAFT, invalid child layout/timeline | error + warning |
| `attachment` | Whether the parent-child attachment is legal | error |
| `schema` | Field-level enums, ranges, photo restrictions, PATCH ranges, and unknown fields in attributes/layout | error + warning |
| `layer_conflict` | Whether segments in the same domain and layer overlap in time | error |
| `orphan_attachment` | Whether the attachment chain ultimately reaches DRAFT | warning |

## Field-Level Schema Validation (schema)

Locate the original content by the segment ID and field name in the error, then look up [protocol fields](STDraft_Protocol.md). The [builder](../scripts/stdraft_builder.py) schema is authoritative for exact types, enums, ranges, and required fields.

Unknown fields may produce a warning; keyframes must satisfy structural, timing, and value-type constraints in addition to the field name. Distinguish "unrecognized field" from "illegal field value", and do not silence a message by deleting existing content.

## Severity and Repair

- **error**: `valid=false`. Fix it and re-run `check()` before marking the draft usable.
- **warning**: `valid` may still be `true`, but the warning and its impact should be returned to the caller. Typical cases are unknown fields (which the renderer may ignore), out-of-range creative values, and orphaned nodes.
- **`PRE_EXISTING_INVALID` warning**: an error the input draft already carried and that this operation did not introduce. The atomic functions only raise on errors newly introduced by this operation; errors that came in with the input are downgraded to this warning, carrying the rule name, segment ID, and message verbatim. `check_result` itself is not altered and `valid` stays `false`. So **receiving a return value from an atomic function already means this change is clean** — there is no need to stop because `valid=false`. Report these pre-existing problems and their impact to the user and let them decide whether to fix them separately; do not fix them in passing during this round.
- Repairs target this round's goal only: check enums and field names against the protocol, and correct out-of-range parameters according to the user's intent rather than clamping them automatically. When speed/curve_speed appears on a photo, verify the material type and the operation instead of turning the image into a video or deleting existing edits to satisfy validation. For unknown fields, first decide whether they are existing content that must be preserved.

## Same-Track Overlap Conflicts (layer_conflict)

Within one DRAFT, segments in the same domain and layer conflict when their times overlap. AUDIO uses a separate audio domain: music and the main video can both sit on layer 0, but two audio segments on the same layer of the audio domain can still conflict.

| Editing intent | How to handle it | Effect |
| --- | --- | --- |
| Appear together, e.g. captions over video | Adjust the layer of the new element | Keeps the appearance time; a higher layer sits on top |
| A specific appearance range is requested | Change this round's target timeline | Aligns start and duration with the requirement |
| Play overlapping same-track segments in sequence | Call resolve_overlaps() explicitly | May cascade later segments backwards; use only when the requirement really calls for reordering |

resolve_overlaps() processes segments in start order within the same domain and layer, moving only the overlapping ones later; non-overlapping positions and existing gaps are preserved. Do not use automatic reordering to paper over a wrong layer setting on a new caption. For the method itself see [Merge and Diff](merge_diff.md#time-and-normalization).

## Cleanup Rules

- `trim()` removes orphaned segments and their subtrees when they cannot be traced back to `DRAFT`.
- Call `trim()` only after confirming the orphaned nodes need not be kept.
- Merge's delete semantics trigger the trim logic once it finishes.

## Default-Value Cleanup (compact)

- `dump(compact=True)` or `compact_defaults()` removes redundant fields that match their defaults: `layout.alpha=1.0` / `rotation=0` / `position_x/y=0`, `VIDEO/AUDIO.speed=1.0` / `volume=1.0`, and any `attributes/layout/timeline` left empty afterwards.
- Fields carrying `.keyframes` are not cleaned (animation is preserved). The DRAFT structure is not cleaned.
- This suits compressing a draft before final output to keep child nodes lean; it does not change rendering semantics.

## Validation After Merge

After a successful Merge, still inspect `check()` and the final draft; the return code does not mean every expected change happened. Normalization side effects and before/after difference checks are covered in [Merge and Diff](merge_diff.md).

## Validation Boundary

This page covers pure local Python validation with no network requests. Local checks do not verify real audio source length, template slot counts, online resource availability, or the final picture. Read Application's business warnings separately from the warnings in check_result.rules. Saving and version conflicts belong to the caller.

| Document | When to use |
| --- | --- |
| [STDraft Protocol](STDraft_Protocol.md) | Confirming structure, fields, and time bases |
| [Script Calls](application.md) | Calling atomic functions and handling results |
| [Merge and Diff](merge_diff.md) | Inspecting additions, changes, deletions, and unintended edits |
