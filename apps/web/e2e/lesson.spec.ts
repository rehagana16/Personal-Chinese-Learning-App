import type { Page } from '@playwright/test';
import { lessonSessionViewSchema, type LessonSessionView } from '@app/contracts';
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
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const undersized = await page.locator('.lesson-floating-tray button:visible, .lesson-option:visible').evaluateAll((elements) =>
    elements.filter((element) => element.getBoundingClientRect().height < 44).map((element) => element.textContent));
  expect(undersized).toEqual([]);
}

async function playRequiredReferences(page: Page, step: NonNullable<LessonSessionView['step']>) {
  for (const ref of step.references) {
    if (!ref.audioUrl) continue;
    await page.getByRole('button', { name: `Play ${ref.label}`, exact: true }).click();
  }
}

async function completeFirstNumbersTeaching(page: Page, apiUrl: string, touch: boolean) {
  let view = await savedLesson(page, apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await playRequiredReferences(page, step);
    if (step.practice) {
      if (step.practice.writing) {
        if (step.practice.writing.mode === 'recall') {
          await expect(page.getByTestId('canonical-outlines')).toHaveCount(0);
        }
        await draw(page, step.practice.writing.medians, touch);
        await page.getByRole('button', { name: 'Show model', exact: true }).click();
        await expect(page.getByRole('img', { name: 'Model character' })).toBeVisible();
        await page.getByRole('button', { name: 'I got it right' }).click();
      } else {
        if (step.practice.audioUrl) {
          await page.getByRole('button', { name: 'Play sound', exact: true }).click();
          expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
        }
        const number = Number(step.id.split('-').at(-1));
        const labels = step.practice.presentation.endsWith('-character') ? ['一', '二', '三']
          : step.practice.choices[0]?.quantity ? ['one', 'two', 'three'] : ['1', '2', '3'];
        await page.getByRole('radio', { name: labels[number - 1], exact: true }).check();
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

async function answerFirstNumbersQuizQuestion(
  page: Page, apiUrl: string, touch: boolean, missOnce: { missed: boolean },
) {
  const view = await savedLesson(page, apiUrl);
  const question = view.question;
  expect(question).not.toBeNull();
  await expect(page.getByText(new RegExp(`Question ${view.answered + 1} of ${view.total}`))).toBeVisible();
  if (question!.audioUrl) {
    await page.getByRole('button', { name: 'Play sound', exact: true }).click();
    expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
  }
  if (question!.writing) {
    await expect(page.getByTestId('canonical-outlines')).toHaveCount(0);
    await expect(page.getByRole('img', { name: 'Model character' })).toHaveCount(0);
    await draw(page, question!.writing.medians, touch);
    await page.getByRole('button', { name: 'Show model', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Compare with the model' })).toBeFocused();
    await page.getByRole('button', { name: 'I got it right' }).click();
    await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  } else {
    const q = question!;
    const audio = q.audioUrl ?? '';
    const suffix = q.id.split('/').at(-1) ?? q.id;
    const number = audio.includes('yi1') || q.glyph === '一' || q.quantity === 1 || /\b1\b|one/i.test(suffix) ? 1
      : audio.includes('er4') || q.glyph === '二' || q.quantity === 2 || /\b2\b|two/i.test(suffix) ? 2 : 3;
    const labels = q.presentation.endsWith('-character') ? ['一', '二', '三']
      : q.choices[0]?.quantity ? ['one', 'two', 'three'] : ['1', '2', '3'];
    const shouldMiss = !missOnce.missed && view.phase === 'quiz' && view.answered === 0;
    const pickIndex = shouldMiss ? (number % 3) : (number - 1);
    if (shouldMiss) missOnce.missed = true;
    await page.getByRole('radio', { name: labels[pickIndex], exact: true }).check();
    await page.getByRole('button', { name: 'Check answer', exact: true }).click();
    await expect(page.getByText(shouldMiss ? 'Not quite' : 'Correct', { exact: true })).toBeVisible();
  }
  const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  expect((await refreshed).ok()).toBe(true);
}

async function clickAdvanceButton(page: Page, name: string) {
  const saved = page.waitForResponse((r) => r.url().endsWith('/advance') && r.request().method() === 'POST');
  await page.getByRole('button', { name, exact: true }).click();
  expect((await saved).ok()).toBe(true);
}

async function startNextSubchapter(page: Page) {
  const prevUrl = page.url();
  const started = page.waitForResponse((r) => r.url().endsWith('/start') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Start next subchapter' }).click();
  expect((await started).ok()).toBe(true);
  await expect(page).not.toHaveURL(prevUrl);
}

test('completes First Numbers chapter from Region 1 with 0.65x audio, corrective quiz, writing recall, and due review', async ({ page, db, harness }, info) => {
  test.setTimeout(180_000);
  const touch = info.project.name === 'mobile';
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Jade Village' })).toBeVisible();
  await page.getByRole('button', { name: 'Begin Journey' }).click();
  await expect(page).toHaveURL(/\/region\/courtyard/);
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  // Subchapter 1: Listening (with one deliberate miss -> corrective quiz -> pass)
  let view = await completeFirstNumbersTeaching(page, harness.apiUrl, touch);
  await verifyLayout(page);
  const missOnce = { missed: false };
  while (view.phase !== 'passed') {
    if (view.step) {
      view = await completeFirstNumbersTeaching(page, harness.apiUrl, touch);
    } else if (view.question) {
      await answerFirstNumbersQuizQuestion(page, harness.apiUrl, touch, missOnce);
      view = await savedLesson(page, harness.apiUrl);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
      view = await savedLesson(page, harness.apiUrl);
    }
  }
  expect(missOnce.missed).toBe(true);
  await expect(page.getByRole('heading', { name: 'Subchapter passed' })).toBeVisible();

  // Subchapter 2: Recognition Bridge
  await startNextSubchapter(page);
  view = await completeFirstNumbersTeaching(page, harness.apiUrl, touch);
  const noMiss = { missed: true };
  while (view.phase !== 'passed') {
    if (view.question) {
      await answerFirstNumbersQuizQuestion(page, harness.apiUrl, touch, noMiss);
      view = await savedLesson(page, harness.apiUrl);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
      view = await savedLesson(page, harness.apiUrl);
    }
  }
  await expect(page.getByRole('heading', { name: 'Subchapter passed' })).toBeVisible();

  // Subchapter 3: Writing Pavilion (handwriting recall + self-check)
  await startNextSubchapter(page);
  view = await completeFirstNumbersTeaching(page, harness.apiUrl, touch);
  while (view.phase !== 'passed') {
    if (view.question) {
      await answerFirstNumbersQuizQuestion(page, harness.apiUrl, touch, noMiss);
      view = await savedLesson(page, harness.apiUrl);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
      view = await savedLesson(page, harness.apiUrl);
    }
  }
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();

  // Age taught review pairs before the fixed harness clock (2026-10-01) so the due review beacon lights up.
  await db.reviewState.updateMany({
    where: { userId: browserUserId },
    data: { dueAt: new Date('2026-09-30T00:00:00Z') },
  });
  await page.goto('/');
  const dueBtn = page.getByRole('button', { name: /Due reviews \(/ });
  await expect(dueBtn).toBeVisible();
  await dueBtn.click();
  await expect(page).toHaveURL(/\/session$/);
  await expect(page.getByRole('heading', { name: 'Session', exact: true })).toBeVisible();
});

test('navigates multi-activity Village School plaza and completes contextual vocabulary, dialogue, and quiz', async ({ page, db, harness }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of ['first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3']) {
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

  await page.goto('/region/courtyard?stop=village-school');
  await expect(page.getByRole('heading', { name: 'Meet a classmate' })).toBeVisible();
  // Multi-activity plaza tabs: second activity locked until first passes.
  await page.getByRole('button', { name: /Ask a classmate.s age/ }).click();
  await expect(page.getByText(/Pass Meet a classmate to open the road ahead/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enter lesson' })).toHaveCount(0);

  await page.getByRole('button', { name: /Meet a classmate/ }).click();
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const correctLabel = step.practice.presentation === 'audio-choice' ? 'Wáng Ān' : '王安';
      await page.getByRole('radio', { name: correctLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    const saved = page.waitForResponse((response) => response.url().endsWith('/advance') && response.request().method() === 'POST');
    await page.getByRole('button', { name: nextLabel, exact: true }).click();
    expect((await saved).ok()).toBe(true);
    view = await savedLesson(page, harness.apiUrl);
  }

  // Independent quiz: verify vocabulary review disclosure is hidden and answer both questions.
  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Chén Shān' : '刘雨';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: 'Chapter passed' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Practice ages at Village School' })).toBeVisible();
});

test('completes Workshop jobs and daily work schedules on Region 5 with 3D stand and schedule board', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
  ]) {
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

  await page.goto('/region/festival?stop=workshop');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Find the right workplace/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Describe jobs and work schedules/ })).toBeVisible();
  await page.getByRole('button', { name: /Describe jobs and work schedules/ }).click();
  await page.screenshot({ path: info.outputPath('region-festival-workshop-stand.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Doctor' : 'Company staff';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Company staff' : 'Doctor';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to Crafts & Festival Hall' })).toBeVisible();
});

test('completes Festival Kitchen dining habits on Region 5 with 3D banquet stand and board', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1',
  ]) {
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

  await page.goto('/region/festival?stop=festival-kitchen');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Serve a festival meal/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Share festival dining habits/ })).toBeVisible();
  await page.getByRole('button', { name: /Share festival dining habits/ }).click();
  await page.screenshot({ path: info.outputPath('region-festival-kitchen-stand.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Dumplings' : 'Noodles';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Steamed buns' : 'Dumplings';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to Crafts & Festival Hall' })).toBeVisible();
});

