import hashlib
import shutil
import tempfile
import unittest
from pathlib import Path

from seeder.models import AudioManifest
from seeder.sources import _json_records, load_sources


ROOT = Path(__file__).resolve().parents[2]
VENDOR = ROOT / 'seeder' / 'vendor'
HSK = ROOT / 'seeder' / 'data' / 'hsk-1-3-characters.txt'


class SourceTests(unittest.TestCase):
    def test_audio_manifest_rejects_windows_device_basenames(self):
        for basename in ('CON', 'con', 'AUX', 'NUL', 'PRN', 'COM1', 'COM9', 'LPT1', 'LPT9'):
            with self.subTest(basename=basename):
                with self.assertRaisesRegex(ValueError, 'Unsafe audio basename'):
                    AudioManifest({'character:ni': basename})
        self.assertEqual(AudioManifest({'character:ni': 'COM10'}).basenames['character:ni'], 'COM10')

    def test_pinned_source_hashes(self):
        self.assertEqual(
            hashlib.sha256(HSK.read_bytes()).hexdigest(),
            '9c9a4492ede75b6a23ed9fc580cd4a715aba7a6a36cbe95526880fb27ee163e8',
        )
        self.assertEqual(
            hashlib.sha256((VENDOR / 'cedict.zip').read_bytes()).hexdigest(),
            '4f605f38a3d0c5fcdd2b980d3c799e37eee0150e7846d0cf09a8c412f1dcbd73',
        )
        self.assertEqual(
            hashlib.sha256((VENDOR / 'dictionary.txt').read_bytes()).hexdigest(),
            '744bb05d5b0742e9ee35c37791f94d56a173349b3367569e7ca11e510364d203',
        )
        self.assertEqual(
            hashlib.sha256((VENDOR / 'graphics.txt').read_bytes()).hexdigest(),
            'a28c478b5178e98f67f510b2d52fde08a69dc664654ef43498253b9b764d46ee',
        )
        self.assertEqual(
            hashlib.sha256((VENDOR / 'cnchar-stroke-order-jian.json').read_bytes()).hexdigest(),
            '412e3beb587aa5e8b423655226b956eaef0496e8c06e486d7584b2f3e1dbcdcc',
        )
        self.assertEqual(
            hashlib.sha256((VENDOR / 'cnchar-stroke-table.json').read_bytes()).hexdigest(),
            '3d8faaf8feb76e4e13c3a335a6a3b370a5b1ce0b817c548442852f2090642e4f',
        )
        self.assertEqual(
            hashlib.sha256((VENDOR / 'CNCHAR_LICENSE').read_bytes()).hexdigest(),
            'd1bd3660226adebd251dcdd72972f7d254564247d6c5ec6b336532c09f496160',
        )
        for name, expected in (
            ('stroke-name-overrides.tsv', '29c12b0b6f0ce2da7d355d3721fab049280926a8872598cdbfa5fd18f9480800'),
            ('gloss-overrides.tsv', '276673c7ccedbe670ba9d9b40efa0bde676450d8ef3b1f44371909207ae3ddb2'),
        ):
            self.assertEqual(hashlib.sha256((HSK.parent / name).read_bytes()).hexdigest(), expected)

    def test_ordered_hsk_and_known_join(self):
        source = load_sources(VENDOR, HSK)
        self.assertEqual(len(source.hsk_characters), 655)
        self.assertEqual(len(set(source.hsk_characters)), 655)
        self.assertEqual([sum(level == n for level in source.hsk_levels.values()) for n in (1, 2, 3)], [246, 125, 284])
        self.assertEqual(source.hsk_characters[0], '爱')
        self.assertEqual(source.dictionary['你'].character, '你')
        self.assertTrue(source.dictionary['你'].pinyin)
        self.assertEqual(source.graphics['你'].character, '你')
        self.assertTrue(source.graphics['你'].strokes)
        self.assertTrue(source.definitions['你'])

    def test_duplicate_hsk_character_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            hsk = Path(folder) / 'hsk.txt'
            hsk.write_text(HSK.read_text(encoding='utf-8') + '1\t我\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Duplicate HSK'):
                load_sources(VENDOR, hsk)

    def test_hash_mismatch_and_malformed_record_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            vendor = Path(folder)
            for name in ('cedict.zip', 'dictionary.txt', 'graphics.txt'):
                shutil.copy2(VENDOR / name, vendor / name)
            with (vendor / 'dictionary.txt').open('ab') as output:
                output.write(b'\n')
            with self.assertRaisesRegex(ValueError, 'SHA-256'):
                load_sources(vendor, HSK)

            (vendor / 'dictionary.txt').write_text('{bad json}\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Malformed dictionary'):
                _json_records(vendor / 'dictionary.txt', 'dictionary')


if __name__ == '__main__':
    unittest.main()
