import unittest
from dataclasses import replace

from seeder.build import build_manifest, graph_digest
from seeder.diagnostics import diagnostics_snapshot
from seeder.models import (ContentManifest, DictionaryRecord, GraphicsRecord,
                           SeedAtom, SeedDiagnostic, SeedGraph, SourceData)


class DiagnosticsTests(unittest.TestCase):
    def test_structured_diagnostics_preserve_roles_and_digest(self):
        # A rejected reading and unknown stroke must not create a syllable.
        dictionary = {
            '明': DictionaryRecord('明', '⿰日月', (), None, None, ()),
            '日': DictionaryRecord('日', '⿰日一', ('rì', 'rǐ'), None, None, ()),
            '甲': DictionaryRecord('甲', '⿰日?', ('invalid!',), None, None, ()),
        }
        graphic = lambda character: GraphicsRecord(character, ('curve', 'curve'), (((0, 0),),) * 2)
        source = SourceData(('明', '日'), {}, dictionary,
                            {character: graphic(character) for character in '明日月'}, {},
                            {'test': 'source-hash'},
                            stroke_orders={character: 'jj' for character in '明日月'},
                            stroke_table={'j': ('一', '横')})
        after = build_manifest(source)
        before = replace(after, digest=graph_digest(SeedGraph(
            after.atoms, after.edges, after.diagnostics)), structured_diagnostics=())
        self.assertEqual(before.digest, after.digest)

        snapshot = diagnostics_snapshot(after)
        self.assertEqual(snapshot['schemaVersion'], 1)
        ids = [record['id'] for record in snapshot['records']]
        self.assertEqual(len(ids), len(set(ids)))
        readings = [record for record in snapshot['records']
                    if record['code'] == 'multiple-readings' and record['subject'] == '日']
        self.assertEqual(len(readings), 1)
        self.assertEqual(readings[0]['atomIds'], ['character:u65e5', 'component:u65e5'])
        rejected = [record for record in snapshot['records'] if record['code'] == 'unsupported-pinyin']
        self.assertEqual(len(rejected), 1)
        self.assertEqual(rejected[0]['atomIds'], [])
        self.assertFalse(any(atom.id.startswith('syllable:invalid') for atom in after.atoms))
        self.assertTrue(any(record['code'] == 'stroke-fallback' for record in snapshot['records']))

    def test_curriculum_quality_codes_are_accepted(self):
        atoms = (SeedAtom('character:one', 'character', 'hanzi', '一', '一'),)
        digest = graph_digest(SeedGraph(atoms, ()))
        for code in ('weak-gloss', 'stroke-name-mismatch'):
            manifest = ContentManifest({}, atoms, (), (), digest,
                                       (SeedDiagnostic(code, ('character:one',), '一', f'{code} example'),))
            self.assertEqual(diagnostics_snapshot(manifest)['records'][0]['code'], code)

    def test_snapshot_sorts_ids_and_deduplicates_identical_warnings(self):
        atoms = (SeedAtom('character:u65e5', 'character', 'hanzi', '日', '日'),
                 SeedAtom('component:u65e5', 'component', 'hanzi', '日', '日'))
        warning = SeedDiagnostic('multiple-readings',
                                 ('component:u65e5', 'character:u65e5'),
                                 '日', 'two readings')
        manifest = ContentManifest({'test': 'source-hash'}, atoms, (), (), 'digest',
                                   (warning, warning))
        snapshot = diagnostics_snapshot(manifest)
        self.assertEqual(snapshot['sourceHashes'], {'test': 'source-hash'})
        self.assertEqual(len(snapshot['records']), 1)
        self.assertEqual(snapshot['records'][0]['atomIds'],
                         ['character:u65e5', 'component:u65e5'])
        reversed_roles = replace(manifest, structured_diagnostics=(replace(
            warning, atom_ids=tuple(reversed(warning.atom_ids))),))
        self.assertEqual(snapshot['records'][0]['id'],
                         diagnostics_snapshot(reversed_roles)['records'][0]['id'])

    def test_snapshot_rejects_invalid_warning_before_write(self):
        manifest = ContentManifest({}, (), (), (), 'digest')
        cases = (
            SeedDiagnostic('wrong-code', (), '日', 'message'),
            SeedDiagnostic('ids-fallback', ('missing',), '日', 'message'),
            SeedDiagnostic('ids-fallback', (), '', 'message'),
            SeedDiagnostic('ids-fallback', (), '日', 'x' * 2049),
            SeedDiagnostic('ids-fallback', (), '😀' * 257, 'message'),
        )
        for warning in cases:
            with self.subTest(warning=warning.code, message_length=len(warning.message)):
                with self.assertRaises(ValueError):
                    diagnostics_snapshot(replace(manifest, structured_diagnostics=(warning,)))
        with self.assertRaises(ValueError):
            diagnostics_snapshot(replace(manifest, source_hashes={'test': ''}))

    def test_snapshot_rejects_more_than_four_mib(self):
        manifest = ContentManifest({}, (), (), (), 'digest', tuple(
            SeedDiagnostic('unsupported-pinyin', (), str(index), 'x' * 1800)
            for index in range(2500)
        ))
        with self.assertRaisesRegex(ValueError, 'four MiB'):
            diagnostics_snapshot(manifest)


if __name__ == '__main__':
    unittest.main()
