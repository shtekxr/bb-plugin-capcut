"""Remove and update materials already present in a draft."""
import json
from typing import Optional, Sequence

from stdraft_builder import _KNOWN_ATTRIBUTES, STDraftModel
from _draft import finish, load, occupied, overlaps, span
from _materials import (ATTRIBUTE_BY_KEY, ATTRIBUTE_SOURCES, attribute_keys,
                        check_attribute_uri, check_segment_uri)

# The cloud generates style copies (PATCH) for TEXT over character ranges and treats
# them as authoritative: change these keys on the TEXT without syncing the copies and
# the old values come back. The key set follows the protocol allowlist.
PATCH_STYLE_KEYS = _KNOWN_ATTRIBUTES['PATCH'] - {'letter_start', 'letter_end'}

__all__ = ['remove_material', 'update_material', 'unset_attribute',
           'update_placement', 'update_caption_text']


def _style_patches(segments, segment_id):
    """Style copies the cloud generates over character ranges; a key left on a copy is synced back to the host."""
    return [s for s in segments
            if s['type'] == 'PATCH' and s.get('parent_id') == segment_id]


def _sync_style_patches(model, segment_id, before):
    """Write the style keys that actually changed on the host into the copies.

    Comparing what actually changed rather than the keys the caller passed means
    alias normalization (text_color/font_color) follows automatically — that is the
    builder's rule, not duplicated here.
    """
    segments = model.dump(compact=False)['segments']
    current = next(s['attributes'] for s in segments if s['id'] == segment_id)
    changed = {k: v for k, v in current.items()
               if k in PATCH_STYLE_KEYS and before.get(k) != v}
    for patch in _style_patches(segments, segment_id) if changed else ():
        if model.set_attribute(patch['id'], changed) != 0:
            raise ValueError('Cannot sync style patch: ' + repr(patch['id']))


def _clip_style_patches(model, segment_id, length):
    """The text length changed: clip the copies' character ranges into the new text
    and drop any copy left empty.

    The range is [letter_start, letter_end). The cloud clips out-of-range copies
    itself, so not following suit locally means doing the final review on a draft
    that disagrees with the cloud.
    """
    empty = []
    for patch in _style_patches(model.dump(compact=False)['segments'], segment_id):
        attributes = patch.get('attributes', {})
        start = min(attributes.get('letter_start', 0), length)
        end = min(attributes.get('letter_end', length), length)
        if start >= end:
            empty.append(patch['id'])
        elif (start, end) != (attributes.get('letter_start'), attributes.get('letter_end')):
            if model.set_attribute(patch['id'], {'letter_start': start, 'letter_end': end}) != 0:
                raise ValueError('Cannot clip style patch: ' + repr(patch['id']))
    for patch_id in empty:
        if model.detach(patch_id, segment_id) != 0:
            raise ValueError('Cannot drop style patch: ' + repr(patch_id))
    if empty and model.trim() != 0:
        raise ValueError('Cannot drop style patches: ' + ', '.join(empty))
    return ['DROPPED_STYLE_PATCHES: ' + ', '.join(empty)
            + '; they styled characters the new text no longer has.'] if empty else []


def _timeline_key(attributes):
    """Which key holds a caption's word-level timings; None when it is not a caption segment."""
    return next((k for k in ('caption_timeline', 'subtitle_timeline')
                 if k in attributes), None)


def _is_photo(segment):
    """A still image has no source timeline, so source-length warnings are always false for it."""
    return segment.get('attributes', {}).get('meta_type') == 'photo'


def remove_material(draft: dict, segment_id: str) -> dict:
    """Detach one segment and drop everything that loses its parent chain.

    Child segments (effects, filters, masks, animations) cascade automatically.
    Nothing else is touched: a transition written on the preceding clip and any
    gap left on the timeline both survive. Read the returned draft for those
    leftovers and clear them with unset_attribute if wanted.
    """
    model, root, index = load(draft)
    if segment_id == root:
        raise ValueError('Cannot remove the draft root')
    target = index.get(segment_id)
    if target is None:
        raise ValueError('Segment not found: ' + repr(segment_id))
    parent = target.get('parent_id')
    if parent is None:
        raise ValueError('Segment has no parent: ' + repr(segment_id))
    if model.detach(segment_id, parent) != 0 or model.trim() != 0:
        raise ValueError('Cannot remove segment: ' + repr(segment_id))
    survivors = {s['id'] for s in model.dump(compact=False)['segments']}
    removed = sorted(set(index) - survivors)
    return finish(model, draft, [], [], [], removed)


