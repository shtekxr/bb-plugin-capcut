# Atomic Function Calls

Python >=3.8, standard library only. `skill_root` is this skill's absolute path; add `scripts` to `sys.path` before importing:

```python
import sys
from pathlib import Path

sys.path.insert(0, str(Path(skill_root) / "scripts"))
```

All business inputs come from the caller; function signatures and comments are authoritative for parameters and defaults.

| Module | When to use |
| --- | --- |
| [apply_captions.py](../scripts/apply_captions.py) | Applying recognized captions |
| [apply_materials.py](../scripts/apply_materials.py) | Adding video, images, audio, plain text, text templates, effects, filters, and transitions |
| [manage_materials.py](../scripts/manage_materials.py) | Updating or removing materials already in the draft |

`_draft.py` (draft structure) and `_materials.py` (material-type knowledge) are the shared foundation of these three modules and are not called directly.

## Shared Calling Contract

Every function receives the complete `draft` and does not modify the object passed in. Import only the public functions this round needs; see each function's signature and docstring for parameters, defaults, and operation-specific constraints.

| Return field | Meaning |
| --- | --- |
| `draft` | The locally validated complete draft, usable as input to the next call |
| `added_segment_ids` / `updated_segment_ids` / `removed_segment_ids` | Segment IDs added, updated, or removed this round; an empty list when nothing changed |
| `warnings` | Business-level notices raised during application |
| `check_result` | The structural validation already performed; read each rule's warnings, and do not re-validate on the normal success path |

Business constraints or a failed builder operation raise `ValueError`; missing input fields or type mismatches may raise `KeyError` / `TypeError`. Do not treat an exception as an empty result. For how to interpret validation results and their boundaries, see [Validation](validation.md).

### Material Types and Entry Points

Every `source` parameter takes a **complete resource URI**, never a bare ID: for searchable materials pass the `stdraft_uri` that was returned; video and images are not searchable, so the caller supplies the media.

Search-side material types have no counterpart field in the draft — the draft has only segment types and attributes. Use the table below to map a search result onto an entry point and its parameters:

| Material type | Call | Valid schemes |
| --- | --- | --- |
| music | `apply_audio(meta_type="MUSIC", ...)` | `sid://`, `tos://`, `vid://`, `asset://` |
| sound_effect | `apply_audio(meta_type="SOUND", ...)` | `sid://`, `tos://`, `vid://`, `asset://` |
| video_effect, face_effect | `apply_video_effect(...)` | `vimo://` |
| filter | `apply_filter(...)` | `vimo://` |
| text_template | `apply_text_template(...)` | `vimo://` |
| transition | `apply_transition(...)` | `vimo://` |
| font | `update_material(font=...)` | `vimo://` |
| text_effect | `update_material(flower=...)` | `vimo://` |
| Not searchable: video | `apply_video(...)` | `vid://`, `tos://`, `asset://` |
| Not searchable: image | `apply_video(meta_type="photo", ...)` | `vid://`, `tos://`, `asset://` |

Two names do not line up; follow the table rather than the material-type name. **Character effects** have no segment type of their own and go through `apply_video_effect`. **Text effects** are written on the `flower` key, and passing `text_effect=` fails immediately with the correct key name in the error.

A scheme that does not match the target raises `ValueError` directly, with no silent conversion.

## Querying the Draft

Every update or removal needs a target `segment_id`, taken straight from the draft: `draft["segments"]` holds every segment in a flat list, so index it by `id` and narrow down using `type`, `parent_id`, `attributes`, and `timeline`. For field semantics see [STDraft Protocol](STDraft_Protocol.md).

Materials take three forms, and the form decides which `segment_id` to pass: a standalone segment occupies its own segment; font and text effects live in the TEXT `font` and `flower` attributes; a transition lives in the `transition` attribute of the preceding VIDEO. The latter two take the **host segment's** ID.

## Apply Captions

```python
from apply_captions import apply_captions

result = apply_captions(
    draft, captions, bindings=bindings,
    text_style={
        "font": "vimo://7317175475195875841",
        "font_size": 6,
        "alignment": 1,
        "text_color": "#FFFFFFFF",
    },
    layout={"position_x": 0, "position_y": -0.7, "scale_x": 1, "scale_y": 1},
)
```

