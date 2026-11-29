import { Prisma } from '@prisma/client';
import {
  atomSummarySchema, compositionSchema, progressNeighborhoodSchema, progressPageSchema,
  skillSchema, type ProgressAtom, type ProgressCounts, type ProgressEdge,
  type ProgressNeighborhood, type ProgressNeighborhoodQuery, type ProgressPage,
  type ProgressQuery,
} from '@app/contracts';
import { classifyProgress, meetsMasteryBar, type ProgressReview } from '@app/domain';
import type { Db } from '../db.js';
import { loadGraph } from '../graph/graph-repo.js';
import { CursorError, decodeCursor, encodeCursor } from '../pagination.js';
import { publicAtomFields } from '../atom-row.js';

export type { ProgressQuery, ProgressNeighborhoodQuery } from '@app/contracts';

const summarySelect = {
  id: true, kind: true, track: true, form: true, label: true, meaning: true, pinyin: true,
} as const;

function compareStrings(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function counts(atoms: readonly ProgressAtom[]): ProgressCounts {
  return {
    total: atoms.length,
    locked: atoms.filter((item) => item.state === 'locked').length,
    unlocked: atoms.filter((item) => item.state === 'unlocked').length,
    mastered: atoms.filter((item) => item.state === 'mastered').length,
    frontier: atoms.filter((item) => item.frontier).length,
  };
}

function catalogKey(value: string, scope: string, digest: string | null): string {
  const key = decodeCursor(value, scope, digest);
  if (key.length !== 1 || typeof key[0] !== 'string' || key[0].length === 0) {
    throw new CursorError('invalid_cursor');
  }
  return key[0];
}

type EdgeKey = readonly [string, number, string];

function edgeKey(edge: { parentId: string; slotIndex: number; childId: string }): EdgeKey {
  return [edge.parentId, edge.slotIndex, edge.childId];
}

function compareEdgeKey(left: EdgeKey, right: EdgeKey): number {
  return compareStrings(left[0], right[0]) || left[1] - right[1]
    || compareStrings(left[2], right[2]);
}

function relationshipKey(value: string, scope: string, digest: string | null): EdgeKey {
  const key = decodeCursor(value, scope, digest);
  if (key.length !== 3 || typeof key[0] !== 'string' || key[0].length === 0
    || typeof key[1] !== 'number' || !Number.isSafeInteger(key[1]) || key[1] < 0
    || typeof key[2] !== 'string' || key[2].length === 0) {
    throw new CursorError('invalid_cursor');
  }
  return [key[0], key[1], key[2]];
}

async function loadSnapshot(db: Db, userId: string) {
  return db.$transaction(async (tx) => {
    const [atomRows, graph, reviewRows, version] = await Promise.all([
      tx.atom.findMany({ select: summarySelect, where: { kind: { not: 'course-objective' } } }),
      loadGraph(tx),
      tx.reviewState.findMany({
        where: { userId },
        select: { atomId: true, skill: true, verifiedSuccesses: true, intervalDays: true },
      }),
      tx.contentVersion.findUnique({ where: { id: 1 }, select: { activeGraphDigest: true } }),
    ]);
    const atoms = atomRows.map((row) => atomSummarySchema.parse(publicAtomFields(row)));
    const reviews: ProgressReview[] = reviewRows.map((row) => ({
      ...row, skill: skillSchema.parse(row.skill),
    }));
    return { graph, reviews, digest: version?.activeGraphDigest ?? null,
      ...classifyProgress(atoms, graph, reviews) };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}

export async function loadProgressPage(
  db: Db, userId: string, query: ProgressQuery, now: Date,
): Promise<ProgressPage> {
  const snapshot = await loadSnapshot(db, userId);
  const scope = JSON.stringify(['progress', query.track, query.state]);
  const lastId = query.cursor === undefined ? null
    : catalogKey(query.cursor, scope, snapshot.digest);
  const all = snapshot.atoms;
  const filtered = all.filter((item) =>
    (query.track === 'all' || item.atom.track === query.track)
    && (query.state === 'all' || item.state === query.state));
  const ordered = [...filtered].sort((left, right) => compareStrings(left.atom.id, right.atom.id));
  const remaining = lastId === null ? ordered
    : ordered.filter((item) => compareStrings(item.atom.id, lastId) > 0);
  const items = remaining.slice(0, query.limit);
  return progressPageSchema.parse({
    digest: snapshot.digest, observedAt: now.toISOString(),
    counts: counts(all), filteredCounts: counts(filtered), items,
    nextCursor: remaining.length > query.limit
      ? encodeCursor(scope, snapshot.digest, [items.at(-1)!.atom.id]) : null,
  });
}

export async function loadProgressNeighborhood(
  db: Db, userId: string, atomId: string, query: ProgressNeighborhoodQuery, now: Date,
): Promise<ProgressNeighborhood | null> {
  const snapshot = await loadSnapshot(db, userId);
  const byId = new Map(snapshot.atoms.map((item) => [item.atom.id, item]));
  const focus = byId.get(atomId);
  if (focus === undefined) return null;
  const mastered = new Set(snapshot.reviews.filter(meetsMasteryBar)
    .map((row) => `${row.atomId}\0${row.skill}`));
  const nodes = new Map<string, ProgressAtom>([[atomId, focus]]);

  const direction = (name: 'parts' | 'builds', cursor: string | undefined) => {
    const scope = JSON.stringify(['neighborhood', atomId, name]);
    const lastKey = cursor === undefined ? null : relationshipKey(cursor, scope, snapshot.digest);
    const occurrences = (name === 'parts'
      ? snapshot.graph.edgesByParent.get(atomId)
      : snapshot.graph.edgesByChild.get(atomId)) ?? [];
    const ordered = [...occurrences].sort((left, right) =>
      compareEdgeKey(edgeKey(left), edgeKey(right)));
    const remaining = lastKey === null ? ordered
      : ordered.filter((edge) => compareEdgeKey(edgeKey(edge), lastKey) > 0);
    const selected = remaining.slice(0, query.limit);
    const items: ProgressEdge[] = selected.map((raw) => {
      const edge = compositionSchema.parse(raw);
      const neighbor = byId.get(name === 'parts' ? edge.childId : edge.parentId);
      if (neighbor !== undefined) nodes.set(neighbor.atom.id, neighbor);
      return { ...edge, requiredSkills: edge.requiredSkills.filter((skill) => skill !== 'say'),
        satisfied: edge.requiredSkills.every((skill) => mastered.has(`${edge.childId}\0${skill}`)) };
    });
    return { items, total: occurrences.length,
      nextCursor: remaining.length > query.limit
        ? encodeCursor(scope, snapshot.digest, edgeKey(selected.at(-1)!)) : null };
  };

  const parts = direction('parts', query.partsCursor);
  const builds = direction('builds', query.buildsCursor);
  return progressNeighborhoodSchema.parse({
    digest: snapshot.digest, observedAt: now.toISOString(), focus,
    skills: snapshot.skillsByAtom.get(atomId) ?? [], nodes: [...nodes.values()], parts, builds,
  });
}
