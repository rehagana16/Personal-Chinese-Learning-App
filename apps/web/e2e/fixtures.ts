import { test as base, expect, type Page } from '@playwright/test';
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
  resetLearner: [async ({ db, harness }, use) => {
    harness.setNow(browserNow);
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

export async function draw(page: Page, strokes: NonNullable<RepView['writing']>['medians'], touch: boolean): Promise<void> {
  const surface = page.getByRole('img', { name: 'Writing surface' });
  await surface.scrollIntoViewIfNeeded();
  const client = touch ? await page.context().newCDPSession(page) : null;
  try {
    for (const stroke of strokes) {
      const points = await page.getByTestId('source-geometry').evaluate((element, input) => {
        const matrix = (element as unknown as SVGGraphicsElement).getScreenCTM()!;
        return input.map(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(matrix); return { x: p.x, y: p.y }; });
      }, stroke);
      if (client) {
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...points[0]!, id: 1 }] });
        for (const point of points.slice(1)) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, id: 1 }] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await page.mouse.move(points[0]!.x, points[0]!.y);
        await page.mouse.down();
        for (const point of points.slice(1)) await page.mouse.move(point.x, point.y, { steps: 3 });
        await page.mouse.up();
      }
    }
  } finally { await client?.detach(); }
}
