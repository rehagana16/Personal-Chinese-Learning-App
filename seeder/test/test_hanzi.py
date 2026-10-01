import unittest
from pathlib import Path

from seeder.hanzi import build_hanzi
from seeder.models import DictionaryRecord, SourceData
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
    def test_ming_and_transitive_children(self):
        source = source_for(('明', '日', '月'), {'明': '⿰日月', '日': '⿴囗一', '月': '月'}, {'明': ('míng',)})
        graph = build_hanzi(source)
        self.assertEqual(edges_from(graph, 'character:u660e'), [
            ('component:u65e5', 0, 'left-right', ('recognize', 'write')),
            ('component:u6708', 1, 'left-right', ('recognize', 'write')),
        ])
        self.assertEqual(edges_from(graph, 'component:u65e5'), [
            ('component:u56d7', 0, 'enclosure', ('recognize', 'write')),
            ('component:u4e00', 1, 'enclosure', ('recognize', 'write')),
        ])
        self.assertEqual(edges_from(graph, 'character:u65e5'), edges_from(graph, 'component:u65e5'))
        self.assertIn('character:u6708', {atom.id for atom in graph.atoms})
        self.assertIn('component:u6708', {atom.id for atom in graph.atoms})
        self.assertEqual(next(atom for atom in graph.atoms if atom.id == 'character:u660e').pinyin, 'ming2')

    def test_pinned_source_keeps_overlapping_roles_separate(self):
        root = Path(__file__).resolve().parents[2]
        source = load_sources(root / 'seeder' / 'vendor', root / 'seeder' / 'data' / 'hsk-1-3-characters.txt')
        graph = build_hanzi(source)
        ids = {atom.id for atom in graph.atoms}
        self.assertEqual(len([atom for atom in graph.atoms if atom.kind == 'character']), 655)
        self.assertIn('character:u65e5', ids)
        self.assertIn('component:u65e5', ids)
        self.assertIn('character:u6708', ids)
        self.assertIn('component:u6708', ids)
        self.assertEqual([edge.child_id for edge in graph.edges if edge.parent_id == 'character:u660e'],
                         ['component:u65e5', 'component:u6708'])
        self.assertFalse([edge for edge in graph.edges if edge.child_id.startswith('character:')])

    def test_nested_ternary_and_repeated_slots(self):
        graph = build_hanzi(source_for(('森', '器'), {'森': '⿱木⿲木木木', '器': '⿱⿰口口⿰口口'}))
        upper = edges_from(graph, 'character:u68ee')
        self.assertEqual(upper[0], ('component:u6728', 0, 'top-bottom', ('recognize', 'write')))
        nested_id = upper[1][0]
        self.assertTrue(nested_id.startswith('component:ids:'))
        self.assertEqual(edges_from(graph, nested_id), [
            ('component:u6728', 0, 'left-right', ('recognize', 'write')),
            ('component:u6728', 1, 'left-right', ('recognize', 'write')),
            ('component:u6728', 2, 'left-right', ('recognize', 'write')),
        ])
        self.assertEqual(len(edges_from(graph, 'character:u5668')), 2)
        self.assertEqual(edges_from(graph, 'character:u5668')[0][0], edges_from(graph, 'character:u5668')[1][0])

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


if __name__ == '__main__':
    unittest.main()
