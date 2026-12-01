"""Built-in pure Python implementation of CapCut Web STDraft.

Shared by this skill's caption application, material application and draft editing.
Protocol, calling and validation notes live in this skill's reference directory.
"""

import copy
import json
import math


__all__ = ["STDraftModel"]

SUCCESS = 0
SEGMENT_NOT_FOUND = 2
INVALID_ARGUMENT = 3


class STDraftModel:
    """Draft construction, normalization, merging, trimming and basic validation."""

    def __init__(self, model_type=""):
        self._segments = {}
        self._version = "0.1.0"
        # Draft-level global config: a free key/value object the SDK passes through
        # without interpreting.
        self._config = {}

    def create_segment(self, id_str, type_str):
        try:
            if not isinstance(id_str, str) or not isinstance(type_str, str):
                return INVALID_ARGUMENT
            if type_str not in _VALID_TYPES:
                return INVALID_ARGUMENT
            self._segments[id_str] = {"id": id_str, "type": type_str}
            return SUCCESS
        except Exception:
            return INVALID_ARGUMENT

    def set_attribute(self, id_str, update_dict):
        segment = self._segments.get(id_str)
        if segment is None:
            return SEGMENT_NOT_FOUND
        if not isinstance(update_dict, dict):
            return INVALID_ARGUMENT
        try:
            candidate = copy.deepcopy(segment)
            attributes = candidate.get("attributes")
            if not isinstance(attributes, dict):
                attributes = {}
            attributes.update(copy.deepcopy(update_dict))
            candidate["attributes"] = attributes
            candidate = _canonicalize_segment(candidate)
            if (candidate["type"] in ("VIDEO", "AUDIO") and candidate.get("timeline")
                    and ("speed" in update_dict or "curve_speed" in update_dict)):
                _normalize_media_timing(candidate)
            self._segments[id_str] = candidate
            return SUCCESS
        except (TypeError, ValueError):
            return INVALID_ARGUMENT

    def attach(self, id_str, target_id_str):
        return self.attach_with_params(id_str, target_id_str, {}, {})

    def set_curve_speed(self, id_str, points):
        """Safely write an array of speed-curve points into attributes.curve_speed.

        curve_speed is a JSON string in the protocol, which an agent writing it by
        hand gets wrong easily, so this method validates the structure, serializes it
        and stores it, keeping out Python objects and malformed JSON. points must be
        an array shaped like [{"x": 0, "y": 1}, ...].
        """
        segment = self._segments.get(id_str)
        if segment is None:
            return SEGMENT_NOT_FOUND
        if not isinstance(points, list) or len(points) < 2:
            return INVALID_ARGUMENT
        normalized = []
        for point in points:
            if not isinstance(point, dict) or "x" not in point or "y" not in point:
                return INVALID_ARGUMENT
            try:
                x_value = _to_number(point["x"])
                y_value = _to_number(point["y"])
            except (TypeError, ValueError):
                return INVALID_ARGUMENT
            # The speed factor must be positive, or the rendered duration cannot be derived.
            if y_value <= 0:
                return INVALID_ARGUMENT
            normalized.append({"x": x_value, "y": y_value})
        return self.set_attribute(
            id_str, {"curve_speed": json.dumps(normalized, ensure_ascii=False)}
        )

    # Named switches in the draft-level config. The engine ships as a whole and is
    # unaware of feature trimming; a trimmed product's capability docs never tell the
    # agent to call the matching enable, so the switch stays at its default disabled
    # state (the key is simply absent), matching "trimmed means disabled".
    def _set_config_switch(self, config_key, enabled):
        """One way to store a named switch: enable writes True, disable removes the key."""
        if not isinstance(self._config, dict):
            self._config = {}
        if enabled:
            self._config[config_key] = True
        else:
            self._config.pop(config_key, None)
        return SUCCESS

    def _get_config_switch(self, config_key):
        """Read a named switch: on only when the key is explicitly True in config."""
        return isinstance(self._config, dict) and self._config.get(config_key) is True

    def set_config_sticker_size_uniform_enable(self):
        """Enable sticker size normalization (config.sticker_size_uniform=True)."""
        return self._set_config_switch("sticker_size_uniform", True)

    def set_config_sticker_size_uniform_disable(self):
        """Disable sticker size normalization (remove config.sticker_size_uniform)."""
        return self._set_config_switch("sticker_size_uniform", False)

    def is_config_sticker_size_uniform_enabled(self):
        """Whether sticker size normalization is on."""
        return self._get_config_switch("sticker_size_uniform")

    def set_config_abs_font_pixel_height_enable(self):
        """Enable absolute font pixel height (config.enable_abs_font_pixel_height=True)."""
        return self._set_config_switch("enable_abs_font_pixel_height", True)

    def set_config_abs_font_pixel_height_disable(self):
        """Disable absolute font pixel height (remove config.enable_abs_font_pixel_height)."""
        return self._set_config_switch("enable_abs_font_pixel_height", False)

    def is_config_abs_font_pixel_height_enabled(self):
        """Whether absolute font pixel height is on."""
        return self._get_config_switch("enable_abs_font_pixel_height")

    def attach_with_params(
        self, id_str, target_id_str, layout_param_dict, timeline_param_dict
    ):
        if id_str not in self._segments or target_id_str not in self._segments:
            return SEGMENT_NOT_FOUND
        if not isinstance(layout_param_dict, dict) or not isinstance(
            timeline_param_dict, dict
        ):
            return INVALID_ARGUMENT
        try:
            candidate = copy.deepcopy(self._segments[id_str])
            candidate["parent_id"] = target_id_str
            if layout_param_dict:
                candidate["layout"] = copy.deepcopy(layout_param_dict)
            if timeline_param_dict:
                candidate["timeline"] = copy.deepcopy(timeline_param_dict)
            candidate = _canonicalize_segment(candidate)
            if timeline_param_dict and candidate["type"] in ("VIDEO", "AUDIO"):
                _normalize_media_timing(candidate)
            self._segments[id_str] = candidate
            return SUCCESS
        except (TypeError, ValueError):
            return INVALID_ARGUMENT

    def detach(self, id_str, target_id_str):
        if id_str not in self._segments or target_id_str not in self._segments:
            return SEGMENT_NOT_FOUND
        candidate = copy.deepcopy(self._segments[id_str])
        candidate.pop("parent_id", None)
        self._segments[id_str] = candidate
        return SUCCESS

    def merge(self, source_draft):
        """Merge a source patch into the current model.

        The merge target is the current model itself, already normalized after
        construction or restore. This method applies the Add / Update / Delete patch
        on a copy, re-normalizes, and commits atomically only once every check passes;
        illegal input returns non-zero and leaves the model untouched.
        """
        try:
            source = _decode_json(source_draft)
            result, merged = _merge_drafts(self.dump(compact=False), source)
            if result != SUCCESS:
                return result
            self._commit(merged)
            return result
        except (TypeError, ValueError, json.JSONDecodeError):
            return INVALID_ARGUMENT

    def trim(self):
        index = self._segments
        self._segments = {
            segment_id: segment
            for segment_id, segment in index.items()
            if _attachment_status(segment_id, index)[0]
        }
        return SUCCESS

    def resolve_overlaps(self):
        """Explicitly resolve same-track overlaps: overlapping segments are sorted
        stably by start and cascaded backwards.

        merge/restore never reposition by default, which keeps merge and diff strictly
        inverse; call this explicitly when the timeline really needs tidying. Conflicts
        that cannot be resolved automatically (non-AUDIO same-layer overlap, negative
        layer) return a non-zero code and leave the model untouched.
        """
        result, resolved = _resolve_overlaps_draft(self.dump(compact=False))
        if result != SUCCESS:
            return result
        self._commit(resolved)
        return SUCCESS

    @staticmethod
    def diff(base_draft, modified_draft):
        """Compute the minimal merge patch turning base into modified (merge's inverse).

        The returned patch satisfies merge(base, patch) = modified at the content
        level, so the other end can restore(base) then merge(patch) to reproduce
        modified. base and modified each make a normalization round trip before the
        comparison, and the input objects are never modified in place; either draft
        being illegal returns None.

        The patch keeps merge's sparse semantics, emitting Add / Delete / Update per
        node through the mirrored decision table; identical nodes emit nothing.
        attributes/timeline use incremental key overwrite while layout/desc/parent_id
        use wholesale overwrite, staying strictly symmetric with merge's field policy.
        """
        return _diff_drafts(base_draft, modified_draft)

    def clear(self):
        self._segments = {}
        self._config = {}
        return SUCCESS

    def restore(self, snapshot_str):
        try:
            snapshot = _decode_json(snapshot_str)
            result, normalized = _normalize_draft(snapshot)
            if result != SUCCESS:
                return result
            self._commit(normalized)
            return SUCCESS
        except (TypeError, ValueError, json.JSONDecodeError):
            return INVALID_ARGUMENT

    def dump(self, compact=True):
        """Export the draft dictionary.

        With compact=True (the default), redundant fields matching their defaults
        (alpha=1.0, speed=1.0) and empty attributes/layout/timeline are removed for a
        leaner draft. Internal round trips (merge/diff/check/normalize) must pass
        compact=False explicitly to get the full canonical form; otherwise trimming
        defaults breaks the inverse relationship between merge and diff.
        """
        segments = [
            copy.deepcopy(self._segments[key]) for key in sorted(self._segments)
        ]
        if compact:
            segments = [_compact_segment(item) for item in segments]
        draft = {"version": self._version, "segments": segments}
        # Emit config only when non-empty, so a draft that never set one gains no empty object.
        if isinstance(self._config, dict) and self._config:
            draft["config"] = copy.deepcopy(self._config)
        return draft

    def compact_defaults(self):
        """Remove, in place, redundant fields of the current model that match their defaults."""
        self._segments = {
            segment_id: _compact_segment(copy.deepcopy(segment))
            for segment_id, segment in self._segments.items()
        }
        return SUCCESS

    def check(self):
        return _check_draft(self.dump(compact=False))

    def _commit(self, draft):
        segments = {}
        source = draft["segments"] if isinstance(draft, dict) else draft
        for value in source:
            if not isinstance(value, dict):
                continue
            if not isinstance(value.get("id"), str) or not isinstance(
                value.get("type"), str
            ):
                continue
            segment = _canonicalize_segment(value)
            segments[segment["id"]] = segment
        self._segments = segments
        if isinstance(draft, dict):
            self._version = draft.get("version", "0.1.0")
            # config is an optional top-level field; ignore a non-object for backward compatibility.
            raw_config = draft.get("config")
            self._config = copy.deepcopy(raw_config) if isinstance(raw_config, dict) else {}