For the data format of `captions` and `bindings`, see the `apply_captions` docstring. When `font` / `font_size` are omitted they fall back to the `vimo://7317175475195875841` and `6` shown above — when a caption has no font the cloud fills in one that cannot be rendered, so these two fields must have values. The fallback is only a safety net; still choose the font and size to suit the picture and the scene.

Caption times are **relative to the source material** and must fall inside the source range the segment retains (`attributes.start.ms` ~ `end.ms`); otherwise the call returns `NO_CAPTIONS_APPLIED` and adds no segments.

`text_style` also accepts `flower` (text effects). `layout` controls position and scale: coordinates are centered on the picture at `(0, 0)`, x is positive to the right and y positive upward, and the canvas edges are `-1` and `1`; a `scale` of `1` is the material's natural size and does not guarantee it fits. `line_max_width` cannot be passed as a percentage of the canvas.

## Adding Materials

```python
from apply_materials import apply_audio

result = apply_audio(
    draft, meta_type="MUSIC", source=music_uri,
    start_ms=0, duration_ms=duration_ms, volume=0.2,
)
```

### Video and Image Segments

Neither is searchable, so the caller supplies the source; in the protocol both are `VIDEO` segments differing only in `meta_type`, and they share one entry point:

```python
from apply_materials import apply_video

# Append to the end of the main track: compute start_ms past the last segment yourself
result = apply_video(
    draft, source=video_uri, start_ms=16000, duration_ms=5000,
    source_start_ms=3000, volume=0.5,
)

# Image: switch meta_type to photo, everything else is the same
result = apply_video(
    draft, source=image_uri, start_ms=21000, duration_ms=3000,
    meta_type="photo",
)
```

Like every other add function, `apply_video` **does not move existing segments**: when `layer` is omitted it takes the lowest free layer for that time range,
so a collision with existing video on the main track stacks it as an upper layer (picture-in-picture) rather than inserting it and pushing later segments aside;
naming an occupied `layer` explicitly is an outright error. `source_start_ms` is the start inside the source and is a different thing from
`start_ms` in project time.

An image holds a single frame, so any duration is valid and `meta_type="photo"` never raises `SOURCE_RANGE_UNVERIFIED` —
that warning is about the source material being too short, which is always false for an image. The protocol forbids `speed` / `curve_speed` on `photo`,
and setting either fails validation.

### Plain Text

Titles, labels, and other free text are plain `TEXT` segments placed at a project range. They carry no `caption_timeline`, which is what separates them from captions:

```python
from apply_materials import apply_text

result = apply_text(
    draft, content="Chapter One", start_ms=0, duration_ms=3000,
    text_style={
        "font": "vimo://7317175475195875841",
        "font_size": 6,
        "alignment": 1,
    },
    layout={"position_y": 0.6},
)
```

`text_style` takes the same keys as `apply_captions` and falls back to the same font and size. Omitting `layout` centers the text. Change the text afterwards with `update_material(content=...)`; `update_caption_text` rejects it because it has no caption timeline.

### Effects and Filters

`apply_video_effect` and `apply_filter` produce standalone segments only: pass `start_ms`/`duration_ms`
to specify the project range, or omit both to cover the whole video. An effect therefore always has its own track, where the user can see and change it.

```python
from apply_materials import apply_video_effect

# Project range 0~5000ms; omitting both time parameters covers the whole video
result = apply_video_effect(
    draft, source=effect_uri, start_ms=0, duration_ms=5000,
)
```

Character effects go through the same entry point with exactly the same arguments — in the protocol they are ordinary video effects.

Captions, audio, plain text, text templates, effects, and filters are add-oriented, so repeated calls add again; transitions update the boundary they are given.

## Updating and Removing

```python
from manage_materials import (remove_material, unset_attribute, update_caption_text,
                              update_material, update_placement)

# Replace the material or adjust parameters; source is validated against the target segment type
result = update_material(draft, segment_id, source=new_uri)
result = update_material(draft, text_segment_id, flower=flower_uri)
# Pass the attribute key flower, not the material-type name text_effect; the wrong one fails outright

# Change timeline position, duration, on-screen layout, or layer
result = update_placement(draft, segment_id, start_ms=2000, duration_ms=8000)
result = update_placement(draft, segment_id, layout={"layer": 2})

# Change caption text; content and word-level timings are rewritten together
result = update_caption_text(draft, text_segment_id, "The new caption text")

# Remove a standalone segment; child segments cascade once the parent chain is broken
result = remove_material(draft, segment_id)

# Clear an attribute key, e.g. drop a text effect or a transition
result = unset_attribute(draft, text_segment_id, ["flower"])
```

