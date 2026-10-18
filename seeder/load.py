"""Apply a checked curriculum manifest as one PostgreSQL transaction."""

from dataclasses import asdict, dataclass
import json
import math
from uuid import uuid4

from seeder.build import graph_digest
from seeder.diagnostics import diagnostics_snapshot
from seeder.models import AudioManifest, ContentManifest, SeedContentError, SeedGraph, WritingReference
from seeder.validate import validate_graph
from seeder.writing_references import validate_writing_references


_FIXTURE_IDS = frozenset({
    'stroke:heng', 'stroke:shu', 'stroke:pie', 'component:ri', 'component:yue',
    'character:ming', 'initial:x', 'final:iang', 'tone:3', 'tone:2',
    'syllable:xiang3',
})
_BATCH_SIZE = 400


@dataclass(frozen=True)
class LoadResult:
    digest: str
    atom_count: int
    edge_count: int
    changed: bool
    audio_count: int
    progress_reset: bool


def _validate_manifest(manifest: ContentManifest, audio: AudioManifest | None) -> None:
    if not manifest.atoms:
        raise SeedContentError('Refusing empty content manifest')
    graph = SeedGraph(manifest.atoms, manifest.edges, manifest.diagnostics)
    validate_graph(graph)
    if graph_digest(graph) != manifest.digest:
        raise SeedContentError('Manifest graph digest mismatch')
    for atom in manifest.atoms:
        paths, medians = atom.stroke_paths, atom.stroke_medians
        if (paths is None) != (medians is None) or (paths is not None and
                (not paths or len(paths) != len(medians))):
            raise SeedContentError(f'Invalid stroke geometry for {atom.id}')
        if paths is not None:
            for path, median in zip(paths, medians):
                if not isinstance(path, str) or not path.strip() or len(median) < 2 or any(
                    len(point) != 2 or any(type(value) not in (int, float) or
                                           not math.isfinite(value) for value in point)
                    for point in median
                ):
                    raise SeedContentError(f'Invalid stroke geometry for {atom.id}')
    if audio is not None:
        # Revalidate mutable dictionaries, including values changed after construction.
        AudioManifest(dict(audio.basenames))
        unknown = set(audio.basenames) - {atom.id for atom in manifest.atoms}
        if unknown:
            raise SeedContentError(f'Unknown audio atom ID: {sorted(unknown)[0]}')


def _batches(rows):
    for start in range(0, len(rows), _BATCH_SIZE):
        yield rows[start:start + _BATCH_SIZE]


def _upsert_atoms(cursor, manifest: ContentManifest) -> None:
    for batch in _batches(manifest.atoms):
        rows = [{**asdict(atom), 'stroke_paths': atom.stroke_paths,
                 'stroke_medians': atom.stroke_medians,
                 'other_readings': None if atom.other_readings is None else [
                     {'pinyin': numbered, 'form': marked, 'meaning': meaning}
                     for numbered, marked, meaning in atom.other_readings]} for atom in batch]
        cursor.execute('''
            INSERT INTO "Atom" (id, kind, track, form, label, meaning, pinyin, mnemonic,
                                "strokePaths", "strokeMedians", rank, "otherReadings")
            SELECT id, kind, track, form, label, meaning, pinyin, mnemonic,
                   stroke_paths, stroke_medians, COALESCE(rank, 0), other_readings
            FROM jsonb_to_recordset(%s::jsonb) AS item(
                id text, kind text, track text, form text, label text, meaning text,
                pinyin text, mnemonic text, stroke_paths jsonb, stroke_medians jsonb, rank integer,
                other_readings jsonb)
            ON CONFLICT (id) DO UPDATE SET
                kind = EXCLUDED.kind, track = EXCLUDED.track, form = EXCLUDED.form,
                label = EXCLUDED.label, meaning = EXCLUDED.meaning,
                pinyin = EXCLUDED.pinyin, rank = EXCLUDED.rank,
                "otherReadings" = EXCLUDED."otherReadings",
                mnemonic = COALESCE(EXCLUDED.mnemonic, "Atom".mnemonic),
                "mnemonicReviewed" = CASE
                    WHEN EXCLUDED.mnemonic IS NOT NULL
                         AND EXCLUDED.mnemonic IS DISTINCT FROM "Atom".mnemonic
                    THEN false ELSE "Atom"."mnemonicReviewed" END,
                "strokePaths" = EXCLUDED."strokePaths",
                "strokeMedians" = EXCLUDED."strokeMedians"
        ''', (json.dumps(rows, ensure_ascii=False, allow_nan=False),))


