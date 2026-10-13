"""Load authentic pinned content into the explicitly guarded browser test database."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlparse

import psycopg

from seeder.build import build_manifest
from seeder.load import load_manifest
from seeder.models import AudioManifest
from seeder.sources import load_sources
from seeder.writing_references import build_writing_references


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--audio-dir', required=True, type=Path)
    args = parser.parse_args()
    test_url = os.environ.get('TEST_DATABASE_URL')
    if not test_url or test_url == os.environ.get('DATABASE_URL') or not urlparse(test_url).path.endswith('_test'):
        raise RuntimeError('TEST_DATABASE_URL must name a distinct _test database')
    if not args.audio_dir.is_absolute():
        parser.error('--audio-dir must be absolute')
    root = Path(__file__).resolve().parents[1]
    source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
    manifest = build_manifest(source)
    references = build_writing_references(manifest, source)
    readings = {atom.id: atom.pinyin for atom in manifest.atoms if atom.kind == 'syllable'}
    basenames = {atom_id: 'test-' + hashlib.sha256(reading.encode()).hexdigest()[:20]
                 for atom_id, reading in readings.items()}
    for atom in manifest.atoms:
        if atom.kind == 'character' and atom.pinyin:
            basenames[atom.id] = basenames[f'syllable:{atom.pinyin}']
    roots = {atom.id for atom in manifest.atoms if atom.kind in ('initial', 'final', 'tone')}
    for edge in sorted(manifest.edges, key=lambda item: (item.parent_id, item.slot_index)):
        if edge.parent_id in readings and edge.child_id in roots:
            basenames.setdefault(edge.child_id, basenames[edge.parent_id])
    clip = subprocess.run([os.environ.get('FFMPEG_PATH', 'ffmpeg'), '-nostdin',
                           '-hide_banner', '-loglevel', 'error', '-f', 'lavfi',
                           '-i', 'sine=frequency=440:duration=0.25', '-ar', '22050',
                           '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '160k',
                           '-f', 'mp3', 'pipe:1'], check=True, capture_output=True, timeout=30).stdout
    args.audio_dir.mkdir(parents=True, exist_ok=True)
    for basename in set(basenames.values()):
        (args.audio_dir / f'{basename}.mp3').write_bytes(clip)
    with psycopg.connect(test_url) as connection:
        load_manifest(connection, manifest, AudioManifest(basenames), writing_references=references)
    print(json.dumps({'digest': manifest.digest, 'atoms': manifest.atom_count,
                      'references': len(references), 'audioMappings': len(basenames),
                      'audioDir': str(args.audio_dir)}))


if __name__ == '__main__':
    main()
