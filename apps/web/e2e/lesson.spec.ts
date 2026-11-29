import type { Locator, Page } from '@playwright/test';
import { lessonSessionViewSchema, sessionViewSchema, type LessonSessionView } from '@app/contracts';
import { draw, expect, test } from './fixtures.js';
import { browserUserId } from './server.js';

async function savedLesson(page: Page, apiUrl: string): Promise<LessonSessionView> {
  await page.waitForURL(/\/lesson-session\/[^/]+$/);
  const sessionId = new URL(page.url()).pathname.split('/').at(-1);
  const response = await fetch(apiUrl + '/lesson-sessions/' + sessionId);
  expect(response.ok).toBe(true);
  return lessonSessionViewSchema.parse(await response.json());
}

async function verifyLayout(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const undersized = await page.locator('.lesson-page button:visible, .lesson-option:visible').evaluateAll((elements) =>
    elements.filter((element) => element.getBoundingClientRect().height < 44).map((element) => element.textContent));
  expect(undersized).toEqual([]);
}

function sceneControls(page: Page, scene: Locator, mobile: boolean) {
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  const pick = async (x: number, y: number) => {
    const canvas = scene.locator('canvas');
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('Missing lesson scene');
    const position = { x: bounds.width * x, y: bounds.height * y };
    if (mobile) await canvas.tap({ position }); else await canvas.click({ position });
  };
  const check = async () => {
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  };
  return { next, pick, check };
}

async function verifyMapStops(map: Locator) {
  await map.scrollIntoViewIfNeeded();
  const pins = map.locator('.adventure-pin');
  await expect(pins).toHaveCount(18);
  await expect.poll(() => pins.evaluateAll((buttons) => buttons.filter((button) => {
    const reachable = (selector: string, fraction: number) => {
      const box = button.querySelector(selector)!.getBoundingClientRect();
      return button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height * fraction));
    };
    return !reachable('.adventure-pin-dot', .5) || [.25, .5, .75].some((y) => !reachable('.adventure-pin-label', y));
  }).map((button) => button.getAttribute('aria-label')))).toEqual([]);
}

async function openDueReview(page: Page) {
  const [response] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === '/api/sessions/current' && r.request().method() === 'GET'),
    page.getByRole('button', { name: 'Review due items' }).click(),
  ]);
  expect(response.ok()).toBe(true);
}