test('completes Notice Board dates and exact minutes on Region 1 with 3D calendar stand and board', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'notice-board-1-2',
  ]) {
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

  await page.goto('/region/courtyard?stop=notice-board');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Read dates, minutes and big numbers/ })).toBeVisible();
  await page.getByRole('button', { name: /Read dates, minutes and big numbers/ }).click();
  await page.screenshot({ path: info.outputPath('region-courtyard-calendar-stand.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Halfway (一半)' : 'Late (晚)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Late (晚)' : 'Early (早)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to Courtyard & School' })).toBeVisible();
});

test('completes unseen HSK 1 Integrated Mock Exam at Region 5 Mastery Hall', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1',
  ]) {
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

  await page.goto('/region/festival?stop=hsk1-mock');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'HSK 1 Integrated Mock Exam' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-festival-hsk1-mock.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice'
        ? 'Study Chinese at university (大学学习汉语)'
        : 'Eat dumplings with family (家人吃饺子)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice'
        ? 'Buy cheap fruit at shop (商店买便宜水果)'
        : 'Study Chinese at university (大学学习汉语)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to Crafts & Festival Hall' })).toBeVisible();
});

test('completes HSK 2 Harbor Transit Hub on Region 6 Cloud Harbor with 3D transit stand', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1',
  ]) {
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

  await page.goto('/region/harbor?stop=hsk2-transit');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Ride metro, bus and follow directions' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-harbor-transit-hub.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Subway (地铁)' : 'City bus (公交车)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'City bus (公交车)' : 'Taxi (打车)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 2 · Cloud Harbor' })).toBeVisible();
});

