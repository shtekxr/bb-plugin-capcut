"""Apply source-timed captions using the bundled builder; no external dependencies."""
import math
from fractions import Fraction
from typing import Mapping, Optional, Sequence
from uuid import uuid4

from _draft import finish, load, next_free_layer, span
from _materials import text_style as normalize_text_style

__all__ = ["apply_captions"]


def _clip_mapping(segment, original):
    """Map constant-speed clips; original endpoints limit the retained source."""
    attrs = original.get('attributes', {})
    if attrs.get('curve_speed') or any(attrs.get(k) for k in (
            'reverse', 'is_reverse', 'is_reversed', 'reversed')):
        raise ValueError('Curve speed/reverse caption mapping is unsupported')
    speed = Fraction(str(attrs.get('speed', 1)))
    start, end = span(segment)
    source_start = int(segment.get('attributes', {}).get('start.ms', 0))
    if speed <= 0 or source_start < 0 or end <= start:
        raise ValueError('Clip speed and source/project intervals must be positive')
    # Builder-derived duration is not authoritative source length.
    source_end = source_start + (end - start) * speed
    if 'end.ms' in attrs:
        source_end = min(source_end, Fraction(str(attrs['end.ms'])))
    if source_end <= source_start:
        raise ValueError('Source end must be after source start')
    return source_start, source_end, start, end, speed


def _map_time(value, mapping):
    """Map one source timestamp using constant playback speed, rounded down."""
    source_start, _, target_start, _, speed = mapping
    return target_start + math.floor((value - source_start) / speed)


def _subtitle(utterance, mapping, warnings):
    """Clip/map one utterance and preserve zero-duration inter-word separators."""
    source_start, source_end, target_start, target_end, _ = mapping
    if not 0 <= utterance['start_time'] < utterance['end_time']:
        raise ValueError('Caption start/end must form a positive source interval')
    left = max(utterance['start_time'], source_start)
    right = min(utterance['end_time'], source_end)
    if left >= right:
        return None
    start = max(target_start, _map_time(left, mapping))
    end = min(target_end, _map_time(right, mapping))
    if start >= end:
        warnings.append('EMPTY_MAPPED_UTTERANCE: skipped an interval shorter than one mapped millisecond.')
        return None
    words = utterance.get('words', [])
    clipped = left != utterance['start_time'] or right != utterance['end_time']
    if clipped and not words:
        raise ValueError('Cannot trim sentence text without word timing')
    entries = []
    dropped_word = False
    previous = utterance['start_time']
    for word in words:
        ws, we = word['start_time'], word['end_time']
        if not previous <= ws <= we <= utterance['end_time']:
            raise ValueError('Words must be ordered within their utterance')
        previous = ws
        separator = ws == we
        if separator:
            if not left <= ws <= right:
                continue
            a = b = max(start, min(end, _map_time(ws, mapping)))
        else:
            if max(ws, left) >= min(we, right):
                continue
            a = max(start, _map_time(max(ws, left), mapping))
            b = min(end, _map_time(min(we, right), mapping))
            if a >= b:
                warnings.append('EMPTY_MAPPED_WORD: skipped a word shorter than one mapped millisecond.')
                dropped_word = True
                continue
        entries.append((separator, {'text': word['text'], 'start.ms': a - start, 'end.ms': b - start}))
    if clipped or dropped_word:
        # Keep separators only between retained timed words.
        while entries and entries[0][0]:
            entries.pop(0)
        while entries and entries[-1][0]:
            entries.pop()
    if words and not entries:
        return None
    retained_text = ''.join(item['text'] for _, item in entries)
    content = retained_text.strip() if clipped or dropped_word else utterance['text']
    attrs = {'content': content}
    if entries:
        attrs['caption_timeline'] = [item for _, item in entries]
    return start, end - start, attrs


