"""Pinned voice cache tolerates interrupted downloads and reuses verified files."""

import hashlib
import io
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from seeder.voice import _ensure_file


class VoiceCacheTests(unittest.TestCase):
    def test_bad_download_keeps_existing_file_and_retries(self):
        good = b'good pinned voice'
        digest = hashlib.sha256(good).hexdigest()
        with TemporaryDirectory() as directory:
            path = Path(directory) / 'voice.onnx'
            path.write_bytes(b'invalid old bytes')
            with patch('seeder.voice.urlopen', return_value=io.BytesIO(b'partial')):
                with self.assertRaisesRegex(ValueError, 'SHA-256 mismatch'):
                    _ensure_file(path, digest)
            self.assertEqual(path.read_bytes(), b'invalid old bytes')
            self.assertEqual(list(path.parent.glob('.voice-*')), [])
            with patch('seeder.voice.urlopen', return_value=io.BytesIO(good)) as fetch:
                _ensure_file(path, digest)
                _ensure_file(path, digest)
            fetch.assert_called_once()
            self.assertEqual(path.read_bytes(), good)


if __name__ == '__main__':
    unittest.main()
