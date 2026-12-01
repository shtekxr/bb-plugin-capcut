# Merge and Diff: Incremental Edits and Change Inspection

Merge applies a patch to an existing draft; Diff compares two complete drafts from before and after an edit and produces a patch that Merge can replay. This page holds the rules, calling examples, and capability boundaries of both, for difference review and low-level diagnosis. Ordinary caption and material application still goes through `apply_*`; the low-level methods here do not imply a corresponding wrapped business capability.

## When to Use

| Need | Capability |
| --- | --- |
| Update volume, caption, or filter parameters; add or delete a specific element | Merge |
| Understand which captions or materials this round added, which fields changed, and what was deleted | Diff |
| Confirm that adding captions did not move the original video, or that replacing the music left other audio tracks alone | Diff plus before/after inspection |
| Reproduce an expressible edit result on the same baseline | Diff to produce a patch, then Merge |

Use this package's [stdraft_builder.py](../scripts/stdraft_builder.py). Merge targets the model itself — restore the current baseline first, then merge; Diff is a static method and does not modify its inputs. For the validation flow see [validation.md](validation.md).

## Merge Rules

Restore the current baseline first, then merge this round's patch. A patch may be an object containing segments or an array of segments; the output is a complete draft object, and a patch cannot stand in for the draft input an atomic function expects.

| Operation | Patch condition | Behavior |
| --- | --- | --- |
| Add | The ID does not exist; id and type are supplied | Adds the segment; fill in the correct parent_id explicitly, and root-level elements also need layout/timeline |
| Update | The ID already exists | attributes and timeline merge per key; layout, desc, and parent_id are overwritten wholesale when present |
| Delete | The ID exists and `parent_id: ""` | Deletes the segment and any subtree that then loses its connection to the root; null is not a delete marker |

type may be omitted on update; when supplied but inconsistent with the existing type, the operation is skipped. A sparse update with no target ID may also be skipped, so verify the expected changes even after a return of 0.

- Copy the target's existing layout before changing it and then modify only the intended fields, so a wholesale overwrite does not lose position, scale, and similar values.
- Array attributes are replaced as a whole value; when changing caption content, keep the corresponding word-level array consistent.
- Ordinary fields absent from the patch are preserved; do not guess at "delete this attribute" semantics with null.
- Merge currently preserves the target draft's config and does not apply the patch's config; do not change global configuration through Merge. Ordinary caption/material changes should not carry config at all.
- Use correct parent-child references for a new subtree; when the patch carries its own DRAFT, root-level additions map onto the target root rather than creating a second DRAFT.
- Merge normalizes the draft and trims unreachable nodes, and may also adjust the layer representation. restore/Merge never move segment times backwards on their own; do not use resolve_overlaps to paper over a wrong layer on a newly added caption.