`update_material` only changes attributes and leaves the timeline alone; timing and layout belong to `update_placement` — passing keys like `duration.ms` or `position_x` to it does not fail, but writes them somewhere nothing reads. Replacing the source of an AUDIO or VIDEO keeps the original duration as-is, so a shorter new material runs past its end; the function cannot know the material's length and can only raise a `SOURCE_RANGE_UNVERIFIED` warning to prompt a check — an image has no source length, so segments with `meta_type` of `photo` never raise it. VIDEO is not searchable, but replacing its source works as usual; what cannot have its source replaced are segment types without a source field at all (DRAFT, PATCH, and so on), where the function fails outright.

The cloud generates **style copies** (`PATCH` child segments) for captions over character ranges, and treats the copy as authoritative: change a style key on the TEXT while the copy still holds the old value, and the old value is synced back after saving. `update_material` already writes the style keys it actually changed into the copies, and `update_caption_text` folds the copies' character ranges into the new text (deleting emptied copies with a warning), so the caller need not think about it. The copies are `PATCH` child segments attached under the caption and are for reading only — never construct or edit them directly. One caption may have several copies (the user styled different characters differently on the web); changing the font unifies them to a single value.

When shortening a caption, `update_placement` checks that the word-level timings fall inside the new duration and fails outright when they do not — rewrite the text and timings with `update_caption_text` first.

`update_placement` applies to root-level segments only: effects, filters, and captions attached to another segment inherit the host's timing and cannot be placed independently. `start_ms` and `duration_ms` are project-time milliseconds, and whichever is omitted is preserved; `layout` is merged with the existing layout, so `{"layer": 2}` does not drop an existing `position_y`. Audio and visuals have separate layer spaces, so the same number does not conflict. When the target layer already holds content in that time range, the function fails outright instead of quietly moving the segment elsewhere — pick another layer or another time. Changing an AUDIO/VIDEO duration likewise raises `SOURCE_RANGE_UNVERIFIED`, and `photo` likewise does not.

`update_caption_text` is the only entry point for changing caption text. `content` and `caption_timeline`/`subtitle_timeline` are two representations of the same text, and `update_material(content=...)` would change only one end and leave the draft self-contradictory, so it fails outright. Without `words`, the whole sentence becomes one entry spanning the segment; with `words`, word-level timings are written as `{text, "start.ms", "end.ms"}`, offset from the segment start, in order, inside the segment, and the concatenated word texts must equal `text`.

`remove_material` **removes only the target segment itself**: attributes written on other segments are not cleaned up, timeline gaps are not closed, and freed layers are not reclaimed. After removal, read through the returned draft for leftovers such as an orphaned transition, then decide whether to clear them.

**A caption's `font` cannot be removed**: the cloud rejects a caption without a font and fills in one that cannot be rendered, turning the whole text into "text unavailable" on the web. The function refuses outright; use `update_material(font=...)` to switch to another font instead.

`unset_attribute` does not infer related keys. A transition occupies three keys — `transition`, `transition.duration.ms`, and `transition.overlap` — so clearing it fully means passing all three. Any left behind lose their primary key and stop taking effect, and the function raises an `ORPHAN_ATTRIBUTES` warning listing them. Attribute keys cannot be deleted through a merge patch, so this function rewrites the draft instead; correspondingly, a change that deletes keys can only be returned as a complete draft, never as a patch.

When combining operations, pass the previous step's `result["draft"]` into the next. Operation order, error handling, and saving the output belong to the caller.

## Final Review

Once every operation has run, read through the final draft's JSON before delivering: check each segment's type, parent_id, attributes, layout, and timeline against this round's requirements.

`check_result` only guarantees the structure is legal, not that the right thing was done — a caption that was never applied, an effect attached as a host attribute, or timing and layers that do not match the intent all pass validation. Fix anything that does not match this round's intent and review again; where something is genuinely outside the capability boundary, state explicitly which item was not achieved rather than letting it sit silently in the result.