def update_material(draft: dict, segment_id: str, *, source: Optional[str] = None,
                    **attributes) -> dict:
    """Change a material's source and type-specific attributes in place.

    source is validated against the target segment type, so a filter cannot be
    given an audio URI. Keyword attributes that name an attribute-family
    material (font, flower) are validated the same way, and passing a material
    type name where its attribute key differs (text_effect instead of flower)
    raises instead of writing a key nobody reads; the rest go straight to
    the builder. Timing and layout are not changed here: a timing or layout key
    such as duration.ms or position_x is accepted but lands where nothing reads
    it, so use update_placement. A VIDEO clip's own media can be swapped too
    although it is not a searchable material; the old range is kept and a
    shorter media can overrun it, so the call warns because source length is
    unavailable. Style keys changed on a caption
    are mirrored onto its cloud style patches, which would otherwise override
    them on the next save.
    """
    model, _, index = load(draft)
    target = index.get(segment_id)
    if target is None:
        raise ValueError('Segment not found: ' + repr(segment_id))
    if 'content' in attributes:
        # content and caption_timeline/subtitle_timeline are two representations of
        # the same text; changing one end leaves the draft self-contradictory.
        stale = _timeline_key(target.get('attributes', {}))
        if stale:
            raise ValueError('Changing content would leave ' + stale
                             + ' holding the old text; rewrite both with update_caption_text')
    update, warnings = {}, []
    if source is not None:
        update['source'] = check_segment_uri(source, target['type'])
        if target['type'] in ('AUDIO', 'VIDEO') and not _is_photo(target):
            warnings.append('SOURCE_RANGE_UNVERIFIED: source length is unavailable; '
                            'the existing range was not rechecked against the new media.')
    for key, value in attributes.items():
        material_type = ATTRIBUTE_BY_KEY.get(key)
        # When the material name differs from the attribute key (text_effect's key
        # is flower), passing the type name silently writes a key nobody reads.
        if material_type is None and key in ATTRIBUTE_SOURCES:
            raise ValueError(key + ' is a material type, not an attribute key; pass '
                             + ATTRIBUTE_SOURCES[key]['key'] + '=')
        if material_type is not None:
            host_type = ATTRIBUTE_SOURCES[material_type]['host_type']
            if host_type != target['type']:
                raise ValueError(key + ' belongs to ' + host_type
                                 + ', not ' + target['type'])
            value = check_attribute_uri(value, material_type)
        update[key] = value
    if not update:
        raise ValueError('Provide source or at least one attribute to update')
    before = dict(target.get('attributes', {}))
    if model.set_attribute(segment_id, update) != 0:
        raise ValueError('Cannot update segment: ' + repr(segment_id))
    _sync_style_patches(model, segment_id, before)
    return finish(model, draft, [], [segment_id], warnings)


def unset_attribute(draft: dict, segment_id: str, keys: Sequence[str]) -> dict:
    """Delete attribute keys outright, which merge patches cannot express.

    merge applies attributes with dict.update semantics, so a key can only be
    removed by rewriting the draft. Passing null fails validation and passing
    an empty string leaves the key in place; both are wrong. Companion keys are
    not inferred; dropping a main key without them is reported back.
    A dropped key is cleared on the segment's style patches too, so the cloud
    cannot restore it from a copy the caller never sees. A caption's font is
    the exception and cannot be dropped at all: the cloud refuses a caption
    without one and substitutes an unusable default. Swap it instead.
    """
    if isinstance(keys, str) or not keys:
        raise ValueError('keys must be a non-empty sequence of attribute names')
    model, _, index = load(draft)
    if segment_id not in index:
        raise ValueError('Segment not found: ' + repr(segment_id))
    if 'font' in keys and index[segment_id]['type'] == 'TEXT':
        # The cloud rejects a caption with no font, and the default it fills in makes the whole text unusable.
        raise ValueError('A caption cannot lose its font: the cloud fills an unusable '
                         'default and the text stops rendering. Swap it with '
                         'update_material(font=...) instead')
    snapshot = model.dump(compact=False)
    target, dropped = None, []
    for segment in snapshot['segments']:
        if segment['id'] != segment_id:
            continue
        target = segment
        attributes = segment.get('attributes', {})
        dropped = [k for k in keys if k in attributes]
        for key in dropped:
            attributes.pop(key)
    if not dropped:
        raise ValueError('None of the requested keys are set on ' + repr(segment_id))
    for patch in _style_patches(snapshot['segments'], segment_id):
        for key in dropped:
            patch.get('attributes', {}).pop(key, None)
    rewritten = STDraftModel()
    if rewritten.restore(json.dumps(snapshot, ensure_ascii=False)) != 0:
        raise ValueError('Cannot rebuild draft after dropping ' + ', '.join(dropped))
    warnings = ['DROPPED_ATTRIBUTES: ' + ', '.join(dropped)]
    remaining = target.get('attributes', {})
    for material_type, entry in ATTRIBUTE_SOURCES.items():
        # Primary key gone, companions left: they no longer take effect, and reading the draft does not show it.
        if entry['host_type'] != target['type']:
            continue
        if remaining.get(entry['key']) not in (None, ''):
            continue
        left = [k for k in attribute_keys(material_type) if k in remaining]
        if left:
            warnings.append('ORPHAN_ATTRIBUTES: ' + ', '.join(left) + ' left over from '
                            + material_type + '; its main key is gone, so these no '
                            'longer take effect. Unset them too.')
    return finish(rewritten, draft, [], [segment_id], warnings)