# Everything below is internal. The public class sits at the top of the file so the
# script reads and calls cleanly as a skill.

_VALID_TYPES = {
    "DRAFT", "VIDEO", "AUDIO", "TEXT", "PATCH", "TEXT_TEMPLATE",
    "SUBTITLE_TEMPLATE", "STICKER", "VIDEO_EFFECT", "AUDIO_EFFECT",
    "COLOR_FILTER", "ADJUST", "HSL", "COLOR_CURVES", "CHROMA",
    "VIDEO_ANIMATION", "STICKER_ANIMATION", "TEXT_ANIMATION",
    "VIDEO_MASK", "CUSTOM_MATTING", "AI_MATTING",
    "MATTING_STROKE",
}

_ALLOWED_ATTACHMENTS = {
    ("DRAFT", item)
    for item in (
        "VIDEO", "AUDIO", "TEXT", "TEXT_TEMPLATE", "SUBTITLE_TEMPLATE",
        "STICKER", "VIDEO_EFFECT", "COLOR_FILTER", "ADJUST", "HSL",
        "COLOR_CURVES",
    )
}
_ALLOWED_ATTACHMENTS.update({
    ("VIDEO", item)
    for item in (
        "VIDEO_EFFECT", "COLOR_FILTER", "VIDEO_ANIMATION", "VIDEO_MASK",
        "CHROMA", "ADJUST", "HSL", "COLOR_CURVES",
        "CUSTOM_MATTING", "AI_MATTING", "MATTING_STROKE",
    )
})
_ALLOWED_ATTACHMENTS.update({
    ("AUDIO", "AUDIO_EFFECT"),
    ("TEXT", "TEXT_ANIMATION"),
    ("TEXT", "PATCH"),
    ("TEXT_TEMPLATE", "TEXT_ANIMATION"),
    ("SUBTITLE_TEMPLATE", "TEXT_ANIMATION"),
    ("STICKER", "STICKER_ANIMATION"),
})

_LAYOUT_NUMBER_FIELDS = {
    "alpha", "rotation", "scale_x", "scale_y", "position_x", "position_y",
}
_TIMELINE_FIELDS = {"start.ms", "end.ms", "duration.ms"}

# The effects_adjust_* normalized field names shared by VIDEO_EFFECT and MATTING_STROKE.
_EFFECTS_ADJUST_FIELDS = {
    "effects_adjust_" + name
    for name in (
        "speed", "filter", "texture", "noise", "sharpen", "soft", "luminance",
        "blur", "distortion", "range", "horizontal_chromatic",
        "vertical_chromatic", "horizontal_shift", "vertical_shift", "number",
        "size", "alpha", "intensity", "rotate", "color",
        "background_animation", "distance",
    )
}

# Value constraints on each type's attributes. level defaults to error (hard); warn is soft.
# Constraint keys: enum=allowed set, range=closed interval, gt=greater than, ge=at least.
_ATTRIBUTE_SCHEMAS = {
    "DRAFT": {
        "ratio_type": {"enum": {
            "original", "custom", "16:9", "9:16", "4:3", "3:4", "1:1",
            "2:1", "2.35:1", "1.85:1", "1.125:2.436",
        }},
    },
    "VIDEO": {
        "meta_type": {"enum": {"video", "photo"}},
        "volume": {"range": (0.0, 4.0)},
        "speed": {"gt": 0.0},
        "blend_intensity": {"range": (0.0, 1.0)},
    },
    "AUDIO": {
        # The protocol says "such as MUSIC/SOUND/TTS" — not a strict enum, so out-of-set only warns.
        "meta_type": {"enum": {"MUSIC", "SOUND", "TTS"}, "level": "warn"},
        "volume": {"range": (0.0, 4.0)},
        "speed": {"gt": 0.0},
    },
    "CHROMA": {
        "intensity": {"range": (0.0, 1.0)},
        "shadow": {"range": (0.0, 1.0)},
        "edge_smooth": {"range": (0.0, 1.0)},
        "spill": {"range": (0.0, 1.0)},
    },
    "VIDEO_MASK": {
        field: {"range": (0.0, 1.0)}
        for field in ("width", "height", "center_x", "center_y", "feather",
                      "round_corner")
    },
    "COLOR_FILTER": {"intensity": {"range": (0.0, 1.0)}},
    "VIDEO_EFFECT": {
        field: {"range": (0.0, 1.0)} for field in _EFFECTS_ADJUST_FIELDS
    },
    "MATTING_STROKE": {
        # MATTING_STROKE's effects_adjust is not strictly declared in the protocol, so out-of-range only warns.
        field: {"range": (0.0, 1.0), "level": "warn"}
        for field in _EFFECTS_ADJUST_FIELDS
    },
    "HSL": {
        field: {"range": (-100.0, 100.0), "level": "warn"}
        for field in ("hue", "saturation", "lightness")
    },
    "VIDEO_ANIMATION": {"anim_type": {"enum": {"IN", "OUT", "GROUP"}}},
    "STICKER_ANIMATION": {"anim_type": {"enum": {"IN", "OUT", "LOOP"}}},
    "TEXT_ANIMATION": {
        "anim_type": {"enum": {"IN", "OUT", "LOOP", "CAPTION"}}
    },
    "CUSTOM_MATTING": {
        "brush_type": {"enum": {"fast", "general", "eraser", "fasteraser"}}
    },
}

# ADJUST field ranges appear only in the protocol description, so they all warn,
# sparing creative color work.
_ATTRIBUTE_SCHEMAS["ADJUST"] = {}
for _field in ("temperature", "tone", "saturation", "natural_saturation",
               "brightness", "contrast", "highlight", "shadow", "white",
               "black", "light_sensation", "vignetting"):
    _ATTRIBUTE_SCHEMAS["ADJUST"][_field] = {
        "range": (-1.0, 1.0), "level": "warn"
    }
for _field in ("sharpen", "clear", "particle", "fade", "smart_color",
               "color_correct"):
    _ATTRIBUTE_SCHEMAS["ADJUST"][_field] = {
        "range": (0.0, 1.0), "level": "warn"
    }

# layout field constraints: alpha is hard, scale/position are soft (creative overshoot allowed).
_LAYOUT_SCHEMA = {
    "alpha": {"range": (0.0, 1.0)},
    "scale_x": {"range": (0.0, 1.0), "level": "warn"},
    "scale_y": {"range": (0.0, 1.0), "level": "warn"},
    "position_x": {"range": (-1.0, 1.0), "level": "warn"},
    "position_y": {"range": (-1.0, 1.0), "level": "warn"},
}

