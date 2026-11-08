"""Commands for the pinned, one-shot curriculum pipeline."""

import argparse
import json
import os
from pathlib import Path

import psycopg

from seeder.audio import render_audio
from seeder.build import build_manifest
from seeder.load import load_manifest
from seeder.mnemonics import generate_mnemonic_draft, load_mnemonics
from seeder.sources import load_sources
from seeder.voice import ensure_voice
from seeder.writing_references import build_writing_references


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog='python -m seeder')
    commands = parser.add_subparsers(dest='action', required=True)
    generate = commands.add_parser('generate-mnemonics')
    generate.add_argument('--output', type=Path, required=True)
    generate.add_argument('command', nargs=argparse.REMAINDER,
                          help='local executable and arguments after --')
    seed = commands.add_parser('seed')
    seed.add_argument('--voice-dir', type=Path, default=Path('/voice-cache'))
    seed.add_argument('--audio-dir', type=Path, default=Path('/audio'))
    seed.add_argument('--mnemonics', type=Path)
    seed.add_argument('--reset-progress', action='store_true',
                      help='delete learner progress when the curriculum graph changes')
    args = parser.parse_args(argv)
    root = Path(__file__).resolve().parent
    source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
    if args.action == 'generate-mnemonics':
        manifest = build_manifest(source)
        command = args.command[1:] if args.command[:1] == ['--'] else args.command
        if not command:
            parser.error('generate-mnemonics requires an explicit local command')
        generate_mnemonic_draft(manifest.atoms, command, args.output)
        print(f'Wrote mnemonic draft for review: {args.output}')
        return

    database_url = os.environ.get('DATABASE_URL')
    if not database_url:
        parser.error('DATABASE_URL is required')
    base_manifest = build_manifest(source)
    mnemonics = load_mnemonics(args.mnemonics, base_manifest.atoms)
    manifest = build_manifest(source, mnemonics) if mnemonics else base_manifest
    writing_references = build_writing_references(manifest, source)
    voice_path = ensure_voice(args.voice_dir)
    audio = render_audio(manifest, voice_path, args.audio_dir)
    missing = sorted({basename for basename in audio.basenames.values()
                      if not (args.audio_dir / f'{basename}.mp3').is_file()})
    if missing:
        raise RuntimeError(f'Missing rendered audio: {missing[:5]} ({len(missing)} total)')
    with psycopg.connect(database_url) as connection:
        result = load_manifest(connection, manifest, audio, writing_references=writing_references,
                               reset_progress=args.reset_progress)
    print(json.dumps({
        'atoms': result.atom_count, 'edges': result.edge_count,
        'audioMappings': result.audio_count,
        'clips': len(set(audio.basenames.values())),
        'missingAudio': len(missing), 'contentDigest': manifest.digest,
        'changed': result.changed, 'progressReset': result.progress_reset,
        'diagnostics': manifest.diagnostics,
    }, ensure_ascii=False))


if __name__ == '__main__':
    main()
