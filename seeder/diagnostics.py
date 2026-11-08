"""Serialize validated seed warnings independently of the learning digest."""

import hashlib
import json

from seeder.models import ContentManifest, SeedDiagnostic


CODES = frozenset({
    'ids-fallback', 'stroke-fallback', 'unknown-stroke',
    'multiple-readings', 'unsupported-pinyin',
    'stroke-name-mismatch', 'weak-gloss',
})
MAX_SNAPSHOT_BYTES = 4 * 1024 * 1024


def _bounded(value: str, limit: int, field: str) -> None:
    if not isinstance(value, str):
        raise ValueError(f'Invalid diagnostic {field}')
    try:
        units = len(value.encode('utf-16-le')) // 2
        value.encode('utf-8')
    except UnicodeError as error:
        raise ValueError(f'Invalid diagnostic {field}') from error
    if not 1 <= units <= limit:
        raise ValueError(f'Invalid diagnostic {field}')


def _record(diagnostic: SeedDiagnostic, emitted_ids: set[str]) -> dict:
    if diagnostic.code not in CODES:
        raise ValueError(f'Invalid diagnostic code: {diagnostic.code!r}')
    _bounded(diagnostic.subject, 512, 'subject')
    _bounded(diagnostic.message, 2048, 'message')
    atom_ids = diagnostic.atom_ids
    if not isinstance(atom_ids, tuple) or len(atom_ids) > 64:
        raise ValueError('Invalid diagnostic atom IDs')
    for atom_id in atom_ids:
        _bounded(atom_id, 256, 'atom ID')
        if atom_id not in emitted_ids:
            raise ValueError(f'Diagnostic references un-emitted atom: {atom_id!r}')
    if len(set(atom_ids)) != len(atom_ids):
        raise ValueError('Duplicate diagnostic atom IDs')
    sorted_ids = sorted(atom_ids)
    canonical = json.dumps([diagnostic.code, diagnostic.subject, sorted_ids,
                            diagnostic.message], ensure_ascii=False, separators=(',', ':'))
    identifier = hashlib.sha256(canonical.encode('utf-8')).hexdigest()
    return {'id': identifier, 'code': diagnostic.code, 'atomIds': sorted_ids,
            'subject': diagnostic.subject, 'message': diagnostic.message}


def diagnostics_snapshot(manifest: ContentManifest) -> dict:
    """Return Task 1's bounded camelCase snapshot or fail before persistence."""
    _bounded(manifest.digest, 256, 'digest')
    if not isinstance(manifest.source_hashes, dict):
        raise ValueError('Invalid source hashes')
    for key, value in manifest.source_hashes.items():
        _bounded(key, 256, 'source hash key')
        _bounded(value, 256, 'source hash value')
    emitted_ids = {atom.id for atom in manifest.atoms}
    records_by_id: dict[str, dict] = {}
    for diagnostic in manifest.structured_diagnostics:
        record = _record(diagnostic, emitted_ids)
        previous = records_by_id.setdefault(record['id'], record)
        if previous != record:
            raise ValueError('Diagnostic ID collision')
    if len(records_by_id) > 20_000:
        raise ValueError('Too many diagnostic records')
    snapshot = {'schemaVersion': 1, 'digest': manifest.digest,
                'sourceHashes': dict(sorted(manifest.source_hashes.items())),
                'records': [records_by_id[key] for key in sorted(records_by_id)]}
    canonical = json.dumps(snapshot, ensure_ascii=False, sort_keys=True,
                           separators=(',', ':'), allow_nan=False)
    if len(canonical.encode('utf-8')) > MAX_SNAPSHOT_BYTES:
        raise ValueError('Diagnostic snapshot exceeds four MiB')
    return snapshot
