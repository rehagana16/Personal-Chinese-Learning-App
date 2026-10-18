import json
from dataclasses import replace
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

from seeder.build import build_manifest, graph_digest
from seeder.__main__ import main
from seeder.mnemonics import apply_mnemonics, generate_mnemonic_draft, load_mnemonics
from seeder.models import SeedAtom, SeedContentError, SeedGraph
from seeder.sources import load_sources


ROOT = Path(__file__).resolve().parents[1]


class MnemonicTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / 'mnemonics.json'
        self.atoms = (
            SeedAtom('character:a', 'character', 'hanzi', '甲', '甲'),
            SeedAtom('stroke:heng', 'stroke', 'hanzi', '一', 'horizontal'),
        )

    def test_absent_input_leaves_null_mnemonics(self):
        self.assertEqual(load_mnemonics(None, self.atoms), {})
        self.assertTrue(all(atom.mnemonic is None for atom in apply_mnemonics(self.atoms, {})))

    def test_unknown_and_duplicate_ids_are_rejected(self):
        self.path.write_text('{"missing": "a cue"}', encoding='utf-8')
        with self.assertRaisesRegex(SeedContentError, 'Unknown mnemonic atom ID'):
            load_mnemonics(self.path, self.atoms)
        self.path.write_text('{"character:a": "first", "character:a": "second"}', encoding='utf-8')
        with self.assertRaisesRegex(SeedContentError, 'Duplicate mnemonic atom ID'):
            load_mnemonics(self.path, self.atoms)

    def test_invalid_text_and_untrusted_review_flags_are_rejected(self):
        for value in ('', '   ', None, 42, {'text': 'cue', 'reviewed': True}, 'a\u0000b'):
            with self.subTest(value=value):
                self.path.write_text(json.dumps({'character:a': value}), encoding='utf-8')
                with self.assertRaises(SeedContentError):
                    load_mnemonics(self.path, self.atoms)

    def test_imported_entries_are_unreviewed_and_digest_is_stable(self):
        self.path.write_text(json.dumps({'character:a': 'A field of crops'}), encoding='utf-8')
        imported = load_mnemonics(self.path, self.atoms)
        annotated = apply_mnemonics(self.atoms, imported)
        self.assertEqual(annotated[0].mnemonic, 'A field of crops')
        self.assertFalse(annotated[0].mnemonic_reviewed)
        self.assertIsNone(annotated[1].mnemonic)
        original = graph_digest(SeedGraph(self.atoms, ()))
        self.assertEqual(original, graph_digest(SeedGraph(annotated, ())))
        self.assertEqual(original, graph_digest(SeedGraph((replace(annotated[0], mnemonic_reviewed=True), annotated[1]), ())))

    def test_build_manifest_accepts_optional_mapping_without_changing_identity(self):
        source = load_sources(ROOT / 'vendor', ROOT / 'data' / 'hsk-1-3-characters.txt')
        plain = build_manifest(source)
        annotated = build_manifest(source, mnemonics={plain.atoms[0].id: 'A memory cue'})
        self.assertEqual(plain.digest,
                         '5c2a2777aaa0eeec2b06ccee2bec6a27306300d86ff6fab0dc5b1c2fb5382716')
        self.assertEqual(plain.digest, annotated.digest)
        self.assertFalse(annotated.atoms[0].mnemonic_reviewed)
        with self.assertRaisesRegex(SeedContentError, 'Unknown mnemonic atom ID'):
            build_manifest(source, mnemonics={'missing': 'cue'})

    def test_generation_writes_reviewable_json_without_importing_it(self):
        command = [sys.executable, '-c', 'import json,sys; d=json.load(sys.stdin); '
                   'print(json.dumps({d["atoms"][0]["id"]: "A field of crops"}))']
        generate_mnemonic_draft(self.atoms, command, self.path)
        self.assertEqual(load_mnemonics(self.path, self.atoms),
                         {'character:a': 'A field of crops'})
        self.assertTrue(all(atom.mnemonic is None for atom in self.atoms))

    def test_cli_requires_explicit_generation_and_writes_draft(self):
        main(['generate-mnemonics', '--output', str(self.path), '--', sys.executable,
              '-c', 'import json,sys; d=json.load(sys.stdin); '
                    'print(json.dumps({d["atoms"][0]["id"]: "cue"}))'])
        self.assertEqual(len(json.loads(self.path.read_text(encoding='utf-8'))), 1)

    def test_failed_generation_leaves_no_draft(self):
        with self.assertRaises(SeedContentError):
            generate_mnemonic_draft(self.atoms,
                                    [sys.executable, '-c', 'print("not JSON")'], self.path)
        self.assertFalse(self.path.exists())


if __name__ == '__main__':
    unittest.main()