# The base attributes fields each type allows; `<base>.keyframes` / `<base>.points`
# are admitted automatically by their base. Undeclared fields only warn, never fail hard.
_KNOWN_ATTRIBUTES = {
    "DRAFT": {"width", "height", "ratio_type"},
    "VIDEO": {
        "width", "height", "source", "start.ms", "end.ms", "meta_type",
        "duration.ms", "crop", "volume", "speed", "curve_speed",
        "background.color", "background.blur", "background.image",
        "background.effect", "transition", "transition.duration.ms",
        "transition.overlap", "blend_mode", "blend_intensity", "matting",
    },
    "AUDIO": {
        "source", "meta_type", "start.ms", "end.ms", "duration.ms",
        "fade_in.ms", "fade_out.ms", "volume", "speed", "auto_loop",
    },
    "TEXT": {
        "content", "font", "font_size", "text_color", "font_color",
        "text_alpha", "bold_width", "italic_degree", "underline",
        "shadow_color", "shadow_alpha", "shadow_angle", "shadow_smoothing",
        "shadow_distance", "border_color", "border_width", "border_alpha",
        "global_alpha", "alignment", "letter_spacing", "line_spacing",
        "type_setting", "line_max_width", "modify_text", "flower", "bubble",
        "background_color", "background_alpha", "background_height",
        "background_width", "background_style", "background_radius_scale",
        "background_vertical_offset", "background_horizontal_offset",
        "caption_template", "caption_timeline", "bloom_color", "bloom_alpha",
        "bloom_strength", "bloom_range", "bloom_dir_x", "bloom_dir_y",
    },
    "TEXT_TEMPLATE": {"source", "contents"},
    "STICKER": {"source"},
    "VIDEO_EFFECT": {"source"} | _EFFECTS_ADJUST_FIELDS,
    "AUDIO_EFFECT": {"source"},
    "COLOR_FILTER": {"source", "intensity", "filter"},
    "ADJUST": set(_ATTRIBUTE_SCHEMAS["ADJUST"]) | {"smart_color_mode"},
    "HSL": {"hue", "saturation", "lightness", "color"},
    "COLOR_CURVES": {"luma", "red", "green", "blue"},
    "VIDEO_ANIMATION": {"anim_type", "source", "duration.ms", "group_start.ms"},
    "STICKER_ANIMATION": {"anim_type", "source", "duration.ms"},
    "TEXT_ANIMATION": {"anim_type", "source", "duration.ms"},
    "VIDEO_MASK": {
        "source", "width", "height", "center_x", "center_y", "rotation",
        "feather", "round_corner", "aspect_ratio", "invert",
    },
    "CHROMA": {"color", "intensity", "shadow", "edge_smooth", "spill"},
    "CUSTOM_MATTING": {
        "source", "brush", "brush_size", "brush_type", "time.ms",
        "expansion", "feather", "reverse",
    },
    "AI_MATTING": {"expansion", "feather", "reverse"},
    "MATTING_STROKE": {"color", "source"} | _EFFECTS_ADJUST_FIELDS,
    "SUBTITLE_TEMPLATE": {
        "source", "content", "font_size", "abs_font_pixel_height",
        "subtitle_timeline",
    },
    "PATCH": {
        "letter_start", "letter_end", "font", "font_size", "font_color",
        "bold", "italic", "underline", "shadow_color", "shadow_alpha",
        "shadow_angle", "shadow_smoothing", "shadow_distance", "border_color",
        "border_width",
    },
}


# ---------------------------------------------------------------------------
# Field type registry (aligned with the C++ SchemaRegistry)
#
# A schema rule's hard failures come from three checks, which must agree across languages:
#   1. type: whether the value's JSON type matches (matting must be a bool).
#   2. semantic: source must be a URI (not a local absolute path), and keyframe
#      arrays must be well formed.
#   3. required: VIDEO/AUDIO must have a source.
# Enum/range constraints are Python's extra, finer checks and do not conflict with
# the reference implementation's verdict (the valid boolean).
# ---------------------------------------------------------------------------

# Field type categories: plain string constants, no extra class for a simple enum.
_T_STR, _T_INT, _T_NUM, _T_BOOL, _T_ARR, _T_STR_INT, _T_STR_NUM = (
    "str", "int", "num", "bool", "arr", "str_int", "str_num",
)
# Field semantic categories.
_SEM_URI, _SEM_KF = "uri", "keyframe"


def _num_types(*names):
    """Build string_or_number numeric field type entries in bulk."""
    return {name: (_T_STR_NUM, None) for name in names}


def _kf_types(*bases):
    """Append a <base>.keyframes -> keyframe array type entry for each base."""
    return {base + ".keyframes": (_T_ARR, _SEM_KF) for base in bases}


# Every ADJUST numeric field (reused by the type table and the keyframe table).
_ADJUST_NUM_FIELDS = (
    "temperature", "tone", "saturation", "natural_saturation", "brightness",
    "contrast", "highlight", "shadow", "white", "black", "light_sensation",
    "sharpen", "clear", "particle", "fade", "vignetting", "smart_color",
    "color_correct",
)

# The TEXT fields that can carry keyframes.
_TEXT_KF_FIELDS = (
    "text_color", "text_alpha", "global_alpha", "border_width", "border_color",
    "border_alpha", "background_color", "background_alpha", "shadow_color",
    "shadow_alpha", "shadow_smoothing", "shadow_angle", "shadow_distance",
    "bloom_color", "bloom_alpha", "bloom_strength", "bloom_range",
    "bloom_dir_x", "bloom_dir_y",
)

_ANIMATION_TYPES = {
    "anim_type": (_T_STR, None),
    "source": (_T_STR, _SEM_URI),
    "duration.ms": (_T_STR_NUM, None),
    "group_start.ms": (_T_STR_NUM, None),
}

# Attribute field type table per Segment type: {type: {field: (type_cat, semantic)}}.
# Unregistered fields skip type checking; they only raise the unknown-field warning
# from _KNOWN_ATTRIBUTES.
_FIELD_TYPES = {
    "DRAFT": {
        "width": (_T_STR_INT, None), "height": (_T_STR_INT, None),
        "ratio_type": (_T_STR, None),
    },
    "VIDEO": {
        "width": (_T_STR_INT, None), "height": (_T_STR_INT, None),
        "source": (_T_STR, _SEM_URI),
        "start.ms": (_T_STR_INT, None), "end.ms": (_T_STR_INT, None),
        "meta_type": (_T_STR, None), "duration.ms": (_T_STR_INT, None),
        "crop": (_T_ARR, None),
        "curve_speed": (_T_STR, None),
        "background.color": (_T_STR, None), "background.image": (_T_STR, None),
        "background.effect": (_T_STR, None), "transition": (_T_STR, None),
        "transition.overlap": (_T_BOOL, None), "blend_mode": (_T_STR, None),
        "matting": (_T_BOOL, None),
        **_num_types("volume", "speed", "background.blur",
                     "transition.duration.ms", "blend_intensity"),
        **_kf_types("volume"),
    },
    "AUDIO": {
        "source": (_T_STR, _SEM_URI), "meta_type": (_T_STR, None),
        "start.ms": (_T_STR_INT, None), "end.ms": (_T_STR_INT, None),
        "duration.ms": (_T_STR_INT, None), "auto_loop": (_T_BOOL, None),
        **_num_types("fade_in.ms", "fade_out.ms", "volume", "speed"),
        **_kf_types("volume"),
    },
    "TEXT": {
        "content": (_T_STR, None), "font": (_T_STR, None),
        "text_color": (_T_STR, None), "font_color": (_T_STR, None),
        "underline": (_T_BOOL, None), "caption_template": (_T_STR, None),
        "caption_timeline": (_T_ARR, None), "shadow_color": (_T_STR, None),
        "border_color": (_T_STR, None), "modify_text": (_T_STR, None),
        "flower": (_T_STR, None), "bubble": (_T_STR, None),
        "background_color": (_T_STR, None),
        "alignment": (_T_STR_INT, None), "type_setting": (_T_STR_INT, None),
        **_num_types(
            "font_size", "text_alpha", "bold_width", "italic_degree",
            "shadow_alpha", "shadow_angle", "shadow_smoothing",
            "shadow_distance", "border_width", "border_alpha", "global_alpha",
            "letter_spacing", "line_spacing", "line_max_width",
            "background_alpha", "background_height", "background_width",
            "background_style", "background_radius_scale",
            "background_vertical_offset", "background_horizontal_offset",
        ),
        **_kf_types(*_TEXT_KF_FIELDS),
    },
    "TEXT_TEMPLATE": {
        "source": (_T_STR, _SEM_URI), "contents": (_T_ARR, None),
    },
    "SUBTITLE_TEMPLATE": {
        "source": (_T_STR, _SEM_URI), "content": (_T_STR, None),
        "font_size": (_T_NUM, None),
        "abs_font_pixel_height": (_T_INT, None),
        "subtitle_timeline": (_T_ARR, None),
    },
    "STICKER": {"source": (_T_STR, _SEM_URI)},
    "VIDEO_EFFECT": {
        "source": (_T_STR, _SEM_URI),
        **_num_types(*_EFFECTS_ADJUST_FIELDS),
        **_kf_types(*_EFFECTS_ADJUST_FIELDS),
    },
    "AUDIO_EFFECT": {"source": (_T_STR, _SEM_URI)},
    "COLOR_FILTER": {
        "source": (_T_STR, _SEM_URI),
        **_num_types("intensity"),
        **_kf_types("filter"),
    },
    "ADJUST": {
        "smart_color_mode": (_T_STR, None),
        **_num_types(*_ADJUST_NUM_FIELDS),
        **_kf_types(*_ADJUST_NUM_FIELDS),
    },
    "HSL": {
        "color": (_T_STR, None),
        **_num_types("hue", "saturation", "lightness"),
        **_kf_types("hue", "saturation", "lightness"),
    },
    "COLOR_CURVES": {
        "luma.points": (_T_ARR, None), "red.points": (_T_ARR, None),
        "green.points": (_T_ARR, None), "blue.points": (_T_ARR, None),
    },
    "CHROMA": {
        "color": (_T_STR, None),
        **_num_types("intensity", "shadow", "edge_smooth", "spill"),
        **_kf_types("intensity", "shadow", "edge_smooth", "spill"),
    },
    "VIDEO_ANIMATION": dict(_ANIMATION_TYPES),
    "STICKER_ANIMATION": dict(_ANIMATION_TYPES),
    "TEXT_ANIMATION": dict(_ANIMATION_TYPES),
    "VIDEO_MASK": {
        "source": (_T_STR, _SEM_URI), "invert": (_T_BOOL, None),
        **_num_types("width", "height", "center_x", "center_y", "rotation",
                     "feather", "round_corner", "aspect_ratio"),
        **_kf_types("width", "height", "center_x", "center_y", "rotation",
                    "feather", "round_corner"),
    },
    "CUSTOM_MATTING": {
        "brush.points": (_T_ARR, None), "reverse": (_T_BOOL, None),
        "source": (_T_STR, _SEM_URI),
        **_num_types("brush_size", "time.ms", "expansion", "feather"),
    },
    "AI_MATTING": {
        "reverse": (_T_BOOL, None),
        **_num_types("expansion", "feather"),
    },
    "MATTING_STROKE": {
        "color": (_T_STR, None), "source": (_T_STR, _SEM_URI),
        **_num_types(*_EFFECTS_ADJUST_FIELDS),
    },
    "PATCH": {
        "letter_start": (_T_INT, None), "letter_end": (_T_INT, None),
        "font": (_T_STR, None), "font_color": (_T_STR, None),
        "bold": (_T_BOOL, None), "italic": (_T_BOOL, None),
        "underline": (_T_BOOL, None), "shadow_color": (_T_STR, None),
        "border_color": (_T_STR, None),
        **_num_types("font_size", "shadow_alpha", "shadow_angle",
                     "shadow_smoothing", "shadow_distance", "border_width"),
    },
    "GAMEPLAY": {
        "source": (_T_STR, _SEM_URI), "apply_group_id": (_T_STR, None),
        "algorithm_type": (_T_STR, None), "algorithm_req_key": (_T_STR, None),
        "gameplay_name": (_T_STR, None), "gameplay_aigc_type": (_T_STR, None),
        "prompt": (_T_STR, None), "ref_materials": (_T_ARR, None),
        **_num_types("strength"),
    },
}

