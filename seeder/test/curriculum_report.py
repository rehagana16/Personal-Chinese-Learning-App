"""Print curriculum review tables; never writes to a database."""

import argparse
from pathlib import Path

from seeder.build import build_manifest
from seeder.sources import load_sources


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('report', choices=('glosses', 'order'))
    parser.add_argument('--limit', type=int, default=100)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
    manifest = build_manifest(source)
    characters = [atom for atom in manifest.atoms if atom.kind == 'character']
    if args.report == 'glosses':
        print('character\tlevel\treading\tsource\tmeaning')
        for atom in sorted(characters, key=lambda item: source.hsk_characters.index(item.form)):
            override = source.gloss_overrides.get(atom.form)
            origin = ('override' if override and override.gloss
                      else 'reading override' if override else 'rule')
            print(f'{atom.form}\t{source.hsk_levels[atom.form]}\t{atom.pinyin}\t{origin}\t{atom.meaning}')
        return
    print('rank\tcharacter\treading\tmeaning')
    for atom in sorted(characters, key=lambda item: item.rank)[:args.limit]:
        print(f'{atom.rank}\t{atom.form}\t{atom.pinyin}\t{atom.meaning}')


if __name__ == '__main__':
    main()
