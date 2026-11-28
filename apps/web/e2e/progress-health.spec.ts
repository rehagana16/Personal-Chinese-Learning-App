import { copyFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import type { Db } from '../../api/src/db.js';
import { test, expect, prepareRep } from './fixtures.js';
import { guardedTestUrl } from './server.js';
import { createPrismaClient } from '../../api/src/db.js';

const shots = '../../artifacts/plan-5';

async function api(apiUrl: string, path: string): Promise<any> {
  const response = await fetch(`${apiUrl}${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

function params(page: Page): URLSearchParams { return new URL(page.url()).searchParams; }

/** Fail the first matching API call so Retry can be exercised against the real server afterward. */
async function failOnce(page: Page, pathname: string): Promise<{ failures: () => number }> {
  let failed = 0;
  await page.route((url) => url.pathname === pathname, async (route) => {
    if (failed === 0) { failed += 1; return route.fulfill({ status: 503, json: { error: 'unavailable' } }); }
    return route.continue();
  });
  return { failures: () => failed };
}

async function layoutProblems(page: Page): Promise<{ overflow: boolean; small: string[] }> {
  return page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > window.innerWidth,
    small: [...document.querySelectorAll<HTMLElement>('button, select, a')]
      .filter((element) => { const box = element.getBoundingClientRect(); return box.width > 0 && box.height > 0 && box.height < 44; })
      .map((element) => `${element.tagName} ${(element.textContent ?? '').trim().slice(0, 40)} h=${element.getBoundingClientRect().height}`),
  }));
}

/** Tab through the page and report any stop that has no visible focus indicator. */
async function invisibleFocusStops(page: Page, stops: number): Promise<string[]> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const problems: string[] = [];
  for (let index = 0; index < stops; index += 1) {
    await page.keyboard.press('Tab');
    const state = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement;
      const style = getComputedStyle(element);
      return { name: `${element.tagName} ${(element.textContent ?? '').trim().slice(0, 30)}`, visible: element.matches(':focus-visible'),
        outline: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2 };
    });
    if (!state.visible || !state.outline) problems.push(state.name);
  }
  return problems;
}

async function firstStroke(db: Db): Promise<string> {
  return (await db.atom.findFirstOrThrow({ where: { kind: 'stroke' }, orderBy: { id: 'asc' } })).id;
}

type Restore = () => Promise<void>;

/** Synthetic findings live only in the disposable harness database and are always restored. */
async function addSyntheticFindings(db: Db, audioDir: string): Promise<{ restore: Restore; missingFileAtom: string }> {
  const restorers: Restore[] = [];
  const restore: Restore = async () => { for (const step of restorers.reverse()) await step(); };
  try {
    const mnemonics = await db.atom.findMany({ where: { kind: 'component' }, orderBy: { id: 'asc' }, take: 60,
      select: { id: true, mnemonic: true, mnemonicReviewed: true } });
    expect(mnemonics).toHaveLength(60);
    restorers.push(async () => { for (const row of mnemonics) await db.atom.update({ where: { id: row.id }, data: { mnemonic: row.mnemonic, mnemonicReviewed: row.mnemonicReviewed } }); });
    for (const row of mnemonics) await db.atom.update({ where: { id: row.id }, data: { mnemonic: 'Synthetic mnemonic awaiting review', mnemonicReviewed: false } });

    const tones = await db.atom.findMany({ where: { kind: 'tone' }, orderBy: { id: 'asc' }, take: 3, select: { id: true, audioBasename: true } });
    expect(tones).toHaveLength(3);
    restorers.push(async () => { for (const row of tones) await db.atom.update({ where: { id: row.id }, data: { audioBasename: row.audioBasename } }); });
    for (const row of tones) await db.atom.update({ where: { id: row.id }, data: { audioBasename: null } });

    // The first audio-required atom by id sits on the first file-check page; its mapped file goes missing.
    const target = await db.atom.findFirstOrThrow({ where: { kind: 'character', audioBasename: { not: null } }, orderBy: { id: 'asc' } });
    const file = join(audioDir, `${target.audioBasename}.mp3`);
    const backup = join(audioDir, `${target.audioBasename}.backup`);
    await copyFile(file, backup);
    restorers.push(async () => { await copyFile(backup, file); await rm(backup, { force: true }); });
    await rm(file);
    return { restore, missingFileAtom: target.id };
  } catch (error) { await restore(); throw error; }
}

test.describe('map', () => {
  test('direct URLs, filters, bounded catalog paging, and removal of stale cursors', async ({ page, harness }) => {
    await page.goto('/map?track=hanzi&state=all');
    await expect(page.getByRole('heading', { name: 'Notebook', exact: true })).toBeVisible();
    await expect(page.getByLabel('Track')).toHaveValue('hanzi');
    await expect(page.getByLabel('State')).toHaveValue('all');
    const choices = page.locator('.map-catalog li button');
    await expect(choices).toHaveCount(50);
    const first = await choices.first().getAttribute('aria-label');
    const total = (await api(harness.apiUrl, '/progress?track=hanzi&state=all&limit=1')).filteredCounts.total as number;
    await expect(page.getByText(`${total} atoms match these filters; 50 on this page.`)).toBeVisible();
    await page.getByRole('button', { name: 'Next atoms' }).click();
    await expect(page).toHaveURL(/cursor=/);
    await expect(choices).not.toHaveCount(0);
    expect(await choices.first().getAttribute('aria-label')).not.toBe(first);
    expect(await choices.count()).toBeLessThanOrEqual(50);
    // Changing a filter drops the cursor but keeps the other filter.
    await page.getByLabel('State').selectOption('locked');
    expect(params(page).get('cursor')).toBeNull();
    expect(params(page).get('track')).toBe('hanzi');
    expect(params(page).get('state')).toBe('locked');
    await expect(page.getByText(/atoms match these filters/)).toBeVisible();
    await page.getByLabel('Track').selectOption('pinyin');
    await expect(page).toHaveURL(/track=pinyin/);
    // Unknown filter values fall back to defaults instead of reaching the API.
    await page.goto('/map?track=bogus&state=bogus');
    await expect(page.getByLabel('Track')).toHaveValue('all');
    await expect(page.getByLabel('State')).toHaveValue('unlocked');
  });

  test('locked atoms are informational, with no search or practice shortcut', async ({ page, harness }) => {
    const locked = (await api(harness.apiUrl, '/progress?track=hanzi&state=locked&limit=1')).items[0].atom.id as string;
    await page.goto(`/map?state=all&focus=${encodeURIComponent(locked)}`);
    await expect(page.locator('#map-focus-title')).toBeVisible();
    await expect(page.getByText('Locked - prerequisites remain unmet.')).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /practice|study now|start session/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Atom detail:/ })).toBeVisible();
    await expect(page.getByText(/\bsay\b/)).toHaveCount(0);
  });

  test('repeated requirements stay separate occurrences', async ({ page, db }) => {
    const edges = await db.composition.findMany({ orderBy: [{ parentId: 'asc' }, { slotIndex: 'asc' }] });
    const byParent = new Map<string, typeof edges>();
    for (const edge of edges) byParent.set(edge.parentId, [...(byParent.get(edge.parentId) ?? []), edge]);
    const parent = [...byParent.entries()].find(([, list]) => list.length <= 24 && list.some((edge, index) => list.slice(0, index).some((prior) => prior.childId === edge.childId)));
    expect(parent).toBeDefined();
    const [parentId, list] = parent!;
    await page.goto(`/map?state=all&focus=${encodeURIComponent(parentId)}`);
    const region = page.getByRole('region', { name: 'Prerequisites' });
    await expect(region.locator('li')).toHaveCount(list.length);
    await expect(region.getByText(`(${list.length} occurrences; ${list.length} on this page)`)).toBeVisible();
    for (const edge of list) await expect(region.locator('li').nth(edge.slotIndex)).toContainText(`Slot ${edge.slotIndex + 1}:`);
    const tierNodes = page.getByRole('group', { name: 'Focused relationships' }).locator('.map-tier').first().locator('.map-node');
    expect(await tierNodes.count()).toBeLessThan(list.length);
    await expect(region).not.toContainText(/\bsay\b/);
  });

  test('back and forward restore the earlier focus', async ({ page, harness }) => {
    const parent = (await api(harness.apiUrl, '/progress?track=hanzi&state=all&limit=50')).items
      .find((item: any) => item.atom.kind === 'character').atom.id as string;
    await page.goto('/map?state=all');
    await page.getByRole('button', { name: /^Focus / }).first().click();
    expect(params(page).get('focus')).toBeTruthy();
    await page.goto(`/map?state=all&focus=${encodeURIComponent(parent)}`);
    const heading = page.locator('#map-focus-title');
    await expect(heading).toBeVisible();
    const parentTitle = await heading.innerText();
    const node = page.getByRole('group', { name: 'Focused relationships' }).locator('.map-tier').first().locator('.map-node').first();
    await node.click();
    await expect(page).not.toHaveURL(new RegExp(`focus=${encodeURIComponent(parent).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(&|$)`));
    const childTitle = await heading.innerText();
    expect(childTitle).not.toBe(parentTitle);
    await page.goBack();
    await expect(heading).toHaveText(parentTitle);
    expect(params(page).get('focus')).toBe(parent);
    await page.goForward();
    await expect(heading).toHaveText(childTitle);
  });

  test('high-degree dependents page 24 at a time and survive a direct reload', async ({ page, harness, db }) => {
    const [top] = await db.composition.groupBy({ by: ['childId'], _count: { _all: true }, orderBy: [{ _count: { childId: 'desc' } }, { childId: 'asc' }], take: 1 });
    const focus = top!.childId;
    await page.goto(`/map?state=all&focus=${encodeURIComponent(focus)}`);
    const dependents = page.getByRole('region', { name: 'Dependents' });
    await expect(dependents.locator('li')).toHaveCount(24);
    await expect(dependents.getByText(`(${top!._count._all} occurrences; 24 on this page)`)).toBeVisible();
    expect(await page.getByRole('group', { name: 'Focused relationships' }).locator('.map-node').count()).toBeLessThanOrEqual(49);
    const firstDependent = await dependents.locator('li').first().innerText();
    await page.getByRole('button', { name: 'More dependents' }).click();
    await expect(page).toHaveURL(/buildsCursor=/);
    await expect(dependents.locator('li').first()).not.toHaveText(firstDependent);
    await page.reload();
    await expect(dependents.locator('li')).toHaveCount(24);
    expect(params(page).get('focus')).toBe(focus);
  });

  test('tampered cursors offer Restart, never an endless Retry, and clear only that cursor', async ({ page, harness, db }) => {
    const second = (await api(harness.apiUrl, '/progress?state=all&limit=1')).nextCursor as string;
    const focus = await firstStroke(db);
    // Tampered catalog cursor beside a healthy focus.
    await page.goto(`/map?state=all&cursor=tampered&focus=${focus}`);
    await expect(page.getByRole('button', { name: 'Restart catalog' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry catalog' })).toHaveCount(0);
    await expect(page.locator('#map-focus-title')).toBeVisible();
    await page.getByRole('button', { name: 'Restart catalog' }).click();
    await expect(page.getByText(/atoms match these filters/)).toBeVisible();
    expect(params(page).get('cursor')).toBeNull();
    expect(params(page).get('focus')).toBe(focus);
    expect(params(page).get('state')).toBe('all');
    // Tampered prerequisites cursor beside a healthy catalog cursor.
    await page.goto(`/map?state=all&cursor=${encodeURIComponent(second)}&focus=character%3Au660e&partsCursor=tampered`);
    await expect(page.getByRole('button', { name: 'Restart prerequisites' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Retry/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Restart dependents' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Restart prerequisites' }).click();
    await expect(page.locator('#map-focus-title')).toBeVisible();
    expect(params(page).get('partsCursor')).toBeNull();
    expect(params(page).get('cursor')).toBe(second);
    expect(params(page).get('focus')).toBe('character:u660e');
    // Tampered dependents cursor.
    await page.goto(`/map?state=all&focus=${focus}&buildsCursor=tampered`);
    await page.getByRole('button', { name: 'Restart dependents' }).click();
    await expect(page.locator('#map-focus-title')).toBeVisible();
    expect(params(page).get('buildsCursor')).toBeNull();
    expect(params(page).get('focus')).toBe(focus);
  });

  test('relationship links meet the 44-pixel target rule', async ({ page, db }) => {
    await page.goto(`/map?state=all&focus=${encodeURIComponent(await firstStroke(db))}`);
    await expect(page.locator('.map-occurrences a').first()).toBeVisible();
    const heights = await page.locator('.map-occurrences a').evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
    expect(heights.filter((height) => height < 44)).toEqual([]);
  });

  test('the character sound section link meets the 44-pixel target rule', async ({ page }) => {
    await page.goto(`/atom/${encodeURIComponent('character:u660e')}`);
    const sound = page.locator('section.atom-section').filter({ has: page.getByRole('heading', { name: 'Sound' }) });
    const link = sound.getByRole('link', { name: /^Syllable / });
    await expect(link).toBeVisible();
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await layoutProblems(page)).toEqual({ overflow: false, small: [] });
  });

  test('other readings list inside the sound section and wrap without overflow', async ({ page }) => {
    await page.goto(`/atom/${encodeURIComponent('character:u957f')}`);
    const sound = page.locator('section.atom-section').filter({ has: page.getByRole('heading', { name: 'Sound' }) });
    await expect(sound.getByRole('heading', { name: 'Other readings' })).toBeVisible();
    await expect(sound.getByRole('listitem')).toHaveText(['zhǎng - chief']);
    await page.goto(`/atom/${encodeURIComponent('character:u597d')}`);
    await expect(sound.getByRole('listitem').first()).toHaveText(/^hào - to be fond of/);
    expect(await layoutProblems(page)).toEqual({ overflow: false, small: [] });
  });

  test('scrolling relationship tiers leave room for the focus ring', async ({ page, db }) => {
    await page.goto(`/map?state=all&focus=${encodeURIComponent(await firstStroke(db))}`);
    await expect(page.locator('.map-tier-nodes .map-node').first()).toBeVisible();
    // The global ring is a 3px outline at a 3px offset; a scrolling tier clips anything outside its padding box.
    const clipped = await page.locator('.map-tier-nodes .map-node').evaluateAll((nodes) => nodes.filter((node) => {
      const tier = node.parentElement!.getBoundingClientRect();
      const box = node.getBoundingClientRect();
      return box.left - 6 < tier.left || box.right + 6 > tier.right;
    }).length);
    expect(clipped).toBe(0);
  });

  test('request failures recover through Retry for catalog and focus', async ({ page, db }) => {
    const stroke = await firstStroke(db);
    const catalog = await failOnce(page, '/api/progress');
    await page.goto('/map?state=all');
    await expect(page.getByText('Map could not load.')).toBeVisible();
    await page.getByRole('button', { name: 'Retry catalog' }).click();
    await expect(page.getByText(/atoms match these filters/)).toBeVisible();
    expect(catalog.failures()).toBe(1);
    const focus = await failOnce(page, `/api/progress/${encodeURIComponent(stroke)}`);
    await page.goto(`/map?state=all&focus=${encodeURIComponent(stroke)}`);
    await expect(page.getByText('Focused relationships could not load.')).toBeVisible();
    await page.getByRole('button', { name: 'Retry focus' }).click();
    await expect(page.locator('#map-focus-title')).toBeVisible();
    expect(focus.failures()).toBe(1);
    await page.goto('/map?state=all&focus=does-not-exist');
    await expect(page.getByText('Focused atom was not found.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear focus' }).click();
    expect(params(page).get('focus')).toBeNull();
  });
});

test.describe('content health', () => {
  test('synthetic findings page 50 at a time, link atoms, and name file checks without color', async ({ page, db, harness }) => {
    const synthetic = await addSyntheticFindings(db, harness.audioDir);
    try {
      await page.goto('/health?category=mnemonics');
      await expect(page.getByRole('heading', { name: 'Content health', exact: true })).toBeVisible();
      const items = page.locator('.health-list li');
      await expect(items).toHaveCount(50);
      await expect(page.getByLabel('Unreviewed mnemonics').locator('.health-count')).toContainText('issues');
      const firstPage = await items.allTextContents();
      await page.getByRole('button', { name: 'Next issues' }).click();
      await expect(page).toHaveURL(/cursor=/);
      await expect.poll(async () => items.first().textContent()).not.toBe(firstPage[0]);
      expect(await items.count()).toBeLessThanOrEqual(50);
      for (const text of await items.allTextContents()) expect(firstPage).not.toContain(text);
      await expect(items.first().getByRole('link')).toHaveAttribute('href', /^\/atom\//);
      await page.goBack();
      await expect.poll(async () => items.first().textContent()).toBe(firstPage[0]);

      await page.goto('/health?category=audio');
      await expect(page.locator('.health-list li')).toHaveCount(3);
      await expect(page.locator('.health-list .health-code').first()).toHaveText('missing-audio-mapping');
      await page.getByRole('button', { name: 'File checks' }).click();
      await expect(page).toHaveURL(/view=files/);
      await expect(page.getByText('Only files on this page are checked. File presence does not verify playback.')).toBeVisible();
      await expect(page.locator('.health-list li')).toHaveCount(50);
      await expect(page.locator('.health-file-status', { hasText: 'File missing' }).first()).toBeVisible();
      await expect(page.locator('.health-file-status', { hasText: 'Present; playback not verified' }).first()).toBeVisible();
      await expect(page.locator('.health-list li').first().locator('.health-file-status')).toHaveText('File missing');
      await expect(page.locator('.health-list li').first().getByRole('link')).toHaveAttribute('href', `/atom/${encodeURIComponent(synthetic.missingFileAtom)}`);
      const inspection = await page.locator('.health-inspection').innerText();
      expect(Number(/(\d+) distinct files on this page/.exec(inspection)![1])).toBeLessThanOrEqual(50);
      const firstFile = await page.locator('.health-list li').first().innerText();
      await page.getByRole('button', { name: 'Next files' }).click();
      await expect(page).toHaveURL(/audioCursor=/);
      await expect(page.locator('.health-list li').first()).not.toHaveText(firstFile);
      expect(await page.locator('.health-list li').count()).toBeLessThanOrEqual(50);
    } finally { await synthetic.restore(); }
    expect(await db.atom.count({ where: { mnemonicReviewed: false, mnemonic: 'Synthetic mnemonic awaiting review' } })).toBe(0);
    expect(await db.atom.count({ where: { kind: 'tone', audioBasename: null } })).toBe(0);
  });

  test('unknown provenance is reported as unknown, not as zero', async ({ page, db }) => {
    const original = (await db.contentVersion.findUniqueOrThrow({ where: { id: 1 } })).diagnostics;
    try {
      await db.$executeRaw`UPDATE "ContentVersion" SET diagnostics = NULL WHERE id = 1`;
      await page.goto('/health?category=decompositions');
      await expect(page.getByText(/Diagnostic provenance not captured\./)).toBeVisible();
      await expect(page.getByText(/Source diagnostic totals are unknown/)).toBeVisible();
      await expect(page.getByLabel('Source diagnostics').locator('.health-count')).toHaveText('Unknown issue; Unknown affected atom');
      await expect(page.getByText('No findings on this page; source coverage is unknown.')).toBeVisible();
      await expect(page.getByLabel('Source diagnostics').locator('.health-count')).not.toContainText(/\b0 issues\b/);
    } finally {
      await db.$executeRaw`UPDATE "ContentVersion" SET diagnostics = ${original === null ? null : JSON.stringify(original)}::jsonb WHERE id = 1`;
    }
    const restored = createPrismaClient(guardedTestUrl());
    try { expect((await restored.contentVersion.findUniqueOrThrow({ where: { id: 1 } })).diagnostics).toEqual(original); }
    finally { await restored.$disconnect(); }
  });

  test('tampered cursors offer Restart that clears only that cursor', async ({ page, db, harness }) => {
    const synthetic = await addSyntheticFindings(db, harness.audioDir);
    try {
      const valid = (await api(harness.apiUrl, '/content/health?category=audio&limit=1')).nextCursor as string;
      expect(valid).toBeTruthy();
      await page.goto('/health?category=mnemonics&cursor=tampered');
      await expect(page.getByRole('button', { name: 'Restart issues' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Retry/ })).toHaveCount(0);
      await page.getByRole('button', { name: 'Restart issues' }).click();
      await expect(page.locator('.health-list li').first()).toBeVisible();
      expect(params(page).get('cursor')).toBeNull();
      expect(params(page).get('category')).toBe('mnemonics');
      await page.goto(`/health?category=audio&view=files&cursor=${encodeURIComponent(valid)}&audioCursor=tampered`);
      await expect(page.getByRole('button', { name: 'Restart files' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Retry files' })).toHaveCount(0);
      await page.getByRole('button', { name: 'Restart files' }).click();
      await expect(page.getByText(/inspected;/)).toBeVisible();
      expect(params(page).get('audioCursor')).toBeNull();
      expect(params(page).get('cursor')).toBe(valid);
      expect(params(page).get('view')).toBe('files');
    } finally { await synthetic.restore(); }
  });

  test('request failures recover through Retry for issues and file checks', async ({ page }) => {
    const issues = await failOnce(page, '/api/content/health');
    await page.goto('/health?category=orphans');
    await expect(page.getByText('Issues unavailable. Try again.')).toBeVisible();
    await page.getByRole('button', { name: 'Retry issues' }).click();
    await expect(page.getByRole('heading', { name: /Orphan atoms findings/ })).toBeVisible();
    await expect(page.getByText('Issues unavailable. Try again.')).toHaveCount(0);
    expect(issues.failures()).toBe(1);
    const files = await failOnce(page, '/api/content/health/audio');
    await page.goto('/health?category=audio&view=files');
    await expect(page.getByText('File checks unavailable. Try again.')).toBeVisible();
    await page.getByRole('button', { name: 'Retry files' }).click();
    await expect(page.getByText(/inspected;/)).toBeVisible();
    expect(files.failures()).toBe(1);
  });
});

test('Map and Health never touch the study session', async ({ page, db, harness }) => {
  const atom = await db.atom.findFirstOrThrow({ where: { kind: 'stroke' }, orderBy: { id: 'asc' } });
  const rep = await prepareRep(db, harness.apiUrl, atom.id, 'recognize', 'recognize-choice');
  const snapshot = async () => ({ sessions: await db.session.findMany({ orderBy: { id: 'asc' } }),
    reps: await db.rep.findMany({ orderBy: { id: 'asc' } }), reviews: await db.reviewState.findMany({ orderBy: { id: 'asc' } }) });
  await page.goto('/session');
  await expect(page.getByRole('button', { name: 'Submit answer' })).toBeVisible();
  const before = await snapshot();
  expect(before.reps).toHaveLength(1);
  const requested: string[] = [];
  page.on('request', (request) => { if (new URL(request.url()).pathname.startsWith('/api/')) requested.push(`${request.method()} ${new URL(request.url()).pathname}`); });
  await page.goto(`/map?state=all&focus=${encodeURIComponent(atom.id)}`);
  await expect(page.locator('#map-focus-title')).toBeVisible();
  await page.goto('/health?category=orphans');
  await expect(page.getByRole('heading', { name: /Orphan atoms findings/ })).toBeVisible();
  expect(requested.filter((item) => !item.startsWith('GET '))).toEqual([]);
  expect(requested.filter((item) => item.includes('/sessions'))).toEqual([]);
  expect(await snapshot()).toEqual(before);
  await page.goto('/session');
  await expect(page.getByRole('radio', { name: rep.choices.find((choice) => choice.id === atom.id)!.label, exact: true })).toBeVisible();
  expect(await snapshot()).toEqual(before);
});

for (const surface of ['map', 'health'] as const) {
  test(`${surface} layout, targets, focus, motion, decorative connectors, and screenshot`, async ({ page, db, harness }, info) => {
    const synthetic = await addSyntheticFindings(db, harness.audioDir);
    try {
      const url = surface === 'map' ? `/map?state=all&focus=${encodeURIComponent(await firstStroke(db))}` : '/health?category=audio&view=files';
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(url);
      if (surface === 'map') {
        await expect(page.locator('#map-focus-title')).toBeVisible();
        await expect(page.locator('.map-catalog li button').first()).toBeVisible();
      } else {
        await expect(page.locator('.health-file-status').first()).toBeVisible();
      }
      const problems = await layoutProblems(page);
      expect(problems.overflow).toBe(false);
      expect(problems.small).toEqual([]);
      expect(await invisibleFocusStops(page, 14)).toEqual([]);
      const control = page.locator('main .study-button, main select').first();
      const durations = () => control.evaluate((element) => {
        const style = getComputedStyle(element);
        return [parseFloat(style.animationDuration), parseFloat(style.transitionDuration)];
      });
      expect(await durations()).toEqual([0.00001, 0.00001]);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      expect(await durations()).toEqual([0, 0]);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      if (surface === 'map') {
        const arrows = page.locator('.map-arrow');
        await expect(arrows).toHaveCount(2);
        for (const arrow of await arrows.all()) {
          await expect(arrow).toHaveAttribute('aria-hidden', 'true');
          await expect(arrow).toHaveAttribute('focusable', 'false');
          await expect(arrow.locator('title, desc')).toHaveCount(0);
        }
        // Every relationship is an accessible HTML control or link, not an SVG hit target.
        await expect(page.locator('main svg a, main svg [role=button], main svg [tabindex]')).toHaveCount(0);
        await expect(page.getByRole('group', { name: 'Focused relationships' }).getByRole('button').first()).toBeVisible();
        await expect(page.locator('.map-node small').first()).toHaveText(/locked|unlocked|mastered/);
      }
      await page.screenshot({ path: `${shots}/${surface}-${info.project.name}.png`, fullPage: true });
    } finally { await synthetic.restore(); }
  });
}
