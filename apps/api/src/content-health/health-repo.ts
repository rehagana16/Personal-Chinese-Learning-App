import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import {
  atomSummarySchema, audioBasenameSchema, audioHealthPageSchema, contentHealthSchema, diagnosticsSnapshotSchema,
  type AtomSummary, type AudioHealthPage, type AudioHealthQuery, type ContentHealth, type ContentHealthQuery, type HealthCategory,
  type HealthIssue, type SeedDiagnostic,
} from '@app/contracts';
import type { Db } from '../db.js';
import { CursorError, decodeCursor, encodeCursor } from '../pagination.js';
import { inspectAudioPage } from './audio-inspection.js';

export type { ContentHealthQuery } from '@app/contracts';

const summarySelect = {
  id: true, kind: true, track: true, form: true, label: true, meaning: true, pinyin: true,
  mnemonic: true, mnemonicReviewed: true, audioBasename: true,
} as const;

type AtomRow = AtomSummary & {
  mnemonic: string | null;
  mnemonicReviewed: boolean;
  audioBasename: string | null;
};

export function requiresAudio(atom: Pick<AtomSummary, 'kind' | 'pinyin'>): boolean {
  return atom.kind === 'initial' || atom.kind === 'final' || atom.kind === 'tone'
    || atom.kind === 'syllable'
    || (atom.kind === 'character' && Boolean(atom.pinyin?.trim()));
}

function stableId(category: HealthCategory, code: string, atomId: string): string {
  return createHash('sha256').update(JSON.stringify([category, code, atomId])).digest('hex');
}

function staticIssue(category: HealthCategory, code: string, atom: AtomSummary, message: string): HealthIssue {
  return { id: stableId(category, code, atom.id), code, atoms: [atom],
    subject: atom.label, message };
}

function hashesMatch(left: unknown, right: unknown): boolean {
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object'
    || Array.isArray(left) || Array.isArray(right)) return false;
  const lhs = Object.entries(left).sort(([a], [b]) => a.localeCompare(b));
  const rhs = Object.entries(right).sort(([a], [b]) => a.localeCompare(b));
  return lhs.length === rhs.length && lhs.every(([key, value], index) =>
    typeof value === 'string' && key === rhs[index]?.[0] && value === rhs[index]?.[1]);
}

function diagnostics(
  raw: unknown, digest: string | null, sourceHashes: unknown, atomById: Map<string, AtomSummary>,
): { coverage: ContentHealth['diagnosticsCoverage']; records: SeedDiagnostic[] } {
  if (raw === null) return { coverage: 'not-captured', records: [] };
  const parsed = diagnosticsSnapshotSchema.safeParse(raw);
  if (!parsed.success || digest === null || parsed.data.digest !== digest
    || !hashesMatch(parsed.data.sourceHashes, sourceHashes)
    || parsed.data.records.some((record) => record.atomIds.some((id) => !atomById.has(id)))) {
    return { coverage: 'unavailable', records: [] };
  }
  return { coverage: 'captured', records: parsed.data.records };
}

function issueCount(items: readonly HealthIssue[]) {
  return { issues: items.length,
    affectedAtoms: new Set(items.flatMap((item) => item.atoms.map((atom) => atom.id))).size };
}