test('completes HSK 2 Harbor Teahouse & Cafe on Region 6 Cloud Harbor with 3D cafe counter', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
  ]) {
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

  await page.goto('/region/harbor?stop=hsk2-cafe');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Order coffee, tea and compare dishes' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-harbor-cafe.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Green tea (绿茶)' : 'Milk tea (奶茶)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Milk tea (奶茶)' : 'Coffee (咖啡)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 2 · Cloud Harbor' })).toBeVisible();
});

test('completes HSK 2 Harbor Sports Park on Region 6 Cloud Harbor with 3D sports pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1', 'hsk2-cafe-2-1',
  ]) {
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

  await page.goto('/region/harbor?stop=hsk2-sports');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Plan running, swimming, ball games and weather' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-harbor-sports.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Basketball (篮球)' : 'Soccer (足球)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Soccer (足球)' : 'Running (跑步)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 2 · Cloud Harbor' })).toBeVisible();
});

test('completes HSK 2 Harbor Pharmacy & Home on Region 6 Cloud Harbor with 3D pharmacy pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1',
  ]) {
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

  await page.goto('/region/harbor?stop=hsk2-home');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Care for health, medicine and comfort' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-harbor-home.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Washroom (洗手间)' : 'Bed rest (床)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Bed rest (床)' : 'Washroom (洗手间)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 2 · Cloud Harbor' })).toBeVisible();
});

test('completes HSK 2 Harbor High School & Hall on Region 6 Cloud Harbor with 3D school pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
  ]) {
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

  await page.goto('/region/harbor?stop=hsk2-school');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Join high school, classes and directional moves' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-harbor-school.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Vocabulary (词)' : 'Exam (考试)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Exam (考试)' : 'Notebook (本子)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 2 · Cloud Harbor' })).toBeVisible();
});

