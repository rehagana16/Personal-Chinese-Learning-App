import { atomKindSchema, trackSchema } from '@app/contracts';
import { isUnlocked, skillsForAtom, type FrontierItem, type Graph } from '@app/domain';
import type { Tx } from '../db.js';
import { loadGraph, loadMasteryLookup } from './graph-repo.js';

/** Longest path down to a root, so parts are introduced before wholes. */
function depthOf(atomId: string, graph: Graph, memo: Map<string, number>): number {
  const cached = memo.get(atomId);
  if (cached !== undefined) return cached;

  memo.set(atomId, 0);
  const edges = graph.edgesByParent.get(atomId);
  const depth =
    edges === undefined || edges.length === 0
      ? 0
      : 1 + Math.max(...edges.map((edge) => depthOf(edge.childId, graph, memo)));

  memo.set(atomId, depth);
  return depth;
}

/**
 * Unlocked (atom, skill) pairs the learner has not started yet. A pair that
 * already has a review row belongs to the due queue, not here. `_now` is
 * accepted for symmetry with the other repositories and future scheduling
 * windows.
 */
export async function loadFrontier(
  db: Tx,
  userId: string,
  _now: Date,
): Promise<FrontierItem[]> {
  const [atoms, graph, isMastered, started] = await Promise.all([
    db.atom.findMany({ orderBy: { id: 'asc' } }),
    loadGraph(db),
    loadMasteryLookup(db, userId),
    db.reviewState.findMany({ where: { userId }, select: { atomId: true, skill: true } }),
  ]);

  const startedKeys = new Set(started.map((row) => `${row.atomId}:${row.skill}`));
  const memo = new Map<string, number>();
  const out: FrontierItem[] = [];

  for (const atom of atoms) {
    if (!isUnlocked(atom.id, graph, isMastered)) continue;

    const hasParts = (graph.edgesByParent.get(atom.id)?.length ?? 0) > 0;

    const track = trackSchema.parse(atom.track);
    const kind = atomKindSchema.parse(atom.kind);
    for (const skill of skillsForAtom(track, kind, hasParts)) {
      if (startedKeys.has(`${atom.id}:${skill}`)) continue;
      if (skill === 'assemble' && !hasParts) continue;

      out.push({
        atomId: atom.id,
        skill,
        depth: depthOf(atom.id, graph, memo),
        track,
        kind,
      });
    }
  }

  return out;
}
