import { atomKindSchema, trackSchema } from '@app/contracts';
import { isUnlocked, skillsForAtom, type FrontierItem } from '@app/domain';
import type { Tx } from '../db.js';
import { loadGraph, loadMasteryLookup } from './graph-repo.js';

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
        rank: atom.rank,
        introducedBy: atom.introducedById,
        track,
        kind,
      });
    }
  }

  return out;
}