# layout / timeline field type table (common to every Segment).
_LAYOUT_TYPES = {
    "layer": (_T_STR_INT, None),
    **_num_types("alpha", "rotation", "scale_x", "scale_y",
                 "position_x", "position_y"),
    **_kf_types("alpha", "rotation", "scale_x", "scale_y",
                "position_x", "position_y"),
}
_TIMELINE_TYPES = {
    "start.ms": (_T_STR_INT, None), "end.ms": (_T_STR_INT, None),
    "duration.ms": (_T_STR_INT, None),
}

# Required attribute table: a missing entry is a hard schema failure.
_REQUIRED_ATTRS = {"VIDEO": {"source"}, "AUDIO": {"source"}}


def _decode_json(value):
    if isinstance(value, str):
        return json.loads(value)
    return copy.deepcopy(value)


def _is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def _to_int(value):
    if _is_int(value):
        return value
    if isinstance(value, str):
        stripped = value.strip()
        if stripped and (
            stripped.isdigit()
            or (stripped[0] in "+-" and stripped[1:].isdigit())
        ):
            return int(stripped)
    raise ValueError("not an integer")


def _to_number(value):
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return float(value)
    if isinstance(value, str):
        result = float(value)
        if math.isfinite(result):
            return result
    raise ValueError("not a number")


def _canonicalize_keyframes(value):
    if not isinstance(value, list):
        raise ValueError("keyframes must be an array")
    result = []
    for item in value:
        if not isinstance(item, dict):
            raise ValueError("keyframe must be an object")
        time_value = item.get("time.ms", item.get("time", 0))
        output = {"time.ms": _to_int(time_value)}
        value_item = item.get("value", "")
        if isinstance(value_item, (int, float)) and not isinstance(
            value_item, bool
        ):
            output["value"] = float(value_item)
        elif isinstance(value_item, str):
            output["value"] = value_item
        else:
            output["value"] = ""
        result.append(output)
    return result


def _canonicalize_segment(value):
    if not isinstance(value, dict):
        raise ValueError("segment must be an object")
    if not isinstance(value.get("id"), str) or not isinstance(
        value.get("type"), str
    ):
        raise ValueError("segment id and type must be strings")
    segment = copy.deepcopy(value)
    for field in ("parent_id", "desc"):
        if field in segment and not isinstance(segment[field], str):
            raise ValueError(field + " must be a string")
    if "layout" in segment:
        if not isinstance(segment["layout"], dict):
            raise ValueError("layout must be an object")
        layout = {}
        for key in _LAYOUT_NUMBER_FIELDS:
            if key in segment["layout"]:
                try:
                    layout[key] = _to_number(segment["layout"][key])
                except (TypeError, ValueError):
                    pass
            keyframes = key + ".keyframes"
            if keyframes in segment["layout"]:
                layout[keyframes] = _canonicalize_keyframes(
                    segment["layout"][keyframes]
                )
        if "layer" in segment["layout"]:
            try:
                layout["layer"] = _to_int(segment["layout"]["layer"])
            except (TypeError, ValueError):
                pass
        segment["layout"] = layout
    if "timeline" in segment:
        if not isinstance(segment["timeline"], dict):
            raise ValueError("timeline must be an object")
        timeline = {}
        for key in _TIMELINE_FIELDS:
            if key in segment["timeline"]:
                try:
                    timeline[key] = _to_int(segment["timeline"][key])
                except (TypeError, ValueError):
                    pass
        segment["timeline"] = timeline
    attributes = segment.get("attributes")
    if attributes is not None:
        if not isinstance(attributes, dict):
            raise ValueError("attributes must be an object")
        for key in list(attributes):
            if key.endswith(".keyframes"):
                attributes[key] = _canonicalize_keyframes(attributes[key])
        if "source" in attributes and not isinstance(attributes["source"], str):
            raise ValueError("source must be a string")
        if segment["type"] == "TEXT":
            if "text_color" in attributes:
                attributes["font_color"] = attributes["text_color"]
            elif "font_color" in attributes:
                attributes["text_color"] = attributes["font_color"]
    return segment


def _segments_of(draft):
    if isinstance(draft, list):
        return draft
    if isinstance(draft, dict) and isinstance(draft.get("segments"), list):
        return draft["segments"]
    return None


def _find_draft_id(draft):
    segments = _segments_of(draft)
    if segments is None:
        return ""
    for segment in segments:
        if (
            isinstance(segment, dict)
            and isinstance(segment.get("id"), str)
            and segment.get("type") == "DRAFT"
        ):
            return segment["id"]
    return ""


def _upgrade_draft(draft):
    candidate = copy.deepcopy(draft)
    if not isinstance(candidate, dict):
        return SUCCESS, candidate
    version = candidate.get("version", "0.0.1")
    if not isinstance(version, str):
        return INVALID_ARGUMENT, None
    if version == "0.1.0":
        return SUCCESS, candidate
    if version != "0.0.1":
        return INVALID_ARGUMENT, None
    segments = candidate.get("segments")
    if isinstance(segments, list):
        params = {}
        for parent in segments:
            if not isinstance(parent, dict) or not isinstance(
                parent.get("id"), str
            ):
                continue
            for child in parent.get("children", []):
                if not isinstance(child, dict) or not isinstance(
                    child.get("id"), str
                ):
                    continue
                params[child["id"]] = (
                    parent["id"],
                    copy.deepcopy(child.get("layout_param")),
                    copy.deepcopy(child.get("timeline_param")),
                )
        for segment in segments:
            if not isinstance(segment, dict):
                continue
            item = params.get(segment.get("id"))
            if item:
                segment["parent_id"] = item[0]
                if item[1] is not None:
                    segment["layout"] = item[1]
                if item[2] is not None:
                    segment["timeline"] = item[2]
            segment.pop("children", None)
            attrs = segment.get("attributes")
            if segment.get("type") == "TEXT" and isinstance(attrs, dict):
                if "text_color" not in attrs and "font_color" in attrs:
                    attrs["text_color"] = attrs["font_color"]
                if "text_color" in attrs:
                    attrs["font_color"] = attrs["text_color"]
    candidate["version"] = "0.1.0"
    return SUCCESS, candidate


def _resolve_range(value):
    start = 0
    duration = None
    if isinstance(value, dict):
        try:
            if "start.ms" in value:
                start = _to_int(value["start.ms"])
            if "duration.ms" in value:
                duration = _to_int(value["duration.ms"])
            elif "end.ms" in value:
                end = _to_int(value["end.ms"])
                if end >= start:
                    duration = end - start
        except (TypeError, ValueError):
            pass
    if duration is not None and duration < 0:
        duration = None
    return start, duration


def _average_curve_speed(value):
    try:
        points = json.loads(value)
        if not isinstance(points, list):
            return None
        if len(points) < 2:
            return 1.0
        parsed = [(_to_number(item["x"]), _to_number(item["y"])) for item in points]
        if any(not math.isfinite(x) or not math.isfinite(y) or y <= 0 for x, y in parsed):
            return None
        transformed = [(0.0, parsed[0][1])]
        total = 0.0
        for index in range(len(parsed) - 1):
            delta = parsed[index + 1][0] - parsed[index][0]
            if delta < 0:
                return None
            average = (parsed[index + 1][1] + parsed[index][1]) * 0.5
            total += delta / average
            transformed.append((total, parsed[index + 1][1]))
        if total <= 0:
            return None
        result = 0.0
        for index in range(len(transformed) - 1):
            left = transformed[index]
            right = transformed[index + 1]
            result += (left[1] + right[1]) * 0.5 * (
                right[0] - left[0]
            ) / total
        return result if math.isfinite(result) and result > 0 else None
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        return None


def _set_range(value, start, duration):
    value["start.ms"] = start
    value["duration.ms"] = duration
    value.pop("end.ms", None)