def update_placement(draft: dict, segment_id: str, *,
                     start_ms: Optional[int] = None,
                     duration_ms: Optional[int] = None,
                     layout: Optional[dict] = None) -> dict:
    """Move a root-level segment in time, on screen, or between layers.

    start_ms and duration_ms are project-time milliseconds; omit either to keep
    the current value. layout merges into the existing one, so {"layer": 2}
    keeps the current position and scale; it accepts position_x/y, scale_x/y
    and layer. Layers stay free: audio and visual segments have separate layer
    spaces, and a placement that would overlap existing content on the same
    layer raises instead of silently moving elsewhere. A segment attached to a
    clip inherits that clip's timing and cannot be placed on its own.
    Shortening a caption past its own word timing raises; rewrite the text
    with update_caption_text first.
    Attributes are not changed here; use update_material for those.
    """
    if start_ms is None and duration_ms is None and not layout:
        raise ValueError('Provide start_ms, duration_ms or layout')
    model, root, index = load(draft)
    target = index.get(segment_id)
    if target is None:
        raise ValueError('Segment not found: ' + repr(segment_id))
    if target.get('parent_id') != root:
        raise ValueError('Only a root-level segment can be placed; '
                         + repr(segment_id) + ' inherits its parent clip timing')
    old_start, old_end = span(target)
    start = old_start if start_ms is None else start_ms
    duration = (old_end - old_start) if duration_ms is None else duration_ms
    if (type(start) is not int or type(duration) is not int
            or start < 0 or duration <= 0):
        raise ValueError('start_ms must be nonnegative and duration_ms positive integer milliseconds')
    key = _timeline_key(target.get('attributes', {}))
    if key is not None:
        # Word timings are offsets from the segment start, so shortening it throws them outside.
        last = max((entry['end.ms'] for entry in target['attributes'][key]), default=0)
        if last > duration:
            raise ValueError('Word timing runs to %dms, past the requested %dms; '
                             'rewrite the text with update_caption_text first'
                             % (last, duration))
    placement = dict(target.get('layout', {}))
    placement.update(layout or {})
    layer = placement.get('layer', 0)
    if overlaps(occupied(index, root, target['type'] == 'AUDIO', segment_id),
                 layer, start, duration):
        raise ValueError('Layer %d already holds content in [%d, %d)'
                         % (layer, start, start + duration))
    if model.attach_with_params(segment_id, root, placement,
                                {'start.ms': start, 'duration.ms': duration}) != 0:
        raise ValueError('Cannot place segment: ' + repr(segment_id))
    warnings = []
    if (duration_ms is not None and target['type'] in ('AUDIO', 'VIDEO')
            and not _is_photo(target)):
        warnings.append('SOURCE_RANGE_UNVERIFIED: source length is unavailable; '
                        'the new duration was not checked against the real media.')
    return finish(model, draft, [], [segment_id], warnings)


def update_caption_text(draft: dict, segment_id: str, text: str, *,
                        words: Optional[Sequence[dict]] = None) -> dict:
    """Rewrite a caption's text and its timeline together so they stay in sync.

    content and caption_timeline/subtitle_timeline carry the same words twice,
    so update_material refuses to change content alone. This rewrites both.
    Without words the whole sentence becomes one entry spanning the segment.
    words are {text, "start.ms", "end.ms"} offsets from the segment start, in
    order and inside it, and their texts must join to text. Timing and layout
    are not changed here; use update_placement for those.
    Cloud style patches are clipped to the new text length; one that ends up
    covering nothing is dropped and reported in warnings.
    """
    if not isinstance(text, str) or not text.strip():
        raise ValueError('text must be a nonempty string')
    model, _, index = load(draft)
    target = index.get(segment_id)
    if target is None:
        raise ValueError('Segment not found: ' + repr(segment_id))
    attributes = target.get('attributes', {})
    key = _timeline_key(attributes)
    if key is None:
        raise ValueError(repr(segment_id) + ' has no caption timeline; '
                         'set content with update_material instead')
    start, end = span(target)
    duration = end - start
    if words is None:
        entries = [{'text': text, 'start.ms': 0, 'end.ms': duration}]
    else:
        entries, previous = [], 0
        for word in words:
            left, right = word['start.ms'], word['end.ms']
            if (type(left) is not int or type(right) is not int
                    or not previous <= left <= right <= duration):
                raise ValueError('Words must be ordered integer offsets within the segment')
            previous = left
            entries.append({'text': word['text'], 'start.ms': left, 'end.ms': right})
        if ''.join(item['text'] for item in entries) != text:
            raise ValueError('Word texts must join to the caption text')
    if model.set_attribute(segment_id, {'content': text, key: entries}) != 0:
        raise ValueError('Cannot update caption: ' + repr(segment_id))
    warnings = _clip_style_patches(model, segment_id, len(text))
    return finish(model, draft, [], [segment_id], warnings)