def apply_captions(draft: dict, captions: Sequence[dict], *,
                   bindings: Mapping[str, Sequence[str]],
                   layout: Optional[dict] = None,
                   text_style: Optional[dict] = None) -> dict:
    """Append source captions to the bound VIDEO/AUDIO clips.

    Each resource has vid or resource_id, and utterances (possibly empty).
    For workspace resources, pass only one workspace per call. Utterances
    contain text, start_time, end_time and optional words with the same fields;
    all input times are source-relative milliseconds. bindings maps each
    vid (without vid://) or resource_id to its verified clip IDs.
    Constant-speed mapping clips to the retained source interval; curve speed
    and reverse are unsupported. Clipped sentences need word timing.
    Captions become TEXT segments carrying caption_timeline. Word times are
    relative to each caption; without words, a caption uses one whole-sentence
    entry.
    text_style accepts font, flower, font_size, alignment (0=left, 1=center,
    2=right, 3=top, 4=bottom), line_max_width, text_color, border_color,
    border_width and border_alpha. A caption falls back to DEFAULT_FONT
    ("vimo://7317175475195875841") and DEFAULT_FONT_SIZE (6) when they are
    absent, because the cloud otherwise substitutes a font that will not
    render; still choose them per scene rather than relying on the fallback.
    font and flower take full "vimo://<id>" URIs; other values pass through to
    the builder. To style captions that already exist, use update_material /
    unset_attribute instead.
    Style cannot override caption content or timing. No automatic line splitting.
    layout accepts position_x/y, scale_x/y and layer; default position_y=-0.7,
    with one automatically chosen visual layer shared by every caption of the
    call, so captions overlapping in time fail the layer check. Existing
    captions remain.
    """
    style = normalize_text_style(text_style)
    resource_ids = [item.get('vid') or item['resource_id'] for item in captions]
    bound_ids = [sid for ids in bindings.values() for sid in ids]
    if (len(set(resource_ids)) != len(resource_ids) or set(resource_ids) != set(bindings)
            or any(not ids for ids in bindings.values()) or len(set(bound_ids)) != len(bound_ids)):
        raise ValueError('Each resource needs a unique binding and each clip may be bound once')
    model, root, index = load(draft)
    originals = {s['id']: s for s in draft['segments']}
    occupied = [(s.get('layout', {}).get('layer', 0), *span(s))
                for s in index.values() if s.get('parent_id') == root and s['type'] != 'AUDIO']
    subtitles, warnings = [], []
    for resource in captions:
        rid = resource.get('vid') or resource['resource_id']
        for clip_id in bindings[rid]:
            clip = index.get(clip_id)
            if (clip is None or clip['type'] not in ('VIDEO', 'AUDIO')
                    or clip.get('parent_id') != root
                    or clip.get('attributes', {}).get('meta_type') == 'photo'):
                raise ValueError('Caption target must be a root VIDEO/AUDIO clip: ' + clip_id)
            mapping = _clip_mapping(clip, originals[clip_id])
            before = len(subtitles)
            for utterance in resource['utterances']:
                subtitle = _subtitle(utterance, mapping, warnings)
                if subtitle is not None:
                    subtitles.append((clip_id, *subtitle))
            if len(subtitles) == before:
                warnings.append('NO_CAPTIONS_APPLIED: resource %s has no retained captions for segment %s.' % (rid, clip_id))
    placement = dict({'position_y': -0.7} if layout is None else layout)
    if placement.get('layer') is None:
        # One layer for the whole call keeps every caption on a single track.
        placement['layer'] = max([0] + [next_free_layer(occupied, start, duration)
                                        for _, start, duration, _ in subtitles])
    added = []
    for clip_id, start, duration, attrs in subtitles:
        attrs.setdefault('caption_timeline', [
            {'text': attrs['content'], 'start.ms': 0, 'end.ms': duration}])
        attrs.update(style)
        sid = 'text:' + uuid4().hex
        if (model.create_segment(sid, 'TEXT') != 0
                or model.set_attribute(sid, attrs) != 0
                or model.attach_with_params(sid, root, placement,
                    {'start.ms': start, 'duration.ms': duration}) != 0):
            raise ValueError('Cannot create subtitle for clip: ' + clip_id)
        added.append(sid)
    return finish(model, draft, added, [], warnings)
