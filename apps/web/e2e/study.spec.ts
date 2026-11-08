import type { Page } from '@playwright/test';
import type { RepView } from '@app/contracts';
import { test, expect, prepareRep } from './fixtures.js';
import { browserUserId } from './server.js';
import { atomSchema, writingPromptSchema } from '@app/contracts';
import { fixtureAtoms } from '../../api/src/fixtures/fixture-graph.js';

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

test('starts, resumes after reload, and explicitly completes a session', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start session' }).click();
  await expect(page.getByRole('heading', { name: 'Session', exact: true })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Resume session' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume session' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'End session', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const targets = await page.locator('button, select').evaluateAll((elements) => elements.filter((element) => element.getBoundingClientRect().height > 0).map((element) => ({ name: element.textContent, height: element.getBoundingClientRect().height })));
  expect(targets.filter((target) => target.height < 44)).toEqual([]);
  await page.getByRole('button', { name: 'End session', exact: true }).click();
  await expect(page.getByText("Answered progress is saved. Unanswered new pairs still count toward today's allowance.")).toBeVisible();
  await page.getByRole('button', { name: 'Confirm end session' }).click();
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeFocused();
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('a fresh learner starts with strokes, not sounds', async ({ page, db }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start session' }).click();
  await expect(page.getByRole('heading', { name: 'Session', exact: true })).toBeVisible();
  const session = await db.session.findFirstOrThrow({ where: { userId: browserUserId }, include: { reps: { include: { atom: true } } } });
  expect(new Set(session.reps.filter((rep) => rep.isNew).map((rep) => rep.atom.kind))).toEqual(new Set(['stroke']));
  await expect(page.getByRole('heading', { name: 'Learn', exact: true })).toBeVisible();
  await expect(page.getByText(/means .+\./)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('learns a meaningful stroke, practices, and schedules a later retry', async ({ page, db, harness }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start session' }).click();
  await expect(page.getByRole('heading', { name: 'Learn', exact: true })).toBeVisible();
  await expect(page.getByText(/means .+\./)).toBeVisible();
  await page.screenshot({ path: `../../artifacts/guided-learning/learn-${info.project.name}.png`, fullPage: true });
  expect(await page.getByRole('button', { name: 'See example' }).evaluate((button) => button.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  await page.getByRole('button', { name: 'See example' }).focus();
  await expect(page.getByRole('button', { name: 'See example' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Learn', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'See example' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Example', exact: true })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Example', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Try with help' }).click();
  const response = await fetch(`${harness.apiUrl}/sessions/current`);
  const session = await response.json() as { reps: RepView[] };
  const rep = session.reps[0]!;
  const correct = rep.choices.find((choice) => choice.id === rep.atom.id)!;
  const wrong = rep.choices.find((choice) => choice.id !== rep.atom.id)!;
  await page.getByRole('radio', { name: correct.label, exact: true }).check();
  await page.getByRole('button', { name: 'Check practice' }).click();
  await expect(page.getByText('Correct. This practice is not scored.')).toBeVisible();
  expect(await db.reviewState.count({ where: { userId: browserUserId } })).toBe(0);
  await page.getByRole('button', { name: 'Start quiz' }).click();
  await page.reload();
  await page.getByRole('radio', { name: wrong.label, exact: true }).check();
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Not quite' })).toBeVisible();
  const retry = await db.rep.findFirst({ where: { retryOfId: rep.id } });
  expect(retry).toMatchObject({ atomId: rep.atom.id, skill: rep.skill, guidedPhase: 'quiz', isNew: false });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('demo stroke recognition displays its own canonical outline and accepts a choice', async ({ page }) => {
  const atom = atomSchema.parse(fixtureAtoms.find((item) => item.id === 'stroke:heng'));
  const writing = writingPromptSchema.parse({ mode: 'trace', representative: false, paths: atom.strokePaths, medians: atom.strokeMedians, viewBox: [-32, -1056, 1088, 1168] });
  const rep: RepView = { id: 'demo-rep', position: 0, atom, audioUrl: null, skill: 'recognize', drill: 'recognize-choice', isNew: true, choices: [{ id: atom.id, label: atom.label }], slots: [], candidates: [], writing };
  const submissions: unknown[] = [];
  await page.route('**/api/**', async (route) => {
    if (route.request().method() === 'POST') {
      submissions.push(route.request().postDataJSON());
      return route.fulfill({ json: { correct: true, rating: 'good', provenance: 'verified', expected: atom.label, newlyUnlocked: [] } });
    }
    return route.fulfill({ json: { id: 'demo-session', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [rep] } });
  });
  await page.goto('/session');
  await expect(page.getByRole('img', { name: 'Canonical stroke: heng' }).locator('path')).toHaveAttribute('d', atom.strokePaths![0]!);
  await expect(page.getByText(/representative/i)).toHaveCount(0);
  await page.getByRole('radio', { name: 'heng', exact: true }).check();
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
  expect(submissions).toEqual([{ answer: { kind: 'choice', choiceId: atom.id } }]);
});

test('recognition uses keyboard focus, saves once, and finishes the exhausted queue', async ({ page, db, harness }, info) => {
  const atom = await db.atom.findFirstOrThrow({ where: { kind: 'stroke' }, orderBy: { id: 'asc' } });
  const rep = await prepareRep(db, harness.apiUrl, atom.id, 'recognize', 'recognize-choice');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/session');
  const choice = page.getByRole('radio', { name: rep.choices.find((item) => item.id === atom.id)!.label, exact: true });
  await choice.focus();
  await page.keyboard.press('Space');
  await expect(choice).toBeFocused();
  const submit = page.getByRole('button', { name: 'Submit answer' });
  // Inspect the applied app rule, not just the browser's emulated preference.
  const motionDurations = () => submit.evaluate((element) => {
    const style = getComputedStyle(element);
    return [parseFloat(style.animationDuration), parseFloat(style.transitionDuration)];
  });
  expect(await motionDurations()).toEqual([0.00001, 0.00001]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await motionDurations()).toEqual([0, 0]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
  await expect(page.getByText('1 answered', { exact: false })).toBeVisible();
  expect(await db.rep.count({ where: { id: rep.id, status: 'answered' } })).toBe(1);
  expect(await db.reviewState.findUniqueOrThrow({ where: { userId_atomId_skill: { userId: browserUserId, atomId: atom.id, skill: 'recognize' } } })).toMatchObject({ reps: 1 });
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeEnabled();
  await page.screenshot({ path: `../../artifacts/plan-4/${info.project.name}-feedback.png`, fullPage: true });
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Finish session' }).click();
  await page.getByRole('button', { name: 'Confirm end session' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('canonical SVG mouse and real touch strokes preserve negative coordinates and server grading', async ({ page, db, harness }, info) => {
  const atoms = await db.atom.findMany({ where: { kind: 'character' }, orderBy: { id: 'asc' } });
  const atom = atoms.find((item) => JSON.stringify(item.strokeMedians).includes('-'))!;
  expect(atom).toBeDefined();
  const rep = await prepareRep(db, harness.apiUrl, atom.id, 'write', 'write-strokes');
  await page.goto('/session');
  if (info.project.name === 'desktop') await page.setViewportSize({ width: 980, height: 900 });
  await draw(page, rep.writing!.medians, info.project.name === 'mobile');
  await expect(page.getByRole('button', { name: 'Undo stroke' })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `../../artifacts/plan-4/${info.project.name}-writing.png`, fullPage: true });
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
});

for (const corruption of ['reversed', 'wrong-order', 'tampered'] as const) {
  test(`authoritative handwriting rejects ${corruption} input`, async ({ page, db, harness }, info) => {
    const atom = await db.atom.findUniqueOrThrow({ where: { id: 'character:u660e' } });
    const rep = await prepareRep(db, harness.apiUrl, atom.id, 'write', 'write-strokes');
    await page.goto('/session');
    const strokes = corruption === 'reversed' ? rep.writing!.medians.map((stroke) => [...stroke].reverse())
      : corruption === 'wrong-order' ? [...rep.writing!.medians].reverse() : rep.writing!.medians;
    await draw(page, strokes, info.project.name === 'mobile');
    if (corruption === 'tampered') await page.route('**/api/sessions/*/reps/*', async (route) => {
      const body = route.request().postDataJSON();
      if (route.request().method() !== 'POST') return route.continue();
      body.answer = { kind: 'text', text: atom.form };
      await route.continue({ postData: JSON.stringify(body) });
    });
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Not quite', exact: true })).toBeVisible();
    expect((await db.rep.findUniqueOrThrow({ where: { id: rep.id } })).correct).toBe(false);
  });
}

test('hearing conceals target, plays local audio, and accepts numbered pinyin', async ({ page, db, harness }) => {
  const atom = await db.atom.findFirstOrThrow({ where: { kind: 'syllable' }, orderBy: { id: 'asc' } });
  await prepareRep(db, harness.apiUrl, atom.id, 'hear', 'recall-text');
  await page.goto('/session');
  await expect(page.getByRole('heading', { name: 'Listen and answer' })).toBeVisible();
  await expect(page.getByText(atom.form, { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Play reference audio' }).click();
  await expect.poll(() => page.locator('audio').evaluate((element) => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await page.getByRole('textbox', { name: 'Type numbered pinyin' }).fill(atom.pinyin!);
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
  await expect(page.getByText(/^Reference:/)).toBeVisible();
});

for (const layout of ['left-right', 'top-bottom', 'enclosure', 'stroke-seq', 'initial'] as const) {
  test(`assembly ${layout} uses real drag, click and keyboard assignments`, async ({ page, db, harness }, info) => {
    const edge = await db.composition.findFirstOrThrow({ where: { layout }, orderBy: { parentId: 'asc' } });
    const rep = await prepareRep(db, harness.apiUrl, edge.parentId, 'assemble', 'assemble');
    const edges = await db.composition.findMany({ where: { parentId: edge.parentId }, orderBy: { slotIndex: 'asc' } });
    await page.goto('/session');
    const used = new Set<number>();
    for (const [slot, part] of edges.entries()) {
      const index = rep.candidates.findIndex((item, i) => item.id === part.childId && !used.has(i));
      used.add(index);
      const tile = page.getByRole('button', { name: `Select tile ${index + 1}: ${rep.candidates[index]!.form}`, exact: true });
      const destination = page.locator('.assembly-slot button').nth(slot);
      if (slot === 0 && info.project.name === 'desktop') await tile.dragTo(destination);
      else if (slot % 2 === 0) { await tile.focus(); await page.keyboard.press('Enter'); await destination.focus(); await page.keyboard.press('Enter'); }
      else { await tile.click(); await destination.click(); }
      await expect(destination).toHaveText(rep.candidates[index]!.form);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `../../artifacts/plan-4/${info.project.name}-${layout}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
  });
}

test('repeated assembly tiles retain separate occurrences under click and keyboard assignment', async ({ page, db, harness }) => {
  const edges = await db.composition.findMany({ orderBy: [{ parentId: 'asc' }, { slotIndex: 'asc' }] });
  const parent = edges.find((edge, index) => edges.slice(0, index).some((prior) => prior.parentId === edge.parentId && prior.childId === edge.childId))!.parentId;
  const rep = await prepareRep(db, harness.apiUrl, parent, 'assemble', 'assemble');
  await page.goto('/session');
  const used = new Set<number>();
  for (const [slot, edge] of edges.filter((edge) => edge.parentId === parent).entries()) {
    const index = rep.candidates.findIndex((item, i) => item.id === edge.childId && !used.has(i));
    used.add(index);
    const tile = page.getByRole('button', { name: `Select tile ${index + 1}: ${rep.candidates[index]!.form}`, exact: true });
    if (slot % 2) { await tile.focus(); await page.keyboard.press('Enter'); }
    else await tile.click();
    await page.locator('.assembly-slot button').nth(slot).focus();
    await page.keyboard.press('Enter');
    await expect(tile).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
});

test('touch cancellation preserves completed ink and releases capture', async ({ page, db, harness }) => {
  const atom = await db.atom.findFirstOrThrow({ where: { kind: 'stroke' } });
  const rep = await prepareRep(db, harness.apiUrl, atom.id, 'write', 'write-strokes');
  await page.goto('/session');
  await draw(page, rep.writing!.medians, true);
  const completed = await page.locator('.writing-ink path').count();
  const surface = page.getByRole('img', { name: 'Writing surface' });
  const box = (await surface.boundingBox())!;
  const client = await page.context().newCDPSession(page);
  try {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 20, y: box.y + 20, id: 9 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x + 40, y: box.y + 40, id: 9 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await expect(page.getByText('Gesture cancelled. Completed strokes are still here.')).toBeVisible();
    expect(await page.locator('.writing-ink path').count()).toBe(completed);
    await expect(page.getByRole('button', { name: 'Submit answer' })).toBeEnabled();
  } finally { await client.detach(); }
});

test('ending during a captured gesture releases pointer capture', async ({ page, db, harness }) => {
  const atom = await db.atom.findFirstOrThrow({ where: { kind: 'stroke' } });
  await prepareRep(db, harness.apiUrl, atom.id, 'write', 'write-strokes');
  await page.goto('/session');
  const surface = page.getByRole('img', { name: 'Writing surface' });
  await surface.scrollIntoViewIfNeeded();
  const box = (await surface.boundingBox())!;
  await surface.evaluate((element) => { element.addEventListener('gotpointercapture', (event) => { element.setAttribute('data-captured-id', String((event as PointerEvent).pointerId)); }); });
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 40);
  await expect(surface).toHaveAttribute('data-captured-id', /\d+/);
  await page.getByRole('button', { name: 'End session', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'End session confirmation' })).toBeVisible();
  expect(await surface.evaluate((element) => element.hasPointerCapture(Number(element.getAttribute('data-captured-id'))))).toBe(false);
  await page.mouse.up();
});
