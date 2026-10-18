import unittest
from pathlib import Path

from seeder.build import build_manifest
from seeder.models import DictionaryRecord, SeedContentError, SourceData
from seeder.pinyin import build_pinyin, split_pinyin, render_tone
from seeder.sources import load_sources


class PinyinTests(unittest.TestCase):
    def test_splits(self):
        cases = {
            'xiang3': ('x', 'iang', '3', 'x', 'iang'),
            'ai3': ('zero', 'ai', '3', 'Ø', 'ai'),
            'ya1': ('zero', 'ia', '1', 'y', 'a'),
            'yo1': ('zero', 'io', '1', 'y', 'o'),
            'wo3': ('zero', 'uo', '3', 'w', 'o'),
            'yu2': ('zero', 'v', '2', 'y', 'u'),
            'ju4': ('j', 'v', '4', 'j', 'u'),
            'xue2': ('x', 've', '2', 'x', 'ue'),
            'qun2': ('q', 'vn', '2', 'q', 'un'),
            'juan3': ('j', 'van', '3', 'j', 'uan'),
            'ma5': ('m', 'a', '5', 'm', 'a'),
        }
        for syllable, expected in cases.items():
            with self.subTest(syllable=syllable):
                parts = split_pinyin(syllable)
                self.assertEqual((parts.initial, parts.final, parts.tone, parts.voice_initial, parts.voice_final), expected)
                self.assertEqual(parts.voice_tokens, expected[3:] + (expected[2],))

    def test_invalid(self):
        for value in ('m2', 'biong1', 'fai1', 'jua1', 'yiang1', 'wuo1', 'a0', 'a6', 'a', 'AI3', 'ai33', ' ai3', 'lü4'):
            with self.subTest(value=value), self.assertRaises(ValueError):
                split_pinyin(value)

    def test_tone_rendering(self):
        for value, expected in {'xiang3': 'xiǎng', 'liu2': 'liú', 'gui4': 'guì', 'nv3': 'nǚ', 'ou1': 'ōu', 'ma5': 'ma', 'ju4': 'jù'}.items():
            self.assertEqual(render_tone(value), expected)

    def test_graph(self):
        readings = ('xiǎng', 'xiǎng', 'yā', 'mā', 'ḿ', 'invalid!', 'māì')
        source = SourceData((), {}, {'甲': DictionaryRecord('甲', '', readings, None, None, ())}, {}, {})
        graph = build_pinyin(source)
        syllables = [a for a in graph.atoms if a.kind == 'syllable']
        self.assertEqual([a.id for a in syllables], ['syllable:ma1', 'syllable:xiang3', 'syllable:ya1'])
        self.assertEqual(len([a for a in graph.atoms if a.kind == 'initial']), 22)
        self.assertEqual(len([a for a in graph.atoms if a.kind == 'tone']), 5)
        self.assertEqual(len({a.id for a in graph.atoms}), len(graph.atoms))
        self.assertEqual(graph, build_pinyin(source))
        edges = [e for e in graph.edges if e.parent_id == 'syllable:ya1']
        self.assertEqual([e.child_id for e in edges], ['initial:zero', 'final:ia', 'tone:1'])
        self.assertEqual([e.slot_index for e in edges], [0, 1, 2])
        self.assertTrue(all(e.required_skills == ('hear',) for e in graph.edges))
        self.assertEqual(len(graph.diagnostics), 3)
        self.assertTrue(any('m2' in d and '甲' in d for d in graph.diagnostics))

    def test_used_readings_limit_syllables_and_parts(self):
        root = Path(__file__).resolve().parents[1]
        source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        graph = build_pinyin(source, frozenset({'yi1', 'shi2'}))
        self.assertEqual(sorted(atom.id for atom in graph.atoms), [
            'final:i', 'initial:sh', 'initial:zero', 'syllable:shi2', 'syllable:yi1', 'tone:1', 'tone:2',
        ])
        with self.assertRaisesRegex(SeedContentError, 'Unsupported character reading'):
            build_pinyin(source, frozenset({'xx5'}))

    def test_full_manifest_keeps_only_character_syllables(self):
        root = Path(__file__).resolve().parents[1]
        manifest = build_manifest(load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt'))
        readings = {atom.pinyin for atom in manifest.atoms if atom.kind == 'character'}
        syllables = {atom.pinyin for atom in manifest.atoms if atom.kind == 'syllable'}
        self.assertEqual(syllables, readings)
        self.assertIn('syllable:ba5', {atom.id for atom in manifest.atoms})
        children = {edge.child_id for edge in manifest.edges}
        for atom in manifest.atoms:
            if atom.kind in ('initial', 'final', 'tone'):
                self.assertIn(atom.id, children, atom.id)

    def test_pinned_corpus(self):
        root = Path(__file__).resolve().parents[1]
        source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        graph = build_pinyin(source)
        # 1,236 attested readings, minus unsupported syllabic nasal m2.
        self.assertEqual(sum(a.kind == 'syllable' for a in graph.atoms), 1235)
        self.assertTrue(graph.diagnostics)
        self.assertEqual(len(graph.diagnostics), 1)
        self.assertTrue(all('m2' in d for d in graph.diagnostics))


if __name__ == '__main__':
    unittest.main()

