import unittest

from seeder.glosses import choose_gloss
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


if __name__ == '__main__':
    unittest.main()