def _update_introducers(cursor, manifest: ContentManifest) -> None:
    """Runs after every atom exists, so the self-referencing foreign key always resolves."""
    rows = [{'id': atom.id, 'introducedById': atom.introduced_by} for atom in manifest.atoms]
    for batch in _batches(rows):
        cursor.execute('''
            UPDATE "Atom" AS atom SET "introducedById" = item."introducedById"
            FROM jsonb_to_recordset(%s::jsonb) AS item(id text, "introducedById" text)
            WHERE atom.id = item.id AND atom."introducedById" IS DISTINCT FROM item."introducedById"
        ''', (json.dumps(batch, ensure_ascii=False),))


def _upsert_edges(cursor, manifest: ContentManifest) -> None:
    for batch in _batches(manifest.edges):
        rows = [{
            'id': uuid4().hex,
            'parentId': edge.parent_id, 'childId': edge.child_id,
            'slotIndex': edge.slot_index, 'layout': edge.layout,
            'requiredSkills': list(edge.required_skills),
        } for edge in batch]
        cursor.execute('''
            INSERT INTO "Composition" (id, "parentId", "childId", "slotIndex",
                                       layout, "requiredSkills")
            SELECT id, "parentId", "childId", "slotIndex", layout, "requiredSkills"
            FROM jsonb_to_recordset(%s::jsonb) AS item(
                id text, "parentId" text, "childId" text, "slotIndex" integer,
                layout text, "requiredSkills" text[])
            ON CONFLICT ("parentId", "slotIndex") DO UPDATE SET
                "childId" = EXCLUDED."childId", layout = EXCLUDED.layout,
                "requiredSkills" = EXCLUDED."requiredSkills"
        ''', (json.dumps(rows, ensure_ascii=False),))


