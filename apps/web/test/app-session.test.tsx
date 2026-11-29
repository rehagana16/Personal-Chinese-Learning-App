import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from '../src/app.js';

const session = { id: 's1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [{ id: 'r1', position: 0, atom: { id: 'component:ri', kind: 'component', track: 'hanzi', form: '日', label: 'sun' }, audioUrl: null, skill: 'recognize', drill: 'recognize-choice', isNew: true, choices: [{ id: 'sun', label: 'sun' }], slots: [], candidates: [], writing: null }] };
const result = { correct: true, rating: 'easy', provenance: 'verified', expected: 'sun', newlyUnlocked: [] };
const json = (body: unknown) => new Response(JSON.stringify(body));
const mount = () => { window.history.replaceState(null, '', '/session'); return render(<App />); };
const clickBrand = () => fireEvent.click(within(screen.getByRole('banner')).getByText('Practice Courtyard'));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.history.replaceState(null, '', '/'); });

it('keeps draft answer and effort when the real shell branding is clicked, with explicit end confirmation', async () => {
  const fetcher = vi.fn(async () => json(session));
  vi.stubGlobal('fetch', fetcher);
  mount();
  fireEvent.click(await screen.findByRole('radio', { name: 'sun' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Effort' }), { target: { value: 'easy' } });
  clickBrand();
  expect(window.location.pathname).toBe('/session');
  expect(screen.getByRole('radio', { name: 'sun' })).toBeChecked();
  expect(screen.getByRole('combobox', { name: 'Effort' })).toHaveValue('easy');
  expect(within(screen.getByRole('banner')).queryByRole('link')).toBeNull();
  expect(within(screen.getByRole('banner')).queryByRole('link', { name: 'Map' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'End session' }));
  expect(screen.getByText("Answered progress is saved. Unanswered new pairs still count toward today's allowance.")).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Keep practicing' }));
  expect(screen.getByRole('radio', { name: 'sun' })).toBeChecked();
  expect(screen.getByRole('combobox', { name: 'Effort' })).toHaveValue('easy');
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it.each(['response', 'lost response'] as const)('keeps the real shell mounted during delayed %s and receipt recovery', async (outcome) => {
  let resolvePost!: (response: Response) => void;
  let rejectPost!: (error: Error) => void;
  let resolveReceipt!: (response: Response) => void;
  const calls: string[] = [];
  const submissions: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    calls.push(`${options?.method ?? 'GET'} ${path}`);
    if (options?.method === 'POST') {
      submissions.push(JSON.parse(options.body as string));
      return new Promise<Response>((resolve, reject) => { resolvePost = resolve; rejectPost = reject; });
    }
    if (path.endsWith('/r1')) return new Promise<Response>((resolve) => { resolveReceipt = resolve; });
    return json(session);
  }));
  mount();
  fireEvent.click(await screen.findByRole('radio', { name: 'sun' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Effort' }), { target: { value: 'easy' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
  expect(await screen.findByText('Submitting answer...')).toBeVisible();
  clickBrand();
  expect(window.location.pathname).toBe('/session');
  if (outcome === 'lost response') {
    await act(async () => { rejectPost(new Error('lost response')); });
    await waitFor(() => expect(calls).toContain('GET /api/sessions/s1/reps/r1'));
    clickBrand();
    expect(window.location.pathname).toBe('/session');
    await act(async () => { resolveReceipt(json({ sessionId: 's1', repId: 'r1', status: 'answered', correct: true, rating: 'easy', provenance: 'verified', answeredAt: 'now', sessionCompletedAt: null })); });
    expect(await screen.findByText(/Answer saved/)).toBeVisible();
    expect(screen.queryByText('Expected: sun')).toBeNull();
    expect(calls.slice(1, 4)).toEqual(['POST /api/sessions/s1/reps/r1', 'GET /api/sessions/s1/reps/r1', 'GET /api/sessions/current']);
  } else {
    await act(async () => { resolvePost(json(result)); });
    expect(await screen.findByText('Expected: sun')).toBeVisible();
  }
  expect(await screen.findByText('Rating: easy')).toBeVisible();
  expect(submissions).toEqual([{ answer: { kind: 'choice', choiceId: 'sun' }, effort: 'easy' }]);
});

it('retains the exact payload after a lost POST and failed receipt until an explicit retry', async () => {
  const submissions: unknown[] = [];
  let receipts = 0;
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (options?.method === 'POST') {
      submissions.push(JSON.parse(options.body as string));
      if (submissions.length === 1) throw new Error('lost response');
      return json(result);
    }
    if (path.endsWith('/r1')) {
      if (++receipts === 1) throw new Error('offline');
      return json({ sessionId: 's1', repId: 'r1', status: 'pending', correct: null, rating: null, provenance: null, answeredAt: null, sessionCompletedAt: null });
    }
    return json(session);
  }));
  mount();
  fireEvent.click(await screen.findByRole('radio', { name: 'sun' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Effort' }), { target: { value: 'easy' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
  expect(await screen.findByText(/Outcome unresolved/)).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Back to Today' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Map' })).toBeNull();
  clickBrand();
  expect(window.location.pathname).toBe('/session');
  expect(screen.queryByRole('button', { name: 'Retry same answer' })).toBeNull();
  expect(submissions).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'End session' }));
  expect(screen.getByText("Answered progress is saved. Unanswered new pairs still count toward today's allowance.")).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Keep practicing' }));
  fireEvent.click(screen.getByRole('button', { name: 'Check answer outcome' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Retry same answer' }));
  expect(await screen.findByText('Rating: easy')).toBeVisible();
  expect(submissions).toEqual(Array(2).fill({ answer: { kind: 'choice', choiceId: 'sun' }, effort: 'easy' }));
});

it.each(['startup', 'closed', 'skipped'] as const)('retains safe recovery navigation for %s', async (outcome) => {
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (outcome === 'startup') throw new Error('API unavailable');
    if (options?.method === 'POST') throw new Error('lost response');
    if (path.endsWith('/r1')) return json({ sessionId: 's1', repId: 'r1', status: outcome === 'skipped' ? 'skipped' : 'pending', correct: null, rating: null, provenance: null, answeredAt: null, sessionCompletedAt: outcome === 'closed' ? 'now' : null });
    return json(session);
  }));
  mount();
  if (outcome !== 'startup') {
    fireEvent.click(await screen.findByRole('radio', { name: 'sun' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
  }
  expect(await screen.findByRole('link', { name: 'Back to Today' })).toHaveAttribute('href', '/');
});
