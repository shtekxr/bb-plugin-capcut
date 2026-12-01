# STDraft Protocol Reference

This document describes the basic structure, segment types, attachment rules, and attribute formats of CapCut Web STDraft v0.1.0, covering the types used by current caption and material post-editing. For atomic function calling examples see [application.md](application.md), for incremental edits see [Merge and Diff](merge_diff.md), and for validation rules see [Validation and Cleanup](validation.md).

`REPLACE_WITH_*` in the examples are resource placeholders and must be replaced with real references returned by a tool or taken from an existing draft. Single-segment examples need to be placed inside a complete draft that also contains the parent they reference; a complete example appears at the end.

## Contents

| Section | Content |
| --- | --- |
| [Draft Structure](#draft-structure) | Top-level object, protocol version, and segments |
| [Segment Structure](#segment-structure) | Segment fields, Layout, Timeline, and keyframes |
| [Segment Types](#segment-types) | Type names and their purpose |
| [Attachment Rules](#attachment-rules) | Parent-child relationships and effect scope |
| [Draft Constraints](#draft-constraints) | Time bases, layers, and conversion constraints |
| [Segment Type Attributes](#segment-type-attributes) | Attribute tables and JSON examples per type |
| [Resource References](#resource-references) | Media and material URI formats |
| [Complete Example](#complete-example) | A draft made of video, captions, music, and a filter |

---

## Draft Structure

STDraft is a JSON object. `segments` holds every editing element in a flat list, with parent-child relationships formed through `parent_id`; it is not a track list ordered by playback. Read it by indexing on `id` first, finding the DRAFT root, and then understanding the picture through parent-child relationships, timeline, and layer.

| Top-level field | Type | Meaning |
| --- | --- | --- |
| `version` | string | Protocol version; use `"0.1.0"` |
| `segments` | array<object> | Every segment, including the single DRAFT root |
| `config` | object, optional | Draft-level configuration; preserve the baseline's existing config and do not write business state such as task IDs or material bindings into it |

`DRAFT` is an element inside `segments` and is not the same thing as the outermost JSON object. The root node defines the canvas; the other segments describe media, text, or effects. Atomic functions receive the whole draft object, which cannot be replaced by a single segment, a Merge patch, or the result wrapper of an application script.

```json
{
  "version": "0.1.0",
  "segments": [
    {
      "id": "draft",
      "type": "DRAFT",
      "attributes": {
        "width": 720,
        "height": 1280,
        "ratio_type": "custom"
      }
    }
  ]
}
```

---

## Segment Structure

A Segment represents one editing element, and its type determines its attributes. parent_id points at a parent segment in the same segments array; layout and timeline are written directly on the current segment.

```json
{
  "id": "video-1",
  "type": "VIDEO",
  "parent_id": "draft",
  "attributes": {
    "source": "vid://REPLACE_WITH_VIDEO_VID",
    "meta_type": "video",
    "start.ms": 3000,
    "volume": 1.0
  },
  "layout": {
    "layer": 0
  },
  "timeline": {
    "start.ms": 0,
    "duration.ms": 5000
  }
}
```

| Field | Type | How to read it |
| --- | --- | --- |
| `id` | string | Required, unique within the draft; used to locate update targets and build parent-child relationships |
| `type` | string | Required; determines what attributes mean, e.g. VIDEO, AUDIO, SUBTITLE_TEMPLATE |
| `parent_id` | string | The parent segment's id; the root does not need one, and business segments must ultimately connect to the root |
| `attributes` | object | Segment-specific attributes; VIDEO/AUDIO must have a source |
| `layout` | object | Position, size, and layer; effective when attached directly to DRAFT |
| `timeline` | object | Appearance time and duration; effective when attached directly to DRAFT |
| `desc` | string, optional | Descriptive information; not a way to identify the source material |

`"start.ms"` and `"transition.duration.ms"` are complete flat key names. Read them as `segment["timeline"]["start.ms"]`; they cannot be rewritten as nested `{"start": {"ms": ...}}`.

### Layout: Spatial Placement

| Field | Default / type | Meaning |
| --- | --- | --- |
| `layer` | integer, specified explicitly | Starts at 0; a higher value sits higher in the picture |
| `position_x`, `position_y` | 0, number | Normalized coordinates centered at (0,0), x positive to the right and y positive upward; outside `[-1,1]` raises a warning |
| `scale_x`, `scale_y` | 1, number | Horizontal and vertical scale; outside `[0,1]` raises a warning |
| `rotation` | 0, number | Clockwise rotation angle |
| `alpha` | 1, number | Opacity, range `[0,1]` |

Canvas boundary coordinates are `[-1,1]`; `position_y=-0.7` sits near the bottom of the picture. The public Layout does not include anchor_x/anchor_y. The layout parameter of the atomic functions takes a plain dictionary, commonly with position_x/y, scale_x/y, and layer.

```json
{
  "layout": {
    "layer": 1,
    "position_x": 0,
    "position_y": -0.7,
    "scale_x": 1,
    "scale_y": 1,
    "rotation": 0,
    "alpha": 1
  }
}
```

### Timeline: Temporal Placement

| Field | Type | Rule |
| --- | --- | --- |
| `start.ms` | integer | Start point in the project, in milliseconds |
| `duration.ms` | integer | Playback duration; greater than 0 when creating a playable segment |
| `end.ms` | integer | May replace duration.ms; when both are present duration.ms wins and end.ms is ignored |

`duration.ms = end.ms - start.ms`. When generating, choose either start + duration or start + end; never write contradictory values. Change playback duration through timeline, not through the VIDEO/AUDIO attributes.duration.ms.

```json
{
  "timeline": {
    "start.ms": 1000,
    "duration.ms": 2000
  }
}
```

### Keyframes

A keyframe list has the form `[{"time.ms": 0, "value": 1.0}, ...]` under a field named `<attribute>.keyframes`, where time.ms is non-negative milliseconds and value is a number or a color string depending on the attribute. Do not invent keyframe fields for arbitrary attributes.

| Supported field | What time.ms is relative to |
| --- | --- |
| `.keyframes` for layout's alpha, rotation, scale_x/y, position_x/y | The start of the segment's lifetime in the finished video |
| `volume.keyframes` on VIDEO/AUDIO | The source material's start, which stays source time even after trimming |
| `effects_adjust_*.keyframes` on VIDEO_EFFECT | The lifetime start of the attachment target, a VIDEO or the DRAFT |
| `filter.keyframes` on COLOR_FILTER | The attachment target's lifetime start; do not mistakenly write intensity.keyframes |
| `.keyframes` for TEXT's `text_color`, `text_alpha`, `global_alpha`, `border_color`, `border_width`, `border_alpha`, `shadow_color`, `shadow_alpha`, `shadow_angle`, `shadow_distance`, `shadow_smoothing`, `background_color`, `background_alpha`, `bloom_color`, `bloom_alpha`, `bloom_strength`, `bloom_range`, `bloom_dir_x`, `bloom_dir_y` | The TEXT's lifetime start |

Like COLOR_FILTER's `filter`, the `bloom_*` fields exist only in keyframe form and have no base field of the same name.

For example, when the source material is trimmed to start at 3000ms, a volume fade-in at the start of the segment uses source time 3000→4000ms, while a picture fade-in on layout.alpha.keyframes uses 0→1000ms.

```json
{
  "layout": {
    "layer": 1,
    "alpha.keyframes": [
      {
        "time.ms": 0,
        "value": 0
      },
      {
        "time.ms": 1000,
        "value": 1
      }
    ]
  }
}
```

---

## Segment Types

| Type | Description |
| --- | --- |
| DRAFT | The draft root node, defining the canvas |
| VIDEO | Video or image |
| AUDIO | Music, sound effect, or speech |
| TEXT | Plain text and template-free captions |
| TEXT_TEMPLATE | A text template with text slots |
| SUBTITLE_TEMPLATE | A caption template supporting in-sentence word timings |
| VIDEO_EFFECT | Video effect |
| COLOR_FILTER | Filter |

These are the types this document covers in detail. Other types in an existing draft are preserved and validated by the full builder.

---

## Attachment Rules

| Parent type | Child type | Time and position |
| --- | --- | --- |
| DRAFT | VIDEO, AUDIO, TEXT, TEXT_TEMPLATE, SUBTITLE_TEMPLATE | Each supplies its own layout and timeline |
| DRAFT | VIDEO_EFFECT, COLOR_FILTER | Specify the global effect time and layer explicitly |
| VIDEO | VIDEO_EFFECT, COLOR_FILTER | Follows that video segment; do not set a child layout/timeline |

For example, a filter attached under a VIDEO applies to that video's full playback range; to cover a stretch of the project instead, attach the filter under DRAFT and state the range. Changing only the timeline of a VIDEO's child filter does not produce a time-limited effect.

An existing draft may also contain STICKER, animation, color grading, masks, and other types. The full builder keeps its ability to handle them; this page provides no entry point for creating or editing them, and does not require removing them. A segment with a missing parent chain or a cycle is a structural problem and should not be fixed by guessing at parent_id.

---

## Draft Constraints

### Time Bases

| Field location | Time base | Purpose |
| --- | --- | --- |
| `timeline.start.ms` on a root-level segment | Project start | When the segment appears in the finished video |
| `attributes.start.ms`, `end.ms` on VIDEO/AUDIO | Source material start | Which stretch of the source video or audio is read |
| `subtitle_timeline[].start.ms/end.ms` on SUBTITLE_TEMPLATE | The current caption segment's start | Where each word sits inside this caption |
| `caption_timeline[].start.ms/end.ms` on TEXT | The current caption segment's start | Word timings for plain captions; the whole-sentence time when there are none |

Source time and in-segment time are not interchangeable. For how captions are applied, see [the calling guide](application.md#apply-captions).

For example, at normal speed a VIDEO starts at 3000ms in the source material and appears at 0ms in the project; a sentence spanning 4000–6000ms of the source should show at 1000–3000ms in the project. That caption segment's timeline is `start.ms=1000, duration.ms=2000`, and in-sentence word timings start again from 0.

The `attributes.duration.ms` on VIDEO/AUDIO is a source-range length. The builder multiplies project playback duration by the constant speed or the effective speed of the curve, preserving the requested project placement. For example, 1200 ms at 1.25× consumes 1500 ms of source. A curve's derived source duration rounds down to whole milliseconds to keep rendering within the requested cut. Check the actual media length, then verify the saved duration and rendered cuts in CapCut Web.

### Layers and Overlap

Within one DRAFT, segments in the same domain and layer must not overlap in time. AUDIO uses a separate conflict domain, so music and the main video can both sit on layer 0; captions appearing over video need a different visual layer. Do not resolve a new caption's layer conflict by moving the original video.

### Structural and Conversion Constraints

- Support for text size fields differs by segment type and conversion endpoint; a caption template's glyphs come from the template, and the atomic functions control position and scale through layout. The atomic interfaces expose no absolute font pixel height switch.
- Change only this round's explicit targets. Existing animations, masks, stickers, and other content not listed on this page should be restored and validated by the full builder, not deleted because they are out of this document's scope.
- One DRAFT root, unique segment IDs, and a valid parent chain are basic structural requirements. When the input is abnormal, look at the validation result first; do not paper over the problem by rebuilding or clearing the draft.
- The builder's dump compresses default values and may reorder arrays by ID; a missing field or a changed array order cannot be read directly as an element disappearing or the edit order changing. Judge it together with the type's defaults, the parent chain, and the timeline.
- The conversion between a cloud draft and STDraft has capability boundaries; passing local structural validation does not prove the material is playable, the template slots are right, or the visual result has been verified. Saving and version conflicts belong to the caller.

---

## Segment Type Attributes

The tables below list the attributes fields used this cycle. Numeric fields may appear as numeric strings in existing drafts; newly generated content should prefer JSON numbers, and booleans use true/false. Application's time parameters still strictly require Python integers.

### DRAFT (draft root node)

| Field | Type | Purpose |
| --- | --- | --- |
| `width`, `height` | integer | Canvas width and height; preserve the original size when importing a draft |
| `ratio_type` | string | Closed enum: custom, original, 1:1, 16:9, 9:16, 4:3, 3:4, 2:1, 2.35:1, 1.85:1, 1.125:2.436; custom derives the ratio from width/height |

A value outside the enum is a hard validation error. When another ratio from the table is read, keep it as-is; do not rewrite the canvas to match a more familiar value.

```json
{
  "id": "draft",
  "type": "DRAFT",
  "attributes": {
    "width": 720,
    "height": 1280,
    "ratio_type": "custom"
  }
}
```

---

### VIDEO (video or image)

| Field | Type | Purpose / constraint |
| --- | --- | --- |
| `source` | string, required | Media reference |
| `meta_type` | string | video or photo; images also use the VIDEO type |
| `start.ms`, `end.ms`, `duration.ms` | integer | The source material range, understood separately from timeline |
| `width`, `height` | integer | Media dimensions, distinct from the DRAFT canvas size |
| `volume` | number | Volume `[0,4]`, where 0 is muted |
| `speed` | number | Constant speed factor; must be greater than 0, default 1 |
| `curve_speed` | string | A JSON string for speed curves; do not write an array directly — use builder.set_curve_speed |
| `crop` | array<number> | Four numbers `[x1,y1,x2,y2]` giving a normalized crop region |
| `transition` | string | Transition resource reference, written on the earlier of two adjacent videos |
| `transition.duration.ms` | number | Transition duration; cannot exceed the available duration of the adjacent segments |
| `transition.overlap` | boolean | Whether the transition overlaps |
| `background.color`, `background.image` | string | Background solid color (RGBA) and static image |
| `background.blur` | number | Gaussian blur of the live video frame |
| `background.effect` | string | Background effect resource reference |
| `blend_mode` | string | Blend mode |
| `blend_intensity` | number | Blend strength, range `[0,1]` |
| `matting` | boolean | Whether to apply smart cutout |

A transition is not a standalone Segment. The current application helper requires the two videos to be on the same layer, adjacent, and contiguous. photo must not set speed/curve_speed, and cannot receive the source-time mapping of automatic captions. Background, blend, and matting fields not part of this round's operation should be preserved as-is.

```json
{
  "id": "video-1",
  "type": "VIDEO",
  "parent_id": "draft",
  "attributes": {
    "source": "vid://REPLACE_WITH_VIDEO_VID",
    "meta_type": "video",
    "start.ms": 3000,
    "volume": 1.0
  },
  "layout": {
    "layer": 0
  },
  "timeline": {
    "start.ms": 0,
    "duration.ms": 5000
  }
}
```

---

### AUDIO (music, sound effect, or speech)

| Field | Type | Purpose / constraint |
| --- | --- | --- |
| `source` | string, required | Audio reference; searched music/sound effects are usually sid:// |
| `meta_type` | string | MUSIC, SOUND, TTS; the application helper uses the first two |
| `start.ms`, `end.ms`, `duration.ms` | integer | Source audio range |
| `volume` | number | Volume `[0,4]`, default 1 |
| `speed` | number | Positive number, default 1 |
| `fade_in.ms`, `fade_out.ms` | number | Fade-in and fade-out durations |
| `auto_loop` | boolean | Whether to loop; the helper never enables it automatically |

The original video's sound lives in VIDEO.volume and added music in AUDIO.volume; adjusting one does not adjust the other. A mix baked into a single-segment finished video cannot be treated as a separate AUDIO to replace.

```json
{
  "id": "music-1",
  "type": "AUDIO",
  "parent_id": "draft",
  "attributes": {
    "source": "sid://REPLACE_WITH_MUSIC_ID",
    "meta_type": "MUSIC",
    "start.ms": 0,
    "volume": 0.3
  },
  "layout": {
    "layer": 0
  },
  "timeline": {
    "start.ms": 0,
    "duration.ms": 5000
  }
}
```

---

### TEXT (text)

| Field | Type | Purpose / constraint |
| --- | --- | --- |
| `content` | string | The displayed text |
| `font`, `font_size` | string, number | Font resource and size; the default font resource is `7317175475195875841` from `vimo` |
| `text_color`, `font_color` | string | Text color; keep them consistent when both are present |
| `text_alpha`, `global_alpha` | number | Text and overall opacity |
| `alignment` | integer | 0 left, 1 center, 2 right, 3 top, 4 bottom |
| `letter_spacing`, `line_spacing`, `line_max_width` | number | Letter spacing, line spacing, and line width |
| `bold_width`, `italic_degree`, `underline` | number, number, boolean | Bold, italic, and underline |
| `border_color`, `border_width`, `border_alpha` | string, number, number | Stroke |
| `shadow_color`, `shadow_alpha`, `shadow_angle`, `shadow_smoothing`, `shadow_distance` | string / number | Shadow color and numeric parameters |
| `flower`, `bubble` | string | References to existing text-effect or bubble resources |
| `background_color`, `background_alpha` | string, number | Text background color and opacity, 1 opaque and 0 transparent |
| `background_width`, `background_height`, `background_style`, `background_radius_scale` | number | Background width, height, style, and corner-radius scale |
| `background_horizontal_offset`, `background_vertical_offset` | number | Horizontal and vertical background offset |
| `type_setting` | integer | Typesetting; 0 horizontal text, 1 vertical text |
| `modify_text` | string | Text modification marker |
| `caption_template`, `caption_timeline` | string, array<object> | Template and time entries for text captions; plain captions set no caption_template, and time entries are text, start.ms, end.ms |

TEXT.caption_timeline word timings are relative to the current caption segment's start. When reading an older draft, distinguish TEXT.content, TEXT_TEMPLATE.contents, and SUBTITLE_TEMPLATE.subtitle_timeline. Do not copy TEXT style fields directly onto a caption template, and do not use a text-effect resource as a text template when this cycle has no application entry point for it.

```json
{
  "id": "text-1",
  "type": "TEXT",
  "parent_id": "draft",
  "attributes": {
    "content": "Travel Diary",
    "font_size": 6,
    "text_color": "#FFFFFF",
    "alignment": 1
  },
  "layout": {
    "layer": 1,
    "position_y": 0.7
  },
  "timeline": {
    "start.ms": 0,
    "duration.ms": 3000
  }
}
```

---

### TEXT_TEMPLATE (text template)

| Field | Type | Purpose |
| --- | --- | --- |
| `source` | string | Text template resource |
| `contents` | array<string> | Text ordered by template slot; note the plural contents |

Local structural validation cannot confirm a resource's actual slot count. Text templates, caption templates, and text effects are different resource categories, and their sources are not interchangeable.

```json
{
  "id": "text-template-1",
  "type": "TEXT_TEMPLATE",
  "parent_id": "draft",
  "attributes": {
    "source": "vimo://REPLACE_WITH_TEXT_TEMPLATE_ID",
    "contents": [
      "Travel Diary",
      "Today's scenery, recorded"
    ]
  },
  "layout": {
    "layer": 1
  },
  "timeline": {
    "start.ms": 0,
    "duration.ms": 3000
  }
}
```

---

### SUBTITLE_TEMPLATE (caption template)

| Field | Type | Purpose / constraint |
| --- | --- | --- |
| `content` | string | The full text of this caption |
| `subtitle_timeline` | array<object> | Each entry is text, start.ms, end.ms, relative to this caption segment |
| `source` | string, optional | Caption template resource; the field being omittable does not mean Web conversion supports template-free rendering |
| `font_size` | number | A protocol field; currently not applied by Web template conversion and not offered by the caption atomic functions |
| `abs_font_pixel_height` | integer | Absolute pixel height; takes precedence over font_size when it is a positive integer and the draft config enables `enable_abs_font_pixel_height` |

A caption template's glyphs come from the template and are scaled and positioned through layout; this skill's atomic functions offer no entry point for creating a caption template, and existing segments are read and preserved as-is. Text captions use TEXT's content and caption_timeline; for an application example see [the calling guide](application.md#apply-captions).

```json
{
  "id": "subtitle-1",
  "type": "SUBTITLE_TEMPLATE",
  "parent_id": "draft",
  "attributes": {
    "content": "Hello world",
    "source": "vimo://REPLACE_WITH_SUBTITLE_TEMPLATE_ID",
    "subtitle_timeline": [
      {
        "text": "Hello",
        "start.ms": 0,
        "end.ms": 900
      },
      {
        "text": "world",
        "start.ms": 900,
        "end.ms": 2000
      }
    ]
  },
  "layout": {
    "layer": 1,
    "position_y": -0.7
  },
  "timeline": {
    "start.ms": 1000,
    "duration.ms": 2000
  }
}
```

---

### VIDEO_EFFECT (video effect)

| Field | Type | Description |
| --- | --- | --- |
| `source` | string | Video effect resource |
| `effects_adjust_intensity` | number | Overall strength, range `[0,1]` |
| `effects_adjust_speed`, `effects_adjust_filter`, `effects_adjust_texture`, `effects_adjust_noise`, `effects_adjust_sharpen`, `effects_adjust_soft`, `effects_adjust_luminance`, `effects_adjust_blur`, `effects_adjust_distortion` | number | The corresponding effect parameters, range `[0,1]` |
| `effects_adjust_alpha`, `effects_adjust_color`, `effects_adjust_size`, `effects_adjust_number`, `effects_adjust_range`, `effects_adjust_rotate`, `effects_adjust_distance`, `effects_adjust_background_animation`, `effects_adjust_horizontal_shift`, `effects_adjust_vertical_shift`, `effects_adjust_horizontal_chromatic`, `effects_adjust_vertical_chromatic` | number | Opacity, color, size, count, range, rotation, distance, ambience, horizontal and vertical shift, and horizontal and vertical chromatic aberration, range `[0,1]` |
| `effects_adjust_*.keyframes` | array<object> | Keyframes for the parameters above, with time.ms relative to the attachment target's lifetime start |

Can attach to a VIDEO or to DRAFT. The example below applies to all of video-1 and therefore sets no separate layout/timeline. Which adjustment parameters a resource supports is determined by the resource itself, and a legal structure does not prove the effect is visible.

```json
{
  "id": "effect-1",
  "type": "VIDEO_EFFECT",
  "parent_id": "video-1",
  "attributes": {
    "source": "vimo://REPLACE_WITH_EFFECT_ID",
    "effects_adjust_intensity": 0.5
  }
}
```

---

### COLOR_FILTER (filter)

| Field | Type | Description |
| --- | --- | --- |
| `source` | string | Filter resource |
| `intensity` | number | Filter strength, range `[0,1]` |
| `filter.keyframes` | array<object> | Strength keyframes, with time.ms relative to the attachment target's lifetime start |

Can attach to a VIDEO or to DRAFT. A filter's strength field is intensity and its keyframe field is filter.keyframes, whereas a video effect's strength field is effects_adjust_intensity. The example below applies to all of video-1.

```json
{
  "id": "filter-1",
  "type": "COLOR_FILTER",
  "parent_id": "video-1",
  "attributes": {
    "source": "vimo://REPLACE_WITH_FILTER_ID",
    "intensity": 0.3
  }
}
```

---

## Resource References

| Reference form | What it represents | How to use it |
| --- | --- | --- |
| `vid://<vid>` | VOD video or audio | Use the real VID the caller supplies |
| `tos://<uri>` | Object storage resource, common for image uploads | Use the real object reference the upload returned |
| `asset://<asset_id>` | An existing cloud material in the workspace | Preserve the existing reference; workspace access and resolution belong to the caller |
| `sid://<id>` | Music or sound effect resource | Use the real audio resource reference the caller supplies |
| `vimo://<id>` | Resource packages such as templates, effects, filters, and transitions | Use the caller's resource reference for the matching category |
| `http://`, `https://` | Media access address | Supported by the underlying protocol; resource access and storage belong to the caller |

This package no longer ships a static material library. Resources must come from an actual tool result, user input, or an existing draft; never fabricate an ID from a name, cover image, or description. Do not write local paths into source.

VOD VIDs, workspace material IDs, and draft segment IDs are different identifiers. `asset://` also carries no workspace_id; the workspace and resource bindings the automatic-caption interface needs must be obtained separately.

---

## Complete Example

The following is a structural example. Every `REPLACE_WITH_*` is a placeholder and cannot be used for an online save or taken as proof that a resource is valid. Replace them with real resource references you have obtained.

```json
{
  "version": "0.1.0",
  "segments": [
    {
      "id": "draft",
      "type": "DRAFT",
      "attributes": {"width": 720, "height": 1280, "ratio_type": "custom"}
    },
    {
      "id": "video-1",
      "type": "VIDEO",
      "parent_id": "draft",
      "attributes": {
        "source": "vid://REPLACE_WITH_VIDEO_VID",
        "meta_type": "video",
        "start.ms": 3000,
        "volume": 1.0
      },
      "layout": {"layer": 0},
      "timeline": {"start.ms": 0, "duration.ms": 5000}
    },
    {
      "id": "subtitle-1",
      "type": "SUBTITLE_TEMPLATE",
      "parent_id": "draft",
      "attributes": {
        "content": "Hello world",
        "source": "vimo://REPLACE_WITH_SUBTITLE_TEMPLATE_ID",
        "subtitle_timeline": [
          {"text": "Hello", "start.ms": 0, "end.ms": 900},
          {"text": "world", "start.ms": 900, "end.ms": 2000}
        ]
      },
      "layout": {"layer": 1, "position_y": -0.7},
      "timeline": {"start.ms": 1000, "duration.ms": 2000}
    },
    {
      "id": "music-1",
      "type": "AUDIO",
      "parent_id": "draft",
      "attributes": {
        "source": "sid://REPLACE_WITH_MUSIC_ID",
        "meta_type": "MUSIC",
        "start.ms": 0,
        "volume": 0.3
      },
      "layout": {"layer": 0},
      "timeline": {"start.ms": 0, "duration.ms": 5000}
    },
    {
      "id": "filter-1",
      "type": "COLOR_FILTER",
      "parent_id": "video-1",
      "attributes": {"source": "vimo://REPLACE_WITH_FILTER_ID", "intensity": 0.3}
    }
  ]
}
```

| Element | The editing intent it expresses |
| --- | --- |
| draft | A 720×1280 vertical canvas |
| video-1 | Plays source video 3000–8000ms at normal speed, appearing at project 0–5000ms |
| subtitle-1 | The caption appears at project 1000–3000ms; "world" starts at project 1900ms |
| music-1 | Background music plays for the first 5 seconds at volume 0.3; the separate audio domain lets it share layer 0 with the video |
| filter-1 | The filter applies to all of video-1; being attached under the VIDEO, it has no separate layout/timeline |

For example, "turn the music down" means changing music-1's volume; "move the captions up" means increasing subtitle-1's position_y; "make the filter weaker" means changing filter-1's intensity. None of these operations requires rebuilding the video segment.