def load_manifest(connection, manifest: ContentManifest,
                  audio: AudioManifest | None = None, *,
                  writing_references: tuple[WritingReference, ...] = (),
                  reset_progress: bool = False) -> LoadResult:
    """Serialize with study transactions and never replace studied graph content unless reset_progress explicitly deletes it."""

    _validate_manifest(manifest, audio)
    if writing_references:
        validate_writing_references(manifest, writing_references)
    snapshot = diagnostics_snapshot(manifest)
    progress_reset = False
    with connection.transaction():
        with connection.cursor() as cursor:
            cursor.execute('SELECT "activeGraphDigest", "sourceHashes" FROM "ContentVersion" WHERE id = 1 FOR UPDATE')
            row = cursor.fetchone()
            if row is None:
                raise SeedContentError('ContentVersion singleton is missing; apply migrations first')
            active_digest = row[0]
            # Blocks INSERTs of new learners while progress is checked. Existing study
            # transactions serialize through their User row lock.
            cursor.execute('LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE')
            cursor.execute('SELECT id FROM "User" ORDER BY id FOR UPDATE')
            cursor.fetchall()
            changed = active_digest != manifest.digest
            if not changed:
                if row[1] != manifest.source_hashes:
                    raise SeedContentError('Same graph digest has different source hashes')
                cursor.execute('SELECT "atomId", "ownerAtomId", "strokeIndices", "decompositionPath", '
                               '"contentDigest", "sourceHashes", "derivationVersion", '
                               '"referenceFingerprint" FROM "WritingReference"')
                incoming = {ref.atom_id: ref for ref in writing_references}
                for stored in cursor.fetchall():
                    old = WritingReference(stored[0], stored[1], tuple(stored[2]), tuple(stored[3]),
                                           stored[4], stored[5], stored[6], stored[7])
                    if incoming.get(old.atom_id) != old:
                        raise SeedContentError('Cannot change or remove an immutable writing reference')
            if changed:
                if reset_progress:
                    cursor.execute('DELETE FROM "Rep"')
                    cursor.execute('DELETE FROM "Session"')
                    cursor.execute('DELETE FROM "ReviewState"')
                    progress_reset = True
                cursor.execute('SELECT EXISTS (SELECT 1 FROM "ReviewState" LIMIT 1) OR '
                               'EXISTS (SELECT 1 FROM "Rep" WHERE status = %s LIMIT 1)',
                               ('answered',))
                if cursor.fetchone()[0]:
                    raise SeedContentError('Cannot replace curriculum with study progress; explicit migration required')
                cursor.execute('SELECT id FROM "Atom"')
                existing = {row[0] for row in cursor.fetchall()}
                if active_digest is None and existing and existing != _FIXTURE_IDS:
                    raise SeedContentError('Unversioned content is not the known demo fixture; explicit migration required')
                # Pending queues are valid only for the old graph and have no progress.
                cursor.execute('DELETE FROM "Session"')
                cursor.execute('DELETE FROM "WritingReference"')
                cursor.execute('DELETE FROM "Composition"')
                cursor.execute('UPDATE "Atom" SET mnemonic = NULL, "mnemonicReviewed" = false '
                               'WHERE mnemonic IS NOT NULL OR "mnemonicReviewed"')
            _upsert_atoms(cursor, manifest)
            if changed:
                cursor.execute('DELETE FROM "Atom" WHERE id <> ALL(%s)',
                               ([atom.id for atom in manifest.atoms],))
                cursor.execute('UPDATE "Atom" SET "audioBasename" = NULL '
                               'WHERE "audioBasename" IS NOT NULL')
            _update_introducers(cursor, manifest)
            _upsert_edges(cursor, manifest)
            if writing_references:
                validate_writing_references(manifest, writing_references)
                cursor.executemany('INSERT INTO "WritingReference" ("atomId", "ownerAtomId", '
                                   '"strokeIndices", "decompositionPath", "contentDigest", "sourceHashes", '
                                   '"derivationVersion", "referenceFingerprint") '
                                   'VALUES (%s,%s,%s,%s,%s,%s::jsonb,%s,%s) '
                                   'ON CONFLICT ("atomId") DO NOTHING',
                                   [(ref.atom_id, ref.owner_atom_id, list(ref.stroke_indices),
                                     list(ref.decomposition_path), ref.content_digest,
                                     json.dumps(ref.source_hashes, sort_keys=True),
                                     ref.derivation_version, ref.reference_fingerprint)
                                    for ref in writing_references])
            if audio is not None:
                cursor.executemany('UPDATE "Atom" SET "audioBasename" = %s WHERE id = %s',
                                   [(basename, atom_id) for atom_id, basename in sorted(audio.basenames.items())])
            cursor.execute('UPDATE "ContentVersion" SET "activeGraphDigest" = %s, '
                           '"sourceHashes" = %s::jsonb, "diagnostics" = %s::jsonb, '
                           '"updatedAt" = CURRENT_TIMESTAMP WHERE id = 1',
                           (manifest.digest, json.dumps(manifest.source_hashes, sort_keys=True),
                            json.dumps(snapshot, ensure_ascii=False, sort_keys=True, allow_nan=False)))
    return LoadResult(manifest.digest, manifest.atom_count, manifest.edge_count,
                      changed, len(audio.basenames) if audio else 0, progress_reset)
