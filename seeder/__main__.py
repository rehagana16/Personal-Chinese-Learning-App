"""Explicit local mnemonic draft generation; Task 12 adds full seed orchestration."""

import argparse
from pathlib import Path

from seeder.build import build_manifest
from seeder.mnemonics import generate_mnemonic_draft
from seeder.sources import load_sources


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog='python -m seeder')
    commands = parser.add_subparsers(dest='action', required=True)
    generate = commands.add_parser('generate-mnemonics')
    generate.add_argument('--output', type=Path, required=True)
    generate.add_argument('command', nargs=argparse.REMAINDER,
                          help='local executable and arguments after --')
    args = parser.parse_args(argv)
    command = args.command[1:] if args.command[:1] == ['--'] else args.command
    if not command:
        parser.error('generate-mnemonics requires an explicit local command')
    root = Path(__file__).resolve().parent
    source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
    manifest = build_manifest(source)
    generate_mnemonic_draft(manifest.atoms, command, args.output)
    print(f'Wrote mnemonic draft for review: {args.output}')


if __name__ == '__main__':
    main()