def _normalize_media_timing(segment):
    """Derive a media clip's source range from its project range and speed."""
    attrs = segment.setdefault("attributes", {})
    timeline = segment.setdefault("timeline", {})
    curve_speed = _average_curve_speed(attrs.get("curve_speed"))
    if curve_speed is not None:
        speed = curve_speed
        attrs["speed"] = speed
    else:
        try:
            speed = _to_number(attrs.get("speed", 1.0))
        except (TypeError, ValueError):
            speed = 1.0
        if not math.isfinite(speed) or speed <= 0:
            speed = 1.0
    timeline_start, timeline_duration = _resolve_range(timeline)
    attr_start, _ = _resolve_range(attrs)
    # Playback duration belongs to the project. Faster playback consumes more source.
    playback = timeline_duration if timeline_duration is not None else 5000
    source_duration = playback * speed
    # The Web converter derives curve playback from the integer source range.
    # Rounding that range up can create an extra frame past the requested cut.
    if curve_speed is not None:
        # Drop floating-point noise near exact whole milliseconds before flooring.
        material = math.floor(round(source_duration, 9))
    else:
        material = math.floor(source_duration + 0.5)
    _set_range(attrs, attr_start, material)
    _set_range(timeline, timeline_start, playback)
    return playback


def _normalize_segment_timelines(draft):
    segments = _segments_of(draft)
    draft_id = _find_draft_id(draft)
    if segments is None or not draft_id:
        return
    index = {
        segment["id"]: position
        for position, segment in enumerate(segments)
        if isinstance(segment, dict) and isinstance(segment.get("id"), str)
    }
    states = [0] * len(segments)
    durations = [0] * len(segments)

    def resolve(position):
        if states[position] == 2:
            return durations[position]
        if states[position] == 1:
            return 0
        states[position] = 1
        segment = segments[position]
        if not isinstance(segment, dict) or segment.get("type") == "DRAFT":
            states[position] = 2
            return 0
        if segment.get("type") in ("VIDEO", "AUDIO"):
            durations[position] = _normalize_media_timing(segment)
        else:
            timeline = segment.get("timeline")
            duration = _resolve_range(timeline)[1]
            parent_id = segment.get("parent_id", "")
            attached_to_draft = parent_id == draft_id
            if duration is None and not attached_to_draft and parent_id in index:
                duration = resolve(index[parent_id])
            if duration is None:
                duration = 5000
            # Only Segments attached directly to DRAFT get a filled-in timeline;
            # children under business nodes such as VIDEO/TEXT/STICKER do not, which
            # keeps the draft clean.
            if attached_to_draft:
                timeline = timeline if isinstance(timeline, dict) else {}
                _set_range(timeline, _resolve_range(timeline)[0], duration)
                segment["timeline"] = timeline
            durations[position] = duration
        states[position] = 2
        return durations[position]

    for position in range(len(segments)):
        resolve(position)


def _read_layer(segment):
    try:
        return _to_int(segment.get("layout", {}).get("layer", 0))
    except (AttributeError, TypeError, ValueError):
        return 0


def _layer_tracks(draft):
    tracks = []
    draft_id = _find_draft_id(draft)
    for position, segment in enumerate(_segments_of(draft) or []):
        if not isinstance(segment, dict) or segment.get("parent_id") != draft_id:
            continue
        start, duration = _resolve_range(segment.get("timeline"))
        if duration is None or not isinstance(segment.get("id"), str):
            continue
        tracks.append({
            "position": position,
            "order": len(tracks),
            "id": segment["id"],
            "type": segment.get("type", ""),
            "layer": _read_layer(segment),
            "start": start,
            "end": start + duration,
        })
    return tracks


def _push_back_overlapping_tracks(draft):
    """Sort a track stably by start; on overlap, cascade the later segments backwards."""
    tracks = _layer_tracks(draft)
    groups = {}
    for track in tracks:
        lane = "audio" if track["type"] == "AUDIO" else "canvas"
        groups.setdefault((lane, track["layer"]), []).append(track)

    segments = _segments_of(draft) or []
    for group in groups.values():
        group.sort(key=lambda item: (item["start"], item["order"]))
        if not group:
            continue
        cursor = group[0]["end"]
        for track in group[1:]:
            duration = track["end"] - track["start"]
            if track["start"] < cursor:
                track["start"] = cursor
                track["end"] = cursor + duration
                _set_range(
                    segments[track["position"]]["timeline"],
                    track["start"],
                    duration,
                )
            cursor = track["end"]


def _overlap(first, second):
    same_domain = (first["type"] == "AUDIO") == (second["type"] == "AUDIO")
    return (
        same_domain
        and first["layer"] == second["layer"]
        and first["start"] < second["end"]
        and second["start"] < first["end"]
    )


def _normalize_layers(draft):
    tracks = _layer_tracks(draft)
    conflicts = [
        (first, second)
        for index, first in enumerate(tracks)
        for second in tracks[index + 1:]
        if _overlap(first, second)
    ]
    unresolved = [
        pair
        for pair in conflicts
        if pair[0]["type"] != pair[1]["type"]
        or pair[0]["type"] != "AUDIO"
    ]
    if unresolved:
        return INVALID_ARGUMENT, unresolved
    # No same-layer overlap means no reordering is needed: like the C++
    # NormalizeTimelineInternal, return success immediately. That way non-conflicting
    # input such as a negative layer is not caught by the relayer's negative-value
    # guard below — once pushback has resolved the overlap, a negative layer is just a
    # legal z-order and must not make resolve_overlaps fail.
    if not conflicts:
        return SUCCESS, []
    placed = []
    segments = _segments_of(draft) or []
    for track in sorted(
        (item for item in tracks if item["type"] == "AUDIO"),
        key=lambda item: (item["start"], item["order"]),
    ):
        layer = track["layer"]
        if layer < 0:
            return INVALID_ARGUMENT, conflicts
        while any(
            other["layer"] == layer
            and track["start"] < other["end"]
            and other["start"] < track["end"]
            for other in placed
        ):
            layer += 1
        original_layer = track["layer"]
        track["layer"] = layer
        placed.append(track)
        if layer != original_layer:
            layout = segments[track["position"]].setdefault("layout", {})
            layout["layer"] = layer
    return SUCCESS, []


def _normalize_draft(draft):
    """Content-preserving normalization: upgrade the version, check types, and
    normalize time fields against the single duration source of truth.

    This deliberately repositions nothing: it neither pushes overlapping same-track
    segments back nor raises the layer of overlapping AUDIO, and it never fails over a
    layer overlap. An overlap is only a soft signal that check can detect; it does not
    block restore/transform/merge. Repositioning always goes through the explicit
    resolve_overlaps(), which keeps merge and diff strictly inverse at the content level.
    """
    # Normalization always works on a copy, so neither the caller's input nor the
    # current model is modified in place.
    result, candidate = _upgrade_draft(draft)
    if result != SUCCESS:
        return result, None
    segments = _segments_of(candidate)
    if segments is None:
        return INVALID_ARGUMENT, None
    if any(
        not isinstance(segment, dict)
        or segment.get("type") not in _VALID_TYPES
        for segment in segments
    ):
        return INVALID_ARGUMENT, None
    _normalize_segment_timelines(candidate)
    return SUCCESS, candidate


def _resolve_overlaps_draft(draft):
    """Explicit timeline reordering: content-preserving normalization first, then
    same-track overlap resolution.

    Reordering has two steps: (1) overlapping segments within one lane+layer are
    sorted stably by start and cascaded backwards; (2) any remaining overlap goes to
    layer normalization, which raises overlapping AUDIO to a free layer. Either step
    returns an error code on a conflict it cannot resolve automatically, such as a
    non-AUDIO same-layer overlap or a negative layer.
    """
    result, candidate = _normalize_draft(draft)
    if result != SUCCESS:
        return result, None
    _push_back_overlapping_tracks(candidate)
    result, _ = _normalize_layers(candidate)
    if result != SUCCESS:
        return result, None
    return SUCCESS, candidate


def _source_is_valid(draft):
    if not isinstance(draft, dict) or not isinstance(draft.get("segments"), list):
        return False
    seen = set()
    draft_count = 0
    for segment in draft["segments"]:
        if not isinstance(segment, dict) or not isinstance(segment.get("id"), str):
            return False
        if not segment["id"] or segment["id"] in seen:
            return False
        seen.add(segment["id"])
        if "type" in segment and not isinstance(segment["type"], str):
            return False
        if "type" in segment and segment["type"] not in _VALID_TYPES:
            return False
        for field in ("attributes", "layout", "timeline"):
            if field in segment and not isinstance(segment[field], dict):
                return False
        if "parent_id" in segment and not isinstance(segment["parent_id"], str):
            return False
        if segment.get("type") == "DRAFT":
            draft_count += 1
    return draft_count <= 1


def _prepare_source_patch(source):
    """Stage 1: keep the source's patch semantics.

    Accepts array input and upgrades older versions, but never fills in omitted
    fields such as timeline/attributes — a filled-in field would be mistaken for an
    explicit update by the caller. Returns (result, source_draft).
    """
    if isinstance(source, list):
        return SUCCESS, {"version": "0.1.0", "segments": copy.deepcopy(source)}
    return _upgrade_draft(source)


def _prepare_target_root(merged, source_draft, source_root):
    """Stage 3: prepare the target DRAFT root.

    When the target has no DRAFT, the root can only be initialized from the source
    DRAFT; otherwise the target keeps its own root. Returns (result, target_root).
    """
    target_root = _find_draft_id(merged)
    if target_root:
        return SUCCESS, target_root
    if source_draft is None:
        return INVALID_ARGUMENT, ""
    merged["segments"].append(copy.deepcopy(source_draft))
    return SUCCESS, source_root


