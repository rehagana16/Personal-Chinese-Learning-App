import { expect, test } from './fixtures.js';
import { browserUserId } from './server.js';

async function checkNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
}

test('Cover -> Continue Journey -> Region 1 -> free backward / locked forward -> enter lesson', async ({ page, db, harness }, info) => {
  test.setTimeout(120_000);
  // Seed first-numbers-1-1 as passed so we can test both backward revisiting AND forward locking.
  await db.session.create({
    data: {
      userId: browserUserId,
      goalReps: 40,
      lessonId: 'first-numbers-1-1',
      lessonVersion: 1,
      lessonPhase: 'passed',
      completedAt: new Date(),
    },
  });

  await page.goto(harness.webUrl);
  const stage = page.locator('.world-stage');
  await expect(stage).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Jade Village' })).toBeVisible();
  await checkNoHorizontalOverflow(page);
  await page.screenshot({ path: info.outputPath('cover-live.png') });

  // Open Overworld first and check region gating
  await page.getByRole('button', { name: 'Explore World Map' }).click();
  await expect(page).toHaveURL(/\/world$/);
  await expect(page.getByRole('button', { name: /Courtyard & School, Open/ })).toBeVisible();
  const lockedRegion = page.getByRole('button', { name: /Gate & Town Square, Locked/ });
  await lockedRegion.click();
  await expect(page.getByRole('heading', { name: 'Gate & Town Square' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enter Region' })).toHaveCount(0);
  await checkNoHorizontalOverflow(page);
  await page.screenshot({ path: info.outputPath('overworld-live.png') });

  // Dive into unlocked Region 1
  await page.getByRole('button', { name: /Courtyard & School, Open/ }).click();
  await page.getByRole('button', { name: 'Enter Region' }).click();
  await expect(page).toHaveURL(/\/region\/courtyard/);
  await expect(stage).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Recognition Bridge, Ready/ })).toBeVisible();
  await checkNoHorizontalOverflow(page);
  await page.screenshot({ path: info.outputPath('region-courtyard-live.png') });

  // Select unlocked forward frontier (Recognition Bridge) from Region overview
  await page.getByRole('button', { name: /Recognition Bridge, Ready/ }).click();
  await expect(page.getByRole('heading', { name: /Recognize/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enter lesson' })).toBeVisible();

  // Glide backward freely via the Region trail chip to already-passed Lantern Courtyard
  const trail = page.getByRole('navigation', { name: 'Region trail' });
  await trail.getByRole('button', { name: /Listen/ }).click();
  await expect(page.getByRole('button', { name: 'View result' })).toBeVisible();

  // Attempt to select locked Writing Pavilion ahead -> blocked with prerequisite message
  await trail.getByRole('button', { name: /Write/ }).click();
  await expect(page.getByText(/open the road ahead/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enter lesson' })).toHaveCount(0);

  // Zoom back out to Region overview and verify all beacons return
  await page.getByRole('button', { name: 'Region overview' }).click();
  await expect(page.getByRole('button', { name: /Recognition Bridge, Ready/ })).toBeVisible();

  // Open Journey Progress drawer over the 3D world and confirm legacy Notebook / Graph Practice are absent
  await expect(page.getByRole('button', { name: 'Notebook' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Progress' }).click();
  await expect(page.getByRole('dialog', { name: /Journey progress/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open Graph Practice' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Enter Recognition Bridge lesson from Region 1 and verify floating lesson HUD
  await page.getByRole('button', { name: /Recognition Bridge, Ready/ }).click();
  await page.getByRole('button', { name: 'Enter lesson' }).click();
  await expect(page).toHaveURL(/\/lesson-session\//);
  await expect(page.locator('.lesson-floating-tray')).toBeVisible();
  await checkNoHorizontalOverflow(page);
  await page.screenshot({ path: info.outputPath('lesson-floating-tray.png') });
});

test('degrades cleanly when WebGL2 is unavailable', async ({ page, harness }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined });
  });
  await page.goto(harness.webUrl);
  await expect(page.locator('.world-stage')).toHaveAttribute('data-world', 'fallback');
  await expect(page.getByRole('heading', { name: 'Jade Village' })).toBeVisible();
  await page.getByRole('button', { name: /Begin Journey|Continue Journey/ }).click();
  await expect(page).toHaveURL(/\/region\/courtyard/);
  await expect(page.getByRole('button', { name: 'Enter lesson' })).toBeVisible();
  await checkNoHorizontalOverflow(page);
});

test('renders Regions 2 through 6 Draco sub-maps cleanly when unlocked', async ({ page, db, harness }, info) => {
  test.setTimeout(150_000);
  const prerequisiteChain = [
    'first-numbers-1-1', 'first-numbers-1-2', 'first-numbers-1-3',
    'introductions-1-1', 'notice-board-1-1', 'supply-stall-1-1',
    'weather-pavilion-1-1', 'village-gate-1-1', 'welcome-pavilion-1-1',
    'tea-house-1-1', 'village-station-1-1', 'market-1-1', 'clinic-1-1',
    'garden-1-1', 'classroom-1-1', 'school-yard-1-1', 'workshop-1-1',
    'festival-kitchen-1-1', 'hsk1-mock-1-1',
  ];
  const now = new Date();
  for (const lessonId of prerequisiteChain) {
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

  const stage = page.locator('.world-stage');
  for (const check of [
    { id: 'gate', heading: 'Gate & Town Square', landmark: /Weather Pavilion/ },
    { id: 'market', heading: 'Market & Station Quarter', landmark: /Tea House/ },
    { id: 'academy', heading: 'Garden & Academy District', landmark: /Garden/ },
    { id: 'festival', heading: 'Crafts & Festival Hall', landmark: /Festival Kitchen/ },
    { id: 'harbor', heading: 'HSK 2 · Cloud Harbor', landmark: /Harbor Transit Hub/ },
  ]) {
    await page.goto(`${harness.webUrl}/region/${check.id}`);
    await expect(stage).toHaveAttribute('data-world', 'live', { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: check.heading })).toBeVisible();
    await expect(page.getByRole('button', { name: check.landmark }).first()).toBeVisible();
    await checkNoHorizontalOverflow(page);
    await page.screenshot({ path: info.outputPath(`region-${check.id}-live.png`) });
  }
});
