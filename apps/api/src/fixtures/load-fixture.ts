import type { Db } from '../db.js';
import { createPrismaClient } from '../db.js';
import { DEFAULT_USER_ID, fixtureAtoms, fixtureEdges } from './fixture-graph.js';

export async function loadFixture(db: Db): Promise<void> {
  await db.user.upsert({
    where: { id: DEFAULT_USER_ID },
    update: {},
    create: { id: DEFAULT_USER_ID },
  });

  for (const atom of fixtureAtoms) {
    await db.atom.upsert({ where: { id: atom.id }, update: atom, create: atom });
  }

  for (const edge of fixtureEdges) {
    await db.composition.upsert({
      where: { parentId_slotIndex: { parentId: edge.parentId, slotIndex: edge.slotIndex } },
      update: edge,
      create: edge,
    });
  }
}

const isEntrypoint = process.argv[1]?.endsWith('load-fixture.ts') ?? false;
if (isEntrypoint) {
  const db = createPrismaClient();
  await loadFixture(db);
  await db.$disconnect();
  console.log(`Loaded ${fixtureAtoms.length} atoms and ${fixtureEdges.length} edges.`);
}
