#!/usr/bin/env python3
"""Inspect shot exports and assemble a new draft through existing atomic functions."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from fractions import Fraction

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'capcut-stdraft-builder/scripts'))
from _draft import load
from apply_materials import apply_audio, apply_transition, apply_video
from apply_captions import apply_captions


def integer(value, name, minimum=0):
    """Validate frame counts and dimensions at the project-input boundary."""
    if type(value) is not int or value < minimum:
        raise ValueError('%s must be an integer >= %s' % (name, minimum))
    return value


def milliseconds(frame, fps):
    """Round absolute frame boundaries once, avoiding cumulative millisecond drift."""
    return (frame * 2000 + fps) // (2 * fps)


def audio_duration_ms(item, fps):
    """Preserve measured audio endings between picture frames without clipping or inventing padding."""
    if 'duration_ms' in item:
        return item['duration_ms']
    start = item['start_frame']
    return milliseconds(start + item['duration_frames'], fps) - milliseconds(start, fps)


def local_file(root, relative):
    """Resolve a portable project asset without escaping through paths or symlinks."""
    path = (root / relative).resolve()
    if root not in path.parents or not path.is_file():
        raise ValueError('Expected an existing file inside the project: %s' % relative)
    return path


def digest(path):
    """Fingerprint source/export bytes so an old inspection cannot approve a new file."""
    value = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            value.update(block)
    return value.hexdigest()


def read_project(path):
    """Validate one shot timeline and the audio ranges it owns."""
    project = json.loads(path.read_text())
    if project.get('schema_version') != 1:
        raise ValueError('Unsupported project schema_version')
    for field in ('width', 'height', 'fps'):
        integer(project[field], field, 1)
    if project.get('mode') not in ('voice-led', 'text-led', 'silent'):
        raise ValueError('Choose mode: voice-led, text-led, or silent')
    shots = project['shots']
    if not shots:
        raise ValueError('The project needs at least one shot')
    seen, cursor = set(), 0
    for kind, items in (('video', shots), ('audio', project.get('audio', []))):
        for item in items:
            key = item['id']
            if not isinstance(key, str) or not key or key in seen:
                raise ValueError('Media ids must be non-empty and unique')
            seen.add(key)
            field = 'duration_frames'
            if kind == 'audio' and 'duration_ms' in item:
                if 'duration_frames' in item:
                    raise ValueError('Audio duration_ms and duration_frames are mutually exclusive')
                field = 'duration_ms'
            integer(item[field], key + '.' + field, 1)
    for shot in shots:
        integer(shot.get('in_frame', 0), shot['id'] + '.in_frame')
        if 'entry' in shot:
            local_file(path.parent, shot['entry'])
        cursor += shot['duration_frames']
    for audio in project.get('audio', []):
        integer(audio['start_frame'], audio['id'] + '.start_frame')
        integer(audio.get('source_start_ms', 0), audio['id'] + '.source_start_ms')
        if milliseconds(audio['start_frame'], project['fps']) + audio_duration_ms(audio, project['fps']) > milliseconds(cursor, project['fps']):
            raise ValueError('Audio extends past the shot timeline: ' + audio['id'])
        if audio.get('role') not in ('voice', 'music', 'sound'):
            raise ValueError('Audio role must be voice, music or sound')
        source = audio.get('source')
        if not audio.get('file') and not source:
            raise ValueError('Audio requires a local file or a real returned audio source')
        if source and not source.startswith(('sid://', 'vid://')):
            raise ValueError('Audio source must be a returned sid:// or vid:// URI')
        if audio.get('file') and source and not source.startswith('vid://'):
            raise ValueError('Only public-ready VOD audio may also retain a local review file')
    voices = {a['id'] for a in project.get('audio', []) if a['role'] == 'voice'}
    if project['mode'] == 'voice-led' and not voices:
        raise ValueError('A voice-led project needs a real voice asset')
    if project['mode'] == 'silent' and (project.get('audio') or any(s.get('volume', 0) for s in shots)):
        raise ValueError('A silent project cannot contain audible tracks')
    captions = project.get('captions', [])
    if type(project.get('captions_enabled', True)) is not bool:
        raise ValueError('captions_enabled must be a boolean')
    if project.get('captions_enabled') is False and captions:
        raise ValueError('captions_enabled:false conflicts with caption groups')
    for caption in captions:
        key = caption['id']
        if not isinstance(key, str) or not key or key in seen:
            raise ValueError('Caption/media ids must be non-empty and unique')
        seen.add(key)
        if caption['audio_id'] not in {a['id'] for a in project.get('audio', [])}:
            raise ValueError('Caption audio_id must reference an audio clip')
        local_file(path.parent, caption['file'])
    if project['mode'] == 'voice-led' and project.get('captions_enabled', True):
        if not voices.issubset({c['audio_id'] for c in captions}):
            raise ValueError('Every voice needs captions, or an explicit captions_enabled:false decision')
    return project


def inspect_project(path, project):
    """Decode/probe local media and verify frame, canvas and source-range contracts."""
    records = []
    fps = project['fps']
    for kind, items in (('video', project['shots']), ('audio', project.get('audio', []))):
        for item in items:
            if 'file' not in item:
                required = item.get('source_start_ms', 0) + audio_duration_ms(item, fps)
                if integer(item['source_duration_ms'], 'source_duration_ms', 1) < required:
                    raise ValueError('Source audio is shorter than its requested range: ' + item['id'])
                continue
            file = local_file(path.parent, item['file'])
            result = subprocess.run([
                'ffprobe', '-v', 'error', '-count_frames', '-show_streams',
                '-show_format', '-of', 'json', str(file),
            ], capture_output=True, text=True, check=True)
            if result.stderr.strip():
                raise ValueError('Media decode failed: ' + item['file'])
            info = json.loads(result.stdout)
            streams = info['streams']
            matching = [s for s in streams if s['codec_type'] == kind]
            if not matching:
                raise ValueError('Missing %s stream: %s' % (kind, item['file']))
            stream = matching[0]
            duration = Fraction(stream.get('duration') or info['format']['duration']) * 1000
            record = {'id': item['id'], 'file': item['file'], 'sha256': digest(file),
                      'duration_ms': float(duration), 'kind': kind,
                      'has_audio': any(s['codec_type'] == 'audio' for s in streams)}
            if kind == 'video':
                actual_fps = Fraction(stream['avg_frame_rate'])
                frames = int(stream['nb_read_frames'])
                if (stream['width'], stream['height'], actual_fps) != (project['width'], project['height'], fps):
                    raise ValueError('Shot dimensions/fps differ from project: ' + item['id'])
                if frames < item.get('in_frame', 0) + item['duration_frames']:
                    raise ValueError('Shot contains too few decoded frames: ' + item['id'])
                record.update(width=stream['width'], height=stream['height'], fps=str(actual_fps), frames=frames)
                if item.get('volume', 0) and not record['has_audio']:
                    raise ValueError('Shot requests embedded sound but has no audio stream: ' + item['id'])
            elif duration + 1 < item.get('source_start_ms', 0) + audio_duration_ms(item, fps):
                raise ValueError('Audio is shorter than its requested source range: ' + item['id'])
            records.append(record)
    return {'schema_version': 1, 'project_sha256': digest(path), 'media': records}


def assemble_project(path, project, report, uploads):
    """Build a new draft, retaining a sidecar mapping rather than custom draft metadata."""
    if report['project_sha256'] != digest(path):
        raise ValueError('Project changed after inspection; inspect it again before upload')
    records = {r['id']: r for r in report['media']}
    uploaded = {}
    for item in uploads['results']:
        if item.get('vid') and item.get('setPublic', {}).get('success') is True:
            file = Path(item['file']).resolve()
            if file in uploaded:
                raise ValueError('Ambiguous uploaded file: ' + str(file))
            uploaded[file] = item['vid']
    fps = project['fps']
    draft = {'version': '0.1.0', 'segments': [{
        'id': 'draft', 'type': 'DRAFT', 'attributes': {
            'width': project['width'], 'height': project['height'], 'ratio_type': 'custom'},
    }]}
    mapping, warnings, cursor = {}, [], 0
    for kind, items in (('video', project['shots']), ('audio', project.get('audio', []))):
        for item in items:
            start = cursor if kind == 'video' else item['start_frame']
            start_ms = milliseconds(start, fps)
            duration_ms = (milliseconds(start + item['duration_frames'], fps) - start_ms
                           if kind == 'video' else audio_duration_ms(item, fps))
            if duration_ms <= 0:
                raise ValueError('Clip range is shorter than one millisecond: ' + item['id'])
            source = item.get('source')
            record = None
            if item.get('file'):
                file = local_file(path.parent, item['file'])
                record = records[item['id']]
                if record['file'] != item['file'] or record['sha256'] != digest(file):
                    raise ValueError('Media changed after inspection: ' + item['id'])
                if not source:
                    if file not in uploaded:
                        raise ValueError('Missing finalized upload: ' + item['id'])
                    source = 'vid://' + uploaded[file]
            else:
                prefix = 'CATALOG_METADATA_ONLY' if source.startswith('sid://') else 'VOD_METADATA_ONLY'
                warnings.append(prefix + ': confirm playback/mix in CapCut: ' + item['id'])
            source_start = (milliseconds(item.get('in_frame', 0), fps) if kind == 'video'
                            else item.get('source_start_ms', 0))
            if kind == 'video':
                result = apply_video(draft, source=source, start_ms=start_ms, duration_ms=duration_ms,
                                     source_start_ms=source_start, volume=item.get('volume', 0), layer=0)
                cursor += item['duration_frames']
            else:
                result = apply_audio(draft, source=source, start_ms=start_ms, duration_ms=duration_ms,
                                     source_start_ms=source_start, volume=item.get('volume', 1),
                                     meta_type='MUSIC' if item['role'] == 'music' else 'SOUND')
            draft = result['draft']
            # The inspector verified local ranges; catalog ranges use supplied search metadata.
            warnings.extend(w for w in result['warnings'] if not w.startswith('SOURCE_RANGE_UNVERIFIED:'))
            mapping[item['id']] = {'kind': kind, 'segment_ids': result['added_segment_ids'],
                                   'source': source, 'start_ms': start_ms, 'duration_ms': duration_ms,
                                   'source_start_ms': source_start}
            if record:
                mapping[item['id']].update(file=item['file'], sha256=record['sha256'])
            if 'entry' in item:
                mapping[item['id']]['entry'] = item['entry']
    for item in project.get('captions', []):
        target = mapping[item['audio_id']]
        data = json.loads(local_file(path.parent, item['file']).read_text())
        resource = {'resource_id': item['audio_id'], 'utterances': data['utterances']}
        result = apply_captions(draft, [resource], bindings={item['audio_id']: target['segment_ids']},
                                text_style=item.get('text_style'), layout=item.get('layout'))
        if not result['added_segment_ids'] or result['warnings']:
            raise ValueError('Caption coverage needs repair: %s' % result['warnings'])
        draft = result['draft']
        mapping[item['id']] = {'kind': 'captions', 'segment_ids': result['added_segment_ids'],
                               'audio_id': item['audio_id'], 'file': item['file']}
    for item in project.get('transitions', []):
        result = apply_transition(draft, source=item['source'],
                                  from_segment_id=mapping[item['from']]['segment_ids'][0],
                                  to_segment_id=mapping[item['to']]['segment_ids'][0],
                                  duration_ms=milliseconds(integer(item['duration_frames'], 'transition frames', 1), fps))
        draft = result['draft']
    model, _, _ = load(draft)
    check = model.check()
    if not check['valid']:
        raise ValueError(check)
    return draft, {'schema_version': 1, 'project_sha256': digest(path),
                   'duration_ms': milliseconds(cursor, fps), 'items': mapping,
                   'warnings': warnings, 'check_result': check}


def main():
    """Write inspection or initial-draft artifacts without replacing earlier outputs."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=('inspect', 'assemble'))
    parser.add_argument('--project', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--media', type=Path)
    parser.add_argument('--uploads', type=Path)
    args = parser.parse_args()
    path = args.project.resolve()
    project = read_project(path)
    if args.output.exists():
        raise ValueError('Output already exists; preserve it and choose a new output path')
    if args.command == 'inspect':
        result = inspect_project(path, project)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
        print(json.dumps({'media_report': str(args.output.resolve()), 'count': len(result['media'])}))
    else:
        if not args.media or not args.uploads:
            parser.error('assemble requires --media and --uploads')
        draft, mapping = assemble_project(path, project, json.loads(args.media.read_text()),
                                           json.loads(args.uploads.read_text()))
        args.output.mkdir(parents=True)
        for name, value in (('draft.json', draft), ('mapping.json', mapping)):
            (args.output / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
        print(json.dumps({'draft': str((args.output / 'draft.json').resolve()),
                          'mapping': str((args.output / 'mapping.json').resolve()),
                          'duration_ms': mapping['duration_ms'], 'warnings': mapping['warnings']}))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
