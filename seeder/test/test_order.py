import unittest
from pathlib import Path

from seeder.build import build_manifest
from seeder.models import SeedAtom, SeedEdge, SeedGraph, SourceData
from seeder.order import assign_order
from seeder.sources import load_sources


def geometry(count):
    return {'stroke_paths': ('M 0 0 L 1 0',) * count, 'stroke_medians': (((0, 0), (1, 0)),) * count}


def assert_first_character_introduces_each_sound(case, atoms):
    """Each syllable follows, and is introduced by, the first-ranked character that reads it."""
    atoms = list(atoms)
    by_id = {atom.id: atom for atom in atoms}
    first: dict[str, SeedAtom] = {}
    for atom in sorted((atom for atom in atoms if atom.kind == 'character'), key=lambda atom: atom.rank):
        first.setdefault(atom.pinyin, atom)
    for syllable in (atom for atom in atoms if atom.kind == 'syllable'):
        case.assertIn(syllable.pinyin, first, syllable.id)
        case.assertEqual(syllable.introduced_by, first[syllable.pinyin].id, syllable.id)
        case.assertGreater(syllable.rank, by_id[syllable.introduced_by].rank, syllable.id)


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

    def test_a_character_first_ranked_as_a_part_introduces_its_sound_right_after_it(self):
        atoms = (
            SeedAtom('stroke:a', 'stroke', 'hanzi', 'a', 'a'),
            SeedAtom('stroke:b', 'stroke', 'hanzi', 'b', 'b'),
            SeedAtom('stroke:c', 'stroke', 'hanzi', 'c', 'c'),
            SeedAtom('stroke:d', 'stroke', 'hanzi', 'd', 'd'),
            SeedAtom('character:you4', 'character', 'hanzi', '又', '又', pinyin='you4', **geometry(1)),
            SeedAtom('character:you3', 'character', 'hanzi', '友', '友', pinyin='you3', **geometry(2)),
            SeedAtom('character:right', 'character', 'hanzi', '右', '右', pinyin='you4', **geometry(3)),
            SeedAtom('initial:zero', 'initial', 'pinyin', 'Ø', 'Zero initial'),
            SeedAtom('final:ou', 'final', 'pinyin', 'ou', 'ou'),
            SeedAtom('tone:3', 'tone', 'pinyin', '3', 'Tone 3'),
            SeedAtom('tone:4', 'tone', 'pinyin', '4', 'Tone 4'),
            SeedAtom('syllable:you3', 'syllable', 'pinyin', 'yǒu', 'yǒu', pinyin='you3'),
            SeedAtom('syllable:you4', 'syllable', 'pinyin', 'yòu', 'yòu', pinyin='you4'),
        )
        edges = (
            SeedEdge('character:you4', 'stroke:a', 0, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('character:you3', 'stroke:b', 0, 'component', ('recognize',)),
            SeedEdge('character:you3', 'character:you4', 1, 'component', ('recognize',)),
            SeedEdge('character:right', 'stroke:a', 0, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('character:right', 'stroke:c', 1, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('character:right', 'stroke:d', 2, 'stroke-seq', ('recognize', 'write')),
            SeedEdge('syllable:you3', 'initial:zero', 0, 'initial', ('hear',)),
            SeedEdge('syllable:you3', 'final:ou', 1, 'final', ('hear',)),
            SeedEdge('syllable:you3', 'tone:3', 2, 'tone', ('hear',)),
            SeedEdge('syllable:you4', 'initial:zero', 0, 'initial', ('hear',)),
            SeedEdge('syllable:you4', 'final:ou', 1, 'final', ('hear',)),
            SeedEdge('syllable:you4', 'tone:4', 2, 'tone', ('hear',)),
        )
        # 又 is level 2 but is first ranked as a part of the level-1 character 友.
        source = SourceData(('友', '右', '又'), {'友': 1, '右': 1, '又': 2}, {}, {}, {})
        ordered = {atom.id: atom for atom in assign_order(SeedGraph(atoms, edges), source).atoms}
        self.assertEqual(sorted(ordered, key=lambda atom_id: ordered[atom_id].rank), [
            'stroke:b', 'stroke:a', 'character:you4', 'initial:zero', 'final:ou', 'tone:4', 'syllable:you4',
            'character:you3', 'tone:3', 'syllable:you3',
            'stroke:c', 'stroke:d', 'character:right',
        ])
        self.assertEqual(ordered['syllable:you4'].introduced_by, 'character:you4')
        self.assertEqual(ordered['initial:zero'].introduced_by, 'character:you4')
        self.assertEqual(ordered['syllable:you3'].introduced_by, 'character:you3')
        self.assertEqual(ordered['tone:3'].introduced_by, 'character:you3')
        assert_first_character_introduces_each_sound(self, ordered.values())

    def test_pinned_order_starts_with_the_simplest_characters(self):
        root = Path(__file__).resolve().parents[1]
        manifest = build_manifest(load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt'))
        self.assertEqual(sorted(atom.rank for atom in manifest.atoms), list(range(len(manifest.atoms))))
        first = sorted((atom for atom in manifest.atoms if atom.kind == 'character'), key=lambda atom: atom.rank)
        self.assertEqual([atom.form for atom in first[:3]], ['一', '二', '三'])
        self.assertEqual(min(manifest.atoms, key=lambda atom: atom.rank).id, 'stroke:horizontal')
        for atom in manifest.atoms:
            self.assertEqual(atom.introduced_by is not None, atom.track == 'pinyin', atom.id)
        assert_first_character_introduces_each_sound(self, manifest.atoms)


if __name__ == '__main__':
    unittest.main()