test('completes unseen HSK 2 Integrated Mock Exam at HSK 2 Mastery Hall with 3D ceremonial pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1', 'hsk2-school-2-1',
  ]) {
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

  await page.goto('/region/harbor?stop=hsk2-mock');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'HSK 2 Integrated Mock Exam' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-harbor-hsk2-mock.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice'
        ? 'Play basketball and dance (打篮球跳舞)'
        : 'Visit restaurant, coffee and mall watch (饭馆咖啡商场手表)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice'
        ? 'Prepare high school exam online (高中考试上网)'
        : 'Take subway to airport abroad (地铁机场出国旅游)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 2 · Cloud Harbor' })).toBeVisible();
});

test('completes HSK 3 Citadel Errands Office on Region 7 Jade Citadel with 3D errands pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1',
  ]) {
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

  await page.goto('/region/citadel?stop=hsk3-errands');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Handle office errands, moving and lost items' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-citadel-errands.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Clean office (打扫)' : 'Check lost item (查丢)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Check lost item (查丢)' : 'Clean office (打扫)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Jade Citadel' })).toBeVisible();
});

test('completes HSK 3 Citadel Office & Career Tower on Region 7 Jade Citadel with 3D office pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
  ]) {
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

  await page.goto('/region/citadel?stop=hsk3-office');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Run meetings, check plans and make decisions' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-citadel-office.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Check roster (名单)' : 'Send decision (决定)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Send decision (决定)' : 'Check roster (名单)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Jade Citadel' })).toBeVisible();
});

test('completes HSK 3 Citadel Dining & Market Hall on Region 7 Jade Citadel with 3D dining pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1', 'hsk3-office-3-1',
  ]) {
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

  await page.goto('/region/citadel?stop=hsk3-market');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Order menus, tableware and fresh dishes' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-citadel-dining.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Fresh drinks (饮料矿泉水)' : 'Sweet cake (蛋糕)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Sweet cake (蛋糕)' : 'Fresh drinks (饮料矿泉水)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Jade Citadel' })).toBeVisible();
});

test('completes HSK 3 Citadel High-Speed Rail Station on Region 7 Jade Citadel with 3D rail pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
    'hsk3-office-3-1', 'hsk3-market-3-1',
  ]) {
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

  await page.goto('/region/citadel?stop=hsk3-rail');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Board high-speed rail, check tickets and luggage' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-citadel-rail.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Car & driver (汽车司机)' : 'Bicycle & boat (自行车船)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Bicycle & boat (自行车船)' : 'Car & driver (汽车司机)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Jade Citadel' })).toBeVisible();
});

test('completes HSK 3 Citadel Wellness & Home Clinic on Region 7 Jade Citadel with 3D clinic pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
    'hsk3-office-3-1', 'hsk3-market-3-1', 'hsk3-rail-3-1',
  ]) {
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

  await page.goto('/region/citadel?stop=hsk3-clinic');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Care for fevers, checkups and daily health' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-citadel-clinic.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Wash & brush (洗澡刷牙)' : 'Daily workout (锻炼)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Daily workout (锻炼)' : 'Wash & brush (洗澡刷牙)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Jade Citadel' })).toBeVisible();
});

test('completes HSK 3 Peaks Nature & Seasons Reserve on Region 8 Emerald Peaks with 3D alpine pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
    'hsk3-office-3-1', 'hsk3-market-3-1', 'hsk3-rail-3-1', 'hsk3-clinic-3-1',
  ]) {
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

  await page.goto('/region/peaks?stop=hsk3-nature');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Explore four seasons, sky and highland landscapes' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-peaks-nature.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Cool autumn hills (秋天凉快爬山)' : 'River & sea (河海)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'River & sea (河海)' : 'Cool autumn hills (秋天凉快爬山)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Emerald Peaks' })).toBeVisible();
});

test('completes HSK 3 Peaks Academy & Library on Region 8 Emerald Peaks with 3D academy pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
    'hsk3-office-3-1', 'hsk3-market-3-1', 'hsk3-rail-3-1', 'hsk3-clinic-3-1',
    'hsk3-nature-3-1', 'hsk3-arena-3-1',
  ]) {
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

  await page.goto('/region/peaks?stop=hsk3-academy');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Study on campus, take notes and use the library' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-peaks-academy.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Notebook & pencil (笔记本铅笔)' : 'Textbook & homework (课本作业)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Textbook & homework (课本作业)' : 'Notebook & pencil (笔记本铅笔)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Emerald Peaks' })).toBeVisible();
});

