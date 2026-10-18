import unittest
from dataclasses import replace
from pathlib import Path

from seeder.build import build_manifest, graph_digest
from seeder.models import SeedAtom, SeedContentError, SeedEdge, SeedGraph, SourceData
from seeder.sources import HSK_HASH, SOURCE_HASHES, load_sources
from seeder.validate import validate_graph


ROOT = Path(__file__).resolve().parents[1]


def small_graph():
    atoms = (
        SeedAtom('character:a', 'character', 'hanzi', '甲', '甲'),
        SeedAtom('stroke:heng', 'stroke', 'hanzi', 'horizontal', 'horizontal'),
    )
    edges = (SeedEdge('character:a', 'stroke:heng', 0, 'stroke-seq', ('recognize', 'write')),)
    return SeedGraph(atoms, edges)


class ValidateTests(unittest.TestCase):
    def test_rejects_duplicate_ids_and_slots(self):
        graph = small_graph()
        with self.assertRaisesRegex(SeedContentError, 'Duplicate atom ID'):
            validate_graph(replace(graph, atoms=graph.atoms + (graph.atoms[0],)))
        with self.assertRaisesRegex(SeedContentError, 'Duplicate edge slot'):
            validate_graph(replace(graph, edges=graph.edges + (graph.edges[0],)))

    def test_rejects_dangling_nodes(self):
        graph = small_graph()
        for edge in (
            replace(graph.edges[0], parent_id='missing'),
            replace(graph.edges[0], child_id='missing'),
        ):
            with self.subTest(edge=edge), self.assertRaisesRegex(SeedContentError, 'Dangling'):
                validate_graph(replace(graph, edges=(edge,)))

    def test_rejects_invalid_atom_values(self):
        graph = small_graph()
        for atom in (
            replace(graph.atoms[0], kind='word'),
            replace(graph.atoms[0], track='other'),
            replace(graph.atoms[0], track='pinyin'),
            replace(graph.atoms[0], id=''),
            replace(graph.atoms[0], form=''),
            replace(graph.atoms[0], label=''),
        ):
            with self.subTest(atom=atom), self.assertRaises(SeedContentError):
                validate_graph(replace(graph, atoms=(atom, graph.atoms[1])))

    def test_rejects_invalid_edge_values(self):
        graph = small_graph()
        for edge in (
            replace(graph.edges[0], layout='diagonal'),
            replace(graph.edges[0], required_skills=('guess',)),
            replace(graph.edges[0], required_skills=()),
            replace(graph.edges[0], slot_index=-1),
            replace(graph.edges[0], slot_index=True),
        ):
            with self.subTest(edge=edge), self.assertRaises(SeedContentError):
                validate_graph(replace(graph, edges=(edge,)))

    def test_rejects_cross_track_self_and_cycle(self):
        graph = small_graph()
        pinyin = SeedAtom('initial:b', 'initial', 'pinyin', 'b', 'b')
        cross = replace(graph.edges[0], child_id=pinyin.id)
        with self.assertRaisesRegex(SeedContentError, 'Cross-track'):
            validate_graph(SeedGraph(graph.atoms + (pinyin,), (cross,)))
        with self.assertRaisesRegex(SeedContentError, 'Self-edge'):
            validate_graph(replace(graph, edges=(replace(graph.edges[0], child_id=graph.atoms[0].id),)))
        reverse = SeedEdge('stroke:heng', 'character:a', 0, 'stroke-seq', ('recognize',))
        with self.assertRaisesRegex(SeedContentError, 'Cycle'):
            validate_graph(replace(graph, edges=graph.edges + (reverse,)))

    def test_digest_canonical_and_excludes_non_graph_metadata(self):
        graph = small_graph()
        expected = graph_digest(graph)
        self.assertEqual(expected, graph_digest(replace(graph, atoms=graph.atoms[::-1], diagnostics=('a warning',))))
        annotated = replace(graph.atoms[0], mnemonic='memory aid')
        self.assertEqual(expected, graph_digest(replace(graph, atoms=(annotated, graph.atoms[1]))))
        changed = replace(graph.atoms[0], form='乙')
        self.assertNotEqual(expected, graph_digest(replace(graph, atoms=(changed, graph.atoms[1]))))
        other_edge = replace(graph.edges[0], required_skills=('write',))
        self.assertNotEqual(expected, graph_digest(replace(graph, edges=(other_edge,))))
        self.assertEqual(len(expected), 64)

    def test_full_manifest_is_deterministic_and_targets_reach_roots(self):
        source = load_sources(ROOT / 'vendor', ROOT / 'data' / 'hsk-1-3-characters.txt')
        manifest = build_manifest(source)
        repeated = build_manifest(source)
        self.assertEqual(manifest, repeated)
        self.assertEqual((manifest.atom_count, manifest.edge_count), (1483, 4059))
        self.assertEqual(manifest.source_hashes, {**SOURCE_HASHES, 'hsk-1-3-characters.txt': HSK_HASH})
        self.assertEqual(len(manifest.digest), 64)
        self.assertEqual(manifest.atoms, tuple(sorted(manifest.atoms, key=lambda atom: atom.id)))
        self.assertEqual(manifest.edges, tuple(sorted(manifest.edges, key=lambda edge: (edge.parent_id, edge.slot_index))))
        children = {}
        for edge in manifest.edges:
            children.setdefault(edge.parent_id, []).append(edge.child_id)
        atom_ids = {atom.id for atom in manifest.atoms}
        for character in source.hsk_characters:
            target = f'character:u{ord(character):04x}'
            self.assertIn(target, atom_ids)
            frontier = [target]
            visited = set()
            roots = set()
            while frontier:
                current = frontier.pop()
                if current in visited:
                    continue
                visited.add(current)
                if current not in children:
                    roots.add(current)
                frontier.extend(children.get(current, ()))
            self.assertTrue(roots, f'{character} has no root')
            self.assertTrue(all(root.startswith('stroke:') for root in roots), character)

    def test_synthetic_sources_have_no_fabricated_hashes(self):
        source = SourceData((), {}, {}, {}, {})
        self.assertEqual(source.source_hashes, {})

    def test_ranks_must_be_dense_and_introducers_valid(self):
        one = SeedAtom('character:one', 'character', 'hanzi', '一', '一', rank=0)
        sound = SeedAtom('syllable:yi1', 'syllable', 'pinyin', 'yī', 'yī', pinyin='yi1', rank=1,
                         introduced_by='character:one')
        validate_graph(SeedGraph((one, sound), ()))
        with self.assertRaisesRegex(SeedContentError, 'ranks'):
            validate_graph(SeedGraph((one, replace(sound, rank=None)), ()))
        with self.assertRaisesRegex(SeedContentError, 'ranks'):
            validate_graph(SeedGraph((one, replace(sound, rank=5)), ()))
        with self.assertRaisesRegex(SeedContentError, 'introducer'):
            validate_graph(SeedGraph((one, replace(sound, introduced_by='syllable:yi1')), ()))
        with self.assertRaisesRegex(SeedContentError, 'introducer'):
            validate_graph(SeedGraph((replace(one, introduced_by='character:one'), sound), ()))


if __name__ == '__main__':
    unittest.main()
