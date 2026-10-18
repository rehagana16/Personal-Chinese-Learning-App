import tempfile
import unittest
from pathlib import Path

from seeder.models import GlossOverride
from seeder.sources import _gloss_overrides, _stroke_overrides, load_sources


ROOT = Path(__file__).resolve().parents[1]


class CurriculumSourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = load_sources(ROOT / 'vendor', ROOT / 'data' / 'hsk-1-3-characters.txt')

    def test_pinned_cnchar_stroke_data(self):
        self.assertEqual(self.source.stroke_orders['马'], 'czj')
        self.assertEqual(self.source.stroke_table['r'], ('𠃌', '横折钩'))
        self.assertEqual(len(self.source.stroke_table), 26)
        for name in ('cnchar-stroke-order-jian.json', 'cnchar-stroke-table.json'):
            self.assertIn(name, self.source.source_hashes)
        for name in ('stroke-name-overrides.tsv', 'gloss-overrides.tsv'):
            self.assertNotIn(name, self.source.source_hashes)

    def test_cedict_entries_keep_their_readings(self):
        entries = self.source.definitions['三']
        self.assertTrue(any(entry.pinyin == 'san1' and entry.glosses[0] == 'three' for entry in entries))
        self.assertTrue(any(entry.pinyin == 'San1' for entry in entries))

    def test_override_files_reject_malformed_rows(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'overrides.tsv'
            path.write_text('無\tsjj\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _stroke_overrides(path, {'s', 'j'})
            path.write_text('無\tsjx\treason\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _stroke_overrides(path, {'s', 'j'})
            path.write_text('只\tzhi\t-\treason\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _gloss_overrides(path)
            path.write_text('只\t-\t-\treason\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed'):
                _gloss_overrides(path)
            path.write_text('# comment\n只\tzhi3\t-\tHSK sense\n', encoding='utf-8')
            self.assertEqual(_gloss_overrides(path), {'只': GlossOverride('zhi3', None, 'HSK sense')})


if __name__ == '__main__':
    unittest.main()