test('completes HSK 3 Peaks Feelings & Fellowship Hall on Region 8 Emerald Peaks with 3D feelings pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
    'hsk3-office-3-1', 'hsk3-market-3-1', 'hsk3-rail-3-1', 'hsk3-clinic-3-1',
    'hsk3-nature-3-1', 'hsk3-arena-3-1', 'hsk3-academy-3-1',
  ]) {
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

  await page.goto('/region/peaks?stop=hsk3-feelings');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Express feelings, worries and enthusiasm' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-peaks-feelings.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Worried & anxious (担心着急)' : 'Angry & sad (生气难过)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Angry & sad (生气难过)' : 'Worried & anxious (担心着急)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Emerald Peaks' })).toBeVisible();
});

test('completes HSK 3 Peaks Logic & Time Pavilion on Region 8 Emerald Peaks with 3D time pavilion', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
    'hsk3-office-3-1', 'hsk3-market-3-1', 'hsk3-rail-3-1', 'hsk3-clinic-3-1',
    'hsk3-nature-3-1', 'hsk3-arena-3-1', 'hsk3-academy-3-1', 'hsk3-feelings-3-1',
  ]) {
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

  await page.goto('/region/peaks?stop=hsk3-logic');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Track years, holidays, moments and duration' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-peaks-logic.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice' ? 'Just a quarter ago (刚才一刻)' : 'Always a long time (一直好久)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice' ? 'Always a long time (一直好久)' : 'Just a quarter ago (刚才一刻)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Emerald Peaks' })).toBeVisible();
});

test('completes HSK 3 Mastery Hall unseen integrated mock on Region 8 Emerald Peaks', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = new Date();
  for (const lessonId of [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1', 'hsk2-transit-2-1',
    'hsk2-cafe-2-1', 'hsk2-sports-2-1', 'hsk2-home-2-1',
    'hsk2-school-2-1', 'hsk2-mock-2-1', 'hsk3-errands-3-1',
    'hsk3-office-3-1', 'hsk3-market-3-1', 'hsk3-rail-3-1', 'hsk3-clinic-3-1',
    'hsk3-nature-3-1', 'hsk3-arena-3-1', 'hsk3-academy-3-1', 'hsk3-feelings-3-1',
    'hsk3-logic-3-1',
  ]) {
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

  await page.goto('/region/peaks?stop=hsk3-mock');
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'HSK 3 Integrated Mock Exam' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('region-peaks-hsk3-mock.png') });
  await page.getByRole('button', { name: 'Enter lesson' }).click();

  let view = await savedLesson(page, harness.apiUrl);
  while (view.step) {
    const { step } = view;
    await expect(page.getByRole('heading', { name: step.title, exact: true })).toBeVisible();
    await verifyLayout(page);
    if (step.practice) {
      if (step.practice.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const label = step.practice.presentation === 'audio-choice'
        ? 'Stadium match & warm music festival (比赛音乐热情节日)'
        : 'Spring panda reserve & healthy menu (春天大熊猫健康菜单)';
      await page.getByRole('radio', { name: label, exact: true }).check();
      await page.getByRole('button', { name: 'Check practice', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
    }
    const nextLabel = view.stepIndex + 1 < view.learningTotal ? 'Continue' : 'Start group quiz';
    await clickAdvanceButton(page, nextLabel);
    view = await savedLesson(page, harness.apiUrl);
  }

  await expect(page.getByText('Review words')).toHaveCount(0);
  while (view.phase !== 'passed') {
    if (view.question) {
      if (view.question.audioUrl) {
        await page.getByRole('button', { name: 'Play sound', exact: true }).click();
        expect(await page.locator('.lesson-choice audio').evaluate((audio: HTMLAudioElement) => audio.playbackRate)).toBe(0.65);
      }
      const quizLabel = view.question.presentation === 'audio-choice'
        ? 'Library dictionary & joyful triumph (图书馆词典开心终于)'
        : 'Office meeting & high-speed rail map (办公室会议高铁地图)';
      await page.getByRole('radio', { name: quizLabel, exact: true }).check();
      await page.getByRole('button', { name: 'Check answer', exact: true }).click();
      await expect(page.getByText('Correct', { exact: true })).toBeVisible();
      const refreshed = page.waitForResponse((r) => /\/api\/lesson-sessions\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      expect((await refreshed).ok()).toBe(true);
    } else {
      await clickAdvanceButton(page, 'See quiz result');
    }
    view = await savedLesson(page, harness.apiUrl);
  }
  await expect(page.getByRole('heading', { name: /passed/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to HSK 3 · Emerald Peaks' })).toBeVisible();
});
