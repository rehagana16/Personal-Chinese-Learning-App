import unittest
from dataclasses import replace
from pathlib import Path

from seeder.hanzi import build_hanzi
from seeder.models import DictionaryRecord, GlossOverride, SourceData
from seeder.romanize import numbered_pinyin
from seeder.sources import load_sources


def source_for(targets, decompositions, readings=None):
    readings = readings or {}
    dictionary = {
        character: DictionaryRecord(character, decomposition, readings.get(character, ()), None, None, ())
        for character, decomposition in decompositions.items()
    }
    return SourceData(tuple(targets), {character: 1 for character in targets}, dictionary, {}, {})


def edges_from(graph, parent):
    return [(edge.child_id, edge.slot_index, edge.layout, edge.required_skills)
            for edge in graph.edges if edge.parent_id == parent]


class HanziTests(unittest.TestCase):
    def test_one_atom_per_form(self):
        source = source_for(('明', '日'), {'明': '⿰日月', '日': '⿴囗一', '月': '月'}, {'明': ('míng',)})
        graph = build_hanzi(source)
        self.assertEqual(edges_from(graph, 'character:u660e'), [
            ('character:u65e5', 0, 'left-right', ('recognize', 'write')),
            ('component:u6708', 1, 'left-right', ('recognize', 'write')),
        ])
        self.assertEqual(edges_from(graph, 'character:u65e5'), [
            ('component:u56d7', 0, 'enclosure', ('recognize', 'write')),
            ('component:u4e00', 1, 'enclosure', ('recognize', 'write')),
        ])
        ids = {atom.id for atom in graph.atoms}
        self.assertNotIn('component:u65e5', ids)
        self.assertNotIn('character:u6708', ids)
        self.assertEqual(next(atom for atom in graph.atoms if atom.id == 'character:u660e').pinyin, 'ming2')

    def test_nested_ids_are_flattened_with_leaf_layouts(self):
        graph = build_hanzi(source_for(('学', '品'), {'学': '⿱⿱⺍冖子', '品': '⿱口⿰口口'}))
        self.assertEqual([(c, s, l) for c, s, l, _ in edges_from(graph, 'character:u5b66')], [
            ('component:u2e8d', 0, 'top-bottom'), ('component:u5196', 1, 'top-bottom'),
            ('component:u5b50', 2, 'top-bottom'),
        ])
        self.assertEqual([(c, s, l) for c, s, l, _ in edges_from(graph, 'character:u54c1')], [
            ('component:u53e3', 0, 'top-bottom'), ('component:u53e3', 1, 'left-right'),
            ('component:u53e3', 2, 'left-right'),
        ])
        self.assertFalse(any(atom.id.startswith('component:ids:') for atom in graph.atoms))

    def test_pinned_corpus_has_one_atom_per_form(self):
        root = Path(__file__).resolve().parents[1]
        source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        graph = build_hanzi(source)
        forms = [atom.form for atom in graph.atoms]
        self.assertEqual(len(forms), len(set(forms)))
        self.assertFalse(any('⿰' <= atom.form[0] <= '⿿' for atom in graph.atoms))
        self.assertEqual(sum(atom.kind == 'character' for atom in graph.atoms), 655)

    def test_unsupported_and_cycle_have_diagnostics_without_bad_edges(self):
        graph = build_hanzi(source_for(('甲', '乙', '丙', '丁'), {
            '甲': '⿰日？', '乙': '⿻一丨', '丙': '⿰日', '丁': '⿰丁一',
        }))
        for character in ('甲', '乙', '丙', '丁'):
            self.assertFalse(edges_from(graph, f'character:u{ord(character):04x}'))
            self.assertTrue(any(character in diagnostic for diagnostic in graph.diagnostics))

    def test_multi_character_cycle_and_source_order(self):
        left = source_for(('甲', '乙'), {'甲': '⿰乙一', '乙': '⿱甲丨'})
        right = source_for(('乙', '甲'), {'乙': '⿱甲丨', '甲': '⿰乙一'})
        self.assertEqual(build_hanzi(left), build_hanzi(right))
        graph = build_hanzi(left)
        self.assertTrue(any('cycle' in diagnostic for diagnostic in graph.diagnostics))
        self.assertTrue(edges_from(graph, 'character:u4e59') != edges_from(graph, 'character:u7532'))
        self.assertFalse(edges_from(graph, 'character:u7532'))

    def test_deterministic_multiple_readings(self):
        graph = build_hanzi(source_for(('明',), {'明': '明'}, {'明': ('míng', 'mìng')}))
        self.assertEqual(graph.atoms[0].pinyin, 'ming2')
        self.assertTrue(any('multiple' in diagnostic for diagnostic in graph.diagnostics))

    def test_numbered_pinyin(self):
        self.assertEqual(numbered_pinyin('míng'), 'ming2')
        self.assertEqual(numbered_pinyin('nǚ'), 'nv3')
        self.assertEqual(numbered_pinyin('Lǜ'), 'lv4')
        self.assertEqual(numbered_pinyin('ma'), 'ma5')


class PinnedGlossTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).resolve().parents[1]
        cls.source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        cls.atoms = {atom.form: atom for atom in build_hanzi(cls.source).atoms}

    def test_known_glosses(self):
        self.assertEqual(self.atoms['三'].meaning, 'three')
        self.assertTrue(self.atoms['也'].meaning.startswith('also'))
        self.assertEqual(self.atoms['万'].meaning, 'ten thousand')
        self.assertTrue(self.atoms['个'].meaning.startswith('(classifier'))
        self.assertEqual(self.atoms['书'].meaning, 'book')
        self.assertTrue(self.atoms['上'].meaning.startswith('up'))
        self.assertEqual(self.atoms['妈'].meaning, 'mother; mom')

    def test_reading_overrides(self):
        self.assertEqual(self.atoms['只'].pinyin, 'zhi3')
        self.assertTrue(self.atoms['只'].meaning.startswith('only'))
        self.assertEqual(self.atoms['长'].pinyin, 'chang2')
        self.assertEqual(self.atoms['吧'].pinyin, 'ba5')

    def test_components_without_dictionary_meanings_have_overrides(self):
        for form in '⺈⺊⺌⺍龶':
            self.assertIsNotNone(self.atoms[form].meaning, form)

    def test_override_wins_over_rule(self):
        source = replace(source_for(('明',), {'明': '明'}, {'明': ('míng',)}),
                         gloss_overrides={'明': GlossOverride('ming4', 'test gloss', 'test')})
        atom = next(atom for atom in build_hanzi(source).atoms if atom.form == '明')
        self.assertEqual((atom.pinyin, atom.meaning), ('ming4', 'test gloss'))


if __name__ == '__main__':
    unittest.main()