def _prepare_source_segment_for_target(source_segment, source_root, target_root):
    """Remap a source node's parent_id onto the target root (used by the Add branch).

    An empty-string parent_id is the delete marker and is returned as-is; an
    attachment to the source root is re-pointed at the target root; when the source
    has no root and parent_id is omitted, the target root is filled in. Semantics
    match the C++ PrepareSourceSegmentForTarget.
    """
    added = copy.deepcopy(source_segment)
    if added.get("parent_id") == "":
        return added
    if source_root and added.get("parent_id") == source_root:
        added["parent_id"] = target_root
    elif not source_root and "parent_id" not in added:
        added["parent_id"] = target_root
    return added


def _merge_source_segment(source_segment, target_index, target_segments,
                          source_root, target_root):
    """Stage 5 decision table: run Skip / Delete / Add / Update for one source node.

    The branches mirror the C++ MergeSourceSegment; an illegal or unhandleable node
    is only skipped and does not count as a failure.
    """
    # The DRAFT root is handled separately by the main flow; only business nodes here.
    if source_segment.get("type") == "DRAFT":
        return
    segment_id = source_segment["id"]
    current = target_index.get(segment_id)

    # Delete branch: an empty-string parent_id is the delete marker (skip on type conflict).
    if source_segment.get("parent_id") == "":
        if current is not None and (
            "type" not in source_segment
            or source_segment["type"] == current.get("type")
        ):
            current.pop("parent_id", None)
        return

    # Add branch: no node with this id in the target; without a type there is nothing
    # to add, so skip.
    if current is None:
        if "type" not in source_segment:
            return
        added = _prepare_source_segment_for_target(
            source_segment, source_root, target_root)
        target_segments.append(added)
        target_index[segment_id] = added
        return

    # Skip branch: same id but conflicting type.
    if "type" in source_segment and source_segment["type"] != current.get("type"):
        return

    # Update branch: merge fields incrementally.
    _merge_segment(current, source_segment, source_root, target_root)


def _finalize_merged_draft(merged):
    """Stage 6: re-normalize the candidate draft, then trim orphans once it passes
    structural validation.

    Only content-preserving normalization happens here, deliberately without overlap
    pushback: the moment merge quietly moved a segment's start.ms it would stop being
    the inverse of diff. Overlap resolution always goes through the explicit
    resolve_overlaps(). An overlap is only a soft signal that check can detect and
    does not block merge.
    """
    merged["version"] = "0.1.0"
    result, normalized = _normalize_draft(merged)
    if result != SUCCESS:
        return result, None
    if not _check_structure(normalized)["valid"]:
        return INVALID_ARGUMENT, None
    index = {
        item["id"]: item
        for item in normalized["segments"]
        if isinstance(item, dict) and isinstance(item.get("id"), str)
    }
    normalized["segments"] = [
        item
        for item in normalized["segments"]
        if _attachment_status(item.get("id", ""), index)[0]
    ]
    return SUCCESS, normalized


def _merge_drafts(target, source):
    """Build the full candidate draft first; STDraftModel commits it atomically once
    every check passes.

    The six stages mirror the C++ BuildMergedDraft: (1) source to patch,
    (2) normalize the target, (3) prepare the target root, (4) merge a shared DRAFT
    root, (5) run the decision table per node, (6) re-normalize and trim.
    """
    # (1) Keep the source's patch semantics and validate its structure.
    result, source = _prepare_source_patch(source)
    if result != SUCCESS:
        return result, None
    if not _source_is_valid(source):
        return INVALID_ARGUMENT, None

    # (2) The target is a complete draft, so it can be fully normalized.
    result, merged = _normalize_draft(target)
    if result != SUCCESS:
        return result, None

    # (3) Prepare the source/target DRAFT roots; the source may have none, the target
    #     must end up with one.
    target_segments = merged["segments"]
    source_root = _find_draft_id(source)
    source_draft = next(
        (item for item in source["segments"] if item.get("type") == "DRAFT"),
        None,
    )
    result, target_root = _prepare_target_root(merged, source_draft, source_root)
    if result != SUCCESS:
        return result, None

    target_index = {
        item["id"]: item
        for item in target_segments
        if isinstance(item, dict) and isinstance(item.get("id"), str)
    }

    # (4) When source and target share one DRAFT root, merge the root attributes first.
    if source_draft is not None and source_root == target_root:
        _merge_segment(target_index[target_root], source_draft, source_root, target_root)

    # (5) Run each source node through the decision table (Skip / Delete / Add / Update).
    for source_segment in source["segments"]:
        _merge_source_segment(source_segment, target_index, target_segments,
                              source_root, target_root)

    # (6) Re-normalize (content-preserving). Overlaps are not resolved here but left
    #     to the explicit resolve_overlaps(), keeping merge and diff strictly inverse.
    return _finalize_merged_draft(merged)


def _merge_segment(target, source, source_root, target_root):
    patch = copy.deepcopy(source)
    if source_root and patch.get("parent_id") == source_root:
        patch["parent_id"] = target_root
    attributes = patch.get("attributes")
    if isinstance(attributes, dict):
        merged_attrs = target.setdefault("attributes", {})
        merged_attrs.update(attributes)
    for field in ("desc", "layout", "parent_id"):
        if field in patch:
            target[field] = patch[field]
    # timeline.duration is the single duration source of truth. Fields overwrite
    # incrementally, so updating start.ms keeps the old duration.
    timeline = patch.get("timeline")
    if isinstance(timeline, dict):
        merged_timeline = target.setdefault("timeline", {})
        if "end.ms" in timeline and "duration.ms" not in timeline:
            merged_timeline.pop("duration.ms", None)
        elif "duration.ms" in timeline and "end.ms" not in timeline:
            merged_timeline.pop("end.ms", None)
        merged_timeline.update(timeline)


def _canonical_draft(draft):
    """Normalize any valid draft to its post-restore canonical form; returns
    (result, canonical).

    diff compares only canonical forms, which hides noise from version upgrades,
    time-field normalization and key ordering, and never modifies the arguments in
    place (restore works on a copy internally).
    """
    model = STDraftModel()
    result = model.restore(draft)
    if result != SUCCESS:
        return result, None
    # diff compares full canonical forms, so compact is disabled explicitly: trimming
    # defaults would break round-trip consistency.
    return SUCCESS, model.dump(compact=False)


def _segment_index(draft):
    """Index {id: segment} by id, ignoring illegal nodes."""
    return {
        segment["id"]: segment
        for segment in _segments_of(draft) or []
        if isinstance(segment, dict) and isinstance(segment.get("id"), str)
    }


def _diff_incremental_update(base_segment, modified_segment):
    """Build the incremental Update fields that turn base_segment into modified_segment.

    The field policy is strictly symmetric with merge: attributes/timeline overwrite
    per key, while layout/desc/parent_id overwrite wholesale. Returns a delta dict
    without id/type, or an empty dict when the two nodes have the same content. A
    deleted key (present in base, absent in modified) cannot be expressed by merge and
    is not handled here; the outer round-trip check catches it.
    """
    patch = {}
    base_attrs = base_segment.get("attributes", {})
    mod_attrs = modified_segment.get("attributes", {})
    if isinstance(mod_attrs, dict):
        changed = {
            key: value
            for key, value in mod_attrs.items()
            if key not in base_attrs or base_attrs[key] != value
        }
        if changed:
            patch["attributes"] = changed

    base_timeline = base_segment.get("timeline", {})
    mod_timeline = modified_segment.get("timeline", {})
    if isinstance(mod_timeline, dict):
        changed = {
            key: value
            for key, value in mod_timeline.items()
            if key not in base_timeline or base_timeline[key] != value
        }
        if changed:
            patch["timeline"] = changed

    # merge overwrites layout/desc/parent_id wholesale, so any difference ships the
    # whole block.
    for field in ("layout", "desc", "parent_id"):
        if base_segment.get(field) != modified_segment.get(field) \
                and field in modified_segment:
            patch[field] = modified_segment[field]
    return patch


def _diff_deletions(base_index, modified_index):
    """Emit delete markers only for removed nodes whose parent survives; the rest
    cascade through trim."""
    markers = []
    for segment_id, segment in base_index.items():
        if segment_id in modified_index or segment.get("type") == "DRAFT":
            continue
        # An explicit delete is only needed while the parent is still in modified;
        # when the parent goes too, the cascading trim takes this node with it.
        if segment.get("parent_id") in modified_index:
            markers.append({"id": segment_id, "parent_id": ""})
    return markers


def _diff_additions(base_index, modified_index):
    """Emit added nodes: a node absent from base ships whole as an Add."""
    return [
        copy.deepcopy(segment)
        for segment_id, segment in modified_index.items()
        if segment_id not in base_index
    ]


def _diff_updates(base_index, modified_index):
    """Emit updated nodes: when a same-id node differs, build an Update patch from
    the delta fields."""
    updates = []
    for segment_id, modified_segment in modified_index.items():
        base_segment = base_index.get(segment_id)
        if base_segment is None or base_segment == modified_segment:
            continue
        patch = _diff_incremental_update(base_segment, modified_segment)
        if not patch:
            continue
        patch["id"] = segment_id
        # Carrying type makes the intent clear and reuses merge Update's type
        # consistency check.
        if isinstance(modified_segment.get("type"), str):
            patch["type"] = modified_segment["type"]
        updates.append(patch)
    return updates


