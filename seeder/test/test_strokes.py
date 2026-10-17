import unittest
from dataclasses import replace
from pathlib import Path

from seeder.build import graph_digest
from seeder.hanzi import build_hanzi
from seeder.models import GraphicsRecord, SeedContentError
from seeder.sources import load_sources
from seeder.strokes import attach_strokes, classify_stroke
from seeder.test.test_hanzi import source_for


def graphic(character):
    return GraphicsRecord(character, ('M 0 0 L 400 0',) * 2,
                          (((0, 0), (400.5, 0)),) * 2)


class StrokeTests(unittest.TestCase):
    def test_shared_glyph_stroke_warnings_cover_both_roles_and_each_slot(self):
        graph = build_hanzi(source_for(('明', '日'), {'明': '⿰日月'}))
        unknown = GraphicsRecord('日', ('curve', 'curve'), (((0, 0),),) * 2)
        graphics = {'明': graphic('明'), '日': unknown, '月': graphic('月')}
        result = attach_strokes(graph, graphics)
        roles = {'character:u65e5', 'component:u65e5'}
        warnings = [item for item in result.structured_diagnostics if item.subject == '日']
        fallback = [item for item in warnings if item.code == 'stroke-fallback']
        unknown_slots = [item for item in warnings if item.code == 'unknown-stroke']

        self.assertEqual(len(fallback), 1)
        self.assertEqual(set(fallback[0].atom_ids), roles)
        self.assertEqual(len(unknown_slots), 2)
        self.assertEqual([item.atom_ids for item in unknown_slots],
                         [('character:u65e5', 'component:u65e5', 'stroke:unknown')] * 2)
        self.assertEqual([f'at slot {slot}' in item.message for slot, item in enumerate(unknown_slots)],
                         [True, True])
        self.assertEqual(sorted(item for item in result.diagnostics if 'u65e5:' in item), [
            f'{role}: {suffix}' for role in ('character:u65e5', 'component:u65e5')
            for suffix in ('no usable IDS; ordered stroke fallback',
                           'unknown stroke at slot 0; canonical geometry retained',
                           'unknown stroke at slot 1; canonical geometry retained')
        ])
        self.assertEqual(result, attach_strokes(graph, graphics))
        self.assertEqual(graph_digest(result), graph_digest(replace(result, structured_diagnostics=())))
        for role in roles:
            self.assertEqual([edge.slot_index for edge in result.edges if edge.parent_id == role],
                             [0, 1])
            self.assertEqual(next(atom for atom in result.atoms if atom.id == role).stroke_medians,
                             unknown.medians)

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
        graph = build_hanzi(source_for(('明', '日'), {'明': '⿰日月'}))
        graphics = {c: graphic(c) for c in '明日月'}
        result = attach_strokes(graph, graphics)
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
        self.assertEqual(attach_strokes(result, graphics), result)
        self.assertTrue(all(a.stroke_paths is None for a in graph.atoms))

    def test_unknown_ids_overlay_and_cycles_fall_back(self):
        graph = build_hanzi(source_for(('甲', '乙', '丁'),
                                     {'甲': '⿰日？', '乙': '⿻一丨', '丁': '⿰丁一'}))
        result = attach_strokes(graph, {c: graphic(c) for c in '甲乙丁'})
        self.assertEqual(len(result.edges), 6)
        self.assertFalse(any(e.parent_id == e.child_id for e in result.edges))
        self.assertTrue(any('cycle' in d for d in result.diagnostics))

    def test_missing_required_graphics_fails(self):
        for source in (source_for(('甲',), {}), source_for(('明',), {'明': '⿰日月'})):
            with self.assertRaises(SeedContentError):
                attach_strokes(build_hanzi(source), {})

    def test_unknown_preserves_slots_without_extra_learning_roots(self):
        graph = build_hanzi(source_for(('甲',), {}))
        record = GraphicsRecord('甲', ('curve', 'curve'), (((0, 0),),) * 2)
        result = attach_strokes(graph, {'甲': record})
        self.assertEqual(len({e.child_id for e in result.edges}), 1)
        self.assertEqual([e.slot_index for e in result.edges], [0, 1])
        self.assertEqual(sum('unknown stroke' in d for d in result.diagnostics), 2)

    def test_twenty_character_golden_graph(self):
        root = Path(__file__).resolve().parents[2] / 'seeder'
        source = load_sources(root / 'vendor', root / 'data/hsk-1-3-characters.txt')
        targets = tuple('一二三十人口日月明木林森好你我上下大小中')
        result = attach_strokes(build_hanzi(replace(source, hsk_characters=targets)), source.graphics)
        parents = {e.parent_id for e in result.edges}
        self.assertEqual(sum(a.kind == 'character' for a in result.atoms), 20)
        self.assertEqual((len(result.atoms), len(result.edges)), (42, 88))
        self.assertEqual(sum('unknown stroke' in d for d in result.diagnostics), 28)
        self.assertTrue(all(a.id in parents for a in result.atoms if a.kind != 'stroke'))
        self.assertFalse(any(e.parent_id == e.child_id for e in result.edges))
        self.assertEqual(result, attach_strokes(build_hanzi(replace(source, hsk_characters=targets[::-1])), source.graphics))


if __name__ == '__main__':
    unittest.main()
