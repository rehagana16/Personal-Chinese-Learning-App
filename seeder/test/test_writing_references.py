import unittest
from dataclasses import asdict, replace
import hashlib
import json
from pathlib import Path

from seeder.build import build_manifest
from seeder.hanzi import nested_id, parse_ids
from seeder.models import ContentManifest, DictionaryRecord, SeedAtom, SeedContentError, SeedEdge, SourceData
from seeder.sources import load_sources
from seeder.writing_references import _fingerprint, build_writing_references, validate_writing_references


def fixture(matches=((0,), (1, 0), (1, 1))):
    owner = SeedAtom('character:owner', 'character', 'hanzi', '森', '森',
                     stroke_paths=('M 0 0 L 1 1 Z',) * 3,
                     stroke_medians=(((0, -80), (1, 1)),) * 3)
    target = SeedAtom(nested_id('⿰木木'), 'component', 'hanzi', '⿰木木', 'group')
    source = SourceData((), {}, {'森': DictionaryRecord('森', '⿱木⿰木木', (), None, None, matches)}, {}, {}, {'source': 'hash'})
    edges = (SeedEdge(owner.id, target.id, 1, 'top-bottom', ('write',)),)
    manifest = ContentManifest(source.source_hashes, (owner, target), edges, (), 'digest')
    return manifest, source