def _diff_reproduces_modified(base, patch, modified_canonical):
    """Round-trip check: restore(base)+merge(patch) must reproduce restore(modified) exactly.

    This is the safety net for merge and diff being inverses. Any change merge's field
    policy cannot express — deleting an attributes key, changing a type in place,
    deleting a layout — is caught here and fails.
    """
    model = STDraftModel()
    if model.restore(base) != SUCCESS:
        return False
    if model.merge(patch) != SUCCESS:
        return False
    return model.dump(compact=False) == modified_canonical


def _diff_drafts(base_draft, modified_draft):
    """Compute the minimal merge patch from base to modified; None on failure.

    Both drafts are normalized to their canonical form first, then Delete / Add /
    Update are emitted per node through the mirror of the merge decision table, and
    finally a round-trip merge checks the invariant merge(base, patch) = modified.
    The patch is returned only once that check passes.
    """
    try:
        base_result, base_canonical = _canonical_draft(base_draft)
        mod_result, mod_canonical = _canonical_draft(modified_draft)
    except (TypeError, ValueError, json.JSONDecodeError):
        return None
    if base_result != SUCCESS or mod_result != SUCCESS:
        return None

    base_index = _segment_index(base_canonical)
    modified_index = _segment_index(mod_canonical)

    segments = []
    segments.extend(_diff_deletions(base_index, modified_index))
    segments.extend(_diff_additions(base_index, modified_index))
    segments.extend(_diff_updates(base_index, modified_index))
    # Stable sort by id keeps diff output deterministic, consistent across languages
    # and easy to review by hand.
    segments.sort(key=lambda item: item["id"])

    patch = {"version": "0.1.0", "segments": segments}
    if not _diff_reproduces_modified(base_canonical, patch, mod_canonical):
        return None
    return patch


# Fields that dump(compact) may omit once they match their default (absent = default,
# no semantic loss). This table mirrors the "default" declarations in the schema and
# must stay in sync with them; it admits only unambiguous plain numeric fields whose
# absence means a neutral value, excluding duration, resource, layer and boolean fields.
_LAYOUT_DEFAULTS = {
    "alpha": 1.0, "rotation": 0.0, "scale_x": 1.0, "scale_y": 1.0,
    "position_x": 0.0, "position_y": 0.0,
}
_ATTRIBUTE_DEFAULTS = {
    "VIDEO": {"speed": 1.0, "volume": 1.0},
    "AUDIO": {
        "speed": 1.0, "volume": 1.0, "fade_in.ms": 0.0, "fade_out.ms": 0.0,
    },
    # Defaults for ADJUST/HSL/COLOR_FILTER/CHROMA/VIDEO_MASK/VIDEO_EFFECT/
    # MATTING_STROKE are not in compact yet; register them back once each type is
    # filled in.
}


def _matches_default(value, default):
    """Whether a field value equals its default; numbers and numeric strings both work."""
    try:
        return math.isclose(_to_number(value), default)
    except (TypeError, ValueError):
        return False


def _compact_defaults(container, defaults):
    """Delete fields matching their default in place; fields with .keyframes are kept
    so animation survives."""
    for key, default in defaults.items():
        if key not in container:
            continue
        if (key + ".keyframes") in container:
            continue
        if _matches_default(container[key], default):
            container.pop(key, None)


def _compact_segment(segment):
    """Clean one Segment's redundant default-valued fields and empty containers.

    The DRAFT structure is special and left alone; every other node has the common
    layout defaults and its type-specific attributes defaults cleaned, and any
    attributes / layout / timeline left empty afterwards is removed.
    """
    if not isinstance(segment, dict) or segment.get("type") == "DRAFT":
        return segment
    layout = segment.get("layout")
    if isinstance(layout, dict):
        _compact_defaults(layout, _LAYOUT_DEFAULTS)
    attributes = segment.get("attributes")
    defaults = _ATTRIBUTE_DEFAULTS.get(segment.get("type"))
    if isinstance(attributes, dict) and defaults:
        _compact_defaults(attributes, defaults)
    # Drop a container entirely once cleaning leaves it empty, keeping child nodes lean.
    for field in ("attributes", "layout", "timeline"):
        if isinstance(segment.get(field), dict) and not segment[field]:
            segment.pop(field, None)
    return segment


def _attachment_status(segment_id, index):
    visited = set()
    current = segment_id
    for _ in range(len(index) + 1):
        if current in visited:
            return False, "cycle"
        visited.add(current)
        segment = index.get(current)
        if segment is None:
            return False, "missing_parent"
        if segment.get("type") == "DRAFT":
            return True, "draft"
        parent = segment.get("parent_id")
        if not isinstance(parent, str) or not parent:
            return False, "missing_parent_id"
        current = parent
    return False, "cycle"


def _rule(description, errors=None, warnings=None):
    errors = errors or []
    warnings = warnings or []
    return {
        "valid": not errors,
        "desc": description,
        "errors": errors,
        "warnings": warnings,
    }


def _error(segment_id, message):
    return {"id": segment_id, "msg": message}


def _check_structure(draft):
    errors = []
    warnings = []
    if not isinstance(draft, dict):
        return _rule("Check that the Segment structure and types are valid", [_error("", "Draft must be object")])
    if not isinstance(draft.get("version"), str):
        errors.append(_error("", "Draft field 'version' must be string"))
    # config is an optional draft-level global config; when present it must be an object.
    if "config" in draft and not isinstance(draft["config"], dict):
        errors.append(_error("", "Draft field 'config' must be object"))
    if "segments" not in draft:
        errors.append(_error("", "Draft must contain field 'segments'"))
        return _rule("Check that the Segment structure and types are valid", errors, warnings)
    if not isinstance(draft["segments"], list):
        errors.append(_error("", "Draft field 'segments' must be array"))
        return _rule("Check that the Segment structure and types are valid", errors, warnings)
    # config is an optional top-level field; when present it must be an object.
    if "config" in draft and not isinstance(draft["config"], dict):
        errors.append(_error("", "Draft field 'config' must be object"))
    seen = set()
    draft_ids = set()
    valid_segments = []
    for segment in draft["segments"]:
        if not isinstance(segment, dict):
            errors.append(_error("", "Segment must be object"))
            continue
        if "id" not in segment:
            errors.append(_error("", "Segment must contain field 'id'"))
            continue
        segment_id = segment["id"] if isinstance(segment["id"], str) else ""
        if "type" not in segment:
            errors.append(_error(segment_id, "Segment must contain field 'type'"))
            continue
        if not isinstance(segment["id"], str):
            errors.append(_error("", "Segment field 'id' must be string"))
            continue
        if not isinstance(segment["type"], str):
            errors.append(_error(segment_id, "Segment field 'type' must be string"))
            continue
        if not segment_id:
            errors.append(_error("", "Segment field 'id' must be non-empty string"))
        elif segment_id in seen:
            errors.append(_error(segment_id, "Segment field 'id' must be unique"))
        seen.add(segment_id)
        for field in ("attributes", "layout", "timeline"):
            if field in segment and not isinstance(segment[field], dict):
                errors.append(_error(
                    segment_id, "Segment field '%s' must be object" % field
                ))
        if "parent_id" in segment and not isinstance(segment["parent_id"], str):
            errors.append(_error(segment_id, "Segment field 'parent_id' must be string"))
        if segment["type"] not in _VALID_TYPES:
            errors.append(_error(
                segment_id,
                "Segment field 'type' has unsupported value: " + segment["type"],
            ))
        if segment["type"] == "DRAFT":
            draft_ids.add(segment_id)
        valid_segments.append(segment)
    if len(draft_ids) != 1:
        errors.append(_error("", "Draft must contain exactly one DRAFT segment"))
    for segment in valid_segments:
        if segment["type"] == "DRAFT":
            continue
        attached = segment.get("parent_id") in draft_ids
        for field in ("layout", "timeline"):
            if not attached and field in segment:
                warnings.append(_error(
                    segment["id"],
                    "Segment field '%s' is ignored unless the segment is directly attached to a DRAFT segment"
                    % field,
                ))
    return _rule("Check that the Segment structure and types are valid", errors, warnings)


def _check_attachments(draft):
    errors = []
    segments = draft.get("segments", []) if isinstance(draft, dict) else []
    types = {
        item.get("id"): item.get("type")
        for item in segments
        if isinstance(item, dict)
    }
    for segment in segments:
        if not isinstance(segment, dict) or "parent_id" not in segment:
            continue
        child_id = segment.get("id", "")
        parent_type = types.get(segment["parent_id"], "")
        child_type = segment.get("type", "")
        if (parent_type, child_type) not in _ALLOWED_ATTACHMENTS:
            errors.append(_error(
                child_id,
                "%s type parent segment cannot attach type %s child segment."
                % (parent_type, child_type),
            ))
    return _rule("Check that Segment attachment is correct", errors)


def _check_orphans(draft):
    warnings = []
    segments = draft.get("segments", []) if isinstance(draft, dict) else []
    index = {
        item["id"]: item
        for item in segments
        if isinstance(item, dict) and isinstance(item.get("id"), str)
    }
    messages = {
        "missing_parent_id": "parent_id is missing",
        "missing_parent": "the parent chain is broken",
        "cycle": "cyclic parent chain",
    }
    for segment_id, segment in index.items():
        if segment.get("type") == "DRAFT":
            continue
        attached, status = _attachment_status(segment_id, index)
        if not attached:
            warnings.append(_error(
                segment_id,
                "Segment '%s' is not ultimately attached to any DRAFT root because %s"
                % (segment_id, messages[status]),
            ))
    return _rule("Check that the Segment reaches the draft root along the attachment chain", [], warnings)