The patch below corresponds to the [complete example in the protocol document](STDraft_Protocol.md#complete-example): lower the music volume, raise the caption, and weaken the filter. All three target IDs must exist in the actual baseline:

```json
{
  "segments": [
    {"id": "music-1", "attributes": {"volume": 0.2}},
    {"id": "subtitle-1", "layout": {"layer": 1, "position_y": -0.5}},
    {"id": "filter-1", "attributes": {"intensity": 0.2}}
  ]
}
```

### Complete Calling Example

Put the code below in the task's temporary directory and pass it, in order, this skill's root directory, the baseline JSON path, and the patch JSON path on the command line. It only prints the local result and saves nothing to the cloud.

```python
import json
import sys
from pathlib import Path

skill_root = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(skill_root / "scripts"))
from stdraft_builder import STDraftModel


def require_success(code, operation):
    """Stop immediately when a builder operation fails."""
    if code != 0:
        raise RuntimeError({"operation": operation, "return_code": code})


baseline = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
patch = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8"))
model = STDraftModel()
require_success(model.restore(baseline), "restore")
check = model.check()
if not check["valid"]:
    raise RuntimeError(check)
require_success(model.merge(patch), "merge")
check = model.check()
if not check["valid"]:
    raise RuntimeError(check)
draft = model.dump()
verifier = STDraftModel()
require_success(verifier.restore(draft), "restore_output")
check = verifier.check()
if not check["valid"]:
    raise RuntimeError(check)
print(json.dumps({"result": 0, "stdraft": draft, "check_result": check},
                 ensure_ascii=False))
```

When building from scratch, first create the single DRAFT with create_segment and set the canvas, then create each element, set its attributes, and attach it; check the return code at every step, and finish with the same dump → restore/check in a fresh model. Restore an existing draft directly instead of filtering it by element type and rebuilding.

### Root Nodes and New Subtrees

- When the source carries a DRAFT and a first-level new node points at the source root, the new node maps onto the target DRAFT.
- When the source carries no DRAFT and a new node omits parent_id, the implementation attaches it to the target root; still, filling in the parent node explicitly makes the edit easier to review.
- A new node's parent_id may point at a parent already in the current draft or at one added by this same patch; the final parent chain must be valid.
- When source and target use the same DRAFT ID, root-node attributes also take part in the merge. Ordinary caption and material edits should not carry unrelated canvas changes.
- The Merge result is a complete draft; a patch itself cannot stand in for the complete draft an atomic function expects.

### Time and Normalization

restore/Merge normalize time fields and default values, but never move a segment's timeline.start.ms backwards on their own. When duration.ms or end.ms is updated explicitly, the implementation resolves their precedence; for the difference between playback duration and source range, see [STDraft Protocol](STDraft_Protocol.md#draft-constraints).

resolve_overlaps() is a standalone operation: it sorts by start within the same domain and layer and cascades overlapping segments backwards, without compressing existing gaps. Use it only when the user wants a sequential reorder. Merge's return code is no substitute for a full check; handle new layer conflicts per [Validation](validation.md#same-track-overlap-conflicts-layer_conflict).

## Diff Rules

```python
patch = STDraftModel.diff(base_draft, modified_draft)
```

base and modified must be the complete drafts from before and after the same editing round. Diff first converts both to their post-restore canonical form, compares by ID with a stable sort, and then verifies that the patch can reproduce modified's canonical form through Merge.

| Change | How Diff expresses it | How to read it |
| --- | --- | --- |
| Present in modified, absent in base | Complete new node | Judge what was added from type, source/content, parent, and timeline |
| Field change on the same ID | attributes/timeline per-key deltas; layout/desc/parent_id overwritten wholesale | Compare against base for the previous values; do not read the whole layout as "fields that were just changed" |
| Present in base, absent in modified, parent still present | `{id, parent_id: ""}` | The element was deleted; children whose parent was also deleted are usually cascaded by trim and not listed separately |
| Identical after normalization | No segment differences | Array order does not represent edit order; default-value omission must be aligned first using the method below |

DRAFT attribute changes on the same ID may also enter the update patch, so canvas changes should not be ignored across the board. Diff returns a Merge patch — not a general JSON Patch, and not a human-readable before/after report.

### How to Read This Round's Changes

1. Keep the baseline before editing and take the final complete draft afterwards; align both sides to the same default-value policy before computing the Diff. Keep the original snapshots separately.
2. Use the baseline's ID set to tell additions from updates, and an empty-string parent_id to spot deletions; when a parent node is deleted, check its subtree.
3. Compare each updated item field by field against the baseline, e.g. "music-1's volume changed from 0.3 to 0.2". For a new caption, look at content and project time; for a new material, look at source and what it is attached to.
4. Check for segment, canvas, time, or layer changes beyond the requirement. The added/updated IDs returned by Application help with locating them but do not replace a full before/after comparison.
5. When the caller needs to inspect the effect of an external conversion, they should supply the drafts from before and after that conversion separately, so local edits and conversion changes stay distinguishable.

### Aligning Default Values

restore currently does not fill in every defaulted field, while dump omits known neutral values by default. For example, when the baseline writes volume=1 explicitly and the edited result omits volume, a direct Diff may treat it as an inexpressible field deletion and return None.

Before comparing, run restore/check → dump(compact=True) on both sides, then call Diff on those aligned drafts and replay against the same aligned baseline. Clean up only the default values the builder declares, and keep both original drafts for review. Inexpressible changes such as deleting a non-default attribute should still be reported.

### Complete Diff Calling Example

Put the code in the task's temporary directory and pass, in order, the skill root, the base JSON, and the modified JSON. It validates both sides, computes the Diff, and then verifies that the target can be reproduced; it only prints the result and neither saves nor modifies the cloud draft.

```python
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(sys.argv[1]).resolve() / "scripts"))
from stdraft_builder import STDraftModel


def checked_model(draft):
    """Restore and validate a private draft model for comparison."""
    model = STDraftModel()
    code = model.restore(draft)
    if code != 0:
        raise RuntimeError({"operation": "restore", "return_code": code})
    check = model.check()
    if not check["valid"]:
        raise RuntimeError(check)
    return model


base = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
modified = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8"))
base_model = checked_model(base)
modified_model = checked_model(modified)
base_aligned = base_model.dump(compact=True)
modified_aligned = modified_model.dump(compact=True)
base_model = checked_model(base_aligned)
modified_model = checked_model(modified_aligned)
patch = STDraftModel.diff(base_aligned, modified_aligned)
if patch is None:
    raise RuntimeError("Diff could not produce a reproducible Merge patch; "
                       "check the inputs and any unsupported field changes")
code = base_model.merge(patch)
if code != 0:
    raise RuntimeError({"operation": "merge", "return_code": code})
check = base_model.check()
if not check["valid"]:
    raise RuntimeError(check)
if base_model.dump(compact=False) != modified_model.dump(compact=False):
    raise RuntimeError("The Diff round trip does not match the target draft")
print(json.dumps({"patch": patch, "check_result": check}, ensure_ascii=False))
```

### Returning None Versus an Empty Difference

- None means no reproducible patch was produced; the input may have failed to restore, or the change may exceed what Merge can express. It does not mean "nothing changed".
- For instance, deleting a non-default attributes key outright, changing a segment's type in place, deleting an entire layout, or changing the top-level config may all be inexpressible for the current Diff. Two drafts that are each valid on their own can still return None.
- When that happens, keep both complete drafts and compare them directly by ID and field; do not turn None into an empty patch or claim there were no changes.
- Only a returned patch whose segments are empty means this canonical comparison found no segment differences. Diff itself does not replace a full check or visual verification.
- A patch only promises to reproduce the target relative to its own base. When the caller supplies a different baseline it must be recomputed; an old patch cannot be treated as applicable to any draft.

## Low-Level Builder Methods

Use these only when low-level operations are genuinely needed or when investigating the implementation; caption and material application still goes through the atomic functions in [the caption module](../scripts/apply_captions.py) or [the material module](../scripts/apply_materials.py).

| Method | Purpose | Return value |
| --- | --- | --- |
| `restore(draft)` | Restores the private model from a complete JSON object or JSON string and normalizes it | Return code |
| `create_segment(id, type)` | Creates an element; the caller must ensure the new ID does not overwrite an existing element | Return code |
| `set_attribute(id, attributes)` | Sets the public attributes of that type | Return code |
| `attach_with_params(id, parent_id, layout, timeline)` | Attaches the element to DRAFT with a layout and timeline | Return code |
| `attach(id, parent_id)` | Attaches the element to a business parent, inheriting its range | Return code |
| `merge(patch)` | Performs Add / Update / Delete on the current model | Return code |
| `dump(compact=True)` | Exports the complete draft object; redundant default values are omitted by default | dict |
| `check()` | Checks structure, fields, attachments, and layer conflicts | dict; inspect valid and the full rules |
| `STDraftModel.diff(base, modified)` | Static method computing an incremental patch for merge, without modifying the inputs | dict; None on failure |
| `set_curve_speed(id, points)` | Encodes the normalized speed points and updates the attached clip's source range from its project duration | Return code; caption mapping supports constant speed |
| `resolve_overlaps()` | Cascades overlapping segments backwards in start-time order within the same domain and layer | Return code; only when the user genuinely wants a reorder |
| `trim()` | Removes elements that cannot reach DRAFT, along with their subtrees | Return code; confirm first that these elements should be deleted |

Return code 0 means success, 2 means the target does not exist, and 3 means an illegal parameter or draft. Check every time and stop on anything non-zero; check, dump, and diff do not use these return codes.

## References

| Document | When to use |
| --- | --- |
| [STDraft Protocol](STDraft_Protocol.md) | Reading nodes, fields, times, and attachment relationships |
| [Script Calls](application.md) | Atomic function calling examples |
| [Validation and Cleanup](validation.md) | Check rules, layer conflicts, trim, and compact |
