import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.js';
import { browserNow, browserUserId } from './server.js';

const screenshotDir = resolve(process.cwd(), '../../artifacts/2026-12-08-3d-sync-contrast');

function relativeLuminance(rgb: string): number {
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return 0;
  const channels = [Number(match[1]), Number(match[2]), Number(match[3])].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

async function checkNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
}

async function checkTrayAndPinSeparation(page: Page) {
  const result = await page.evaluate(() => {
    const tray = document.querySelector('.lesson-floating-tray');
    if (!tray) return { ok: false, reason: 'missing tray' };
    const tr = tray.getBoundingClientRect();
    const isDesktop = window.innerWidth >= 900;
    const trayPlacementOk = isDesktop ? tr.left >= window.innerWidth * 0.55 : tr.top >= window.innerHeight * 0.45;
    const pins = [...document.querySelectorAll('.world-prop-pins .prop-pin')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    const overlaps = pins.filter((p) =>
      p.right > tr.left + 2 && p.left < tr.right - 2 && p.bottom > tr.top + 2 && p.top < tr.bottom - 2,
    );
    return {
      ok: trayPlacementOk && overlaps.length === 0,
      isDesktop,
      trayPlacementOk,
      pinCount: pins.length,
      overlapCount: overlaps.length,
      trayRect: { left: Math.round(tr.left), top: Math.round(tr.top), width: Math.round(tr.width), height: Math.round(tr.height) },
    };
  });
  expect(result.trayPlacementOk, JSON.stringify(result)).toBe(true);
  expect(result.overlapCount, JSON.stringify(result)).toBe(0);
}

test('blends 3D props bidirectionally with learning modal and maintains Dark Jade WCAG contrast across lessons and spaced review', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  mkdirSync(screenshotDir, { recursive: true });
  const tag = info.project.name;

  // 1. First Numbers listening lanterns contrast + docked tray layout
  const startNumbers = await fetch(`${harness.apiUrl}/lessons/first-numbers-1-1/start`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ capabilities: { writing: true } }),
  });
  expect(startNumbers.ok).toBe(true);
  const numbersSession = await startNumbers.json() as { id: string };

  await page.goto(`${harness.webUrl}/lesson-session/${encodeURIComponent(numbersSession.id)}`);
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  // Step 1 is the intro text; advance to Step 2 (hear-1) where the first courtyard lantern button appears.
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const lanternBtn = page.locator('.world-anchored-lanterns .study-button').first();
  await expect(lanternBtn).toBeVisible();
  const lanternColors = await lanternBtn.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { color: cs.color, bgImage: cs.backgroundImage, borderColor: cs.borderColor };
  });
  expect(lanternColors.bgImage).toContain('linear-gradient');
  expect(relativeLuminance(lanternColors.color)).toBeGreaterThan(0.75);
  await checkNoHorizontalOverflow(page);
  await page.screenshot({ path: resolve(screenshotDir, `lantern-courtyard-${tag}.png`) });

  // Cleanly complete/pass prerequisite chain up to Tea House so Tea House & Spaced Review are available
  const prereqs = [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
  ];
  await db.session.deleteMany({ where: { userId: browserUserId } });
  const now = new Date();
  for (const lessonId of prereqs) {
    await db.session.create({
      data: {
        userId: browserUserId,
        goalReps: 40,
        lessonId,
        lessonVersion: 1,
        lessonPhase: 'passed',
        completedAt: now,
      },
    });
  }

  // 2. Start Tea House (tea-house-1-1): Learn 3D word prop pins + hover sync + Practice choice & notice pins
  const startTea = await fetch(`${harness.apiUrl}/lessons/tea-house-1-1/start`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ capabilities: { writing: true } }),
  });
  expect(startTea.ok).toBe(true);
  const teaSession = await startTea.json() as { id: string };

  await page.goto(`${harness.webUrl}/lesson-session/${encodeURIComponent(teaSession.id)}`);
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const wordPins = page.locator('.world-prop-pins .prop-pin-word');
  await expect(wordPins.first()).toBeVisible({ timeout: 15_000 });
  expect(await wordPins.count()).toBeGreaterThanOrEqual(2);
  await checkNoHorizontalOverflow(page);
  await checkTrayAndPinSeparation(page);

  // Bidirectional hover: hovering a 3D prop pin highlights the synced word card in the panel
  await wordPins.first().hover();
  await expect(page.locator('.word-cards li.scene-synced')).toHaveCount(1);
  await page.screenshot({ path: resolve(screenshotDir, `tea-learn-pins-${tag}.png`) });

  // Advance through Learn steps until we hit a Practice step with notice + choice pins
  for (let i = 0; i < 6; i++) {
    const hasPracticeChoice = await page.locator('.world-prop-pins .prop-pin-choice').count();
    if (hasPracticeChoice > 0) break;
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.waitForTimeout(200);
  }

  const choicePins = page.locator('.world-prop-pins .prop-pin-choice');
  await expect(choicePins.first()).toBeVisible({ timeout: 15_000 });
  await checkNoHorizontalOverflow(page);
  await checkTrayAndPinSeparation(page);

  // Check notice summary contrast and open notice by clicking its 3D scene pin
  const noticePin = page.locator('.world-prop-pins .prop-pin-notice').first();
  if (await noticePin.count() > 0) {
    const summaryContrast = await page.locator('.lesson-floating-tray .visitor-note summary').first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, bg: cs.backgroundColor };
    });
    expect(relativeLuminance(summaryContrast.color)).toBeGreaterThan(0.55);
    await noticePin.click();
    await expect(page.locator('.lesson-floating-tray .class-notice')).toBeVisible();
    const noticeInk = await page.locator('.lesson-floating-tray .class-notice p').first().evaluate((el) => {
      const cs = getComputedStyle(el);
      const box = el.closest('.class-notice')!;
      return { color: cs.color, bg: getComputedStyle(box).backgroundColor };
    });
    expect(contrastRatio(noticeInk.color, noticeInk.bg)).toBeGreaterThanOrEqual(7);
  }

  // Click a 3D choice pin (if audio-gated, play audio first)
  const playBtn = page.locator('.lesson-choice button', { hasText: /Play sound/i });
  if (await playBtn.count() > 0) {
    await playBtn.first().click();
    await expect(choicePins.first()).toBeEnabled({ timeout: 10_000 });
  }
  await choicePins.first().click();
  await expect(choicePins.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.lesson-floating-tray input[type="radio"]:checked')).toHaveCount(1);
  await page.screenshot({ path: resolve(screenshotDir, `tea-practice-pins-${tag}.png`) });

  // 3. Spaced Review (/session): flies to Tea House landmark and keeps Dark Jade contrast on .session-drill
  await db.session.deleteMany({ where: { userId: browserUserId, completedAt: null } });
  await db.session.create({
    data: {
      userId: browserUserId,
      goalReps: 40,
      lessonId: 'tea-house-1-1',
      lessonVersion: 1,
      lessonPhase: 'passed',
      completedAt: now,
    },
  });
  const teaAtom = await db.atom.findUnique({ where: { id: 'objective:tea-house:read-tray-slip' } });
  expect(teaAtom).not.toBeNull();
  if (teaAtom) {
    await db.reviewState.upsert({
      where: { userId_atomId_skill: { userId: browserUserId, atomId: teaAtom.id, skill: 'recognize' } },
      create: {
        userId: browserUserId,
        atomId: teaAtom.id,
        skill: 'recognize',
        fsrsState: 2,
        dueAt: new Date(browserNow.getTime() - 3600_000),
        stability: 1,
        difficulty: 5,
        reps: 1,
        lapses: 0,
        verifiedSuccesses: 1,
      },
      update: { dueAt: new Date(browserNow.getTime() - 3600_000) },
    });
    const reviewStart = await fetch(`${harness.apiUrl}/sessions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reviewOnly: true, capabilities: { writing: true, guided: true } }),
    });
    expect(reviewStart.ok).toBe(true);

    await page.goto(`${harness.webUrl}/session`);
    await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
    await expect(page.locator('.hud-breadcrumb')).toContainText('Tea House', { timeout: 15_000 });
    await checkNoHorizontalOverflow(page);
    await checkTrayAndPinSeparation(page);

    // Verify .session-drill is dark surface (not legacy cream #fffcf4) with bright light heading text
    const drillColors = await page.locator('.review-floating-tray .session-drill').first().evaluate((el) => {
      const h2 = el.querySelector('h2')!;
      return {
        drillBg: getComputedStyle(el).backgroundColor,
        headingColor: getComputedStyle(h2).color,
      };
    });
    expect(relativeLuminance(drillColors.headingColor)).toBeGreaterThan(0.8);
    expect(drillColors.drillBg).not.toBe('rgb(255, 252, 244)');
    await page.screenshot({ path: resolve(screenshotDir, `spaced-review-landmark-${tag}.png`) });
  }
});
