"""Apply a checked curriculum manifest as one PostgreSQL transaction."""

from dataclasses import asdict, dataclass
import json
import math
from uuid import uuid4

from seeder.build import graph_digest
from seeder.models import AudioManifest, ContentManifest, SeedContentError, SeedGraph
from seeder.validate import validate_graph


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
                 'stroke_medians': atom.stroke_medians} for atom in batch]
        cursor.execute('''
            INSERT INTO "Atom" (id, kind, track, form, label, meaning, pinyin, mnemonic,
                                "strokePaths", "strokeMedians")
            SELECT id, kind, track, form, label, meaning, pinyin, mnemonic,
                   stroke_paths, stroke_medians
            FROM jsonb_to_recordset(%s::jsonb) AS item(
                id text, kind text, track text, form text, label text, meaning text,
                pinyin text, mnemonic text, stroke_paths jsonb, stroke_medians jsonb)
            ON CONFLICT (id) DO UPDATE SET
                kind = EXCLUDED.kind, track = EXCLUDED.track, form = EXCLUDED.form,
                label = EXCLUDED.label, meaning = EXCLUDED.meaning,
                pinyin = EXCLUDED.pinyin,
                mnemonic = COALESCE(EXCLUDED.mnemonic, "Atom".mnemonic),
                "mnemonicReviewed" = CASE
                    WHEN EXCLUDED.mnemonic IS NOT NULL
                         AND EXCLUDED.mnemonic IS DISTINCT FROM "Atom".mnemonic
                    THEN false ELSE "Atom"."mnemonicReviewed" END,
                "strokePaths" = EXCLUDED."strokePaths",
                "strokeMedians" = EXCLUDED."strokeMedians"
        ''', (json.dumps(rows, ensure_ascii=False, allow_nan=False),))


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
                  audio: AudioManifest | None = None) -> LoadResult:
    """Serialize with study transactions and never replace studied graph content."""

    _validate_manifest(manifest, audio)
    with connection.transaction():
        with connection.cursor() as cursor:
            cursor.execute('SELECT "activeGraphDigest" FROM "ContentVersion" WHERE id = 1 FOR UPDATE')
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
            if changed:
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
                cursor.execute('DELETE FROM "Composition"')
                cursor.execute('UPDATE "Atom" SET mnemonic = NULL, "mnemonicReviewed" = false '
                               'WHERE mnemonic IS NOT NULL OR "mnemonicReviewed"')
            _upsert_atoms(cursor, manifest)
            if changed:
                cursor.execute('DELETE FROM "Atom" WHERE id <> ALL(%s)',
                               ([atom.id for atom in manifest.atoms],))
                cursor.execute('UPDATE "Atom" SET "audioBasename" = NULL '
                               'WHERE "audioBasename" IS NOT NULL')
            _upsert_edges(cursor, manifest)
            if audio is not None:
                cursor.executemany('UPDATE "Atom" SET "audioBasename" = %s WHERE id = %s',
                                   [(basename, atom_id) for atom_id, basename in sorted(audio.basenames.items())])
            cursor.execute('UPDATE "ContentVersion" SET "activeGraphDigest" = %s, '
                           '"sourceHashes" = %s::jsonb, "updatedAt" = CURRENT_TIMESTAMP WHERE id = 1',
                           (manifest.digest, json.dumps(manifest.source_hashes, sort_keys=True)))
    return LoadResult(manifest.digest, manifest.atom_count, manifest.edge_count,
                      changed, len(audio.basenames) if audio else 0)