class WritingReferenceTests(unittest.TestCase):
    def test_pinned_corpus_and_source_order(self):
        root = Path(__file__).resolve().parents[2]
        source = load_sources(root / 'seeder/vendor', root / 'seeder/data/hsk-1-3-characters.txt')
        manifest = build_manifest(source)
        references = build_writing_references(manifest, source)
        self.assertEqual(manifest.digest, 'a601c04a6ec6003fd529f02bd281a9a3e43f01901dc5288e50db3124ccadedca')
        self.assertEqual(len(references), 71)
        self.assertEqual(sum(ref.atom_id.startswith('component:ids:') for ref in references), 47)
        self.assertEqual(sum(ref.atom_id.startswith('stroke:') for ref in references), 24)
        reversed_source = replace(source, dictionary=dict(reversed(list(source.dictionary.items()))),
                                  graphics=dict(reversed(list(source.graphics.items()))))
        self.assertEqual(references, build_writing_references(manifest, reversed_source))
        validate_writing_references(manifest, references)

    def test_complete_repeated_leaves_keep_original_indices(self):
        manifest, source = fixture()
        references = build_writing_references(manifest, source)
        self.assertEqual(references[0].stroke_indices, (1, 2))
        self.assertEqual(references[0].decomposition_path, (1,))
        self.assertEqual(references[0].derivation_version, 1)
        self.assertEqual(parse_ids('⿰木木').children[1].expression, '木')
        fields = asdict(references[0])
        fingerprint = fields.pop('reference_fingerprint')
        encoded = json.dumps(fields, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)
        self.assertEqual(fingerprint, hashlib.sha256(encoded.encode('utf-8')).hexdigest())

    def test_stroke_reference_uses_sorted_owner_then_numeric_slot(self):
        manifest, source = fixture()
        root = SeedAtom('stroke:unknown', 'stroke', 'hanzi', 'unknown', 'Unnamed stroke')
        owner = replace(manifest.atoms[0], id='character:alternate', form='一')
        edges = tuple(SeedEdge(atom.id, root.id, slot, 'stroke-seq', ('write',))
                      for atom in (manifest.atoms[0], owner) for slot in (2, 1))
        manifest = replace(manifest, atoms=(manifest.atoms[0], root, owner), edges=edges)
        ref, = build_writing_references(manifest, source)
        self.assertEqual((ref.owner_atom_id, ref.stroke_indices, ref.decomposition_path),
                         (owner.id, (1,), ()))
        self.assertEqual((ref,), build_writing_references(replace(manifest, atoms=tuple(reversed(manifest.atoms)),
                                                                 edges=tuple(reversed(edges))), source))

    def test_missing_repeated_leaf_and_malformed_matches_rejected(self):
        for matches in (((0,), (1, 0), (1, 0)), ((0,), (1, 0), None),
                        ((0,), (1, 0), (1, 2)), ((0,), (1, 0), (1, 1, 0)),
                        ((0,), (1, 0), (1,)), ((0,), (1, 0)),
                        ((0,), (1, 0), (-1, 1))):
            with self.subTest(matches=matches):
                with self.assertRaises(SeedContentError):
                    build_writing_references(*fixture(matches))

    def test_source_hash_mismatch_and_missing_owner_geometry(self):
        manifest, source = fixture()
        with self.assertRaises(SeedContentError):
            build_writing_references(manifest, replace(source, source_hashes={'source': 'changed'}))
        owner = replace(manifest.atoms[0], stroke_paths=None, stroke_medians=None)
        with self.assertRaises(SeedContentError):
            build_writing_references(replace(manifest, atoms=(owner, manifest.atoms[1])), source)

    def test_independent_validation_rejects_tampering(self):
        manifest, source = fixture()
        ref, = build_writing_references(manifest, source)
        for changes in ({'stroke_indices': (1, 1)}, {'stroke_indices': (2, 1)},
                        {'stroke_indices': (99,)}, {'owner_atom_id': 'absent'},
                        {'atom_id': 'absent'}, {'content_digest': 'changed'},
                        {'source_hashes': {'source': 'changed'}}, {'reference_fingerprint': 'bad'},
                        {'derivation_version': 2}, {'decomposition_path': (-1,)}):
            with self.subTest(changes=changes), self.assertRaises(SeedContentError):
                validate_writing_references(manifest, (replace(ref, **changes),))
        with self.assertRaises(SeedContentError):
            validate_writing_references(manifest, ())
        with self.assertRaises(SeedContentError):
            validate_writing_references(manifest, (ref, ref))

    def test_direct_geometry_independently_validated(self):
        manifest, source = fixture()
        references = build_writing_references(manifest, source)
        for changes in ({'stroke_paths': ('',) * 3}, {'stroke_paths': ('nonsense',) * 3},
                        {'stroke_paths': ('M 0 0 L 1 Z',) * 3},
                        {'stroke_medians': (((0, float('nan')), (1, 1)),) * 3},
                        {'stroke_medians': (((0, 0),),) * 3}, {'stroke_paths': ('M 0 0',)},
                        {'stroke_paths': None}):
            invalid = replace(manifest, atoms=(replace(manifest.atoms[0], **changes), manifest.atoms[1]))
            with self.subTest(changes=changes), self.assertRaises(SeedContentError):
                validate_writing_references(invalid, references)

    def test_forged_group_path_rejected_even_with_matching_fingerprint(self):
        manifest, source = fixture()
        ref, = build_writing_references(manifest, source)
        forged = replace(ref, decomposition_path=(9,))
        forged = replace(forged, reference_fingerprint=_fingerprint(forged))
        with self.assertRaises(SeedContentError):
            validate_writing_references(manifest, (forged,))

    def test_incomplete_occurrence_skipped_for_complete_alternative(self):
        manifest, source = fixture(((0,), (1, 0), None))
        alternate = replace(manifest.atoms[0], id='character:alternate', form='林')
        dictionary = dict(source.dictionary)
        dictionary['林'] = replace(dictionary['森'], character='林', matches=((0,), (1, 0), (1, 1)))
        manifest = replace(manifest, atoms=(*manifest.atoms, alternate), edges=(*manifest.edges,
                           replace(manifest.edges[0], parent_id=alternate.id)))
        refs = build_writing_references(manifest, replace(source, dictionary=dictionary))
        self.assertEqual(refs[0].owner_atom_id, alternate.id)


if __name__ == '__main__':
    unittest.main()
