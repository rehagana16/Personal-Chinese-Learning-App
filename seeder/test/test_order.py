import unittest
from pathlib import Path

from seeder.build import build_manifest
from seeder.models import SeedAtom, SeedEdge, SeedGraph, SourceData
from seeder.order import assign_order
from seeder.sources import load_sources


def geometry(count):
    return {'stroke_paths': ('M 0 0 L 1 0',) * count, 'stroke_medians': (((0, 0), (1, 0)),) * count}


class OrderTests(unittest.TestCase):
    def test_bottom_up_order_and_sound_introducers(self):
        atoms = (
            SeedAtom('stroke:horizontal', 'stroke', 'hanzi', '一', '横'),
            SeedAtom('stroke:vertical', 'stroke', 'hanzi', '丨', '竖'),
            SeedAtom('character:u4e00', 'character', 'hanzi', '一', '一', pinyin='yi1', **geometry(1)),
            SeedAtom('character:u5341', 'character', 'hanzi', '十', '十', pinyin='shi2', **geometry(2)),
            SeedAtom('initial:zero', 'initial', 'pinyin', 'Ø', 'Zero initial'),
            SeedAtom('initial:sh', 'initial', 'pinyin', 'sh', 'sh'),
            SeedAtom('final:i', 'final', 'pinyin', 'i', 'i'),
            SeedAtom('tone:1', 'tone', 'pinyin', '1', 'Tone 1'),
            SeedAtom('tone:2', 'tone', 'pinyin', '2', 'Tone 2'),
            SeedAtom('syllable:yi1', 'syllable', 'pinyin', 'yī', 'yī', pinyin='yi1'),
            SeedAtom('syllable:shi2', 'syllable', 'pinyin', 'shí', 'shí', pinyin='shi2'),
        )
        edges = (
            SeedEdge('character:u4e00', 'stroke:horizontal', 0, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('character:u5341', 'stroke:horizontal', 0, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('character:u5341', 'stroke:vertical', 1, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('syllable:yi1', 'initial:zero', 0, 'initial', ('hear',)),
            SeedEdge('syllable:yi1', 'final:i', 1, 'final', ('hear',)),
            SeedEdge('syllable:yi1', 'tone:1', 2, 'tone', ('hear',)),
            SeedEdge('syllable:shi2', 'initial:sh', 0, 'initial', ('hear',)),
            SeedEdge('syllable:shi2', 'final:i', 1, 'final', ('hear',)),
            SeedEdge('syllable:shi2', 'tone:2', 2, 'tone', ('hear',)),
        )
        source = SourceData(('十', '一'), {'十': 1, '一': 1}, {}, {}, {})
        ordered = {atom.id: atom for atom in assign_order(SeedGraph(atoms, edges), source).atoms}
        self.assertEqual(sorted(ordered, key=lambda atom_id: ordered[atom_id].rank), [
            'stroke:horizontal', 'character:u4e00', 'initial:zero', 'final:i', 'tone:1', 'syllable:yi1',
            'stroke:vertical', 'character:u5341', 'initial:sh', 'tone:2', 'syllable:shi2',
        ])
        self.assertEqual(ordered['syllable:yi1'].introduced_by, 'character:u4e00')
        self.assertEqual(ordered['final:i'].introduced_by, 'character:u4e00')
        self.assertEqual(ordered['tone:2'].introduced_by, 'character:u5341')
        self.assertIsNone(ordered['stroke:vertical'].introduced_by)

    def test_pinned_order_starts_with_the_simplest_characters(self):
        root = Path(__file__).resolve().parents[1]
        manifest = build_manifest(load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt'))
        self.assertEqual(sorted(atom.rank for atom in manifest.atoms), list(range(len(manifest.atoms))))
        first = sorted((atom for atom in manifest.atoms if atom.kind == 'character'), key=lambda atom: atom.rank)
        self.assertEqual([atom.form for atom in first[:3]], ['一', '二', '三'])
        self.assertEqual(min(manifest.atoms, key=lambda atom: atom.rank).id, 'stroke:horizontal')
        for atom in manifest.atoms:
            self.assertEqual(atom.introduced_by is not None, atom.track == 'pinyin', atom.id)


if __name__ == '__main__':
    unittest.main()
