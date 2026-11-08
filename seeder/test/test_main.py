"""The one-shot entrypoint composes the checked pipeline."""

from contextlib import redirect_stderr, redirect_stdout
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from seeder.__main__ import main


class SeedCommandTests(unittest.TestCase):
    def test_seed_runs_build_render_and_load_in_order(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            voice = root / 'voice.onnx'
            audio = root / 'audio'
            events = []

            def record(name, result):
                def call(*_args, **_kwargs):
                    events.append(name)
                    return result
                return call

            manifest = type('Manifest', (), {
                'atom_count': 2, 'edge_count': 1, 'digest': 'digest',
                'diagnostics': (), 'atoms': (),
            })()
            audio_manifest = type('Audio', (), {'basenames': {'a': 'clip'}})()
            references = (object(),)
            def render(_manifest, _voice, output):
                events.append('audio')
                output.mkdir()
                (output / 'clip.mp3').write_bytes(b'clip')
                return audio_manifest
            load_result = type('Result', (), {
                'atom_count': 2, 'edge_count': 1, 'audio_count': 1,
                'changed': True, 'progress_reset': False,
            })()
            with patch('seeder.__main__.load_sources', record('sources', object())), \
                 patch('seeder.__main__.build_manifest', record('build', manifest)), \
                 patch('seeder.__main__.build_writing_references', record('references', references)), \
                 patch('seeder.__main__.ensure_voice', record('voice', voice)), \
                 patch('seeder.__main__.render_audio', render), \
                 patch('seeder.__main__.psycopg.connect') as connect, \
                 patch.dict('os.environ', {'DATABASE_URL': 'postgresql://fixture'}), \
                 patch('seeder.__main__.load_manifest', side_effect=record('load', load_result)) as loader:
                output = io.StringIO()
                with redirect_stdout(output):
                    main(['seed', '--voice-dir', str(root), '--audio-dir', str(audio)])
            self.assertEqual(events, ['sources', 'build', 'references', 'voice', 'audio', 'load'])
            connect.assert_called_once()
            self.assertEqual(loader.call_args.kwargs,
                             {'writing_references': references, 'reset_progress': False})
            self.assertEqual(json.loads(output.getvalue())['missingAudio'], 0)

    def test_reset_progress_flag_is_passed_to_the_loader(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = type('Manifest', (), {'atoms': (), 'digest': 'digest', 'diagnostics': (),
                                              'atom_count': 1, 'edge_count': 0})()
            audio = type('Audio', (), {'basenames': {}})()
            result = type('Result', (), {'atom_count': 1, 'edge_count': 0, 'audio_count': 0,
                                         'changed': True, 'progress_reset': True})()
            with patch('seeder.__main__.load_sources', return_value=object()), \
                 patch('seeder.__main__.build_manifest', return_value=manifest), \
                 patch('seeder.__main__.build_writing_references', return_value=()), \
                 patch('seeder.__main__.ensure_voice', return_value=root / 'voice'), \
                 patch('seeder.__main__.render_audio', return_value=audio), \
                 patch('seeder.__main__.psycopg.connect'), \
                 patch('seeder.__main__.load_manifest', return_value=result) as loader, \
                 patch.dict('os.environ', {'DATABASE_URL': 'postgresql://fixture'}):
                output = io.StringIO()
                with redirect_stdout(output):
                    main(['seed', '--reset-progress', '--voice-dir', str(root), '--audio-dir', str(root)])
            self.assertEqual(loader.call_args.kwargs, {'writing_references': (), 'reset_progress': True})
            self.assertTrue(json.loads(output.getvalue())['progressReset'])

    def test_missing_database_url_stops_before_voice_or_audio(self):
        with patch('seeder.__main__.load_sources', return_value=object()), \
             patch('seeder.__main__.build_manifest', return_value=object()), \
             patch('seeder.__main__.ensure_voice') as voice, \
             patch.dict('os.environ', {}, clear=True):
            with redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit):
                    main(['seed'])
        voice.assert_not_called()

    def test_seed_imports_explicit_mnemonics_before_render(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            mnemonic_file = root / 'mnemonics.json'
            mnemonic_file.write_text('{"atom:a":"hint"}', encoding='utf-8')
            manifest = type('Manifest', (), {'atoms': ('atom:a',), 'digest': 'digest',
                                              'diagnostics': (), 'atom_count': 1,
                                              'edge_count': 0})()
            audio = type('Audio', (), {'basenames': {}})()
            result = type('Result', (), {'atom_count': 1, 'edge_count': 0,
                                         'audio_count': 0, 'changed': True,
                                         'progress_reset': False})()
            with patch('seeder.__main__.load_sources', return_value=object()), \
                 patch('seeder.__main__.build_manifest', return_value=manifest) as build, \
                 patch('seeder.__main__.build_writing_references', return_value=()), \
                 patch('seeder.__main__.load_mnemonics', return_value={'atom:a': 'hint'}) as load, \
                 patch('seeder.__main__.ensure_voice', return_value=root / 'voice'), \
                 patch('seeder.__main__.render_audio', return_value=audio), \
                 patch('seeder.__main__.psycopg.connect'), \
                 patch('seeder.__main__.load_manifest', return_value=result), \
                 patch.dict('os.environ', {'DATABASE_URL': 'postgresql://fixture'}):
                with redirect_stdout(io.StringIO()):
                    main(['seed', '--mnemonics', str(mnemonic_file)])
            load.assert_called_once_with(mnemonic_file, manifest.atoms)
            self.assertEqual(build.call_count, 2)
            self.assertEqual(build.call_args.args[1], {'atom:a': 'hint'})


if __name__ == '__main__':
    unittest.main()
