import { describe, expect, it } from 'vitest';
import {
  audioHealthPageSchema,
  audioHealthQuerySchema,
  contentHealthQuerySchema,
  contentHealthSchema,
  diagnosticsSnapshotSchema,
} from '../src/index.js';

const atom = {
  id: 'character:ri', kind: 'character', track: 'hanzi', form: '日', label: '日',
  meaning: 'sun', pinyin: 'rì',
};
const unknown = { issues: null, affectedAtoms: null };
const zero = { issues: 0, affectedAtoms: 0 };
const counts = { audio: zero, orphans: zero, mnemonics: zero, decompositions: unknown };
const health = {
  digest: null, observedAt: '2026-10-14T00:00:00.000Z', diagnosticsCoverage: 'not-captured',
  counts, category: 'decompositions', items: [], nextCursor: null,
};
const issue = { id: 'issue:1', code: 'missing-mapping', atoms: [atom], subject: atom.id, message: 'No audio mapping' };
const audio = {
  digest: null, observedAt: health.observedAt,
  items: [{ atom, status: 'unmapped' }],
  inspection: { distinctFiles: 0, inspectedFiles: 0, unavailableFiles: 0 },
  nextCursor: null,
};
const diagnostic = {
  id: 'a'.repeat(64), code: 'ids-fallback', atomIds: [atom.id], subject: '日', message: 'IDS fallback',
};
const snapshot = {
  schemaVersion: 1, digest: 'b'.repeat(64), sourceHashes: { ids: 'c'.repeat(64) },
  records: [diagnostic],
};

describe('content health contracts', () => {
  it('bounds pages and edge occurrences', () => {
    expect(contentHealthSchema.safeParse(health).success).toBe(true);
    expect(audioHealthPageSchema.safeParse({ ...audio, items: [] }).success).toBe(true);
    expect(contentHealthSchema.safeParse({ ...health, category: 'audio', counts: { ...counts, audio: { issues: 51, affectedAtoms: 51 } }, items: Array(51).fill(issue) }).success).toBe(false);
    expect(audioHealthPageSchema.safeParse({ ...audio, items: Array(51).fill(audio.items[0]) }).success).toBe(false);
    expect(contentHealthSchema.safeParse({ ...health, extra: true }).success).toBe(false);
    expect(audioHealthPageSchema.safeParse({ ...audio, inspection: { distinctFiles: 51, inspectedFiles: 0, unavailableFiles: 0 } }).success).toBe(false);
  });

  it('rejects unsafe queries', () => {
    expect(contentHealthQuerySchema.parse({})).toEqual({ category: 'audio', limit: 50 });
    expect(audioHealthQuerySchema.parse({})).toEqual({ limit: 50 });
    expect(contentHealthQuerySchema.parse({ category: 'orphans', limit: '3' }).limit).toBe(3);
    for (const limit of ['0', '-1', '1.5', '51', '', true]) {
      expect(contentHealthQuerySchema.safeParse({ limit }).success).toBe(false);
      expect(audioHealthQuerySchema.safeParse({ limit }).success).toBe(false);
    }
    expect(contentHealthQuerySchema.safeParse({ category: 'stroke' }).success).toBe(false);
    expect(audioHealthQuerySchema.safeParse({ cursor: 'x'.repeat(1025) }).success).toBe(false);
    expect(contentHealthQuerySchema.safeParse({ surprise: true }).success).toBe(false);
  });

  it('distinguishes unknown diagnostic totals', () => {
    expect(contentHealthSchema.parse(health).counts.decompositions).toEqual(unknown);
    expect(contentHealthSchema.safeParse({ ...health, counts: { ...counts, decompositions: zero } }).success).toBe(false);
    expect(contentHealthSchema.safeParse({ ...health, diagnosticsCoverage: 'unavailable', counts: { ...counts, decompositions: zero } }).success).toBe(false);
    expect(contentHealthSchema.safeParse({ ...health, diagnosticsCoverage: 'unavailable' }).success).toBe(true);
    expect(contentHealthSchema.safeParse({ ...health, diagnosticsCoverage: 'captured' }).success).toBe(false);
    expect(contentHealthSchema.safeParse({ ...health, diagnosticsCoverage: 'captured', counts: { ...counts, decompositions: zero } }).success).toBe(true);
    expect(contentHealthSchema.safeParse({ ...health, counts: { ...counts, decompositions: { issues: -1, affectedAtoms: null } } }).success).toBe(false);
    expect(contentHealthSchema.safeParse({ ...health, counts: { ...counts, decompositions: { issues: 0, affectedAtoms: null } } }).success).toBe(false);
    expect(diagnosticsSnapshotSchema.safeParse(snapshot).success).toBe(true);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records: [diagnostic, diagnostic] }).success).toBe(false);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records: [{ ...diagnostic, atomIds: [atom.id, atom.id] }] }).success).toBe(false);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records: [{ ...diagnostic, id: 'not-a-hash' }] }).success).toBe(false);
    const records = Array.from({ length: 20_001 }, (_, index) => ({
      ...diagnostic, id: index.toString(16).padStart(64, '0'),
    }));
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records: records.slice(0, 20_000) }).success).toBe(true);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records }).success).toBe(false);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records: [{ ...diagnostic, message: 'x'.repeat(2049) }] }).success).toBe(false);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records: [{ ...diagnostic, subject: 'x'.repeat(513) }] }).success).toBe(false);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, records: [{ ...diagnostic, atomIds: ['x'.repeat(257)] }] }).success).toBe(false);
  });

  it('preserves seeded source hash values', () => {
    expect(diagnosticsSnapshotSchema.parse({ ...snapshot, sourceHashes: { test: 'source-hash' } }).sourceHashes).toEqual({ test: 'source-hash' });
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, sourceHashes: { test: '' } }).success).toBe(false);
    expect(diagnosticsSnapshotSchema.safeParse({ ...snapshot, sourceHashes: { test: 'x'.repeat(257) } }).success).toBe(false);
  });
});
