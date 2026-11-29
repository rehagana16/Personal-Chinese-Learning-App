import { test, expect, prepareRep } from './fixtures.js';
import { browserUserId } from './server.js';

for (const outcome of ['lost', 'pending', 'unresolved', 'closed', 'skipped'] as const) {
  test(`${outcome} response recovery uses authoritative receipt and never duplicates progress`, async ({ page, db, harness }) => {
    const atom = await db.atom.findFirstOrThrow({ where: { kind: outcome === 'skipped' ? 'initial' : 'stroke' }, orderBy: { id: 'asc' } });
    const skill = outcome === 'skipped' ? 'hear' : 'recognize';
    const rep = await prepareRep(db, harness.apiUrl, atom.id, skill, 'recognize-choice');
    await page.goto('/session');
    await page.getByRole('radio', { name: rep.choices.find((choice) => choice.id === atom.id)!.label, exact: true }).check();
    await page.getByRole('combobox', { name: 'Effort' }).selectOption('easy');
    await page.getByRole('banner').getByText('Practice Courtyard', { exact: true }).click();
    await expect(page).toHaveURL(/\/session$/);
    await expect(page.getByRole('radio', { name: rep.choices.find((choice) => choice.id === atom.id)!.label, exact: true })).toBeChecked();
    await expect(page.getByRole('combobox', { name: 'Effort' })).toHaveValue('easy');
    const submissions: unknown[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST' && /\/api\/sessions\/[^/]+\/reps\//.test(request.url())) submissions.push(request.postDataJSON());
    });
    let posts = 0;
    let releasePost!: () => void;
    const postGate = new Promise<void>((resolve) => { releasePost = resolve; });
    let releaseReceipt!: () => void;
    const receiptGate = new Promise<void>((resolve) => { releaseReceipt = resolve; });
    let receiptStarted = false;
    await page.route('**/api/sessions/*/reps/*', async (route) => {
      if (route.request().method() !== 'POST') {
        if (outcome === 'lost') { receiptStarted = true; await receiptGate; }
        if (outcome === 'unresolved') return route.abort();
        return route.continue();
      }
      posts++;
      if (outcome === 'lost') await postGate;
      if (outcome === 'lost') { const response = await route.fetch(); expect(response.status()).toBe(200); }
      if (outcome === 'closed') {
        const row = await db.rep.findUniqueOrThrow({ where: { id: rep.id } });
        expect((await fetch(`${harness.apiUrl}/sessions/${row.sessionId}/complete`, { method: 'POST' })).status).toBe(200);
      }
      if (outcome === 'skipped') {
        await db.atom.update({ where: { id: atom.id }, data: { audioBasename: null } });
        try { expect((await fetch(`${harness.apiUrl}/sessions/current`)).status).toBe(200); }
        finally { await db.atom.update({ where: { id: atom.id }, data: { audioBasename: atom.audioBasename } }); }
      }
      await route.abort();
    });
    await page.getByRole('button', { name: 'Submit answer' }).click();
    if (outcome === 'lost') {
      await expect(page.getByText('Submitting answer...')).toBeVisible();
      await page.getByRole('banner').getByText('Practice Courtyard', { exact: true }).click();
      await expect(page).toHaveURL(/\/session$/);
      releasePost();
      await expect.poll(() => receiptStarted).toBe(true);
      await page.getByRole('banner').getByText('Practice Courtyard', { exact: true }).click();
      await expect(page).toHaveURL(/\/session$/);
      releaseReceipt();
      await expect(page.getByText(/Answer saved/)).toBeVisible();
      expect(submissions).toEqual([{ answer: { kind: 'choice', choiceId: atom.id }, effort: 'easy' }]);
      expect(await db.rep.count({ where: { id: rep.id, status: 'answered' } })).toBe(1);
      expect(await db.reviewState.findUniqueOrThrow({ where: { userId_atomId_skill: { userId: browserUserId, atomId: atom.id, skill } } })).toMatchObject({ reps: 1 });
    } else if (outcome === 'pending' || outcome === 'unresolved') {
      if (outcome === 'unresolved') {
        await expect(page.getByText(/Outcome unresolved/)).toBeVisible();
        await expect(page.getByRole('link', { name: 'Back to Today' })).toHaveCount(0);
        await page.getByRole('banner').getByText('Practice Courtyard', { exact: true }).click();
        await expect(page).toHaveURL(/\/session$/);
        await page.unroute('**/api/sessions/*/reps/*');
        await page.getByRole('button', { name: 'Check answer outcome' }).click();
      }
      await expect(page.getByRole('button', { name: 'Retry same answer' })).toBeVisible();
      expect((await db.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('pending');
      expect(posts).toBe(1);
      await page.unroute('**/api/sessions/*/reps/*');
      await page.getByRole('button', { name: 'Retry same answer' }).click();
      await expect(page.getByRole('heading', { name: 'Correct', exact: true })).toBeVisible();
      expect(submissions).toEqual([
        { answer: { kind: 'choice', choiceId: atom.id }, effort: 'easy' },
        { answer: { kind: 'choice', choiceId: atom.id }, effort: 'easy' },
      ]);
      expect(await db.reviewState.findUniqueOrThrow({ where: { userId_atomId_skill: { userId: browserUserId, atomId: atom.id, skill } } })).toMatchObject({ reps: 1 });
    } else {
      await expect(page.getByRole('button', { name: 'Check answer outcome' })).toBeEnabled();
      await expect(page.getByText(outcome === 'skipped' ? /This rep was skipped/ : /closed|No open session remains/)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Retry same answer' })).toHaveCount(0);
      await expect(page.getByText(/Answer saved/)).toHaveCount(0);
      expect(await db.reviewState.count({ where: { userId: browserUserId, atomId: atom.id, skill } })).toBe(0);
    }
  });
}

for (const failure of ['startup', 'schema'] as const) {
  test(`Cover recovers from ${failure} API failure`, async ({ page }) => {
    await page.route('**/api/stats', (route) => failure === 'startup' ? route.abort() : route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await page.goto('/');
    await expect(page.getByRole('alert')).toBeVisible();
    await page.unroute('**/api/stats');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Begin Journey' })).toBeVisible();
  });
}

test('persisted writing stays pending on incompatible device', async ({ page, db, harness }) => {
  const atom = await db.atom.findFirstOrThrow({ where: { kind: 'stroke' } });
  const rep = await prepareRep(db, harness.apiUrl, atom.id, 'write', 'write-strokes');
  await page.addInitScript(() => { Object.defineProperty(window, 'PointerEvent', { value: undefined }); });
  await page.goto('/session');
  await expect(page.getByText(/Writing input is unavailable/)).toBeVisible();
  expect((await db.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('pending');
  await expect(page.getByRole('button', { name: 'End session', exact: true })).toBeVisible();
});

for (const failure of ['unavailable', 'rejected'] as const) {
  test(`media ${failure} provides visible retry`, async ({ page, db, harness }) => {
    const atom = await db.atom.findFirstOrThrow({ where: { kind: 'initial' } });
    await prepareRep(db, harness.apiUrl, atom.id, 'hear', 'recognize-choice');
    if (failure === 'unavailable') await page.route('**/media/**', (route) => route.fulfill({ status: 404 }));
    else await page.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('Playback denied', 'NotAllowedError')); });
    await page.goto('/session');
    await page.getByRole('button', { name: 'Play reference audio' }).click();
    await expect(page.getByText('Reference audio could not play. Try again.')).toBeVisible();
  });
}
