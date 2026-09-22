import { compositionSchema, type Skill } from '@app/contracts';
import { buildGraph, meetsMasteryBar, type Graph, type IsMastered } from '@app/domain';
import type { Tx } from '../db.js';

export async function loadGraph(db: Tx): Promise<Graph> {
  const rows = await db.composition.findMany({
    orderBy: [{ parentId: 'asc' }, { slotIndex: 'asc' }],
  });

  const edges = rows.map((row) =>
    compositionSchema.parse({
      parentId: row.parentId,
      childId: row.childId,
      slotIndex: row.slotIndex,
      layout: row.layout,
      requiredSkills: row.requiredSkills,
    }),
  );

  return buildGraph(edges);
}

/**
 * Loads every review row for the user once and returns a synchronous lookup,
 * so the unlock rule stays a pure function with no database access inside it.
 */
export async function loadMasteryLookup(db: Tx, userId: string): Promise<IsMastered> {
  const rows = await db.reviewState.findMany({
    where: { userId },
    select: { atomId: true, skill: true, verifiedSuccesses: true, intervalDays: true },
  });

  const mastered = new Set<string>();
  for (const row of rows) {
    if (meetsMasteryBar(row)) {
      mastered.add(`${row.atomId}:${row.skill}`);
    }
  }

  return (atomId: string, skill: Skill) => mastered.has(`${atomId}:${skill}`);
}
