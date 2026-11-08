"""Integration tests for the transactional curriculum loader."""

import os
import threading
import time
import unittest
from dataclasses import replace
from pathlib import Path
from urllib.parse import urlparse

import psycopg

from seeder.build import build_manifest, graph_digest
from seeder.load import load_manifest
from seeder.models import AudioManifest, ContentManifest, SeedAtom, SeedContentError, SeedDiagnostic, SeedEdge, SeedGraph
from seeder.sources import load_sources
from seeder.writing_references import build_writing_references, _fingerprint
from seeder.models import WritingReference


def references(seed):
    ref = WritingReference('stroke:heng', 'character:one', (0,), (), seed.digest,
                           dict(seed.source_hashes), 1, '')
    return (replace(ref, reference_fingerprint=_fingerprint(ref)),)


TEST_URL = os.environ.get('TEST_DATABASE_URL')
if not TEST_URL or TEST_URL == os.environ.get('DATABASE_URL') or not urlparse(TEST_URL).path.endswith('_test'):
    raise RuntimeError('TEST_DATABASE_URL must name a distinct _test database')

FIXTURE_IDS = (
    'stroke:heng', 'stroke:shu', 'stroke:pie', 'component:ri', 'component:yue',
    'character:ming', 'initial:x', 'final:iang', 'tone:3', 'tone:2',
    'syllable:xiang3',
)


def manifest(*, changed=False):
    atoms = (
        SeedAtom('stroke:heng', 'stroke', 'hanzi', '一', 'horizontal'),
        SeedAtom('character:one', 'character', 'hanzi', '一' if not changed else '壹', 'one',
                 stroke_paths=('M 0 0 L 1 0',), stroke_medians=(((0, 0), (1, 0)),)),
    )
    edges = (SeedEdge('character:one', 'stroke:heng', 0, 'stroke-seq', ('write',)),)
    graph = SeedGraph(atoms, edges)
    return ContentManifest({'test': 'source-hash'}, atoms, edges, (), graph_digest(graph))