function compareStrings(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function healthSortKey(category: HealthCategory, item: HealthIssue): string {
  return category === 'decompositions' ? item.id : item.atoms[0]!.id;
}

function cursorId(value: string, scope: string, digest: string | null): string {
  const key = decodeCursor(value, scope, digest);
  if (key.length !== 1 || typeof key[0] !== 'string' || key[0].length === 0) {
    throw new CursorError('invalid_cursor');
  }
  return key[0];
}

export async function loadContentHealth(
  db: Db, query: ContentHealthQuery, now: Date,
): Promise<ContentHealth> {
  const snapshot = await db.$transaction(async (tx) => {
    const [atoms, edges, version] = await Promise.all([
      tx.atom.findMany({ select: summarySelect, where: { kind: { not: 'course-objective' } } }),
      tx.composition.findMany({ select: { parentId: true, childId: true } }),
      tx.contentVersion.findUnique({ where: { id: 1 }, select: {
        activeGraphDigest: true, sourceHashes: true, diagnostics: true,
      } }),
    ]);
    return { atoms: atoms as AtomRow[], edges, version };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

  const digest = snapshot.version?.activeGraphDigest ?? null;
  const byId = new Map(snapshot.atoms.map((row) => [row.id, atomSummarySchema.parse({
    id: row.id, kind: row.kind, track: row.track, form: row.form, label: row.label,
    meaning: row.meaning, pinyin: row.pinyin,
  })]));
  const connected = new Set(snapshot.edges.flatMap((edge) => [edge.parentId, edge.childId]));
  const issues: Record<HealthCategory, HealthIssue[]> = {
    audio: [], orphans: [], mnemonics: [], decompositions: [],
  };
  for (const row of snapshot.atoms) {
    const atom = byId.get(row.id)!;
    if (requiresAudio(atom)) {
      if (!row.audioBasename?.trim()) {
        issues.audio.push(staticIssue('audio', 'missing-audio-mapping', atom,
          'Required audio has no mapping.'));
      } else if (!audioBasenameSchema.safeParse(row.audioBasename).success) {
        issues.audio.push(staticIssue('audio', 'unsafe-audio-mapping', atom,
          'Audio mapping has an unsafe basename.'));
      }
    }
    if (!connected.has(row.id)
      && !['stroke', 'initial', 'final', 'tone'].includes(row.kind)) {
      issues.orphans.push(staticIssue('orphans', 'orphan-atom', atom,
        'Atom has no composition relationships.'));
    }
    if (row.mnemonic?.trim() && !row.mnemonicReviewed) {
      issues.mnemonics.push(staticIssue('mnemonics', 'unreviewed-mnemonic', atom,
        'Mnemonic needs review.'));
    }
  }
  const provenance = diagnostics(snapshot.version?.diagnostics ?? null, digest,
    snapshot.version?.sourceHashes ?? {}, byId);
  if (provenance.coverage === 'captured') {
    issues.decompositions = provenance.records.map((record) => ({
      id: record.id, code: record.code,
      atoms: record.atomIds.map((id) => byId.get(id)!),
      subject: record.subject, message: record.message,
    }));
  }
  for (const category of ['audio', 'orphans', 'mnemonics'] as const) {
    issues[category].sort((a, b) =>
      compareStrings(a.atoms[0]!.id, b.atoms[0]!.id) || compareStrings(a.id, b.id));
  }
  issues.decompositions.sort((a, b) => compareStrings(a.id, b.id));

  const scope = JSON.stringify(['health', query.category]);
  const lastKey = query.cursor === undefined ? null : cursorId(query.cursor, scope, digest);
  const categoryIssues = issues[query.category];
  const remaining = lastKey === null ? categoryIssues
    : categoryIssues.filter((item) => compareStrings(healthSortKey(query.category, item), lastKey) > 0);
  const items = remaining.slice(0, query.limit);
  return contentHealthSchema.parse({
    digest, observedAt: now.toISOString(), diagnosticsCoverage: provenance.coverage,
    counts: {
      audio: issueCount(issues.audio), orphans: issueCount(issues.orphans),
      mnemonics: issueCount(issues.mnemonics),
      decompositions: provenance.coverage === 'captured'
        ? issueCount(issues.decompositions) : { issues: null, affectedAtoms: null },
    },
    category: query.category, items,
    nextCursor: remaining.length > query.limit
      ? encodeCursor(scope, digest, [healthSortKey(query.category, items.at(-1)!)]) : null,
  });
}

export async function loadAudioHealthPage(
  db: Db, query: AudioHealthQuery, now: Date, audioDir?: string,
): Promise<AudioHealthPage> {
  const snapshot = await db.$transaction(async (tx) => {
    const [rows, version] = await Promise.all([
      tx.atom.findMany({ select: summarySelect, where: { OR: [
        { kind: { in: ['initial', 'final', 'tone', 'syllable'] } },
        { kind: 'character', pinyin: { not: null } },
      ] } }),
      tx.contentVersion.findUnique({ where: { id: 1 }, select: { activeGraphDigest: true } }),
    ]);
    return { rows: rows as AtomRow[], digest: version?.activeGraphDigest ?? null };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

  const scope = JSON.stringify(['audio-health']);
  const lastKey = query.cursor === undefined ? null : cursorId(query.cursor, scope, snapshot.digest);
  const required = snapshot.rows.filter(requiresAudio)
    .sort((a, b) => compareStrings(a.id, b.id));
  const remaining = lastKey === null ? required
    : required.filter((row) => compareStrings(row.id, lastKey) > 0);
  const page = remaining.slice(0, query.limit).map((row) => ({
    atom: atomSummarySchema.parse({ id: row.id, kind: row.kind, track: row.track,
      form: row.form, label: row.label, meaning: row.meaning, pinyin: row.pinyin }),
    audioBasename: row.audioBasename,
  }));
  const inspected = await inspectAudioPage(page, audioDir);
  return audioHealthPageSchema.parse({
    digest: snapshot.digest, observedAt: now.toISOString(), ...inspected,
    nextCursor: remaining.length > query.limit
      ? encodeCursor(scope, snapshot.digest, [page.at(-1)!.atom.id]) : null,
  });
}
