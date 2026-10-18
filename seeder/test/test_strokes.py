import unittest
from dataclasses import replace
from pathlib import Path

from seeder.hanzi import build_hanzi
from seeder.models import DictionaryRecord, GraphicsRecord, SeedContentError
from seeder.sources import load_sources
from seeder.strokes import STROKE_ATOMS, attach_strokes, classify_stroke, derived_stroke_letters, stroke_letters
from seeder.test.test_hanzi import source_for


TABLE = {'j': ('一', '横'), 'f': ('丨', '竖'), 's': ('丿', '撇'), 'l': ('㇏', '捺'),
         'k': ('丶', '点'), 'i': ('㇀', '提'), 'd': ('㇀', '点2')}
HORIZONTAL = ((0, 500), (1000, 500))
VERTICAL = ((500, 900), (500, 100))
LEFT_FALLING = ((500, 900), (100, 100))
RIGHT_FALLING = ((500, 600), (900, 100))


def glyph(character, *medians):
    return GraphicsRecord(character, ('M 0 0 L 400 0',) * len(medians), tuple(medians))


def stroke_source(targets, decompositions, graphics, orders, overrides=None, records=None):
    source = source_for(targets, decompositions)
    dictionary = {**source.dictionary, **(records or {})}
    return replace(source, dictionary=dictionary, graphics=graphics, stroke_orders=orders,
                   stroke_table=TABLE, stroke_overrides=overrides or {})


def graphic(character):
    return glyph(character, ((0, 0), (400.5, 0)), ((0, 0), (400.5, 0)))


class StrokeTests(unittest.TestCase):
    def test_basic_geometry(self):
        for median, expected in [
            ([(0, 0), (400, 0)], 'horizontal'),
            ([(0, 600), (0, 0)], 'vertical'),
            ([(500, 600), (100, 0)], 'left-falling'),
            ([(100, 600), (500, 0)], 'right-falling'),
            ([(100, 600), (160, 520)], 'dot'),
            ([(391, 701), (542, 554), (571, 512), (586, 460)], 'unknown'),
            ([(0, 600), (400, 600), (400, 0)], 'horizontal-turn'),
            ([(0, 0), (300, 200), (0, 500)], 'unknown'),
            ([], 'unknown'), ([(0, 0)], 'unknown'),
        ]:
            with self.subTest(median=median):
                self.assertEqual(classify_stroke(median), expected)

    def test_roles_duplicates_geometry_and_idempotence(self):
        graphics = {c: graphic(c) for c in '明日月'}
        source = stroke_source(('明', '日'), {'明': '⿰日月'}, graphics, {c: 'jj' for c in '明日月'})
        graph = build_hanzi(source)
        result = attach_strokes(graph, source)
        for role in ('character', 'component'):
            atom_id = f'{role}:u65e5'
            edges = [e for e in result.edges if e.parent_id == atom_id]
            self.assertEqual([e.slot_index for e in edges], [0, 1])
            self.assertEqual(edges[0].child_id, edges[1].child_id)
            self.assertTrue(all(e.layout == 'stroke-seq' for e in edges))
        for atom in result.atoms:
            if atom.form in graphics and atom.kind != 'stroke':
                self.assertEqual(atom.stroke_paths, graphics[atom.form].strokes)
                self.assertEqual(atom.stroke_medians, graphics[atom.form].medians)
        self.assertEqual(attach_strokes(result, source), result)
        self.assertTrue(all(a.stroke_paths is None for a in graph.atoms))

    def test_unknown_ids_overlay_and_cycles_fall_back(self):
        source = stroke_source(('甲', '乙', '丁'), {'甲': '⿰日？', '乙': '⿻一丨', '丁': '⿰丁一'},
                               {c: graphic(c) for c in '甲乙丁'}, {c: 'jj' for c in '甲乙丁'})
        graph = build_hanzi(source)
        result = attach_strokes(graph, source)
        self.assertEqual(len(result.edges), 6)
        self.assertFalse(any(e.parent_id == e.child_id for e in result.edges))
        self.assertTrue(any('cycle' in d for d in result.diagnostics))

    def test_missing_required_graphics_fails(self):
        for source in (source_for(('甲',), {}), source_for(('明',), {'明': '⿰日月'})):
            with self.assertRaises(SeedContentError):
                attach_strokes(build_hanzi(source), source)