def _check_layer_conflicts(draft):
    candidate = copy.deepcopy(draft)
    _normalize_segment_timelines(candidate)
    _, conflicts = _normalize_layers(candidate)
    errors = []
    for first, second in conflicts:
        errors.append(_error(
            first["id"],
            "id1:%s & id2:%s conflicts in range [%s, %s] at layer:%s"
            % (
                first["id"], second["id"], max(first["start"], second["start"]),
                min(first["end"], second["end"]), first["layer"],
            ),
        ))
    return _rule("Check whether Segment layers conflict", errors)


def _attribute_base(key):
    """Strip the .keyframes / .points suffix to get the base attribute name, which
    admits animation and curve fields."""
    for suffix in (".keyframes", ".points"):
        if key.endswith(suffix):
            return key[: -len(suffix)]
    return key


def _matches_json_type(category, value):
    """Whether a value matches its field type category; semantics match the C++
    SchemaRegistry::CheckType."""
    if category == _T_STR:
        return isinstance(value, str)
    if category == _T_INT:
        return _is_int(value)
    if category == _T_NUM:
        return not isinstance(value, bool) and isinstance(value, (int, float))
    if category == _T_BOOL:
        return isinstance(value, bool)
    if category == _T_ARR:
        return isinstance(value, list)
    if category == _T_STR_INT:
        return isinstance(value, str) or _is_int(value)
    if category == _T_STR_NUM:
        if isinstance(value, bool):
            return False
        if isinstance(value, (int, float)):
            return True
        if isinstance(value, str):
            try:
                return math.isfinite(float(value))
            except ValueError:
                return False
        return False
    return False


def _is_valid_keyframe(item):
    """A keyframe object must carry time.ms (a non-negative int or str) and value
    (a str or number)."""
    if not isinstance(item, dict):
        return False
    if "time.ms" not in item or "value" not in item:
        return False
    time_ms = item["time.ms"]
    if not (isinstance(time_ms, str) or _is_int(time_ms)):
        return False
    if _is_int(time_ms) and time_ms < 0:
        return False
    value = item["value"]
    return isinstance(value, str) or (
        isinstance(value, (int, float)) and not isinstance(value, bool)
    )


def _check_field_semantic(semantic, value, field_name):
    """Semantic check: source must be a URI and keyframe arrays must be well formed.
    Returns None on success."""
    if semantic == _SEM_URI:
        # A local absolute path (leading /) is not a valid URI; non-strings are left
        # to the type check.
        if isinstance(value, str) and value and value.startswith("/"):
            return "Attribute 'source' must be a URI"
        return None
    if semantic == _SEM_KF:
        if not isinstance(value, list):
            return None
        for item in value:
            if not _is_valid_keyframe(item):
                return ("Field '%s' must be an array of keyframe objects with "
                        "required 'time.ms' and 'value'" % field_name)
        return None
    return None


def _collect_type_issues(container, type_table, prefix, errors):
    """Hard type + semantic check: a type mismatch or a semantic violation is an
    error, aligned with the reference implementation."""
    if not isinstance(container, dict):
        return
    for key, value in container.items():
        rule = type_table.get(key)
        if rule is None:
            continue  # Unregistered fields skip the type check; _collect_field_issues
            # raises the unknown-field warning
        category, semantic = rule
        if not _matches_json_type(category, value):
            errors.append(("%s '%s' has invalid type" % (prefix, key), key))
            continue
        if semantic is not None:
            issue = _check_field_semantic(semantic, value, key)
            if issue:
                errors.append((issue, key))


def _check_container_types(segment, name, type_table, prefix, errors):
    """Check the layout / timeline containers: a non-object is an error, otherwise
    every field goes through the type check."""
    if name not in segment:
        return
    container = segment[name]
    if not isinstance(container, dict):
        errors.append(("%s must be an object" % name.capitalize(), name))
        return
    _collect_type_issues(container, type_table, prefix, errors)


def _check_required_attrs(seg_type, attributes, errors):
    """Required attribute check: VIDEO/AUDIO must have a source, and a missing one
    is a hard failure."""
    required = _REQUIRED_ATTRS.get(seg_type)
    if not required:
        return
    present = attributes if isinstance(attributes, dict) else {}
    for field in sorted(required):
        if field not in present:
            errors.append((
                "Attribute '%s' is required for segment type %s" % (field, seg_type),
                field,
            ))


def _check_value_constraint(value, rule):
    """Check a value against one constraint; None means it passed, otherwise a
    description of the violation."""
    if "enum" in rule:
        if value not in rule["enum"]:
            return "must be one of %s" % sorted(rule["enum"])
        return None
    # Numeric constraints: a non-number is skipped and left to canonicalize or the
    # structural check.
    try:
        number = _to_number(value)
    except (TypeError, ValueError):
        return None
    if "range" in rule:
        low, high = rule["range"]
        if number < low or number > high:
            return "must be within [%s, %s]" % (low, high)
    if "gt" in rule and not number > rule["gt"]:
        return "must be greater than %s" % rule["gt"]
    if "ge" in rule and number < rule["ge"]:
        return "must be >= %s" % rule["ge"]
    return None


def _collect_field_issues(container, schema, known, prefix, errors, warnings):
    """Check one attribute container: enum/range constraints plus unknown-field warnings."""
    if not isinstance(container, dict):
        return
    for key, value in container.items():
        base = _attribute_base(key)
        rule = schema.get(base)
        if rule:
            issue = _check_value_constraint(value, rule)
            if issue:
                message = "%s.%s %s" % (prefix, key, issue)
                bucket = warnings if rule.get("level") == "warn" else errors
                bucket.append((message, base))
        # Unknown field: in neither the constraint table nor the known field set —
        # reported but not blocking.
        if known is not None and base not in known and key not in known:
            warnings.append(("%s.%s is not a known field" % (prefix, key), base))


def _check_attributes_schema(draft):
    """Field-level protocol check: type, semantics, required fields, enum/range,
    photo restrictions, PATCH ranges and unknown fields."""
    errors = []
    warnings = []
    segments = draft.get("segments", []) if isinstance(draft, dict) else []
    for segment in segments:
        if not isinstance(segment, dict) or not isinstance(segment.get("id"), str):
            continue
        segment_id = segment["id"]
        seg_type = segment.get("type", "")
        raw_errors, raw_warnings = [], []
        attributes = segment.get("attributes")
        # Hard checks: required attributes plus attributes/layout/timeline types and
        # semantics, aligned with the reference implementation.
        _check_required_attrs(seg_type, attributes, raw_errors)
        _collect_type_issues(
            attributes, _FIELD_TYPES.get(seg_type, {}), "Attribute", raw_errors,
        )
        _check_container_types(segment, "layout", _LAYOUT_TYPES, "Layout field", raw_errors)
        _check_container_types(segment, "timeline", _TIMELINE_TYPES, "Timeline field", raw_errors)
        # Extra checks: enum/range (Python's additional finer constraints) plus
        # unknown-field warnings.
        _collect_field_issues(
            attributes, _ATTRIBUTE_SCHEMAS.get(seg_type, {}),
            _KNOWN_ATTRIBUTES.get(seg_type), "attributes", raw_errors, raw_warnings,
        )
        # layout constraints are common to every type and skip unknown fields, since
        # the layout field set is fixed.
        _collect_field_issues(
            segment.get("layout"), _LAYOUT_SCHEMA, None,
            "layout", raw_errors, raw_warnings,
        )
        _check_type_specific(seg_type, attributes, raw_errors)
        for message, _base in raw_errors:
            errors.append(_error(segment_id, message))
        for message, _base in raw_warnings:
            warnings.append(_error(segment_id, message))
    return _rule("Check that Segment attributes satisfy the protocol field constraints", errors, warnings)


def _check_type_specific(seg_type, attributes, errors):
    """Holds type-specific rules the generic constraints cannot express."""
    if not isinstance(attributes, dict):
        return
    if seg_type == "VIDEO" and attributes.get("meta_type") == "photo":
        # A photo has no timeline, so speed/curve_speed are meaningless and forbidden.
        for field in ("speed", "curve_speed"):
            if field in attributes:
                errors.append(("attributes.%s must not be set when meta_type is photo" % field, field))
    if seg_type == "PATCH":
        start = attributes.get("letter_start")
        end = attributes.get("letter_end")
        if _is_int(start) and _is_int(end) and start >= end:
            errors.append(("attributes.letter_start must be less than letter_end", "letter_start"))


def _check_draft(draft):
    if not draft:
        return {
            "valid": False,
            "rules": {
                "empty_draft": _rule(
                    "Check whether the draft is empty", [_error("", "Draft is empty!!")]
                )
            },
        }
    structure = _check_structure(draft)
    rules = {"structure": structure}
    if not isinstance(draft, dict) or not isinstance(draft.get("segments"), list):
        return {"valid": False, "rules": rules}
    rules["attachment"] = _check_attachments(draft)
    rules["schema"] = _check_attributes_schema(draft)
    rules["layer_conflict"] = _check_layer_conflicts(draft)
    rules["orphan_attachment"] = _check_orphans(draft)
    return {
        "valid": all(rule["valid"] for rule in rules.values()),
        "rules": dict(sorted(rules.items())),
    }
