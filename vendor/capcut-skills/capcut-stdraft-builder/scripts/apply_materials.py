"""Apply selected materials with the bundled builder; resources come from the caller."""
from typing import Literal, Optional, Sequence
from uuid import uuid4

from _draft import finish, load, next_free_layer, occupied, overlaps, span
from _materials import check_attribute_uri, check_segment_uri, text_style as normalize_text_style

__all__ = [
    'apply_video', 'apply_audio', 'apply_text', 'apply_text_template', 'apply_video_effect',
    'apply_filter', 'apply_transition',
]


def _add(model, index, root, kind, attrs, start, duration, layout=None):
    """Create a project-level material, allocating a free layer."""
    placement = dict(layout or {})
    if type(start) is not int or type(duration) is not int or start < 0 or duration <= 0:
        raise ValueError('start_ms must be nonnegative and duration_ms positive integer milliseconds')
    taken = occupied(index, root, kind == 'AUDIO')
    if placement.get('layer') is None:
        placement['layer'] = next_free_layer(taken, start, duration)
    elif overlaps(taken, placement['layer'], start, duration):
        # Builder check tolerates audio overlap; application preserves free layers.
        raise ValueError('Requested layer overlaps existing content')
    sid = kind.lower() + ':' + uuid4().hex
    if (model.create_segment(sid, kind) != 0 or model.set_attribute(sid, attrs) != 0
            or model.attach_with_params(sid, root, placement,
                                        {'start.ms': start, 'duration.ms': duration}) != 0):
        raise ValueError('Cannot apply material: ' + kind)
    return sid


def apply_video(
    draft: dict, *, source: str, start_ms: int, duration_ms: int,
    meta_type: Literal['video', 'photo'] = 'video',
    source_start_ms: int = 0, volume: float = 1.0, layer: Optional[int] = None,
) -> dict:
    """Append footage or a still image from a media URI such as "vid://<vid>".

    meta_type is the clip's own field: video for footage, photo for a still.
    Times are integer milliseconds; start_ms is project time, source_start_ms
    is the source offset. Volume is 0..4; layer defaults to the lowest one
    free for that interval, which is the main track when nothing overlaps.
    Nothing already on the timeline moves, so a busy layer raises instead of
    shifting the clips after it. No looping or source-length lookup.
    A still holds one frame for as long as it is placed, so any duration is
    valid and no source range is checked against it.
    """
    if meta_type not in ('video', 'photo'):
        raise ValueError('meta_type must be video or photo')
    source = check_segment_uri(source, 'VIDEO')
    if type(source_start_ms) is not int or source_start_ms < 0:
        raise ValueError('source_start_ms must be nonnegative integer milliseconds')
    model, root, index = load(draft)
    sid = _add(model, index, root, 'VIDEO', {
        'source': source, 'meta_type': meta_type,
        'start.ms': source_start_ms, 'volume': volume,
    }, start_ms, duration_ms, {'layer': layer})
    # An image has no source-length limit, so this warning is always false for it.
    warnings = [] if meta_type == 'photo' else [
        'SOURCE_RANGE_UNVERIFIED: source length is unavailable; '
        'requested video range was not checked against the real media.']
    return finish(model, draft, [sid], [], warnings)


def apply_audio(
    draft: dict, *, meta_type: Literal['MUSIC', 'SOUND'],
    start_ms: int, duration_ms: int, source: str,
    source_start_ms: int = 0, volume: float = 1.0, layer: Optional[int] = None,
) -> dict:
    """Append music/sound from a playable source URI such as "sid://<id>".

    meta_type is the segment's own field: MUSIC for background music, SOUND
    for a sound effect. Times are integer milliseconds; start_ms is project
    time, source_start_ms is the source offset. Volume is 0..4; layer defaults
    to automatic allocation. No looping or source-length lookup.
    """
    if meta_type not in ('MUSIC', 'SOUND'):
        raise ValueError('meta_type must be MUSIC or SOUND')
    source = check_segment_uri(source, 'AUDIO')
    if type(source_start_ms) is not int or source_start_ms < 0:
        raise ValueError('source_start_ms must be nonnegative integer milliseconds')
    model, root, index = load(draft)
    sid = _add(model, index, root, 'AUDIO', {
        'source': source, 'meta_type': meta_type,
        'start.ms': source_start_ms, 'volume': volume,
    }, start_ms, duration_ms, {'layer': layer})
    return finish(model, draft, [sid], [], [
        'SOURCE_RANGE_UNVERIFIED: source length is unavailable; requested audio range was not checked against the real media.'])


