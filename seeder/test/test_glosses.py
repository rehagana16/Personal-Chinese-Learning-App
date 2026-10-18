import unittest

from seeder.glosses import choose_gloss, reading_gloss
from seeder.models import CedictEntry


class GlossTests(unittest.TestCase):
    def test_matching_lowercase_reading_wins(self):
        entries = (CedictEntry('San1', ('surname San',)), CedictEntry('san1', ('three', '3')))
        self.assertEqual(choose_gloss(entries, 'san1'), ('three', False))

    def test_reading_match_beats_first_entry(self):
        entries = (CedictEntry('shang3', ('used in 上聲|上声[shang3 sheng1]',)),
                   CedictEntry('shang4', ('up; upper; above; previous',)))
        self.assertEqual(choose_gloss(entries, 'shang4'), ('up; upper; above; previous', False))

    def test_skipped_senses_and_qualifiers(self):
        self.assertEqual(choose_gloss((CedictEntry('hai2', ('(bound form) child',)),), 'hai2'), ('child', False))
        entries = (CedictEntry('ka1', ('used in 咖喱[ga1 li2]', 'coffee; café')),)
        self.assertEqual(choose_gloss(entries, 'ka1'), ('coffee; café', False))

    def test_only_skipped_senses_is_weak(self):
        self.assertEqual(choose_gloss((CedictEntry('Ji1', ('surname Ji',)),), 'ji1'), ('surname Ji', True))
        self.assertEqual(choose_gloss((), 'ji1'), (None, False))


class ReadingGlossTests(unittest.TestCase):
    def test_exact_reading_sense_only(self):
        entries = (CedictEntry('chang2', ('long',)), CedictEntry('zhang3', ('(bound form) chief', 'head')))
        self.assertEqual(reading_gloss(entries, 'zhang3'), 'chief')
        self.assertEqual(reading_gloss(entries, 'chang2'), 'long')

    def test_lowercase_entry_beats_proper_noun(self):
        entries = (CedictEntry('Huan2', ('Huan River',)), CedictEntry('huan2', ('to pay back',)))
        self.assertEqual(reading_gloss(entries, 'huan2'), 'to pay back')

    def test_umlaut_readings_are_normalized(self):
        self.assertEqual(reading_gloss((CedictEntry('lu:4', ('green',)),), 'lv4'), 'green')

    def test_no_fallback_to_other_readings(self):
        entries = (CedictEntry('pian2', ('used in 便宜[pian2 yi5]',)), CedictEntry('bian4', ('convenient',)))
        self.assertIsNone(reading_gloss(entries, 'pian2'))
        self.assertIsNone(reading_gloss(entries, 'bian3'))
        self.assertIsNone(reading_gloss((), 'bian4'))


if __name__ == '__main__':
    unittest.main()
