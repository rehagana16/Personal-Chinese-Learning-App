import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { SessionPage } from '../src/pages/session.js';
const session = { id: 's1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [{ id: 'r1', position: 0, atom: { id: 'component:ri', kind: 'component', track: 'hanzi', form: '日', label: 'sun' }, audioUrl: null, skill: 'recognize', drill: 'recognize-choice', isNew: true, choices: [{ id: 'sun', label: 'sun' }], slots: [], candidates: [], writing: null }] };
const result = { correct: true, rating: 'hard', provenance: 'verified', expected: 'sun', newlyUnlocked: [] };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const mount = () => render(<MemoryRouter initialEntries={['/session']}><Routes><Route path="/session" element={<SessionPage />} /><Route path="/" element={<p>Today route</p>} /></Routes></MemoryRouter>);
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it('blocks an authored hearing answer until playback succeeds, including after a failed replay', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    .mockRejectedValueOnce(new Error('unavailable'))
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new Error('replay unavailable'));
  const audioUrl = '/media/syllable%3Ayi1';
  const rep = { ...session.reps[0], audioUrl, skill: 'hear',
    atom: { id: 'syllable:yi1', kind: 'syllable', track: 'pinyin', form: 'yī', label: 'yi1', pinyin: 'yi1' },
    lessonQuestion: { id: 'review-one', repId: 'r1', audioUrl, presentation: 'audio-quantity',
      prompt: 'Which number did you hear?', choices: [{ id: 'n1', label: '1' }], writing: null } };
  const fetchMock = vi.fn(async () => json({ ...session, reps: [rep] }));
  vi.stubGlobal('fetch', fetchMock);
  const { container } = mount();
  const choice = await screen.findByRole('radio', { name: '1' });
  const playSound = screen.getByRole('button', { name: 'Play sound' });
  expect(choice).toBeDisabled();
  fireEvent.click(playSound);
  expect(await screen.findByText('Sound could not play.')).toBeVisible();
  expect(choice).toBeDisabled();
  fireEvent.click(playSound);
  await waitFor(() => expect(choice).toBeEnabled());
  expect(container.querySelector('audio')?.playbackRate).toBe(0.65);
  fireEvent.click(choice);
  const submit = screen.getByRole('button', { name: 'Submit answer' });
  expect(submit).toBeEnabled();
  fireEvent.click(playSound);
  expect(await screen.findByText('Sound could not play.')).toBeVisible();
  expect(submit).toBeDisabled();
  expect(play).toHaveBeenCalledTimes(3);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('shows an honest session summary after guided completion', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (path.endsWith('/complete') && options?.method === 'POST') return json({ status: 'completed', summary: {
      introduced: [{ id: 'character:one', form: '一', label: '一', meaning: 'one' }],
      practiceAgain: [{ id: 'stroke:h', form: '㇐', label: 'horizontal', meaning: 'horizontal', skill: 'recognize' }],
    } });
    return json(session);
  }));
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'End session' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm end session' }));
  expect(await screen.findByRole('heading', { name: 'Session complete' })).toBeVisible();
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['一 - one', '㇐ - horizontal (recognize)']);
  expect(screen.getByText('一')).toHaveAttribute('lang', 'zh');
  expect(screen.getByText(/horizontal.*recognize/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Back to Today' })).toBeVisible();
});
it('teaches a new stroke with meaningful context before guided practice and quiz', async () => {
  let phase = 'learn';
  const rep = { ...session.reps[0], atom: { id: 'stroke:h', kind: 'stroke', track: 'hanzi', form: '一', label: 'horizontal', meaning: 'horizontal' }, choices: [{ id: 'stroke:h', label: 'horizontal' }], writing: { mode: 'trace', paths: ['M 0 0 L 10 0'], medians: [[[0, 0], [10, 0]]], viewBox: [0, 0, 20, 20], representative: true },
    strokeContext: { character: { id: 'character:one', kind: 'character', form: '一', label: '一', meaning: 'one', pinyin: 'yi1' }, path: [{ id: 'stroke:h', kind: 'stroke', form: '一', label: 'horizontal', meaning: 'horizontal', pinyin: null }, { id: 'character:one', kind: 'character', form: '一', label: '一', meaning: 'one', pinyin: 'yi1' }] } };
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (path.endsWith('/guided')) { phase = ({ learn: 'example', example: 'practice', practice: 'quiz' } as Record<string, string>)[phase]!; return json({ phase }); }
    if (path.endsWith('/practice')) return json({ correct: true, expected: 'stroke:h' });
    return json({ ...session, reps: [{ ...rep, guidedPhase: phase }] });
  }));
  mount();
  expect(await screen.findByText(/means one/)).toBeVisible();
  expect(screen.getByRole('img', { name: 'Stroke direction: from dot to arrow' })).toBeVisible();
  expect(screen.queryByText('Submit answer')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'See example' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Try with help' }));
  fireEvent.click(await screen.findByRole('radio', { name: 'horizontal' }));
  fireEvent.click(screen.getByRole('button', { name: 'Check practice' }));
  expect(await screen.findByText('Correct. This practice is not scored.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Start quiz' }));
  expect(await screen.findByRole('button', { name: 'Submit answer' })).toBeVisible();
});
it('names a new character once, marks Chinese text, and keeps focus on the lesson heading', async () => {
  let phase = 'learn';
  const rep = { ...session.reps[0], atom: { id: 'character:one', kind: 'character', track: 'hanzi', form: '一', label: '一', meaning: 'one' }, choices: [{ id: 'character:one', label: 'one' }] };
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    if (path.endsWith('/guided')) { phase = ({ learn: 'example', example: 'practice', practice: 'quiz' } as Record<string, string>)[phase]!; return json({ phase }); }
    return json({ ...session, reps: [{ ...rep, guidedPhase: phase }] });
  }));
  mount();
  await screen.findByRole('heading', { name: 'Learn' });
  expect(screen.getAllByText('一')).toHaveLength(1);
  expect(screen.getByText('一')).toHaveAttribute('lang', 'zh');
  fireEvent.click(screen.getByRole('button', { name: 'See example' }));
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Example' })).toHaveFocus());
});
it('moves focus to the summary heading after guided completion', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (path.endsWith('/complete') && options?.method === 'POST') return json({ status: 'completed', summary: { introduced: [], practiceAgain: [] } });
    return json(session);
  }));
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'End session' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm end session' }));
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Session complete' })).toHaveFocus());
});
it.each(['Default', 'Hard', 'Easy'])('submits %s effort once and never edits saved effort', async (effort) => {
  const posts: unknown[] = [];
  let resolve!: (response: Response) => void;
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (options?.method === 'POST') { posts.push(JSON.parse(options.body as string)); return new Promise<Response>((done) => { resolve = done; }); }
    return json(session);
  }));
  mount();
  fireEvent.click(await screen.findByLabelText('sun'));
  fireEvent.change(screen.getByLabelText('Effort'), { target: { value: effort.toLowerCase() } });
  const button = screen.getByRole('button', { name: 'Submit answer' });
  fireEvent.click(button); fireEvent.click(button);
  expect(posts).toEqual([{ answer: { kind: 'choice', choiceId: 'sun' }, ...(effort === 'Default' ? {} : { effort: effort.toLowerCase() }) }]);
  resolve(json(result));
  expect(await screen.findByText('Rating: hard')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Submit answer' })).toBeNull();
  expect(screen.queryByLabelText('Effort')).toBeNull();
});
it('reads answered receipt before refreshing and displays no invented expected answer', async () => {
  const calls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    calls.push(`${options?.method ?? 'GET'} ${path}`);
    if (options?.method === 'POST') throw new Error('lost');
    if (path.endsWith('/r1')) return json({ sessionId: 's1', repId: 'r1', status: 'answered', correct: true, rating: 'easy', provenance: 'verified', answeredAt: 'now', sessionCompletedAt: null });
    return json(session);
  }));
  mount(); fireEvent.click(await screen.findByLabelText('sun')); fireEvent.click(screen.getByText('Submit answer'));
  expect(await screen.findByText('Rating: easy')).toBeVisible();
  expect(screen.getByText(/detailed expected-answer and unlock feedback is unavailable/i)).toBeVisible();
  expect(calls.slice(1, 4)).toEqual(['POST /api/sessions/s1/reps/r1', 'GET /api/sessions/s1/reps/r1', 'GET /api/sessions/current']);
  expect(screen.queryByText('Expected: sun')).toBeNull();
});
it('requires explicit completion and protects duplicate clicks', async () => {
  let completeCalls = 0;
  let resolve!: (response: Response) => void;
  vi.stubGlobal('fetch', vi.fn(async (_path: string, options?: RequestInit) => {
    if (options?.method === 'POST') { completeCalls++; return new Promise<Response>((done) => { resolve = done; }); }
    return json({ ...session, reps: [], counts: { total: 1, answered: 1, skipped: 0, pending: 0, unavailable: 0 } });
  }));
  mount(); fireEvent.click(await screen.findByText('Finish session'));
  expect(screen.getByText("Answered progress is saved. Unanswered new pairs still count toward today's allowance.")).toBeVisible();
  const confirm = screen.getByText('Confirm end session'); fireEvent.click(confirm); fireEvent.click(confirm);
  expect(completeCalls).toBe(1); expect(screen.queryByText('Today route')).toBeNull();
  resolve(json({ status: 'completed' })); expect(await screen.findByText('Today route')).toBeVisible();
});
it('keeps incompatible writing pending without any fabricated answer', async () => {
  const fetcher = vi.fn(async () => json({ ...session, reps: [{ ...session.reps[0], skill: 'write', drill: 'write-strokes' }] }));
  vi.stubGlobal('fetch', fetcher); vi.stubGlobal('SVGGraphicsElement', undefined);
  mount(); expect(await screen.findByText(/compatible device/)).toBeVisible();
  expect(screen.queryByText('Submit answer')).toBeNull(); expect(screen.getByText('End session')).toBeVisible();
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
});
it('retains effort chosen before input, and canceling end preserves the answer', async () => {
  const posts: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn(async (_path: string, options?: RequestInit) => {
    if (options?.method === 'POST') { posts.push(JSON.parse(options.body as string)); return json(result); }
    return json(session);
  }));
  mount(); await screen.findByLabelText('Effort');
  fireEvent.change(screen.getByLabelText('Effort'), { target: { value: 'easy' } });
  fireEvent.click(screen.getByLabelText('sun'));
  fireEvent.click(screen.getByText('End session')); fireEvent.click(screen.getByText('Keep practicing'));
  expect(screen.getByLabelText('sun')).toBeChecked(); expect(screen.getByLabelText('Effort')).toHaveValue('easy');
  fireEvent.click(screen.getByText('Submit answer'));
  await screen.findByText('Rating: hard');
  expect(posts).toEqual([{ answer: { kind: 'choice', choiceId: 'sun' }, effort: 'easy' }]);
});
it.each(['pending', 'closed', 'skipped', 'missing', 'failed', 'foreign', 'disappeared'])('reconciles %s without an automatic retry or saved claim', async (outcome) => {
  let posts = 0;
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (options?.method === 'POST') { posts++; throw new Error('lost'); }
    if (path.endsWith('/r1')) {
      if (outcome === 'missing') return json({ error: 'rep_not_found' }, 404);
      if (outcome === 'failed') throw new Error('offline');
      return json({ sessionId: 's1', repId: outcome === 'foreign' ? 'foreign' : 'r1', status: outcome === 'skipped' ? 'skipped' : 'pending', correct: null, rating: null, provenance: null, answeredAt: null, sessionCompletedAt: outcome === 'closed' ? 'now' : null });
    }
    if (outcome === 'disappeared' && posts) return json({ ...session, reps: [], counts: { total: 1, answered: 1, skipped: 0, pending: 0, unavailable: 0 } });
    return json(session);
  }));
  mount(); fireEvent.click(await screen.findByLabelText('sun')); fireEvent.click(screen.getByText('Submit answer'));
  if (outcome === 'pending') {
    const retry = await screen.findByText('Retry same answer');
    await waitFor(() => expect(retry).toBeEnabled());
    expect(posts).toBe(1); fireEvent.click(retry);
    await waitFor(() => expect(posts).toBe(2));
  } else {
    await screen.findByRole('alert');
    expect(screen.queryByText('Retry same answer')).toBeNull();
    expect(screen.queryByText(/Answer saved/)).toBeNull();
    expect(posts).toBe(1);
    if (outcome !== 'skipped') expect(screen.queryByText('Continue available reps')).toBeNull();
  }
});
it('explains hidden pending prerequisites and uses persisted counts', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json({ ...session, reps: [], counts: { total: 8, answered: 3, skipped: 2, pending: 3, unavailable: 3 } })));
  mount(); expect(await screen.findByText(/prerequisites are not currently met/)).toBeVisible();
  expect(screen.getByText('3 answered · 2 skipped · 3 pending')).toBeVisible();
  expect(screen.queryByText('No pending reps remain.')).toBeNull();
});
it('retains saved feedback after completion fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (path.endsWith('/complete')) throw new Error('lost');
    if (options?.method === 'POST') return json(result);
    return json(session);
  }));
  mount(); fireEvent.click(await screen.findByLabelText('sun')); fireEvent.click(screen.getByText('Submit answer'));
  await screen.findByText('Rating: hard');
  await waitFor(() => expect(screen.getByText('End session')).toBeEnabled());
  fireEvent.click(screen.getByText('End session')); fireEvent.click(screen.getByText('Confirm end session'));
  expect(await screen.findByText(/Could not confirm session completion/)).toBeVisible();
  expect(screen.getByText('Rating: hard')).toBeVisible(); expect(screen.queryByText('Submit answer')).toBeNull();
});
it('ignores an obsolete POST response after unmount without starting receipt reads', async () => {
  let reject!: (reason: Error) => void;
  const fetcher = vi.fn(async (_path: string, options?: RequestInit) => options?.method === 'POST' ? new Promise<Response>((_resolve, fail) => { reject = fail; }) : json(session));
  vi.stubGlobal('fetch', fetcher);
  const mounted = mount(); fireEvent.click(await screen.findByLabelText('sun')); fireEvent.click(screen.getByText('Submit answer'));
  mounted.unmount(); reject(new Error('lost'));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it.each(['rep_locked', 'rep_skipped'])('refreshes changed availability after %s without a saved claim', async (code) => {
  const calls: string[] = [];
  let posted = false;
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    calls.push(path);
    if (options?.method === 'POST') { posted = true; return json({ error: code }, 409); }
    return json(posted ? { ...session, reps: [], counts: { total: 1, answered: 0, skipped: 1, pending: 0, unavailable: 0 } } : session);
  }));
  mount(); fireEvent.click(await screen.findByLabelText('sun')); fireEvent.click(screen.getByText('Submit answer'));
  expect(await screen.findByText(/Availability changed/)).toBeVisible();
  await waitFor(() => expect(screen.getByText('Continue available reps')).toBeEnabled());
  expect(calls).toEqual(['/api/sessions/current', '/api/sessions/s1/reps/r1', '/api/sessions/current']);
  expect(screen.queryByText(/Answer saved/)).toBeNull();
});
it.each([false, true])('keeps skipped explanation after the real queue shape removes it (closed=%s)', async (closed) => {
  let posted = false;
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (options?.method === 'POST') { posted = true; throw new Error('lost'); }
    if (path.endsWith('/r1')) return json({ sessionId: 's1', repId: 'r1', status: 'skipped', correct: null, rating: null, provenance: null, answeredAt: null, sessionCompletedAt: closed ? 'now' : null });
    if (!posted) return json(session);
    if (closed) return json({ error: 'no_open_session' }, 404);
    return json({ ...session, reps: [{ ...session.reps[0], id: 'r2', position: 1 }], counts: { total: 2, answered: 0, skipped: 1, pending: 1, unavailable: 0 } });
  }));
  mount(); fireEvent.click(await screen.findByLabelText('sun')); fireEvent.click(screen.getByText('Submit answer'));
  await waitFor(() => expect(screen.getByText('End session')).toBeEnabled());
  expect(screen.getByRole('alert')).toHaveTextContent('skipped');
  expect(screen.getByRole('alert')).not.toHaveTextContent('saved');
  expect(screen.queryByText('Retry same answer')).toBeNull();
  if (closed) {
    expect(screen.getByRole('alert')).toHaveTextContent('closed');
    expect(screen.queryByText('Continue available reps')).toBeNull();
  } else {
    expect(screen.getByText('0 answered · 1 skipped · 1 pending')).toBeVisible();
    fireEvent.click(screen.getByText('Continue available reps'));
    expect(await screen.findByText('Submit answer')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  }
});