def apply_text(
    draft: dict, *, content: str, start_ms: int, duration_ms: int,
    layout: Optional[dict] = None, text_style: Optional[dict] = None,
) -> dict:
    """Append plain TEXT at a project interval in milliseconds.

    It carries no caption_timeline, so it is plain text rather than a caption;
    change its content later with update_material(content=...).
    text_style takes the same keys as apply_captions and likewise falls back
    to the default font and font size. layout is a dictionary with optional
    position_x/y, scale_x/y and layer; the default is centered with an
    automatic visual layer.
    """
    if not isinstance(content, str) or not content.strip():
        raise ValueError('content must be a nonempty string')
    model, root, index = load(draft)
    attrs = dict(normalize_text_style(text_style), content=content)
    sid = _add(model, index, root, 'TEXT', attrs, start_ms, duration_ms, layout)
    return finish(model, draft, [sid], [], [])


def apply_text_template(
    draft: dict, *, source: str, contents: Sequence[str],
    start_ms: int, duration_ms: int, layout: Optional[dict] = None,
) -> dict:
    """Append a template with slot-ordered text at a project interval in milliseconds.

    layout is a dictionary with optional position_x/y, scale_x/y and layer;
    the default uses centered unit scale and an automatic visual layer.
    Actual slot count is not verified.
    """
    if isinstance(contents, str) or not contents or any(not isinstance(v, str) for v in contents):
        raise ValueError('contents must be a non-empty sequence of strings')
    model, root, index = load(draft)
    sid = _add(model, index, root, 'TEXT_TEMPLATE', {
        'source': check_segment_uri(source, 'TEXT_TEMPLATE'), 'contents': list(contents),
    }, start_ms, duration_ms, layout)
    return finish(model, draft, [sid], [], [
        'TEMPLATE_SLOTS_UNVERIFIED: actual template slot count is not available locally.'])


def _apply_effect(draft, segment_type, attrs, start_ms, duration_ms):
    """Apply an effect as a standalone segment over a project interval."""
    model, root, index = load(draft)
    end = max((span(s)[1] for s in index.values() if s.get('parent_id') == root), default=0)
    if start_ms is None and duration_ms is None:
        start_ms, duration_ms = 0, end
    if start_ms is None or duration_ms is None or start_ms + duration_ms > end:
        raise ValueError('Provide both times within the project, or omit both')
    sid = _add(model, index, root, segment_type, attrs, start_ms, duration_ms)
    return finish(model, draft, [sid], [])


def apply_video_effect(
    draft: dict, *, source: str,
    start_ms: Optional[int] = None, duration_ms: Optional[int] = None,
) -> dict:
    """Append a video effect as a standalone segment on a project interval.

    Supply both times in milliseconds, or neither to cover the full project
    including audio. The effect gets its own track in the web editor, so the
    user can see, select, retime and remove it.
    Face effects use this same entry point; they are ordinary video effects.
    """
    return _apply_effect(draft, 'VIDEO_EFFECT',
                         {'source': check_segment_uri(source, 'VIDEO_EFFECT')},
                         start_ms, duration_ms)


def apply_filter(
    draft: dict, *, source: str, intensity: float = 1.0,
    start_ms: Optional[int] = None, duration_ms: Optional[int] = None,
) -> dict:
    """Append a filter with intensity 0..1; scope rules match apply_video_effect.

    Existing filters remain.
    """
    return _apply_effect(draft, 'COLOR_FILTER', {
        'source': check_segment_uri(source, 'COLOR_FILTER'), 'intensity': intensity,
    }, start_ms, duration_ms)


def apply_transition(
    draft: dict, *, source: str, from_segment_id: str,
    to_segment_id: str, duration_ms: int,
) -> dict:
    """Set/replace a transition between contiguous same-layer VIDEO clips.

    Duration is positive integer milliseconds and must fit both clips.
    Clips are never moved or trimmed.
    Only updated_segment_ids is populated; no segments are added.
    """
    model, root, index = load(draft)
    first, second = index.get(from_segment_id), index.get(to_segment_id)
    if any(s is None or s['type'] != 'VIDEO' or s.get('parent_id') != root for s in (first, second)):
        raise ValueError('Transition targets must be root VIDEO clips')
    lane = first.get('layout', {}).get('layer', 0)
    videos = sorted((s for s in index.values() if s['type'] == 'VIDEO'
                     and s.get('parent_id') == root and s.get('layout', {}).get('layer', 0) == lane),
                    key=lambda s: (span(s)[0], s['id']))
    position = videos.index(first)
    if position + 1 == len(videos) or videos[position + 1]['id'] != second['id'] or span(first)[1] != span(second)[0]:
        raise ValueError('Videos must be contiguous neighbors in the same layer')
    if (type(duration_ms) is not int or not 0 < duration_ms <= min(
            span(first)[1] - span(first)[0], span(second)[1] - span(second)[0])):
        raise ValueError('Transition needs a positive duration fitting both clips')
    if model.set_attribute(first['id'], {
            'transition': check_attribute_uri(source, 'transition'),
            'transition.duration.ms': duration_ms}) != 0:
        raise ValueError('Cannot set transition')
    return finish(model, draft, [], [first['id']])
