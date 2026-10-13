import { test as base, expect } from '@playwright/test';
import { createPrismaClient, type Db } from '../../api/src/db.js';
import { browserUserId, guardedTestUrl, startBrowserHarness } from './server.js';
import { browserNow } from './server.js';
import type { RepView, SessionView } from '@app/contracts';

type Worker = { harness: Awaited<ReturnType<typeof startBrowserHarness>>; db: Db };

export const test = base.extend<{ resetLearner: void; localRuntime: void }, Worker>({
  harness: [async ({}, use) => {
    const harness = await startBrowserHarness();
    try { await use(harness); } finally { await harness.close(); }
  }, { scope: 'worker', timeout: 120_000 }],
  db: [async ({ harness }, use) => {
    void harness;
    const db = createPrismaClient(guardedTestUrl());
    try { await use(db); } finally { await db.$disconnect(); }
  }, { scope: 'worker' }],
  baseURL: async ({ harness }, use) => { await use(harness.webUrl); },
  localRuntime: [async ({ page, harness }, use) => {
    const external: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && url.origin !== harness.webUrl) external.push(url.origin);
    });
    await use();
    expect(external).toEqual([]);
  }, { auto: true }],
  resetLearner: [async ({ db }, use) => {
    await db.session.deleteMany({ where: { userId: browserUserId } });
    await db.reviewState.deleteMany({ where: { userId: browserUserId } });
    await use();
  }, { auto: true }],
});

export { expect };

/** Seed only prerequisite mastery, then expose one reachable persisted rep. */
export async function prepareRep(db: Db, apiUrl: string, atomId: string, skill: string, drill: string): Promise<RepView> {
  const visited = new Set<string>();
  async function prerequisites(id: string): Promise<void> {
    if (visited.has(id)) return;
    visited.add(id);
    for (const edge of await db.composition.findMany({ where: { parentId: id } })) {
      await prerequisites(edge.childId);
      for (const required of edge.requiredSkills) await db.reviewState.upsert({
        where: { userId_atomId_skill: { userId: browserUserId, atomId: edge.childId, skill: required } },
        create: { userId: browserUserId, atomId: edge.childId, skill: required, verifiedSuccesses: 2, intervalDays: 1 },
        update: { verifiedSuccesses: 2, intervalDays: 1 },
      });
    }
  }
  await prerequisites(atomId);
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, startedAt: browserNow,
    reps: { create: { position: 0, atomId, skill, drill, isNew: true } } } });
  const response = await fetch(`${apiUrl}/sessions/current`);
  if (!response.ok) throw new Error(`Could not prepare reachable rep: ${response.status}`);
  const session = await response.json() as SessionView;
  if (!session.reps[0]) throw new Error('Prepared rep was not available');
  return session.reps[0];
}