async function teach(page: Page, apiUrl: string, touch: boolean) {
  let view = await savedLesson(page, apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    if (step.practice) {
      if (view.phase === 'learn') await expect(page.getByRole('list', { name: 'Lesson stages' }).getByText('Practice')).toHaveAttribute('aria-current', 'step');
      if (step.practice.writing) {
        if (step.practice.writing.mode === 'recall') await expect(page.getByTestId('canonical-outlines')).toHaveCount(0);
        const strokes = step.id === 'recall-1' ? [[[300, 520], [380, 530]] as [number, number][]] : step.practice.writing.medians;
        await draw(page, strokes, touch);
      } else {
        if (step.practice.audioUrl) {
          await page.getByRole('button', { name: 'Play sound', exact: true }).click();
          expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
        }
        const number = Number(step.id.split('-').at(-1));
        const labels = step.practice.presentation.endsWith('-character') ? ['一', '二', '三']
          : step.practice.choices[0]?.quantity ? ['one', 'two', 'three'] : ['1', '2', '3'];
        await page.getByRole('radio', { name: labels[number - 1], exact: true }).check();
      }
      if (step.practice.writing) {
        await page.getByRole('button', { name: 'Show model', exact: true }).click();
        await expect(page.getByRole('img', { name: 'Model character' })).toBeVisible();
        await page.getByRole('button', { name: 'I got it right' }).click();
      } else {
        await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      }
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const button = view.stepIndex + 1 < view.learningTotal ? 'Continue'
      : view.phase === 'learn' ? 'Start group quiz' : 'Start corrective quiz';
    const saved = page.waitForResponse((response) => response.url().endsWith('/advance') && response.request().method() === 'POST');
    await page.getByRole('button', { name: button, exact: true }).click();
    expect((await saved).ok()).toBe(true);
    view = await savedLesson(page, apiUrl);
  }
  return view;
}

async function answer(page: Page, apiUrl: string, label: string | null, touch: boolean, correct = true, keyboard = false) {
  const view = await savedLesson(page, apiUrl);
  const question = view.question;
  expect(question).not.toBeNull();
  await expect(page.getByText(`Question ${view.answered + 1} of ${view.total}`, { exact: true })).toBeVisible();
  if (question!.audioUrl) {
    await page.getByRole('button', { name: 'Play sound', exact: true }).click();
    expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
  }
  if (label === null) {
    await expect(page.getByTestId('canonical-outlines')).toHaveCount(0);
    await expect(page.locator('.lesson-page [lang="zh"]')).toHaveCount(0);
    await draw(page, question!.writing!.medians, touch);
  } else {
    const radio = page.getByRole('radio', { name: label, exact: true });
    if (keyboard) {
      await expect(radio).toBeEnabled();
      await radio.focus();
      await page.keyboard.press('Space');
      await expect(radio).toBeChecked();
    } else {
      await radio.check();
    }
  }
  if (label === null) {
    await expect(page.getByRole('img', { name: 'Model character' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Show model', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Compare with the model' })).toBeFocused();
    await page.getByRole('button', { name: correct ? 'I got it right' : 'I got it wrong' }).click();
  } else {
    await page.getByRole('button', { name: 'Check answer', exact: true }).click();
  }
  await expect(page.getByText(correct ? 'Correct' : 'Not quite', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
}

test('completes the curated chapter, resumes correction, recovers responses, and reviews its taught pairs', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const touch = info.project.name === 'mobile';
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your first Chinese numbers' })).toBeVisible();
  const map = page.getByRole('list', { name: 'Adventure stops' });
  const detail = page.getByRole('region', { name: 'Write and connect' });
  const world = page.locator('.village-map');
  await expect(world).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const canvas = world.locator('canvas');
  await expect(canvas).toBeVisible();
  if (!touch) {
    const pin = world.getByRole('button', { name: 'Listen, Hear your first numbers, Ready' });
    const previous = await pin.boundingBox();
    const area = await canvas.boundingBox();
    if (!previous || !area) throw new Error('The village canvas and map pin must be visible');
    await page.mouse.move(area.x + area.width / 2, area.y + 35);
    await page.mouse.down();
    await page.mouse.move(area.x + area.width / 2 + 35, area.y + 35, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => Math.abs((await pin.boundingBox())!.x - previous.x)).toBeGreaterThan(2);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await map.getByRole('button').evaluateAll((pins) => pins.every((pin) => {
    const { width, height } = pin.getBoundingClientRect();
    return width >= 44 && height >= 44;
  }))).toBe(true);
  await page.screenshot({ path: info.outputPath('chapter-path.png'), fullPage: true });
  const locked = map.getByRole('button', { name: 'Write, Write and connect, Locked' });
  if (touch) await locked.tap();
  else { await locked.focus(); await page.keyboard.press('Enter'); }
  await expect(detail.getByText('Pass Recognize their characters to unlock this stop.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start lesson', exact: true })).toHaveCount(0);
  await detail.getByRole('button', { name: 'Back to current stop' }).click();
  await expect(map.getByRole('button', { name: 'Listen, Hear your first numbers, Ready' })).toBeFocused();
  await page.getByRole('button', { name: 'Start lesson', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Listen for one, two, and three' })).toBeFocused();
  await expect(page.getByRole('list', { name: 'Lesson stages' }).getByText('Learn')).toHaveAttribute('aria-current', 'step');
  await page.route('**/api/lesson-sessions/*/advance', async (route) => {
    expect((await route.fetch()).ok()).toBe(true);
    await route.abort('failed');
  }, { times: 1 });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hear one', exact: true })).toBeFocused();
  await page.getByRole('link', { name: 'Pause and return to Today' }).click();
  await page.getByRole('button', { name: 'Resume lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Hear one', exact: true })).toBeVisible();
  const lanterns = page.getByRole('list', { name: 'Lantern sounds' });
  const scene = page.locator('.village-listen');
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  await expect(scene.locator('canvas')).toBeVisible();
  const reference = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Play one', exact: true }) });
  await expect(reference.getByRole('button')).toHaveCount(1);
  const lantern = lanterns.getByRole('button', { name: 'Play one', exact: true });
  const bounds = await lantern.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  expect(bounds?.height).toBeGreaterThanOrEqual(44);
  if (touch) await lantern.tap();
  else { await lantern.focus(); await page.keyboard.press('Enter'); }
  expect(await reference.locator('audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
  await page.screenshot({ path: info.outputPath('lantern-courtyard.png'), fullPage: true });
  expect((await teach(page, harness.apiUrl, touch)).total).toBe(6);
  await expect(page.getByText('Question 1 of 6')).toBeVisible();
  await expect(lanterns).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Lesson stages' }).getByText('Quiz')).toHaveAttribute('aria-current', 'step');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('listening-quiz.png'), fullPage: true });
  await page.route('**/api/sessions/*/reps/*', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    expect((await route.fetch()).ok()).toBe(true);
    await route.abort('failed');
  }, { times: 1 });
  await answer(page, harness.apiUrl, 'two', touch, false, !touch);
  await expect(page.getByText('Question 2 of 6')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Question 2 of 6')).toBeVisible();
  for (const label of ['2', 'three', 'two', '1', '3']) await answer(page, harness.apiUrl, label, touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Revisit one', exact: true })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Lesson stages' }).getByText('Correction')).toHaveAttribute('aria-current', 'step');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Revisit one', exact: true })).toBeVisible();
  expect((await teach(page, harness.apiUrl, touch)).total).toBe(1);
  await answer(page, harness.apiUrl, '1', touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Subchapter passed' })).toBeFocused();
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await expect(map.getByRole('button', { name: /Hear your first numbers, Passed$/ })).toBeVisible();
  await expect(map.getByRole('button', { name: /Recognize their characters, Ready$/ })).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: 'Start lesson', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Recall the three sounds' })).toBeVisible();
  await page.getByRole('link', { name: 'Pause and return to Today' }).click();
  await map.getByRole('button', { name: /Hear your first numbers, Passed$/ }).click();
  await page.getByRole('button', { name: 'View result', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Subchapter passed' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start next subchapter' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await page.getByRole('button', { name: 'Resume lesson', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Recall the three sounds' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recognize their characters', exact: true })).toBeVisible();
  expect((await teach(page, harness.apiUrl, touch)).total).toBe(4);
  for (const label of ['3', '1', '2', '二']) await answer(page, harness.apiUrl, label, touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Subchapter passed' })).toBeFocused();
  await page.getByRole('button', { name: 'Start next subchapter' }).click();
  await expect(page.getByRole('heading', { name: 'Write and connect', exact: true })).toBeVisible();
  expect((await teach(page, harness.apiUrl, touch)).total).toBe(5);
  await expect(page.getByRole('img', { name: 'Writing surface' })).toBeVisible();
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('writing-recall.png'), fullPage: true });
  await answer(page, harness.apiUrl, null, touch, false);
  for (const label of [null, null, '二', '一']) await answer(page, harness.apiUrl, label, touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Revisit one', exact: true })).toBeFocused();
  expect((await teach(page, harness.apiUrl, touch)).total).toBe(1);
  await answer(page, harness.apiUrl, null, touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId }, select: { dueAt: true } });
  expect(reviews).toHaveLength(9);
  expect(reviews.every((review) => review.dueAt !== null)).toBe(true);
  harness.setNow(new Date(Math.max(...reviews.map((review) => review.dueAt!.getTime())) + 1_000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await expect(map.getByRole('button', { name: /, Passed$/ })).toHaveCount(3);
  await openDueReview(page);
  await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
  const review = await db.session.findFirstOrThrow({ where: { userId: browserUserId, completedAt: null },
    include: { reps: { orderBy: { position: 'asc' } } } });
  expect(review.reps).toHaveLength(9);
  const firstHearing = review.reps.findIndex((rep) => rep.skill === 'hear');
  expect(firstHearing).toBeGreaterThanOrEqual(0);
  expect(review.reps[firstHearing]!.atomId).toBe('syllable:yi1');
  for (let index = 0; index < firstHearing; index++) {
    const response = await fetch(harness.apiUrl + '/sessions/current');
    const pending = sessionViewSchema.parse(await response.json()).reps[0]!;
    expect(pending.id).toBe(review.reps[index]!.id);
    if (pending.writing) {
      await draw(page, pending.writing.medians, touch);
    } else {
      const number = ['character:u4e00', 'character:u4e8c', 'character:u4e09'].indexOf(pending.atom.id) + 1;
      await page.getByRole('radio', { name: String(number), exact: true }).check();
    }
    await page.getByRole('button', { name: 'Submit answer', exact: true }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(page.getByRole('button', { name: 'Play sound', exact: true })).toBeVisible();
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      HTMLMediaElement.prototype.play = play;
      return Promise.reject(new Error('Browser playback unavailable'));
    };
  });
  const radio = page.getByRole('radio', { name: 'one', exact: true });
  expect(await radio.isDisabled()).toBe(true);
  await page.getByRole('button', { name: 'Play sound', exact: true }).click();
  await expect(page.getByText('Sound could not play.')).toBeVisible();
  await expect(radio).toBeDisabled();
  await page.getByRole('button', { name: 'Play sound', exact: true }).click();
  expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
  await radio.check();
  await page.getByRole('button', { name: 'Submit answer', exact: true }).click();
  await expect(page.getByText('Correct', { exact: true })).toBeVisible();
});

test('opens the school, corrects a missed introduction, and reviews both contextual skills', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  const touch = info.project.name === 'mobile';
  const start = 'first-numbers-1-3';
  await page.goto(harness.webUrl);
  const schoolStop = page.getByRole('button', { name: 'Meet, Meet a classmate, Locked' });
  await schoolStop.click();
  await expect(page.getByText('Pass Write and connect to unlock this stop.')).toBeVisible();
  for (const lessonId of ['first-numbers-1-1', 'first-numbers-1-2', start]) {
    await db.session.create({ data: {
      userId: browserUserId, goalReps: 40, lessonId, lessonVersion: 1,
      lessonPhase: 'passed', startedAt: new Date('2026-09-30T10:00:00Z'), completedAt: new Date('2026-09-30T10:05:00Z'),
    } });
  }
  await page.reload();
  await page.getByRole('button', { name: 'Meet, Meet a classmate, Ready' }).click();
  await page.getByRole('button', { name: 'Start lesson', exact: true }).click();
  await expect(page.locator('.village-school')).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  for (const word of ['你好', '你叫', '名字']) {
    await page.getByRole('button', { name: 'Hear ' + word, exact: true }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await expect.poll(() => page.locator('.dialogue-lines audio').first().evaluate((node: HTMLAudioElement) => node.currentTime)).toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath('village-school.png'), fullPage: true });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Read the student card' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Read the student card' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  async function practiceName(heading: string, label: string, listening: boolean) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeFocused();
    if (listening) await page.getByRole('button', { name: 'Play sound' }).click();
    await page.getByRole('radio', { name: label, exact: true }).check();
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  }

  await practiceName('Listen for the name', 'Wáng Ān', true);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await practiceName('Find the name on the card', '王安', false);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Try saying it aloud' })).toBeVisible();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  await answer(page, harness.apiUrl, 'Lín Kě', touch, false);
  await answer(page, harness.apiUrl, '刘雨', touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Listen for 我叫' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await practiceName('Practice with a name', 'Wáng Ān', true);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeFocused();
  await answer(page, harness.apiUrl, 'Lǐ Níng', touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const scheduled = await db.reviewState.findMany({ where: { userId: browserUserId }, select: { atomId: true, dueAt: true } });
  expect(scheduled.map(({ atomId }) => atomId).sort()).toEqual([
    'objective:introductions:hear-name', 'objective:introductions:read-name',
  ]);
  harness.setNow(new Date(Math.max(...scheduled.map(({ dueAt }) => dueAt!.getTime())) + 1_000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
  const review = sessionViewSchema.parse(await (await fetch(harness.apiUrl + '/sessions/current')).json());
  expect(review.reps.map(({ lessonQuestion }) => lessonQuestion!.presentation).sort()).toEqual(['audio-choice', 'reading-choice']);
  expect(review.reps.every(({ isNew }) => !isNew)).toBe(true);
  for (const rep of review.reps) {
    const listening = rep.lessonQuestion!.presentation === 'audio-choice';
    if (listening) await page.getByRole('button', { name: 'Play sound', exact: true }).click();
    await page.getByRole('radio', { name: listening ? 'Zhōu Wén' : '何玉', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.rep.count({ where: { sessionId: review.id, status: 'answered', correct: true } })).toBe(2);
});

test('learns ages at Village School after a saved name lesson and reviews both age skills', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  const savedName = await db.session.create({ data: {
    userId: browserUserId, goalReps: 40, lessonId: 'introductions-1-1', lessonVersion: mobile ? 2 : 1,
    lessonPhase: 'passed', completedAt: new Date('2026-09-30T10:05:00Z'), startedAt: new Date('2026-09-30T10:00:00Z'),
  } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Meet, Ask a classmate’s age, Ready/ }).click();
  const siblings = page.getByRole('group', { name: 'Lessons at this stop' });
  await siblings.getByRole('button', { name: /Meet a classmate/ }).click();
  await expect(page.getByRole('button', { name: 'View result' })).toBeVisible();
  await siblings.getByRole('button', { name: /Ask a classmate’s age/ }).click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-school');
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const { next, check } = sceneControls(page, scene, mobile);
  for (const words of [['你', '我'], ['几', '岁'], ['六', '七'], ['八', '九'], ['十', '年龄']]) {
    await expect(scene.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
    for (const word of words) {
      const play = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
      await play.click();
      const audio = play.locator('..').locator('audio');
      await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
      expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    }
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Open the student card' })).toBeVisible();
  const inspect = page.getByText('Inspect student card', { exact: true });
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  await sceneControls(page, scene, mobile).pick(.53, .63);
  await expect(scene.locator('.student-card')).toBeVisible();
  await inspect.focus();
  await page.keyboard.press('Enter');
  await expect(scene.locator('.student-card')).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(scene.locator('.student-card')).toContainText('七岁');
  await expect(scene.locator('.student-card')).toContainText('Student no.9');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('village-school-age.png'), fullPage: true });
  await next();
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: '8', exact: true }).check();
  await check();
  await next();
  await inspect.click();
  await scene.getByRole('radio', { name: '9', exact: true }).check();
  await check();
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await expect(scene.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  await answer(page, harness.apiUrl, mobile ? '6' : '7', mobile, mobile);
  await inspect.click();
  await expect(scene.locator('.student-card')).toContainText('十岁');
  await answer(page, harness.apiUrl, mobile ? '6' : '10', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Open the student card' : 'Ask a child’s age' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) await inspect.click(); else await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: mobile ? '9' : '8', exact: true }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await inspect.click();
  await answer(page, harness.apiUrl, mobile ? '8' : '10', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Subchapter passed' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start next subchapter' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map(r => r.atomId).sort()).toEqual(['objective:school-age:hear-age', 'objective:school-age:read-age']);
  harness.setNow(new Date(Math.max(...reviews.map(r => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click(); else {
      await inspect.click();
      await expect(page.locator('.student-card')).toContainText('六岁');
    }
    await page.getByRole('radio', { name: hearing ? '9' : '6', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: savedName.id } })).toEqual(savedName);
});

test('asks a classmate’s nationality and reviews the spoken country and student card', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  const passed = { userId: browserUserId, goalReps: 40, lessonVersion: 1, lessonPhase: 'passed' as const,
    startedAt: new Date('2026-09-30T10:00:00Z'), completedAt: new Date('2026-09-30T10:05:00Z') };
  await db.session.create({ data: { ...passed, lessonId: 'introductions-1-1' } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Meet, Ask a classmate’s age, Ready/ }).click();
  await page.getByRole('group', { name: 'Lessons at this stop' }).getByRole('button', { name: /nationality · Locked/ }).click();
  await expect(page.getByText('Pass Ask a classmate’s age to unlock this stop.')).toBeVisible();
  const age = await db.session.create({ data: { ...passed, lessonId: 'introductions-1-2' } });
  await page.reload();
  await page.getByRole('button', { name: /Meet, Ask a classmate’s nationality, Ready/ }).click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-school');
  const { next, pick, check } = sceneControls(page, scene, mobile);
  for (const [index, word] of ['我', '不', '国', '中国', '美国', '国籍'].entries()) {
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    const play = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await play.click();
    const clip = play.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await clip.getAttribute('src') ?? '')).toContain('dialogue:school-country:' + String(8 + index * 2).padStart(2, '0'));
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  await pick(.53, .63);
  const card = scene.locator('.student-card');
  await expect(card).toContainText('国籍印度尼西亚');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('school-nationality-card.png'), fullPage: true });
  const inspect = page.getByText('Inspect student card', { exact: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await inspect.click();
    await scene.getByRole('radio', { name: 'China', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await expect(scene.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  await answer(page, harness.apiUrl, mobile ? 'United Kingdom' : 'United States', mobile, mobile);
  await inspect.click();
  await expect(card).toContainText('国籍美国');
  await answer(page, harness.apiUrl, mobile ? 'China' : 'United States', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Find nationality on the card' : 'Meet an exchange student' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await inspect.click();
  await answer(page, harness.apiUrl, mobile ? 'United Kingdom' : 'United States', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Subchapter passed' })).toBeVisible();
  expect((await savedLesson(page, harness.apiUrl)).nextLessonId).toBe('introductions-1-4');
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map(r => r.atomId).sort()).toEqual(['objective:school-country:hear-nationality', 'objective:school-country:read-nationality']);
  harness.setNow(new Date(Math.max(...reviews.map(r => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const audio = page.getByRole('button', { name: 'Play sound', exact: true });
    const listening = await audio.count() > 0;
    if (listening) await audio.click(); else await inspect.click();
    await page.getByRole('radio', { name: listening ? 'China' : 'Indonesia', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: age.id } })).toEqual(age);
});

test('introduces family at the school desk and reviews both relatives', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = { userId: browserUserId, goalReps: 40, lessonVersion: 1, lessonPhase: 'passed' as const,
    startedAt: new Date('2026-09-30T10:00:00Z'), completedAt: new Date('2026-09-30T10:05:00Z') };
  await db.session.createMany({ data: ['introductions-1-1', 'introductions-1-2'].map(lessonId => ({ ...passed, lessonId })) });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Meet, Ask a classmate’s nationality, Ready/ }).click();
  await page.getByRole('group', { name: 'Lessons at this stop' }).getByRole('button', { name: /Introduce your family · Locked/ }).click();
  await expect(page.getByText('Pass Ask a classmate’s nationality to unlock this stop.')).toBeVisible();
  const country = await db.session.create({ data: { ...passed, lessonId: 'introductions-1-3' } });
  await page.reload();
  await page.getByRole('button', { name: /Meet, Introduce your family, Ready/ }).click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-school');
  const { next, check, pick } = sceneControls(page, scene, mobile);
  for (const [index, word] of ['那', '谁', '的', '妈妈', '姐姐', '妹妹'].entries()) {
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:school-family:' + String(8 + index * 2).padStart(2, '0'));
    if (word === '谁') await expect(scene.getByText('shuí', { exact: true })).toBeVisible();
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Open the family note' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const note = page.getByRole('group', { name: 'Family note' });
  const open = scene.getByText('Open family note', { exact: true });
  await expect(note).toBeHidden();
  await pick(.53, .63);
  await expect(note).toContainText('这是我的姐姐。那是我的弟弟。');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('school-family-note.png'), fullPage: true });
  async function practice(listening: boolean) {
    if (listening) await scene.getByRole('button', { name: 'Play sound' }).click(); else await open.click();
    await scene.getByRole('radio', { name: listening ? 'Younger brother' : 'Dad', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Younger sister' : 'Older brother', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(note).toContainText('那是我的妹妹。这是我的姐姐。');
  await answer(page, harness.apiUrl, mobile ? 'Younger sister' : 'Older sister', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Open the family note' : 'Meet the family' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Older brother' : 'Older sister', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map(r => r.atomId).sort()).toEqual(['objective:school-family:hear-relative', 'objective:school-family:read-relative']);
  harness.setNow(new Date(Math.max(...reviews.map(r => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click(); else await expect(note).toContainText('这是我的妈妈。那是我的爸爸。');
    await page.getByRole('radio', { name: hearing ? 'Older brother' : 'Mom', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: country.id } })).toEqual(country);
});

test('reads and listens at the notice board, then uses a fresh corrective prompt and reviews', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: 'Notice, Find the class time, Locked' }).click();
  await expect(page.getByText('Pass Meet a classmate to unlock this stop.')).toBeVisible();
  for (const lessonId of ['first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3', 'introductions-1-1']) {
    await db.session.create({ data: {
      userId: browserUserId, goalReps: 40, lessonId, lessonVersion: 1,
      lessonPhase: 'passed', startedAt: new Date('2026-09-30T10:00:00Z'), completedAt: new Date('2026-09-30T10:05:00Z'),
    } });
  }
  await page.reload();
  await page.getByRole('button', { name: 'Start lesson', exact: true }).click();
  await expect(page.locator('.village-notice')).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  await expect(page.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  await page.locator('.village-canvas canvas').evaluate((canvas) => canvas.setAttribute('data-travel-test', 'same'));
  await page.getByRole('link', { name: 'Open Notebook' }).click();
  await expect(page.getByRole('heading', { name: 'Notebook' })).toBeVisible();
  await page.getByRole('link', { name: 'Return to lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Turn the calendar' })).toBeVisible();
  await expect(page.locator('canvas[data-travel-test="same"]')).toHaveCount(1);
  await page.locator('.village-canvas canvas').evaluate((element: HTMLCanvasElement) => {
    const extension = element.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    element.addEventListener('restore-school-world', () => extension.restoreContext(), { once: true });
    extension.loseContext();
  });
  await expect(page.locator('.village-notice')).toHaveAttribute('data-world', 'fallback');
  await page.locator('.village-canvas canvas').dispatchEvent('restore-school-world');
  await expect(page.locator('.village-notice')).toHaveAttribute('data-world', 'live');
  for (const word of ['今天', '下午', '两点', '上课']) {
    if (word === '两点') {
      await page.getByRole('combobox', { name: 'Set the school clock' }).selectOption('2');
      await expect(page.getByText('两点 · two o’clock')).toBeVisible();
    }
    await page.getByRole('button', { name: 'Hear ' + word, exact: true }).click();
    await expect.poll(() => page.locator('.scene-words audio').first().evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await expect.poll(() => page.locator('.dialogue-lines audio').first().evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Class notice' })).toContainText('明天下午三点');
  await page.screenshot({ path: info.outputPath('notice-board.png'), fullPage: true });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Read the notice' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();

  async function practice(heading: string, label: string, listening: boolean) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeFocused();
    if (listening) await page.getByRole('button', { name: 'Play sound' }).click();
    await page.getByRole('radio', { name: label, exact: true }).check();
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  }

  await practice('Listen for the day and hour', 'Today at 1 PM', true);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await practice('Match the notice to a clock', 'Tomorrow at 2 PM', false);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Say a class time aloud' })).toBeVisible();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeFocused();
  await expect(page.locator('[data-world-object="CalendarLeft"] button')).toHaveText(/Today/);
  await expect(page.locator('[data-world-object="CalendarRight"] button')).toHaveText(/Tomorrow/);
  await expect(page.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  const touch = info.project.name === 'mobile';
  await answer(page, harness.apiUrl, 'Today at 1 PM', touch, false);
  await answer(page, harness.apiUrl, 'Today at 3 PM', touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Listen for the day', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await practice('Try another announcement', 'Today at 1 PM', true);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeFocused();
  await answer(page, harness.apiUrl, 'Today at 3 PM', touch);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeFocused();
  const scheduled = await db.reviewState.findMany({ where: { userId: browserUserId }, select: { atomId: true, dueAt: true } });
  expect(scheduled.map(({ atomId }) => atomId).sort()).toEqual(['objective:notice-board:hear-time', 'objective:notice-board:read-time']);
  harness.setNow(new Date(Math.max(...scheduled.map(({ dueAt }) => dueAt!.getTime())) + 1_000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
  const review = sessionViewSchema.parse(await (await fetch(harness.apiUrl + '/sessions/current')).json());
  expect(review.reps.map(({ lessonQuestion }) => lessonQuestion!.presentation).sort()).toEqual(['audio-choice', 'reading-choice']);
  for (const rep of review.reps) {
    const listening = rep.lessonQuestion!.presentation === 'audio-choice';
    if (listening) await page.getByRole('button', { name: 'Play sound', exact: true }).click();
    await page.getByRole('radio', { name: listening ? 'Tomorrow at 2 PM' : 'Today at 2 PM', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.rep.count({ where: { sessionId: review.id, status: 'answered', correct: true } })).toBe(2);
});

test('finds the class time and place from the board and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'notice-board-1-1',
    lessonVersion: mobile ? 1 : 2, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await expect(page.getByRole('button', { name: /Shop, Fill a school supply order, Ready/ })).toBeVisible();
  await page.getByRole('button', { name: /Notice, Find the class time and place, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Practice class time and place' }).click();
  const scene = page.locator('.village-notice');
  const { next, pick, check } = sceneControls(page, scene, mobile);
  for (const [i, word] of ['上课', '两点', '几点', '哪里', '书店', '地点'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:class-location:' + String(8 + 2 * i).padStart(2, '0'));
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Inspect the posted schedule' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const notice = scene.getByRole('group', { name: 'Class notice' });
  const open = scene.getByText('Open class posting', { exact: true });
  await expect(notice).toBeHidden();
  await pick(.50, .55);
  await expect(notice).toContainText('时间：下午三点');
  await expect(notice).toContainText('地点：学校');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('class-posting.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? '1 PM · Bookshop' : '2 PM · Bookshop', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? '2 PM · School' : '2 PM · Bookshop', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(notice).toContainText('地点：书店');
  await answer(page, harness.apiUrl, mobile ? '2 PM · Bookshop' : '1 PM · Bookshop', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Inspect the posted schedule' : 'Ask when and where' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? '1 PM · School' : '3 PM · Bookshop', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map(r => r.atomId).sort()).toEqual(['objective:class-location:hear-time-place', 'objective:class-location:read-time-place']);
  harness.setNow(new Date(Math.max(...reviews.map(r => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Class notice' })).toContainText('地点：书店');
    await page.getByRole('radio', { name: hearing ? '1 PM · School' : '3 PM · Bookshop', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('fills supply orders in the stall and earns listening and reading reviews', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  if (info.project.name === 'mobile') {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => { Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }); });
  }
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'notice-board-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: 'Shop, Fill a school supply order, Ready' }).click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await expect(page.locator('.village-stall')).toHaveAttribute('data-world', info.project.name === 'mobile' ? 'fallback' : 'live');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const word of ['书', '本', '我要']) {
    const sound = page.getByRole('button', { name: 'Hear ' + word, exact: true });
    await sound.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  for (const [label, listening] of [['Two books', true], ['One pen', false]] as const) {
    if (listening) await page.getByRole('button', { name: 'Play sound', exact: true }).click();
    await page.getByRole('button', { name: label, exact: true }).click();
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: listening ? 'Continue' : 'Start group quiz', exact: true }).click();
  }
  await expect(page.getByText('Review words', { exact: true })).toHaveCount(0);
  await answer(page, harness.apiUrl, 'One pen', info.project.name === 'mobile');
  await answer(page, harness.apiUrl, 'Three books', info.project.name === 'mobile');
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  expect((await db.reviewState.findMany({ where: { userId: browserUserId } })).map((row) => row.atomId).sort())
    .toEqual(['objective:supply-stall:hear-order', 'objective:supply-stall:read-order']);
  await page.getByRole('button', { name: 'Travel to the next chapter' }).click();
  await expect(page.getByRole('heading', { name: 'Open the weather board' })).toBeVisible();
});

test('picks sizes from the stall shelf and reviews spoken requests and labels', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'supply-stall-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Shop, Choose the right size, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Practice item sizes' }).click();
  const scene = page.locator('.village-stock');
  const { next, pick, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const shelf = scene.getByRole('group', { name: 'Shelf label', exact: true });
  const open = scene.getByText('Read shelf label', { exact: true });
  const smallBag = [.42, .52] as const;
  for (const [index, word] of ['书包', '小', '我', '的', '还是'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    if (index < 2) await pick(...smallBag); else await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:stall-sizes:' + ['07','10','12','14','15'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Inspect the shelf label' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(shelf).toBeHidden();
  await pick(.48, .73);
  await expect(shelf).toContainText('大杯子');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('size-shelf.png'), fullPage: true });
  async function practice(hearing: boolean, useMesh = false) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    const radio = scene.getByRole('radio', { name: hearing ? 'Small schoolbag' : 'Large schoolbag', exact: true });
    if (useMesh) {
      for (const [label, x, y] of [['Large schoolbag', .24, .46], ['Large cup', .60, .52],
        ['Small cup', .78, .58], ['Small schoolbag', ...smallBag]] as const) {
        await pick(x, y);
        await expect(scene.getByRole('radio', { name: label, exact: true })).toBeChecked();
      }
    } else await radio.check();
    await expect(radio).toBeChecked();
    await check();
  }
  await next();
  await practice(true, true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Large cup' : 'Small cup', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(shelf).toContainText('小杯子');
  await answer(page, harness.apiUrl, mobile ? 'Small schoolbag' : 'Small cup', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Inspect the shelf label' : 'Offer two sizes' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Small schoolbag' : 'Large schoolbag', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map(r => r.atomId).sort()).toEqual(['objective:stall-sizes:hear-size', 'objective:stall-sizes:read-size']);
  harness.setNow(new Date(Math.max(...reviews.map(r => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Shelf label', exact: true })).toContainText('大杯子');
    await page.getByRole('radio', { name: hearing ? 'Small cup' : 'Large cup', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('learns the weather at the pavilion, corrects a missed forecast, and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  const mobile = info.project.name === 'mobile';
  if (mobile) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Weather, Read the village forecast, Locked/ }).click();
  await expect(page.getByText('Pass Fill a school supply order to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'supply-stall-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await page.getByRole('button', { name: /Weather, Read the village forecast, Ready/ }).click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await page.waitForURL('**/lesson-session/*');
  await expect(page.locator('.village-weather')).toHaveAttribute('data-world', 'live');
  await expect(page.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Hear 天气' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Compare the two thermometers' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Compare the two thermometers' })).toBeVisible();
  await expect(page.locator('.village-weather')).toHaveAttribute('data-world', 'live');
  const canvas = page.locator('.village-weather canvas');
  const area = await canvas.boundingBox();
  if (!area) throw new Error('Missing forecast scene');
  for (const [mesh, x, y] of [['ColdGauge', .36, .53], ['HotGauge', .66, .49]] as const) {
    const position = { x: area.width * x, y: area.height * y };
    if (mobile) await canvas.tap({ position });
    else await canvas.click({ position });
    const clip = page.locator('[data-world-object="' + mesh + '"] audio');
    await expect.poll(() => clip.evaluate((node: HTMLAudioElement) => node.currentTime), { timeout: 15_000 }).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('weather-thermometers.png'), fullPage: true });
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(page.locator('.village-weather')).toHaveAttribute('data-world', 'fallback');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Hear 冷' }).click();
    await expect.poll(() => page.locator('.scene-words audio').first().evaluate((node: HTMLAudioElement) => node.currentTime)).toBeGreaterThan(0);
    const pause = page.getByRole('link', { name: 'Pause and return to Today' });
    await pause.scrollIntoViewIfNeeded();
    await pause.tap();
    const map = page.locator(".village-map[data-world='fallback']");
    await verifyMapStops(map);
    const viewport = page.viewportSize()!;
    for (const width of [481, 768]) {
      await page.setViewportSize({ width, height: viewport.height });
      await verifyMapStops(map);
    }
    await page.setViewportSize(viewport);
    await page.getByRole('button', { name: 'Resume lesson' }).click();
    await expect(page.getByRole('heading', { name: 'Compare the two thermometers' })).toBeVisible();
  }
  await next();
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  const practice = async (choice: string, play: boolean) => {
    if (play) await page.getByRole('button', { name: 'Play sound', exact: true }).click();
    await page.getByRole('button', { name: choice, exact: true }).click();
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  };
  await practice('Today · hot', true);
  await next();
  await practice('Tomorrow · cold', false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByText('Review words', { exact: true })).toHaveCount(0);
  await answer(page, harness.apiUrl, 'Tomorrow · hot', mobile, false);
  await answer(page, harness.apiUrl, 'Today · hot', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('button', { name: 'Hear 热' })).toBeVisible();
  await next();
  await practice('Today · hot', true);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, 'Today · cold', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const scheduled = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(scheduled.map((row) => row.atomId).sort()).toEqual(['objective:weather-pavilion:hear-forecast', 'objective:weather-pavilion:read-forecast']);
  harness.setNow(new Date(Math.max(...scheduled.map((row) => row.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    await page.getByRole('radio', { name: hearing ? 'Tomorrow · hot' : 'Today · cold', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('checks rain and snow forecasts at Weather Pavilion and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'weather-pavilion-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Weather, Check for rain or snow, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Practice rain and snow' }).click();
  const scene = page.locator('.village-rain');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const slip = scene.getByRole('group', { name: 'Forecast', exact: true });
  const open = scene.getByText('Read forecast slip', { exact: true });
  for (const [index, word] of ['天气', '下', '下雨', '今天', '不'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:weather-rain:' + ['07', '09', '11', '13', '15'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Inspect the forecast slip' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(slip).toBeHidden();
  await open.click();
  await expect(slip).toContainText('明天：下雨，不下雪');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('weather-rain-slip.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Today · rain' : 'Today · snow', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Tomorrow · snow' : 'Tomorrow · rain', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(slip).toContainText('明天：下雨，不下雪');
  await answer(page, harness.apiUrl, mobile ? 'Tomorrow · snow' : 'Tomorrow · rain', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Inspect the forecast slip' : 'Ask about rain and snow' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Tomorrow · snow' : 'Today · snow', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:weather-rain:hear-precipitation', 'objective:weather-rain:read-precipitation']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Forecast', exact: true })).toContainText('今天：下雨，不下雪');
    await page.getByRole('radio', { name: hearing ? 'Tomorrow · rain' : 'Today · rain', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('follows the gate guide and signposts, corrects a wrong turn and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  const mobile = info.project.name === 'mobile';
  if (mobile) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Gate, Find your way through the gate, Locked/ }).click();
  await expect(page.getByText('Pass Read the village forecast to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'weather-pavilion-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await page.getByRole('button', { name: /Gate, Find your way through the gate, Ready/ }).click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-gate');
  await expect(scene).toHaveAttribute('data-world', 'live');
  await expect(page.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  for (const word of ['学校', '那里', '哪儿']) {
    const card = scene.locator('li').filter({ has: page.getByRole('button', { name: 'Hear ' + word, exact: true }) });
    await card.getByRole('button').click();
    await expect.poll(() => card.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await card.locator('audio').evaluate((a: HTMLAudioElement) => a.playbackRate)).toBe(.65);
    if (word === '学校') await page.screenshot({ path: info.outputPath('gate-places.png'), fullPage: true });
    await next();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('group', { name: 'Gate sign' })).toContainText('← 超市');
  await next();
  await page.getByRole('button', { name: 'Play sound' }).click();
  await page.getByRole('radio', { name: 'The supermarket is there' }).check();
  const checkPractice = async () => {
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  };
  await checkPractice();
  await next();
  await expect(page.getByRole('heading', { name: 'Follow a signpost' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Follow a signpost' })).toBeVisible();
  await expect(scene).toHaveAttribute('data-world', 'live');
  await page.screenshot({ path: info.outputPath('gate-sign.png'), fullPage: true });
  const canvas = scene.locator('canvas');
  const area = await canvas.boundingBox();
  if (!area) throw new Error('The gate signposts must be visible');
  for (const [path, x, y] of [['right', .69, .33], ['left', .37, .46]] as const) {
    const position = { x: area.width * x, y: area.height * y };
    if (mobile) await canvas.tap({ position });
    else await canvas.click({ position });
    await expect(page.getByRole('radio', { name: 'Take the ' + path + ' path' })).toBeChecked();
  }
  await checkPractice();
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByText('Question 1 of 2')).toBeVisible();
  await expect(page.getByText('Review words', { exact: true })).toHaveCount(0);
  await answer(page, harness.apiUrl, 'The school is there', mobile);
  await answer(page, harness.apiUrl, 'Take the left path', mobile, false);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Explore the two destinations' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await scene.getByRole('radio', { name: 'Take the left path' }).check();
  await checkPractice();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, 'Take the left path', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const scheduled = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(scheduled.map((row) => row.atomId).sort()).toEqual(['objective:village-gate:hear-location', 'objective:village-gate:read-sign']);
  harness.setNow(new Date(Math.max(...scheduled.map((row) => row.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const listening = await sound.count() > 0;
    if (listening) await sound.click();
    await page.getByRole('radio', { name: listening ? 'The school is here' : 'Take the right path', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('describes village places at Village Gate and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'village-gate-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Gate, Describe village places, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Describe village places' }).click();
  const scene = page.locator('.village-places');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const guide = scene.getByRole('group', { name: 'Village guide', exact: true });
  const open = scene.getByText('Read village guide', { exact: true });
  for (const [index, word] of ['商店', '电影院', '新', '很', '不', '我'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:gate-places:' + ['07', '09', '11', '13', '15', '17'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Inspect the village guide' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(guide).toBeHidden();
  await open.click();
  await expect(guide).toContainText('商店　很新');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('gate-places-guide.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Shop' : 'Restaurant', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Cinema' : 'Shop', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(guide).toContainText('电影院　很新');
  await answer(page, harness.apiUrl, mobile ? 'Shop' : 'Cinema', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Inspect the village guide' : 'Ask about a village place' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Shop' : 'Restaurant', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:gate-places:hear-preference', 'objective:gate-places:read-description']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Village guide', exact: true })).toContainText('电影院　很漂亮');
    await page.getByRole('radio', { name: hearing ? 'Shop' : 'Cinema', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('welcomes a visitor by voice and message, then reviews both exchanges', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const stop = page.getByRole('button', { name: /Welcome, Welcome a visitor/ });
  await stop.click();
  await expect(page.getByText('Pass Find your way through the gate to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'village-gate-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await stop.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-welcome');
  await expect(scene).toHaveAttribute('data-world', 'live');
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  for (const phrase of ['你好', '谢谢', '对不起']) {
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    await scene.getByRole('button', { name: 'Hear ' + phrase, exact: true }).click();
    await next();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  const pick = async (x: number, y: number) => {
    const canvas = scene.locator('canvas');
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Missing Welcome Pavilion canvas');
    const position = { x: box.width * x, y: box.height * y };
    if (mobile) await canvas.tap({ position });
    else await canvas.click({ position });
  };
  const practice = async (reply: string) => {
    await scene.getByRole('radio', { name: reply, exact: true }).check();
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  };
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await page.screenshot({ path: info.outputPath('welcome-visitor.png'), fullPage: true });
  await pick(.365, .47);
  await expect(scene.getByRole('radio').first()).toBeEnabled();
  expect(await scene.locator('audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(.65);
  await practice('你好');
  await next();
  await expect(page.getByRole('heading', { name: 'Open a visitor’s message' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live');
  const note = scene.getByRole('group', { name: 'Visitor’s message', exact: true });
  await expect(note).toBeHidden();
  await pick(.49, .60);
  await expect(note).toContainText('对不起');
  await expect(note).toBeVisible();
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('welcome-letter.png'), fullPage: true });
  await practice('没关系');
  await next();
  await expect(page.getByRole('heading', { name: 'Try the exchange aloud' })).toBeVisible();
  await pick(.63, .49);
  await expect.poll(() => scene.locator('[data-world-object="WelcomeHost"] audio').evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, '你好', mobile, false);
  const disclosure = page.getByText('Read visitor’s message', { exact: true });
  await disclosure.focus();
  await page.keyboard.press('Enter');
  await expect(note).toContainText('谢谢');
  await answer(page, harness.apiUrl, mobile ? '你好' : '不客气', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Respond to an apology' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await expect(page.getByRole('heading', { name: 'Accept a thank-you' })).toBeVisible();
  await next();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  await practice('没关系');
  if (mobile) {
    await next();
    await expect(page.getByRole('heading', { name: 'Accept a thank-you' })).toBeVisible();
    await next();
    await expect(page.getByRole('heading', { name: 'Meet the visitor' })).toBeVisible();
    await next();
    await disclosure.click();
    await expect(note).toBeVisible();
    await verifyLayout(page);
    await practice('不客气');
  }
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, '不客气', mobile);
  if (mobile) {
    await disclosure.click();
    await expect(note).toContainText('再见');
    await answer(page, harness.apiUrl, '再见', mobile);
  }
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((row) => row.atomId).sort()).toEqual(['objective:welcome-pavilion:hear-visitor', 'objective:welcome-pavilion:read-message']);
  harness.setNow(new Date(Math.max(...reviews.map((row) => row.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Visitor’s message', exact: true })).toContainText('你好');
    await page.getByRole('radio', { name: hearing ? '再见' : '你好', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('handles polite requests and feelings at Welcome Pavilion and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'welcome-pavilion-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Welcome, Make requests and share feelings, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Practice requests and feelings' }).click();
  const scene = page.locator('.village-guest');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const note = scene.getByRole('group', { name: 'Guest note', exact: true });
  const open = scene.getByText('Read guest note', { exact: true });
  for (const [index, word] of ['请问', '打电话', '坐', '高兴', '很', '你'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:welcome-requests:' + ['07', '09', '11', '13', '15', '17'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read a guest’s note' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(note).toBeHidden();
  await open.click();
  await expect(note).toContainText('请问，我可以打电话吗？');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('welcome-requests-note.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Make a phone call' : 'Is busy', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Feels happy' : 'Is busy', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(note).toContainText('请问，我可以打电话吗？');
  await answer(page, harness.apiUrl, mobile ? 'Is busy' : 'Make a phone call', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read a guest’s note' : 'Make a polite request' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Feels happy' : 'Is busy', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:welcome-requests:hear-request', 'objective:welcome-requests:read-intent']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Guest note', exact: true })).toContainText('我很高兴，请坐。');
    await page.getByRole('radio', { name: hearing ? 'Make a phone call' : 'Feels happy', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('serves Tea House trays from speech and writing, corrects a mix-up and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const map = page.locator('.village-map');
  await expect(map).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  await verifyMapStops(map);
  const stop = map.getByRole('button', { name: /Tea, Serve a tea tray/ });
  await stop.click();
  await expect(page.getByText('Pass Welcome a visitor to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'welcome-pavilion-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await stop.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-tea');
  await expect(scene).toHaveAttribute('data-world', 'live');
  const pick = async (x: number, y: number) => {
    const canvas = scene.locator('canvas');
    const rect = await canvas.boundingBox();
    if (!rect) throw new Error('Missing tea counter');
    const position = { x: rect.width * x, y: rect.height * y };
    if (mobile) await canvas.tap({ position }); else await canvas.click({ position });
  };
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  const check = async () => {
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  };
  for (const word of ['苹果', '茶', '吃', '你', '喜欢']) {
    const card = scene.locator('li').filter({ has: page.getByRole('button', { name: 'Hear ' + word, exact: true }) });
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    if (word === '苹果') {
      await page.screenshot({ path: info.outputPath('tea-counter.png'), fullPage: true });
      await pick(.30, .26);
    } else await card.getByRole('button').click();
    await expect.poll(() => card.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await card.locator('audio').evaluate((a: HTMLAudioElement) => a.playbackRate)).toBe(.65);
    await next();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  for (const [label, x, y] of [
    ['Bread and water', .64, .61], ['Bread and tea', .68, .37],
    ['Apple and water', .32, .55], ['Apple and tea', .36, .30],
  ] as const) {
    await pick(x, y);
    await expect(scene.getByRole('radio', { name: label, exact: true })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Read a tray slip' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live');
  const note = scene.getByRole('group', { name: 'Tray slip', exact: true });
  await expect(note).toBeHidden();
  await pick(.545, .18);
  await expect(note).toBeVisible();
  await expect(note).toContainText('面包、水');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('tea-slip.png'), fullPage: true });
  await scene.getByRole('radio', { name: 'Bread and water' }).check();
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Take a seat as the guest' })).toBeVisible();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Bread and water' : 'Apple and water', mobile, mobile);
  const disclosure = scene.getByText('Read tray slip', { exact: true });
  await disclosure.focus();
  await page.keyboard.press('Enter');
  await expect(note).toContainText('茶、苹果');
  await answer(page, harness.apiUrl, mobile ? 'Apple and water' : 'Apple and tea', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Find the apple and the bread' : 'Eat or drink' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await expect(page.getByRole('heading', { name: 'Compare the two drinks' })).toBeVisible();
  await next();
  if (mobile) {
    await disclosure.click();
    await expect(note).toBeVisible();
    await verifyLayout(page);
  } else await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: mobile ? 'Apple and tea' : 'Bread and water' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) {
    await disclosure.click();
    await expect(note).toContainText('面包、茶');
  }
  await answer(page, harness.apiUrl, mobile ? 'Bread and tea' : 'Apple and water', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((row) => row.atomId).sort()).toEqual(['objective:tea-house:hear-preference', 'objective:tea-house:read-tray-slip']);
  harness.setNow(new Date(Math.max(...reviews.map((row) => row.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const listening = await sound.count() > 0;
    if (listening) await sound.click();
    else await expect(page.getByRole('group', { name: 'Tray slip', exact: true })).toContainText('水、苹果');
    await page.getByRole('radio', { name: listening ? 'Bread and tea' : 'Apple and water' }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('plans daily meals and cooking at Tea House and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'tea-house-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Tea, Plan daily meals, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Plan daily meals' }).click();
  const scene = page.locator('.village-meals');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const plan = scene.getByRole('group', { name: 'Meal plan', exact: true });
  const open = scene.getByText('Read meal plan', { exact: true });
  for (const [index, word] of ['早饭', '晚饭', '米饭', '菜', '吃', '妈妈', '谁'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:tea-meals:' + ['07', '09', '11', '13', '15', '17', '19'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read a daily meal plan' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(plan).toBeHidden();
  await open.click();
  await expect(plan).toContainText('早饭　鸡蛋');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('tea-meals-plan.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Breakfast' : 'Lunch', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Dinner' : 'Breakfast', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(plan).toContainText('晚饭　鸡蛋');
  await answer(page, harness.apiUrl, mobile ? 'Breakfast' : 'Dinner', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read a daily meal plan' : 'Ask who is cooking' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Breakfast' : 'Lunch', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:tea-meals:hear-meal', 'objective:tea-meals:read-meal-plan']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Meal plan', exact: true })).toContainText('早饭　米饭');
    await page.getByRole('radio', { name: hearing ? 'Lunch' : 'Breakfast', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('follows two travel legs and reads a departure at Village Station', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const pin = page.getByRole('button', { name: /Station, Find your departure/ });
  await pin.click();
  await expect(page.getByText('Pass Serve a tea tray to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'tea-house-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const station = page.locator('.village-station');
  await expect(station).toHaveAttribute('data-world', 'live');
  const pick = async (x: number, y: number) => {
    const canvas = station.locator('canvas');
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('Station display missing');
    const position = { x: bounds.width * x, y: bounds.height * y };
    if (mobile) await canvas.tap({ position }); else await canvas.click({ position });
  };
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  const check = async () => {
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  };
  for (const word of ['火车', '出租车', '上午', '一点', '三点']) {
    const card = station.locator('li').filter({ has: page.getByRole('button', { name: 'Hear ' + word, exact: true }) });
    await expect(station.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    if (word === '火车') {
      await page.screenshot({ path: info.outputPath('station-models.png'), fullPage: true });
      await pick(.25, .53);
    } else await card.getByRole('button').click();
    await expect.poll(() => card.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await card.locator('audio').evaluate((a: HTMLAudioElement) => a.playbackRate)).toBe(.65);
    await next();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(station.getByRole('radio').first()).toBeDisabled();
  await station.getByRole('button', { name: 'Play sound' }).click();
  for (const [label, x, y] of [['Taxi', .73, .57], ['Plane', .49, .56], ['Train', .25, .53]] as const) {
    await pick(x, y);
    await expect(station.getByRole('radio', { name: label })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Check the departures' })).toBeVisible();
  await page.reload();
  await expect(station).toHaveAttribute('data-world', 'live');
  const times = station.getByRole('group', { name: 'Departure times', exact: true });
  await expect(times).toBeHidden();
  await pick(.48, .73);
  await expect(times).toBeVisible();
  await expect(times).toContainText('火车　下午两点');
  for (const [label, x, y] of [['1 PM', .30, .23], ['3 PM', .74, .28], ['2 PM', .52, .26]] as const) {
    await pick(x, y);
    await expect(station.getByRole('radio', { name: label })).toBeChecked();
  }
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('station-departures.png'), fullPage: true });
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Tell the clerk your plan' })).toBeVisible();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Plane' : 'Taxi', mobile, mobile);
  const ticket = station.getByText('Read departure times', { exact: true });
  await ticket.focus();
  await page.keyboard.press('Enter');
  await expect(times).toContainText('飞机　下午一点');
  await answer(page, harness.apiUrl, mobile ? '2 PM' : '1 PM', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Set off at one or two' : 'Separate the two parts of the day' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(station).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await ticket.click();
    await expect(times).toBeVisible();
    await verifyLayout(page);
  } else await station.getByRole('button', { name: 'Play sound' }).click();
  await station.getByRole('radio', { name: mobile ? '1 PM' : 'Plane' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await ticket.click();
  await answer(page, harness.apiUrl, mobile ? '3 PM' : 'Taxi', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:village-station:hear-travel-plan', 'objective:village-station:read-departure']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'Departure times', exact: true })).toContainText('飞机　下午两点');
    await page.getByRole('radio', { name: hearing ? 'Train' : '2 PM', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('follows travel routes and companions at Village Station and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'village-station-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Station, Follow routes and companions, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Practice routes and companions' }).click();
  const scene = page.locator('.village-trips');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const board = scene.getByRole('group', { name: 'Travel board', exact: true });
  const open = scene.getByText('Read travel board', { exact: true });
  for (const [index, word] of ['去', '来', '开车', '朋友', '她', '学校', '出租车'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:station-trips:' + ['07', '09', '11', '13', '15', '17', '19'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read a station travel board' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(board).toBeHidden();
  await open.click();
  await expect(board).toContainText('开车　去医院');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('station-trips-board.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Hospital' : 'School', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'School' : 'Home', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(board).toContainText('开车　回家');
  await answer(page, harness.apiUrl, mobile ? 'School' : 'Home', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read a station travel board' : 'Ask how someone gets there' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Hospital' : 'Home', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:station-trips:hear-destination', 'objective:station-trips:read-route-board']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Travel board', exact: true })).toContainText('坐火车　去医院');
    await page.getByRole('radio', { name: hearing ? 'School' : 'Hospital', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('shops by spoken prices and printed shelf labels at Market', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const pin = page.getByRole('button', { name: /Market, Shop by price/ });
  await pin.click();
  await expect(page.getByText('Pass Find your departure to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'village-station-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-market');
  await page.waitForURL('**/lesson-session/*');
  await expect(scene).toHaveAttribute('data-world', 'live');
  const next = () => page.getByRole('button', { name: 'Continue', exact: true }).click();
  const pick = async (x: number, y: number) => {
    const canvas = scene.locator('canvas');
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Missing market counter');
    const position = { x: box.width * x, y: box.height * y };
    if (mobile) await canvas.tap({ position }); else await canvas.click({ position });
  };
  const check = async () => {
    await page.getByRole('button', { name: 'Check practice' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  };
  for (const word of ['牛奶', '杯子', '五', '多少', '块']) {
    const button = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    if (word === '牛奶') {
      await page.screenshot({ path: info.outputPath('market-counter.png'), fullPage: true });
      await pick(.26, .52);
    } else await button.click();
    const clip = button.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    await next();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  await expect(scene.getByRole('radio').first()).toBeEnabled();
  for (const [label, x, y] of [['3 yuan', .29, .17], ['8 yuan', .75, .23], ['5 yuan', .52, .20]] as const) {
    await pick(x, y);
    await expect(scene.getByRole('radio', { name: label })).toBeChecked();
  }
  await page.screenshot({ path: info.outputPath('market-price-keys.png'), fullPage: true });
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Shop by the shelf labels' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live');
  const labels = scene.getByRole('group', { name: 'Shelf labels', exact: true });
  await expect(labels).toBeHidden();
  await pick(.47, .77);
  await expect(labels).toContainText('面包　三元');
  for (const [label, x, y] of [['Milk', .26, .52], ['Cup', .72, .57], ['Bread', .49, .57]] as const) {
    await pick(x, y);
    await expect(scene.getByRole('radio', { name: label })).toBeChecked();
  }
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('market-shelf.png'), fullPage: true });
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Take the shopper’s turn' })).toBeVisible();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? '3 yuan' : '5 yuan', mobile, mobile);
  const card = scene.getByText('Read shelf labels', { exact: true });
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(labels).toContainText('杯子　八元');
  await answer(page, harness.apiUrl, mobile ? 'Bread' : 'Cup', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'From speech to shelf' : 'Try the other price keys' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await card.click();
    await expect(labels).toBeVisible();
    await verifyLayout(page);
  } else await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: mobile ? 'Cup' : '3 yuan' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await card.click();
  await answer(page, harness.apiUrl, mobile ? 'Milk' : '5 yuan', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:market:hear-price', 'objective:market:read-label']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'Shelf labels' })).toContainText('面包　五元');
    await page.getByRole('radio', { name: hearing ? '8 yuan' : 'Bread', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('checks stock and shopping value at Market and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'market-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Market, Ask about stock and value, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Ask about stock and value' }).click();
  const scene = page.locator('.village-shopping');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const board = scene.getByRole('group', { name: 'Store board', exact: true });
  const open = scene.getByText('Read store board', { exact: true });
  for (const [index, word] of ['衣服', '手机', '卖', '贵', '太', '很', '我', '吗'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:market-shopping:' + ['07', '09', '11', '13', '15', '17', '19', '21'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read the store board' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(board).toBeHidden();
  await open.click();
  await expect(board).toContainText('衣服　有　很便宜');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('market-shopping-board.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: 'Fruit', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Clothes' : 'Phone', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(board).toContainText('手机　有　很便宜');
  await answer(page, harness.apiUrl, mobile ? 'Clothes' : 'Phone', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read the store board' : 'Ask about stock and value' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Clothes' : 'Phone', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:market-shopping:hear-purchase-intent', 'objective:market-shopping:read-store-board']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Store board', exact: true })).toContainText('衣服　没有卖');
    await page.getByRole('radio', { name: hearing ? 'Fruit' : 'Clothes', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('hears a patient’s wish and reads the daily plan at Clinic', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const pin = page.getByRole('button', { name: /Clinic, Visit the clinic/ });
  await pin.click();
  await expect(page.getByText('Pass Shop by price to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'market-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await page.waitForURL('**/lesson-session/*');
  const scene = page.locator('.village-clinic');
  await expect(scene).toHaveAttribute('data-world', 'live');
  const { next, pick, check } = sceneControls(page, scene, mobile);
  for (const word of ['看医生', '喝水', '我', '想', '上午']) {
    const button = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    if (word === '看医生') await pick(.27, .40);
    else await button.click();
    const clip = button.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    await next();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  await expect(scene.getByRole('radio').first()).toBeEnabled();
  for (const [label, x, y] of [['See a doctor', .27, .40], ['Drink water', .73, .54], ['Rest', .50, .51]] as const) {
    await pick(x, y);
    await expect(scene.getByRole('radio', { name: label, exact: true })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Open the patient’s plan' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live');
  const note = scene.getByRole('group', { name: 'Patient’s plan', exact: true });
  const card = scene.getByText('Read the patient’s plan', { exact: true });
  await expect(note).toBeHidden();
  await pick(.47, .73);
  await expect(note).toContainText('上午　喝水');
  await pick(.73, .54);
  await expect(scene.getByRole('radio', { name: 'Drink water' })).toBeChecked();
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('clinic-plan.png'), fullPage: true });
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Take the patient’s turn' })).toBeVisible();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'See a doctor' : 'Rest', mobile, mobile);
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(note).toContainText('下午　休息');
  await answer(page, harness.apiUrl, mobile ? 'Drink water' : 'Rest', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read the two parts of a day' : 'Listen for who is speaking' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await card.click();
    await expect(note).toBeVisible();
    await verifyLayout(page);
  } else await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: mobile ? 'Rest' : 'See a doctor' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await card.click();
  await answer(page, harness.apiUrl, mobile ? 'See a doctor' : 'Drink water', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:clinic:hear-wish', 'objective:clinic:read-plan']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'Patient’s plan' })).toContainText('下午　喝水');
    await page.getByRole('radio', { name: hearing ? 'Rest' : 'Drink water', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('gives care advice and visits a sick friend at Clinic and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'clinic-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Clinic, Give advice and comfort a friend, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Give advice and comfort a friend' }).click();
  const scene = page.locator('.village-care');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const note = scene.getByRole('group', { name: 'Care note', exact: true });
  const open = scene.getByText('Read care note', { exact: true });
  for (const [index, word] of ['生病', '没事', '多', '睡觉', '晚上', '喝', '去', '我'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:clinic-care:' + ['07', '09', '11', '13', '15', '17', '19', '21'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read a care note' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(note).toBeHidden();
  await open.click();
  await expect(note).toContainText('没事，不要工作，多喝水吧。');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('clinic-care-note.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Get more sleep' : 'See a doctor', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Drink more water' : 'See a doctor', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(note).toContainText('没事，晚上不要工作，多睡觉吧。');
  await answer(page, harness.apiUrl, mobile ? 'See a doctor' : 'Get more sleep', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read a care note' : 'Comfort a sick friend' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Drink more water' : 'See a doctor', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:clinic-care:hear-advice', 'objective:clinic-care:read-care-note']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Care note', exact: true })).toContainText('你生病了，去看病吧。晚上我去看你。');
    await page.getByRole('radio', { name: hearing ? 'Get more sleep' : 'See a doctor', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('matches family hobbies and finds a time and place at Garden', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const pin = page.getByRole('button', { name: /Garden, Choose a garden activity/ });
  await pin.click();
  await expect(page.getByText('Pass Visit the clinic to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'clinic-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await page.waitForURL('**/lesson-session/*');
  const scene = page.locator('.village-garden');
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const { next, pick, check } = sceneControls(page, scene, mobile);
  for (const word of ['看书', '看电视', '妈妈', '我', '上午', '学校']) {
    const button = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    if (word === '看书') await pick(.26, .52);
    else await button.click();
    const clip = button.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    await next();
  }
  await page.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  await expect(scene.getByRole('radio').first()).toBeEnabled();
  for (const [label, x, y] of [['Sing', .5, .48], ['Watch TV', .74, .54], ['Read a book', .26, .53]] as const) {
    await pick(x, y);
    await expect(scene.getByRole('radio', { name: label })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Find an activity on the program' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const program = scene.getByRole('group', { name: 'Activity program' });
  const card = scene.getByText('Read the activity program', { exact: true });
  await expect(program).toBeHidden();
  await pick(.47, .74);
  await expect(program).toContainText('上午　学校　唱歌');
  await pick(.5, .48);
  await expect(scene.getByRole('radio', { name: 'Sing' })).toBeChecked();
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('garden-program.png'), fullPage: true });
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Share your own favorite' })).toBeVisible();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Sing' : 'Watch TV', mobile, mobile);
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(program).toContainText('下午　家　看书');
  await answer(page, harness.apiUrl, mobile ? 'Sing' : 'Read a book', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Look for the place' : 'Listen for the family member' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await card.click();
    await expect(program).toBeVisible();
    await verifyLayout(page);
  } else await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: mobile ? 'Read a book' : 'Sing' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await card.click();
  await answer(page, harness.apiUrl, mobile ? 'Watch TV' : 'Read a book', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:garden:hear-preference', 'objective:garden:read-program']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'Activity program' })).toContainText('下午　学校　唱歌');
    await page.getByRole('radio', { name: hearing ? 'Watch TV' : 'Sing', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('makes weekend plans and reads invitations at Garden and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'garden-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Garden, Make weekend plans, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Make weekend plans' }).click();
  const scene = page.locator('.village-plans');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const invite = scene.getByRole('group', { name: 'Sunday plan', exact: true });
  const open = scene.getByText('Read Sunday plan', { exact: true });
  for (const [index, word] of ['电影', '歌', '玩', '听', '星期天', '也', '去', '很'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:garden-plans:' + ['07', '09', '11', '13', '15', '17', '19', '21'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read a Sunday plan' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(invite).toBeHidden();
  await open.click();
  await expect(invite).toContainText('星期天我们去看电影吧！电影很好看。');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('garden-plans-invite.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Watch a movie' : 'Listen to songs', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Go play' : 'Watch a movie', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(invite).toContainText('我们都去看电影吧！星期天电影很好看。');
  await answer(page, harness.apiUrl, mobile ? 'Go play' : 'Watch a movie', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read a Sunday plan' : 'Make a Sunday plan' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Go play' : 'Listen to songs', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:garden-plans:hear-plan', 'objective:garden-plans:read-invitation']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Sunday plan', exact: true })).toContainText('我们都听歌、唱歌吧！星期天歌很好听。');
    await page.getByRole('radio', { name: hearing ? 'Watch a movie' : 'Listen to songs', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('follows a student and reads the weekly timetable at Classroom', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const pin = page.getByRole('button', { name: /Class, Find your next class/ });
  await pin.click();
  await expect(page.getByText('Pass Choose a garden activity to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'garden-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const room = page.locator('.village-classroom');
  await expect(room).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const { next, pick, check } = sceneControls(page, room, mobile);
  const subjects = [['Chinese language', .25, .56], ['Computing', .49, .55], ['Handwriting', .79, .595]] as const;
  for (const [i, word] of ['汉语课', '写字课', '上午', '星期一', '你', '什么课'].entries()) {
    const sound = room.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(room.getByRole('button', { name: /^Hear / })).toHaveCount(i === 5 ? 1 : 2);
    if (i === 0) await pick(subjects[0][1], subjects[0][2]); else await sound.click();
    const clip = sound.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime), { timeout: 15_000 }).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    await next();
  }
  await room.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(room.getByRole('radio').first()).toBeDisabled();
  await room.getByRole('button', { name: 'Play sound' }).click();
  await expect(room.getByRole('radio').first()).toBeEnabled();
  for (const [name, x, y] of [subjects[2], subjects[0], subjects[1]]) {
    await pick(x, y);
    await expect(room.getByRole('radio', { name })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Find your desk on the timetable' })).toBeVisible();
  await page.reload();
  await expect(room).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const schedule = room.getByRole('group', { name: 'Class timetable' });
  const disclosure = room.getByText('Read the class timetable', { exact: true });
  await expect(schedule).toBeHidden();
  await pick(.51, .23);
  await expect(schedule).toContainText('星期一　下午　写字课');
  await pick(subjects[2][1], subjects[2][2]);
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('class-timetable.png'), fullPage: true });
  await check();
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Chinese language' : 'Computing', mobile, mobile);
  await disclosure.focus();
  await page.keyboard.press('Enter');
  await expect(schedule).toContainText('星期二　上午　电脑课');
  await answer(page, harness.apiUrl, mobile ? 'Handwriting' : 'Computing', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read the school week' : 'Listen for the part of the day' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(room).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await disclosure.click();
    await expect(schedule).toBeVisible();
    await verifyLayout(page);
  } else await room.getByRole('button', { name: 'Play sound' }).click();
  await room.getByRole('radio', { name: mobile ? 'Computing' : 'Chinese language' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await disclosure.click();
  await answer(page, harness.apiUrl, mobile ? 'Handwriting' : 'Computing', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:classroom:hear-class', 'objective:classroom:read-timetable']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'Class timetable' })).toContainText('星期二　下午　电脑课');
    await page.getByRole('radio', { name: hearing ? 'Handwriting' : 'Computing', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('describes school levels and Chinese study skills at Classroom and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'classroom-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Class, Describe school and study skills, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Describe school and study skills' }).click();
  const scene = page.locator('.village-studies');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const board = scene.getByRole('group', { name: 'Study board', exact: true });
  const open = scene.getByText('Read study board', { exact: true });
  for (const [index, word] of ['小学', '大学', '学习', '汉字', '说', '写', '是', '你'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:class-studies:' + ['07', '09', '11', '13', '15', '17', '19', '21'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read the study board' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(board).toBeHidden();
  await open.click();
  await expect(board).toContainText('小学　会说汉语');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('class-studies-board.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: hearing ? 'Middle school' : 'University', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'University' : 'Elementary school', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(board).toContainText('小学　会读汉字');
  await answer(page, harness.apiUrl, mobile ? 'University' : 'Elementary school', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read the study board' : 'Talk about where you study' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Middle school' : 'Elementary school', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:class-studies:hear-study-profile', 'objective:class-studies:read-study-board']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Study board', exact: true })).toContainText('小学　会写汉字');
    await page.getByRole('radio', { name: hearing ? 'University' : 'Elementary school', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('follows after-class plans and reads student cards at School Yard', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const pin = page.getByRole('button', { name: /Yard, Meet after class/ });
  await pin.click();
  await expect(page.getByText('Pass Find your next class to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'classroom-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const yard = page.locator('.village-yard');
  await expect(yard).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const { next, pick, check } = sceneControls(page, yard, mobile);
  for (const [i, word] of ['看书', '写字', '同学', '我', '你', '小学生', '大学生'].entries()) {
    const sound = yard.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(yard.getByRole('button', { name: /^Hear / })).toHaveCount(i === 6 ? 1 : 2);
    if (i === 0) await pick(.253, .653); else await sound.click();
    const clip = sound.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    await next();
  }
  await expect(page.getByRole('heading', { name: 'Ask what happens after class' })).toBeVisible();
  await yard.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(yard.getByRole('radio').first()).toBeDisabled();
  await yard.getByRole('button', { name: 'Play sound' }).click();
  await expect(yard.getByRole('radio').first()).toBeEnabled();
  for (const [name, x, y] of [['Write characters', .723, .667], ['Sing', .488, .619], ['Read a book', .253, .653]] as const) {
    await pick(x, y);
    await expect(yard.getByRole('radio', { name })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Explore the student cards' })).toBeVisible();
  await page.reload();
  await expect(yard).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const rack = yard.getByRole('group', { name: 'After-class student cards' });
  const openCard = rack.locator('details[open] p');
  for (const [x, y, line] of [[.299, .252, '大学生　写字'], [.519, .282, '小学生　看书'], [.740, .312, '中学生　唱歌']] as const) {
    await pick(x, y);
    await expect(openCard).toHaveText([line]);
  }
  await pick(.488, .619);
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('yard-student-cards.png'), fullPage: true });
  await check();
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Sing' : 'Read a book', mobile, mobile);
  const secondCard = rack.getByText('Student card 2', { exact: true });
  await secondCard.focus();
  await page.keyboard.press('Enter');
  await expect(openCard).toHaveText(['大学生　看书']);
  await answer(page, harness.apiUrl, mobile ? 'Sing' : 'Read a book', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Meet two students' : 'Listen for the people' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(yard).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await secondCard.click();
    await expect(openCard).toHaveText(['大学生　看书']);
    await verifyLayout(page);
  } else await yard.getByRole('button', { name: 'Play sound' }).click();
  await yard.getByRole('radio', { name: mobile ? 'Read a book' : 'Sing' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) {
    await rack.getByText('Student card 1', { exact: true }).click();
    await expect(openCard).toHaveText(['小学生　写字']);
  }
  await answer(page, harness.apiUrl, mobile ? 'Write characters' : 'Read a book', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:school-yard:hear-plan', 'objective:school-yard:read-student-card']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'After-class student cards' })).toContainText('中学生　写字');
    await page.getByRole('radio', { name: hearing ? 'Read a book' : 'Write characters', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('describes campus rooms and daily routines at School Yard and reviews both skills', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const mobile = info.project.name === 'mobile';
  const passed = await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'school-yard-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: /Yard, Describe campus rooms and routines, Ready/ }).click();
  await expect(page.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  await page.goto(harness.webUrl + '/lesson-session/' + passed.id);
  await expect(page.getByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  await page.getByRole('button', { name: 'Describe campus rooms and routines' }).click();
  const scene = page.locator('.village-campus');
  const { next, check } = sceneControls(page, scene, mobile);
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  const board = scene.getByRole('group', { name: 'Campus routine', exact: true });
  const open = scene.getByText('Read campus board', { exact: true });
  for (const [index, word] of ['学校', '桌子', '里', '早上', '上学', '下课', '读书', '问', '在'].entries()) {
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    await expect(sound).toBeVisible();
    await sound.click();
    const audio = sound.locator('..').locator('audio');
    await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await audio.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    expect(decodeURIComponent(await audio.getAttribute('src') ?? '')).toContain('dialogue:yard-campus:' + ['07', '09', '11', '13', '15', '17', '19', '21', '23'][index]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(page.getByRole('heading', { name: 'Read the campus routine board' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(board).toBeHidden();
  await open.click();
  await expect(board).toContainText('早上　读书');
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('yard-campus-board.png'), fullPage: true });
  async function practice(hearing: boolean) {
    if (hearing) await scene.getByRole('button', { name: 'Play sound' }).click();
    else await open.click();
    await scene.getByRole('radio', { name: 'Ask questions', exact: true }).check();
    await check();
  }
  await next();
  await practice(true);
  await next();
  await practice(false);
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Talk together' : 'Read books', mobile, mobile);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(board).toContainText('下课　读书');
  await answer(page, harness.apiUrl, mobile ? 'Talk together' : 'Read books', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read the campus routine board' : 'Describe your school rooms and day' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  await practice(!mobile);
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await open.click();
  await answer(page, harness.apiUrl, mobile ? 'Ask questions' : 'Read books', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:yard-campus:hear-campus-routine', 'objective:yard-campus:read-campus-board']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const sound = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await sound.count() > 0;
    if (hearing) await sound.click();
    else await expect(page.getByRole('group', { name: 'Campus routine', exact: true })).toContainText('中午　问问题');
    await page.getByRole('radio', { name: hearing ? 'Talk together' : 'Ask questions', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  expect(await db.session.findUnique({ where: { id: passed.id } })).toEqual(passed);
});

test('finds workplaces by ear and reads shifts at Workshop', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const map = page.locator('.village-map');
  await expect(map).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  await verifyMapStops(map);
  const pin = page.getByRole('button', { name: /Work, Find the right workplace/ });
  await pin.click();
  await expect(page.getByText('Pass Meet after class to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'school-yard-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-workshop');
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const { next, pick, check } = sceneControls(page, scene, mobile);
  for (const [i, word] of ['学校', '公司', '在', '你', '是', '妈妈', '上午'].entries()) {
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(2);
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    if (i === 0) await pick(.245, .60); else await sound.click();
    const clip = sound.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  for (const [name, x, y] of [['Company', .73, .59], ['School', .245, .60], ['Hospital', .485, .625]] as const) {
    await pick(x, y);
    await expect(scene.getByRole('radio', { name })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Consult the shift board' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const board = scene.getByRole('group', { name: 'Family work schedule' });
  const disclosure = scene.getByText('Read the shift board', { exact: true });
  await expect(board).toBeHidden();
  await pick(.51, .26);
  await expect(board).toBeVisible();
  await expect(board).toContainText('妈妈　上午　学校');
  await pick(.245, .60);
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('workshop-shift-board.png'), fullPage: true });
  await check();
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Company' : 'School', mobile, mobile);
  await disclosure.focus();
  await page.keyboard.press('Enter');
  await expect(board).toContainText('爸爸　下午　医院');
  await answer(page, harness.apiUrl, mobile ? 'School' : 'Hospital', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Read morning and afternoon shifts' : 'Listen for the family member' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await disclosure.click();
    await expect(board).toBeVisible();
    await verifyLayout(page);
  } else await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: mobile ? 'Hospital' : 'Company' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await disclosure.click();
  await answer(page, harness.apiUrl, mobile ? 'Company' : 'Hospital', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:workshop:hear-workplace', 'objective:workshop:read-shift']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  if (mobile) {
    await expect(map).toHaveAttribute('data-world', 'fallback');
    await verifyMapStops(map);
  }
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'Family work schedule' })).toContainText('爸爸　下午　学校');
    await page.getByRole('radio', { name: hearing ? 'Company' : 'School', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('serves the preferred dish and reads a set menu at Festival Kitchen', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const mobile = info.project.name === 'mobile';
  await page.goto(harness.webUrl);
  const map = page.locator('.village-map');
  await expect(map).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  await verifyMapStops(map);
  const pin = page.getByRole('button', { name: /Cook, Serve a festival meal/ });
  await pin.click();
  await expect(page.getByText('Pass Find the right workplace to unlock this stop.')).toBeVisible();
  await db.session.create({ data: { userId: browserUserId, goalReps: 40, lessonId: 'workshop-1-1',
    lessonVersion: 1, lessonPhase: 'passed', completedAt: new Date() } });
  await page.reload();
  await pin.click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  const scene = page.locator('.village-kitchen');
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const { next, pick, check } = sceneControls(page, scene, mobile);
  for (const [i, word] of ['包子', '面条儿', '水', '吃', '喜欢', '我', '妈妈', '什么'].entries()) {
    await expect(scene.getByRole('button', { name: /^Hear / })).toHaveCount(i === 7 ? 1 : 2);
    const sound = scene.getByRole('button', { name: 'Hear ' + word, exact: true });
    if (i === 0) await pick(.245, .59); else await sound.click();
    const clip = sound.locator('..').locator('audio');
    await expect.poll(() => clip.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
    expect(await clip.evaluate((a: HTMLAudioElement) => [a.playbackRate, a.preservesPitch])).toEqual([.65, true]);
    await next();
  }
  await scene.getByRole('button', { name: 'Play line 1' }).click();
  await next();
  await expect(scene.getByRole('radio').first()).toBeDisabled();
  await scene.getByRole('button', { name: 'Play sound' }).click();
  for (const [name, x, y] of [['Dumplings', .49, .62], ['Noodles', .73, .62], ['Steamed buns', .245, .59]] as const) {
    await pick(x, y);
    await expect(scene.getByRole('radio', { name })).toBeChecked();
  }
  await check();
  await next();
  await expect(page.getByRole('heading', { name: 'Read the festival menu' })).toBeVisible();
  await page.reload();
  await expect(scene).toHaveAttribute('data-world', 'live', { timeout: 20_000 });
  const menu = scene.getByRole('group', { name: 'Festival set menu' });
  const disclosure = scene.getByText('Open the festival menu', { exact: true });
  await expect(menu).toBeHidden();
  await pick(.52, .26);
  await expect(menu).toBeVisible();
  await expect(menu).toContainText('饺子　茶');
  await pick(.49, .62);
  await verifyLayout(page);
  await page.screenshot({ path: info.outputPath('festival-menu.png'), fullPage: true });
  await check();
  await next();
  await page.getByRole('button', { name: 'Start group quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Group quiz', exact: true })).toBeVisible();
  await answer(page, harness.apiUrl, mobile ? 'Noodles' : 'Steamed buns', mobile, mobile);
  await disclosure.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toContainText('包子　茶');
  await answer(page, harness.apiUrl, mobile ? 'Noodles' : 'Steamed buns', mobile, !mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: mobile ? 'Meet the other two drinks' : 'Listen for a change of meaning' })).toBeVisible();
  if (mobile) {
    await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
    await page.reload();
    await expect(scene).toHaveAttribute('data-world', 'fallback');
  }
  await next();
  if (mobile) {
    await disclosure.click();
    await expect(menu).toBeVisible();
    await verifyLayout(page);
  } else await scene.getByRole('button', { name: 'Play sound' }).click();
  await scene.getByRole('radio', { name: mobile ? 'Steamed buns' : 'Noodles' }).check();
  await check();
  await page.getByRole('button', { name: 'Start corrective quiz' }).click();
  await expect(page.getByRole('heading', { name: 'Corrective quiz', exact: true })).toBeVisible();
  if (mobile) await disclosure.click();
  await answer(page, harness.apiUrl, mobile ? 'Noodles' : 'Dumplings', mobile);
  await page.getByRole('button', { name: 'See quiz result' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  const reviews = await db.reviewState.findMany({ where: { userId: browserUserId } });
  expect(reviews.map((r) => r.atomId).sort()).toEqual(['objective:festival-kitchen:hear-preference', 'objective:festival-kitchen:read-menu']);
  harness.setNow(new Date(Math.max(...reviews.map((r) => r.dueAt!.getTime())) + 1000));
  await page.getByRole('link', { name: 'Back to Today' }).click();
  if (mobile) await verifyMapStops(map);
  await openDueReview(page);
  for (let i = 0; i < 2; i++) {
    await expect(page.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
    const play = page.getByRole('button', { name: 'Play sound', exact: true });
    const hearing = await play.count() > 0;
    if (hearing) await play.click();
    else await expect(page.getByRole('group', { name: 'Festival set menu' })).toContainText('饺子　牛奶');
    await page.getByRole('radio', { name: hearing ? 'Steamed buns' : 'Dumplings', exact: true }).check();
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('resumes the saved Notice Board opening and switches only on request', async ({ page, db, harness }, info) => {
  const row = await db.session.create({ data: { userId: browserUserId, goalReps: 40,
    lessonId: 'notice-board-1-1', lessonPhase: 'learn', lessonVersion: 1 } });
  await page.goto(harness.webUrl);
  await page.getByRole('button', { name: 'Resume lesson' }).click();
  await expect(page.getByRole('list', { name: 'Dialogue' })).toBeVisible();
  await page.getByRole('button', { name: 'Start updated lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Turn the calendar' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Hear 明天' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Dialogue' })).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp('/lesson-session/' + row.id + '$'));
  const after = await db.session.findUniqueOrThrow({ where: { id: row.id }, include: { reps: true } });
  expect(after).toMatchObject({ lessonVersion: 2, lessonStep: 0, reps: [] });
  expect(await db.reviewState.count({ where: { userId: browserUserId } })).toBe(0);
  await page.screenshot({ path: info.outputPath('notice-board-calendar.png'), fullPage: true });
});