class NamedStrokeTests(unittest.TestCase):
    def test_terminal_strokes_are_named_from_cnchar(self):
        source = stroke_source(('十',), {'十': '十'}, {'十': glyph('十', HORIZONTAL, VERTICAL)}, {'十': 'jf'})
        graph = attach_strokes(build_hanzi(source), source)
        edges = [(e.child_id, e.slot_index) for e in graph.edges if e.parent_id == 'character:u5341']
        self.assertEqual(edges, [('stroke:horizontal', 0), ('stroke:vertical', 1)])
        horizontal = next(atom for atom in graph.atoms if atom.id == 'stroke:horizontal')
        self.assertEqual((horizontal.form, horizontal.label, horizontal.meaning), ('一', '横', 'horizontal'))
        self.assertNotIn('stroke:unknown', {atom.id for atom in graph.atoms})

    def test_missing_component_names_come_from_host_matches(self):
        host = DictionaryRecord('江', '⿰氵工', ('jiāng',), None, None, ((0,), (0,), (0,), (1,), (1,), (1,)))
        source = stroke_source(('江',), {'氵': '氵', '工': '工'},
                               {'氵': glyph('氵', HORIZONTAL, HORIZONTAL, HORIZONTAL)},
                               {'江': 'kkijfj', '工': 'jfj'}, records={'江': host})
        self.assertEqual(derived_stroke_letters(source), {'氵': 'kki'})

    def test_tied_host_votes_need_an_override(self):
        first = DictionaryRecord('江', '⿰氵工', (), None, None, ((0,), (0,), (0,), (1,), (1,), (1,)))
        second = DictionaryRecord('汁', '⿰氵十', (), None, None, ((0,), (0,), (0,), (1,), (1,)))
        source = stroke_source(('氵',), {'氵': '氵'}, {'氵': glyph('氵', HORIZONTAL, HORIZONTAL, HORIZONTAL)},
                               {'江': 'kkijfj', '汁': 'kkfjf', '工': 'jfj', '十': 'jf'},
                               records={'江': first, '汁': second})
        self.assertEqual(derived_stroke_letters(source), {})
        with self.assertRaisesRegex(SeedContentError, 'stroke-name override'):
            attach_strokes(build_hanzi(source), source)
        fixed = replace(source, stroke_overrides={'氵': 'kki'})
        graph = attach_strokes(build_hanzi(fixed), fixed)
        self.assertEqual([e.child_id for e in graph.edges if e.parent_id == 'character:u6c35'],
                         ['stroke:dot', 'stroke:dot', 'stroke:rising'])

    def test_stroke_count_must_match_geometry(self):
        source = stroke_source(('十',), {'十': '十'}, {'十': glyph('十', HORIZONTAL, VERTICAL)}, {'十': 'j'})
        with self.assertRaisesRegex(SeedContentError, '1 stroke names for 2 strokes'):
            attach_strokes(build_hanzi(source), source)

    def test_geometry_disagreement_is_a_diagnostic(self):
        source = stroke_source(('十',), {'十': '十'}, {'十': glyph('十', HORIZONTAL, VERTICAL)}, {'十': 'ff'})
        graph = attach_strokes(build_hanzi(source), source)
        mismatches = [d for d in graph.structured_diagnostics if d.code == 'stroke-name-mismatch']
        self.assertEqual(len(mismatches), 1)
        self.assertEqual(mismatches[0].atom_ids, ('character:u5341', 'stroke:vertical'))

    def test_letters_without_a_geometry_family_are_not_cross_checked(self):
        source = stroke_source(('十',), {'十': '十'}, {'十': glyph('十', LEFT_FALLING, VERTICAL)}, {'十': 'df'})
        graph = attach_strokes(build_hanzi(source), source)
        self.assertEqual([d for d in graph.structured_diagnostics if d.code == 'stroke-name-mismatch'], [])

    def test_one_stroke_component_folds_into_its_stroke(self):
        source = stroke_source(('个',), {'个': '⿱人丨', '人': '人', '丨': '丨'},
                               {'个': glyph('个', LEFT_FALLING, RIGHT_FALLING, VERTICAL),
                                '人': glyph('人', LEFT_FALLING, RIGHT_FALLING), '丨': glyph('丨', VERTICAL)},
                               {'个': 'slf', '人': 'sl', '丨': 'f'})
        graph = attach_strokes(build_hanzi(source), source)
        self.assertNotIn('component:u4e28', {atom.id for atom in graph.atoms})
        self.assertEqual([e.child_id for e in graph.edges if e.parent_id == 'character:u4e2a'],
                         ['component:u4eba', 'stroke:vertical'])


class PinnedStrokeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        cls.source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        cls.graph = attach_strokes(build_hanzi(cls.source), cls.source)

    def test_golden_stroke_names(self):
        derived = derived_stroke_letters(self.source)
        expected = {'一': 'j', '人': 'sl', '口': 'fcj', '女': 'msj', '马': 'czj', '小': 'gsk',
                    '水': 'gesl', '七': 'ju', '扌': 'jgi', '艹': 'jff', '宀': 'kde',
                    '無': 'sjjffffjdkkk', '氺': 'gkisk'}
        for form, letters in expected.items():
            self.assertEqual(stroke_letters(self.source, form, derived), letters, form)

    def test_every_stroke_is_named(self):
        stroke_ids = {atom.id for atom in self.graph.atoms if atom.kind == 'stroke'}
        self.assertNotIn('stroke:unknown', stroke_ids)
        self.assertTrue(stroke_ids <= {f'stroke:{suffix}' for suffix, _, _ in STROKE_ATOMS.values()})
        self.assertGreaterEqual(len(stroke_ids), 20)
        mismatches = [d for d in self.graph.structured_diagnostics if d.code == 'stroke-name-mismatch']
        self.assertLessEqual(len(mismatches), 5)


if __name__ == '__main__':
    unittest.main()