class LoadTests(unittest.TestCase):
    def setUp(self):
        self.connection = psycopg.connect(TEST_URL, autocommit=True)
        with self.connection.transaction():
            self.connection.execute('TRUNCATE TABLE "ReviewState", "Composition", "Atom", "User" CASCADE')
            self.connection.execute('UPDATE "ContentVersion" SET "activeGraphDigest" = NULL, '
                                    '"sourceHashes" = %s, diagnostics = NULL', ('{}',))

    def tearDown(self):
        self.connection.execute('DROP TRIGGER IF EXISTS reject_seed_edge ON "Composition"')
        self.connection.execute('DROP FUNCTION IF EXISTS reject_seed_edge()')
        self.connection.close()

    def scalar(self, sql, params=()):
        return self.connection.execute(sql, params).fetchone()[0]

    def snapshot(self):
        return {table: self.connection.execute(
            f'SELECT row_to_json(t)::text FROM "{table}" t ORDER BY row_to_json(t)::text'
        ).fetchall() for table in ('Atom', 'Composition', 'ContentVersion', 'WritingReference', 'User',
                                  'ReviewState', 'Rep', 'Session')}

    def diagnostic_manifest(self, message):
        return replace(manifest(), structured_diagnostics=(
            SeedDiagnostic('ids-fallback', ('character:one',), 'character:one', message),
        ))

    def stored_diagnostics(self):
        return self.scalar('SELECT diagnostics FROM "ContentVersion" WHERE id=1')

    def add_progress(self):
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                'VALUES (%s,%s,%s,%s,%s,now())', ('state', 'learner', 'stroke:heng', 'write', 1))

    def test_ranks_and_introducers_are_stored(self):
        atoms = (
            SeedAtom('character:one', 'character', 'hanzi', '一', '一', rank=0,
                     stroke_paths=('M 0 0 L 1 0',), stroke_medians=(((0, 0), (1, 0)),)),
            SeedAtom('syllable:yi1', 'syllable', 'pinyin', 'yī', 'yī', pinyin='yi1', rank=1,
                     introduced_by='character:one'),
        )
        seed = ContentManifest({'test': 'source-hash'}, atoms, (), (), graph_digest(SeedGraph(atoms, ())))
        load_manifest(self.connection, seed)
        self.assertEqual(self.scalar('SELECT rank FROM "Atom" WHERE id=%s', ('syllable:yi1',)), 1)
        self.assertEqual(self.scalar('SELECT "introducedById" FROM "Atom" WHERE id=%s', ('syllable:yi1',)),
                         'character:one')

    def test_other_readings_are_stored_and_cleared(self):
        def seed(other_readings):
            atoms = (SeedAtom('character:long', 'character', 'hanzi', '长', '长', pinyin='chang2',
                              other_readings=other_readings),)
            return ContentManifest({'test': 'source-hash'}, atoms, (), (), graph_digest(SeedGraph(atoms, ())))

        load_manifest(self.connection, seed((('zhang3', 'zhǎng', 'chief'),)))
        self.assertEqual(self.scalar('SELECT "otherReadings" FROM "Atom" WHERE id=%s', ('character:long',)),
                         [{'pinyin': 'zhang3', 'form': 'zhǎng', 'meaning': 'chief'}])
        load_manifest(self.connection, seed(None))
        self.assertIsNone(self.scalar('SELECT "otherReadings" FROM "Atom" WHERE id=%s', ('character:long',)))

    def add_session(self):
        self.connection.execute('INSERT INTO "Session" (id, "userId", "goalReps") VALUES (%s,%s,%s)',
                                ('session', 'learner', 5))
        self.connection.execute('INSERT INTO "Rep" (id, "sessionId", position, "atomId", skill, drill, status) '
                                'VALUES (%s,%s,%s,%s,%s,%s,%s)',
                                ('rep', 'session', 0, 'stroke:heng', 'write', 'recall-text', 'answered'))

    def progress_counts(self):
        return {table: self.scalar(f'SELECT count(*) FROM "{table}"')
                for table in ('User', 'ReviewState', 'Session', 'Rep')}

    def test_reset_progress_allows_replacing_studied_curriculum(self):
        load_manifest(self.connection, manifest())
        self.add_progress()
        self.add_session()
        result = load_manifest(self.connection, manifest(changed=True), reset_progress=True)
        self.assertTrue(result.progress_reset)
        self.assertEqual(self.progress_counts(), {'User': 1, 'ReviewState': 0, 'Session': 0, 'Rep': 0})
        self.assertEqual(self.scalar('SELECT form FROM "Atom" WHERE id=%s', ('character:one',)), '壹')

    def test_reset_progress_rolls_back_with_a_failed_load(self):
        load_manifest(self.connection, manifest())
        self.add_progress()
        self.add_session()
        before = self.snapshot()
        self.connection.execute('CREATE FUNCTION reject_seed_edge() RETURNS trigger LANGUAGE plpgsql '
                                "AS $$ BEGIN RAISE EXCEPTION 'edge refused'; END $$")
        self.connection.execute('CREATE TRIGGER reject_seed_edge BEFORE INSERT ON "Composition" '
                                'FOR EACH ROW EXECUTE FUNCTION reject_seed_edge()')
        with self.assertRaisesRegex(psycopg.Error, 'edge refused'):
            load_manifest(self.connection, manifest(changed=True), reset_progress=True)
        self.assertEqual(self.snapshot(), before)
        self.assertEqual(self.progress_counts(), {'User': 1, 'ReviewState': 1, 'Session': 1, 'Rep': 1})

    def test_reset_flag_keeps_progress_when_graph_is_unchanged(self):
        load_manifest(self.connection, manifest())
        self.add_progress()
        result = load_manifest(self.connection, manifest(), reset_progress=True)
        self.assertFalse(result.progress_reset)
        self.assertEqual(self.scalar('SELECT count(*) FROM "ReviewState"'), 1)

    def test_diagnostics_capture_preserves_nonempty_history(self):
        seed = manifest()
        refs = references(seed)
        load_manifest(self.connection, seed, writing_references=refs)
        # Model a legacy graph whose diagnostics were never captured.
        self.connection.execute('UPDATE "ContentVersion" SET diagnostics = NULL WHERE id = 1')
        self.assertIsNone(self.stored_diagnostics())
        self.assertEqual(self.scalar('SELECT diagnostics IS NULL FROM "ContentVersion" WHERE id = 1'), True)
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                'VALUES (%s,%s,%s,%s,%s,now())',
                                ('state', 'learner', 'stroke:heng', 'write', 3))
        self.connection.execute('INSERT INTO "Session" (id, "userId", "goalReps") VALUES (%s,%s,%s)',
                                ('session', 'learner', 5))
        self.connection.execute('INSERT INTO "Rep" (id, "sessionId", position, "atomId", skill, drill, status) '
                                'VALUES (%s,%s,%s,%s,%s,%s,%s)',
                                ('rep', 'session', 0, 'stroke:heng', 'write', 'recall-text', 'answered'))
        before = self.snapshot()
        self.assertEqual(len(before['User']), 1)
        self.assertEqual(len(before['ReviewState']), 1)
        self.assertEqual(len(before['Session']), 1)
        self.assertEqual(len(before['Rep']), 1)
        capture = self.diagnostic_manifest('IDS source absent')
        load_manifest(self.connection, capture, writing_references=refs)
        after = self.snapshot()
        for table in ('User', 'ReviewState', 'Rep', 'Session', 'Atom', 'Composition', 'WritingReference'):
            self.assertEqual(before[table], after[table], table)
        self.assertNotEqual(before['ContentVersion'], after['ContentVersion'])
        stored = self.stored_diagnostics()
        self.assertEqual(stored['digest'], seed.digest)
        self.assertEqual(stored['sourceHashes'], {'test': 'source-hash'})
        self.assertEqual(len(stored['records']), 1)
        self.assertEqual(stored['records'][0]['code'], 'ids-fallback')
        self.assertEqual(stored['records'][0]['atomIds'], ['character:one'])
        before_rejection = self.snapshot()
        changed_sources = replace(capture, source_hashes={'test': 'different'})
        with self.assertRaisesRegex(SeedContentError, 'source hashes'):
            load_manifest(self.connection, changed_sources,
                          writing_references=references(changed_sources))
        self.assertEqual(before_rejection, self.snapshot())
        with self.assertRaisesRegex(SeedContentError, 'immutable'):
            load_manifest(self.connection, capture)
        self.assertEqual(before_rejection, self.snapshot())

    def test_failed_capture_rolls_back(self):
        seed = self.diagnostic_manifest('old warning')
        load_manifest(self.connection, seed)
        before = self.snapshot()
        self.connection.execute('CREATE FUNCTION reject_seed_edge() RETURNS trigger LANGUAGE plpgsql '
                                "AS $$ BEGIN RAISE EXCEPTION 'diagnostics refused'; END $$")
        self.connection.execute('CREATE TRIGGER reject_seed_diagnostics BEFORE UPDATE OF diagnostics ON "ContentVersion" '
                                'FOR EACH ROW EXECUTE FUNCTION reject_seed_edge()')
        try:
            with self.assertRaisesRegex(psycopg.Error, 'diagnostics refused'):
                load_manifest(self.connection, self.diagnostic_manifest('new warning'))
            self.assertEqual(before, self.snapshot())
            self.assertEqual(self.stored_diagnostics()['records'][0]['message'], 'old warning')
        finally:
            self.connection.execute('DROP TRIGGER reject_seed_diagnostics ON "ContentVersion"')

    def test_repeat_diagnostics_are_idempotent(self):
        seed = self.diagnostic_manifest('same warning')
        load_manifest(self.connection, seed)
        before = self.snapshot()
        stored = self.stored_diagnostics()
        load_manifest(self.connection, seed)
        after = self.snapshot()
        for table in ('User', 'ReviewState', 'Rep', 'Session', 'Atom', 'WritingReference'):
            self.assertEqual(before[table], after[table], table)
        self.assertEqual(self.stored_diagnostics(), stored)
        self.assertEqual(len(stored['records']), 1)

    def test_invalid_diagnostic_reference_rejects_before_writes(self):
        seed = self.diagnostic_manifest('old warning')
        load_manifest(self.connection, seed)
        before = self.snapshot()
        invalid = replace(seed, structured_diagnostics=(
            SeedDiagnostic('ids-fallback', ('character:missing',), 'character:one', 'bad warning'),
        ))
        with self.assertRaisesRegex(ValueError, 'un-emitted atom'):
            load_manifest(self.connection, invalid)
        self.assertEqual(before, self.snapshot())

    def test_first_reference_upgrade_and_repeat_preserve_history(self):
        self.test_first_load_and_identical_rerun_preserve_rows()
        seed = manifest()
        before = self.snapshot()
        load_manifest(self.connection, seed, writing_references=references(seed))
        load_manifest(self.connection, seed, writing_references=references(seed))
        after = self.snapshot()
        self.assertEqual(self.scalar('SELECT count(*) FROM "WritingReference"'), 1)
        for table in ('ReviewState', 'Rep', 'Session'):
            self.assertEqual(before[table], after[table])
        before = after
        for refs in ((), (replace(references(seed)[0], derivation_version=2),),
                     (replace(references(seed)[0], owner_atom_id='missing'),)):
            with self.assertRaises(SeedContentError):
                load_manifest(self.connection, seed, writing_references=refs)
            self.assertEqual(before, self.snapshot())

    def test_same_digest_changed_sources_refused_before_first_reference(self):
        self.test_first_load_and_identical_rerun_preserve_rows()
        seed = manifest()
        changed = replace(seed, source_hashes={'test': 'different'})
        before = self.snapshot()
        for refs in ((), references(changed)):
            with self.assertRaises(SeedContentError):
                load_manifest(self.connection, changed, AudioManifest({'character:one': 'new-audio'}),
                              writing_references=refs)
            self.assertEqual(before, self.snapshot())

    def test_authorized_content_replacement_removes_obsolete_references(self):
        seed = manifest()
        load_manifest(self.connection, seed, writing_references=references(seed))
        load_manifest(self.connection, manifest(changed=True))
        self.assertEqual(self.scalar('SELECT count(*) FROM "WritingReference"'), 0)

    def test_valid_alternative_owner_cannot_replace_existing_reference(self):
        seed = manifest()
        owner = replace(seed.atoms[1], id='character:other')
        graph = SeedGraph((*seed.atoms, owner), (*seed.edges,
            SeedEdge(owner.id, 'stroke:heng', 0, 'stroke-seq', ('write',))))
        seed = replace(seed, atoms=graph.atoms, edges=graph.edges, digest=graph_digest(graph))
        refs = references(seed)
        load_manifest(self.connection, seed, writing_references=refs)
        alternative = replace(refs[0], owner_atom_id=owner.id)
        alternative = replace(alternative, reference_fingerprint=_fingerprint(alternative))
        before = self.snapshot()
        with self.assertRaisesRegex(SeedContentError, 'immutable'):
            load_manifest(self.connection, seed, AudioManifest({owner.id: 'new-audio'}),
                          writing_references=(alternative,))
        self.assertEqual(before, self.snapshot())

    def test_failure_after_reference_insertion_rolls_back_everything(self):
        seed = manifest()
        load_manifest(self.connection, seed)
        before = self.snapshot()
        self.connection.execute('CREATE FUNCTION reject_seed_edge() RETURNS trigger LANGUAGE plpgsql '
                                "AS $$ BEGIN RAISE EXCEPTION 'audio refused'; END $$")
        self.connection.execute('CREATE TRIGGER reject_seed_audio BEFORE UPDATE OF "audioBasename" ON "Atom" '
                                'FOR EACH ROW EXECUTE FUNCTION reject_seed_edge()')
        try:
            with self.assertRaisesRegex(psycopg.Error, 'audio refused'):
                load_manifest(self.connection, seed, AudioManifest({'character:one': 'clip'}),
                              writing_references=references(seed))
            self.assertEqual(before, self.snapshot())
        finally:
            self.connection.execute('DROP TRIGGER reject_seed_audio ON "Atom"')

    def put_fixture(self):
        for atom_id in FIXTURE_IDS:
            kind = atom_id.split(':')[0]
            track = 'pinyin' if kind in ('initial', 'final', 'tone', 'syllable') else 'hanzi'
            self.connection.execute('INSERT INTO "Atom" (id, kind, track, form, label) '
                                    'VALUES (%s,%s,%s,%s,%s)',
                                    (atom_id, kind, track, atom_id, atom_id))

    def wait_for_loader_version_lock(self, timeout=3):
        deadline = time.monotonic() + timeout
        with psycopg.connect(TEST_URL, autocommit=True, connect_timeout=3) as observer:
            while time.monotonic() < deadline:
                try:
                    observer.execute('SELECT id FROM "ContentVersion" WHERE id=1 FOR UPDATE NOWAIT')
                except psycopg.errors.LockNotAvailable:
                    return
                time.sleep(0.02)
        self.fail('loader did not acquire ContentVersion lock')

    def start_loader(self, seed):
        outcome = []

        def run():
            try:
                with psycopg.connect(TEST_URL, autocommit=True, connect_timeout=3) as other:
                    other.execute('SET statement_timeout = 5000')
                    load_manifest(other, seed)
                outcome.append('loaded')
            except Exception as error:
                outcome.append(error)

        worker = threading.Thread(target=run, daemon=True)
        worker.start()
        return worker, outcome

    def test_first_load_and_identical_rerun_preserve_rows(self):
        seed = manifest()
        first = load_manifest(self.connection, seed)
        self.assertEqual(first.digest, seed.digest)
        self.assertEqual((self.scalar('SELECT count(*) FROM "Atom"'),
                          self.scalar('SELECT count(*) FROM "Composition"')), (2, 1))
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                'VALUES (%s,%s,%s,%s,%s,now())',
                                ('state', 'learner', 'stroke:heng', 'write', 3))
        self.connection.execute('INSERT INTO "Session" (id, "userId", "goalReps") VALUES (%s,%s,%s)',
                                ('session', 'learner', 5))
        self.connection.execute('INSERT INTO "Rep" (id, "sessionId", position, "atomId", skill, drill, status) '
                                'VALUES (%s,%s,%s,%s,%s,%s,%s)',
                                ('rep', 'session', 0, 'stroke:heng', 'write', 'recall-text', 'answered'))
        load_manifest(self.connection, seed)
        self.assertEqual(self.scalar('SELECT reps FROM "ReviewState" WHERE id=%s', ('state',)), 3)
        self.assertEqual(self.scalar('SELECT status FROM "Rep" WHERE id=%s', ('rep',)), 'answered')
        self.assertEqual(self.scalar('SELECT count(*) FROM "Session"'), 1)

    def test_changed_digest_reconciles_stale_rows_without_progress(self):
        old = manifest()
        load_manifest(self.connection, old)
        replacement = manifest(changed=True)
        load_manifest(self.connection, replacement)
        self.assertEqual(self.scalar('SELECT form FROM "Atom" WHERE id=%s', ('character:one',)), '壹')
        self.assertEqual(self.scalar('SELECT "activeGraphDigest" FROM "ContentVersion" WHERE id=1'), replacement.digest)
        smaller = SeedGraph((replacement.atoms[0],), ())
        pruned = ContentManifest({}, smaller.atoms, smaller.edges, (), graph_digest(smaller))
        load_manifest(self.connection, pruned)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 1)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Composition"'), 0)

    def test_changed_digest_refuses_progress_without_writes(self):
        old = manifest()
        load_manifest(self.connection, old)
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                'VALUES (%s,%s,%s,%s,%s,now())',
                                ('state', 'learner', 'stroke:heng', 'write', 1))
        with self.assertRaisesRegex(SeedContentError, 'progress'):
            load_manifest(self.connection, manifest(changed=True))
        self.assertEqual(self.scalar('SELECT form FROM "Atom" WHERE id=%s', ('character:one',)), '一')
        self.assertEqual(self.scalar('SELECT "activeGraphDigest" FROM "ContentVersion" WHERE id=1'), old.digest)

    def test_digest_geometry_and_unknown_audio_fail_before_writes(self):
        seed = manifest()
        invalid = replace(seed, atoms=(replace(seed.atoms[1], form='乙'), seed.atoms[0]))
        with self.assertRaisesRegex(SeedContentError, 'digest'):
            load_manifest(self.connection, invalid)
        bad_geometry = replace(seed.atoms[1], stroke_medians=())
        broken = SeedGraph((seed.atoms[0], bad_geometry), seed.edges)
        with self.assertRaisesRegex(SeedContentError, 'geometry'):
            load_manifest(self.connection, replace(seed, atoms=broken.atoms, digest=graph_digest(broken)))
        with self.assertRaisesRegex(SeedContentError, 'audio'):
            load_manifest(self.connection, seed, AudioManifest({'missing': 'clip'}))
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 0)

    def test_audio_update_on_same_digest_preserves_progress(self):
        seed = manifest()
        load_manifest(self.connection, seed)
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                'VALUES (%s,%s,%s,%s,%s,now())',
                                ('state', 'learner', 'stroke:heng', 'write', 2))
        load_manifest(self.connection, seed, AudioManifest({'character:one': 'one-clip'}))
        self.assertEqual(self.scalar('SELECT "audioBasename" FROM "Atom" WHERE id=%s', ('character:one',)), 'one-clip')
        self.assertEqual(self.scalar('SELECT reps FROM "ReviewState" WHERE id=%s', ('state',)), 2)
        load_manifest(self.connection, seed)
        self.assertEqual(self.scalar('SELECT "audioBasename" FROM "Atom" WHERE id=%s', ('character:one',)), 'one-clip')

    def test_changed_graph_discards_stale_audio_on_reused_atom_id(self):
        seed = manifest()
        load_manifest(self.connection, seed, AudioManifest({'character:one': 'old-form'}))
        load_manifest(self.connection, manifest(changed=True))
        self.assertIsNone(self.scalar('SELECT "audioBasename" FROM "Atom" WHERE id=%s',
                                      ('character:one',)))

    def test_identical_graph_preserves_mnemonic_review_until_imported_text_changes(self):
        seed = manifest()
        with_old = replace(seed, atoms=(seed.atoms[0], replace(seed.atoms[1], mnemonic='old cue')))
        load_manifest(self.connection, with_old)
        self.connection.execute('UPDATE "Atom" SET "mnemonicReviewed"=true WHERE id=%s',
                                ('character:one',))
        load_manifest(self.connection, seed)
        self.assertEqual(self.connection.execute('SELECT mnemonic, "mnemonicReviewed" FROM "Atom" WHERE id=%s',
                                                 ('character:one',)).fetchone(), ('old cue', True))
        load_manifest(self.connection, with_old)
        self.assertEqual(self.connection.execute('SELECT mnemonic, "mnemonicReviewed" FROM "Atom" WHERE id=%s',
                                                 ('character:one',)).fetchone(), ('old cue', True))
        with_new = replace(seed, atoms=(seed.atoms[0], replace(seed.atoms[1], mnemonic='new cue')))
        load_manifest(self.connection, with_new)
        self.assertEqual(self.connection.execute('SELECT mnemonic, "mnemonicReviewed" FROM "Atom" WHERE id=%s',
                                                 ('character:one',)).fetchone(), ('new cue', False))

    def test_changed_graph_clears_stale_mnemonics_and_review_flags(self):
        seed = manifest()
        with_old = replace(seed, atoms=(seed.atoms[0], replace(seed.atoms[1], mnemonic='old cue')))
        load_manifest(self.connection, with_old)
        self.connection.execute('UPDATE "Atom" SET "mnemonicReviewed"=true WHERE id=%s',
                                ('character:one',))
        changed = manifest(changed=True)
        load_manifest(self.connection, changed)
        self.assertEqual(self.connection.execute('SELECT mnemonic, "mnemonicReviewed" FROM "Atom" WHERE id=%s',
                                                 ('character:one',)).fetchone(), (None, False))

    def test_empty_manifest_cannot_erase_unstudied_curriculum(self):
        seed = manifest()
        load_manifest(self.connection, seed)
        empty = SeedGraph((), ())
        empty_manifest = ContentManifest({}, (), (), (), graph_digest(empty))
        with self.assertRaisesRegex(SeedContentError, 'empty'):
            load_manifest(self.connection, empty_manifest)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 2)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Composition"'), 1)
        self.assertEqual(self.scalar('SELECT "activeGraphDigest" FROM "ContentVersion" WHERE id=1'), seed.digest)

    def test_first_demo_replacement_discards_only_unstudied_pending_fixture_queue(self):
        self.put_fixture()
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "Session" (id, "userId", "goalReps") VALUES (%s,%s,%s)',
                                ('session', 'learner', 5))
        self.connection.execute('INSERT INTO "Rep" (id, "sessionId", position, "atomId", skill, drill) '
                                'VALUES (%s,%s,%s,%s,%s,%s)',
                                ('rep', 'session', 0, 'stroke:shu', 'write', 'recall-text'))
        load_manifest(self.connection, manifest())
        self.assertEqual(self.scalar('SELECT count(*) FROM "Session"'), 0)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 2)
        self.assertEqual(self.scalar('SELECT count(*) FROM "User"'), 1)

    def test_demo_progress_refuses_replacement(self):
        self.put_fixture()
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        self.connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                'VALUES (%s,%s,%s,%s,%s,now())',
                                ('state', 'learner', 'stroke:shu', 'write', 1))
        with self.assertRaisesRegex(SeedContentError, 'migration'):
            load_manifest(self.connection, manifest())
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 11)
        self.assertIsNone(self.scalar('SELECT "activeGraphDigest" FROM "ContentVersion" WHERE id=1'))

    def test_unversioned_unknown_content_refuses_replacement(self):
        self.connection.execute('INSERT INTO "Atom" (id, kind, track, form, label) '
                                'VALUES (%s,%s,%s,%s,%s)',
                                ('character:personal', 'character', 'hanzi', '我', 'mine'))
        with self.assertRaisesRegex(SeedContentError, 'Unversioned'):
            load_manifest(self.connection, manifest())
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 1)

    def test_failed_edge_insert_rolls_back_atoms_and_digest(self):
        self.connection.execute('CREATE FUNCTION reject_seed_edge() RETURNS trigger LANGUAGE plpgsql '
                                "AS $$ BEGIN RAISE EXCEPTION 'edge refused'; END $$")
        self.connection.execute('CREATE TRIGGER reject_seed_edge BEFORE INSERT ON "Composition" '
                                'FOR EACH ROW EXECUTE FUNCTION reject_seed_edge()')
        with self.assertRaisesRegex(psycopg.Error, 'edge refused'):
            load_manifest(self.connection, manifest())
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 0)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Composition"'), 0)
        self.assertIsNone(self.scalar('SELECT "activeGraphDigest" FROM "ContentVersion" WHERE id=1'))

    def test_inflight_rep_commit_is_seen_before_fixture_preflight(self):
        self.put_fixture()
        self.connection.execute('INSERT INTO "User" (id) VALUES (%s)', ('learner',))
        with psycopg.connect(TEST_URL, autocommit=True, connect_timeout=3) as rep_connection:
            rep_connection.execute('SET statement_timeout = 5000')
            with rep_connection.transaction():
                rep_connection.execute('SELECT id FROM "User" WHERE id=%s FOR UPDATE', ('learner',))
                rep_connection.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                       'VALUES (%s,%s,%s,%s,%s,now())',
                                       ('state', 'learner', 'stroke:shu', 'write', 1))
                worker, outcome = self.start_loader(manifest())
                self.wait_for_loader_version_lock()
                self.assertTrue(worker.is_alive())
            worker.join(5)
        self.assertFalse(worker.is_alive())
        self.assertEqual(len(outcome), 1)
        self.assertIsInstance(outcome[0], SeedContentError)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 11)

    def test_new_user_creation_commits_before_replacement_preflight(self):
        self.put_fixture()
        with psycopg.connect(TEST_URL, autocommit=True, connect_timeout=3) as new_user:
            new_user.execute('SET statement_timeout = 5000')
            with new_user.transaction():
                new_user.execute('INSERT INTO "User" (id) VALUES (%s)', ('new-learner',))
                new_user.execute('INSERT INTO "ReviewState" (id, "userId", "atomId", skill, reps, "updatedAt") '
                                 'VALUES (%s,%s,%s,%s,%s,now())',
                                 ('new-state', 'new-learner', 'stroke:shu', 'write', 1))
                worker, outcome = self.start_loader(manifest())
                self.wait_for_loader_version_lock()
                self.assertTrue(worker.is_alive())
            worker.join(5)
        self.assertFalse(worker.is_alive())
        self.assertEqual(len(outcome), 1)
        self.assertIsInstance(outcome[0], SeedContentError)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 11)

    def test_full_pinned_manifest_loads_with_declared_counts_and_digest(self):
        root = Path(__file__).resolve().parents[2] / 'seeder'
        source = load_sources(root / 'vendor', root / 'data' / 'hsk-1-3-characters.txt')
        full = build_manifest(source)
        refs = build_writing_references(full, source)
        load_manifest(self.connection, full, writing_references=refs)
        load_manifest(self.connection, full, writing_references=refs)
        self.assertEqual(self.scalar('SELECT count(*) FROM "WritingReference"'), 24)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom"'), 1482)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Composition"'), 4056)
        self.assertEqual(self.scalar('SELECT "activeGraphDigest" FROM "ContentVersion" WHERE id=1'),
                         'f223ba2f747a6f1b884a3aa033aea670786a356f8668bdb5367260772ee37831')
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom" WHERE "strokePaths" IS NOT NULL'), 931)
        self.assertEqual(self.scalar('SELECT count(*) FROM "Atom" WHERE id = %s', ('stroke:unknown',)), 0)
        self.assertEqual(self.scalar("SELECT count(*) FROM \"Atom\" WHERE id LIKE 'component:ids:%%'"), 0)
        self.assertEqual(self.scalar('SELECT count(DISTINCT rank) FROM "Atom"'),
                         self.scalar('SELECT count(*) FROM "Atom"'))


if __name__ == '__main__':
    unittest.main()
