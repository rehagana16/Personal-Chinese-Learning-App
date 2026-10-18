import { atomSummarySchema, nextUnlocksSchema, type NextUnlocks, type Skill } from '@app/contracts';
import type { Db } from '../db.js';
import { loadGraph, loadMasteryLookup } from './graph-repo.js';
import { publicAtomFields } from '../atom-row.js';

const ATOM_SUMMARY_SELECT = {
  id: true, kind: true, track: true, form: true, label: true, meaning: true, pinyin: true,
} as const;

export async function loadNextUnlocks(db: Db, userId: string): Promise<NextUnlocks> {
  const [rows, graph, isMastered] = await Promise.all([
    db.atom.findMany({ select: ATOM_SUMMARY_SELECT }),
    loadGraph(db),
    loadMasteryLookup(db, userId),
  ]);
  const atoms = new Map(rows.map((row) => [row.id, atomSummarySchema.parse(publicAtomFields(row))]));
  const ranked = [...graph.edgesByParent].map(([parentId, edges]) => {
    const unmetByChild = new Map<string, Set<Skill>>();
    for (const edge of edges) {
      for (const skill of edge.requiredSkills) {
        if (!isMastered(edge.childId, skill)) {
          const skills = unmetByChild.get(edge.childId) ?? new Set<Skill>();
          skills.add(skill);
          unmetByChild.set(edge.childId, skills);
        }
      }
    }
    const unmetCount = [...unmetByChild.values()].reduce((count, skills) => count + skills.size, 0);
    return { parentId, unmetByChild, unmetCount };
  }).filter((item) => item.unmetCount > 0)
    .sort((a, b) => a.unmetCount - b.unmetCount || a.parentId.localeCompare(b.parentId))
    .slice(0, 3);

  return nextUnlocksSchema.parse({ items: ranked.map(({ parentId, unmetByChild }) => ({
    atom: atoms.get(parentId),
    unmet: [...unmetByChild].sort(([a], [b]) => a.localeCompare(b))
      .map(([childId, skills]) => ({ atom: atoms.get(childId), skills: [...skills] })),
  })) });
}
