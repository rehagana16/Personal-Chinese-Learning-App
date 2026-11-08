import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { TodayPage } from '../src/pages/today.js';

const stats = { dayKey: '2026-10-01', repsToday: 4, goalReps: 20, goalMet: false, streakDays: 2, overdueCount: 3, newBudget: 5 };
const preview = { id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright', meaning: 'bright', pinyin: 'míng' };
const unlocks = { items: [{ atom: preview, unmet: [{ atom: { ...preview, id: 'component:ri', form: '日', label: 'sun' }, skills: ['recognize', 'write'] }] }] };
const json = (value: unknown, status = 200): Response => new Response(JSON.stringify(value), { status });
const renderToday = () => render(<MemoryRouter initialEntries={['/']}><Routes><Route path="/" element={<TodayPage />} /><Route path="/session" element={<p>Session route</p>} /></Routes></MemoryRouter>);

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('shows bounded server facts and resumes using only read-only summary', async () => {
  const requestedPaths: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    requestedPaths.push(path);
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json(unlocks);
    if (path === '/api/sessions/current/summary') return json({ id: 'session-1', pendingReps: 4 });
    throw new Error(path);
  }));
  renderToday();
  expect(screen.getByText('Loading today…')).toBeVisible();
  expect(await screen.findByText('2026-10-01')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Resume session' })).toBeVisible();
  expect(screen.getByText('4 of 20 reps')).toBeVisible();
  expect(screen.getByText('3 due reviews')).toBeVisible();
  expect(screen.getByText('5 new pairs available')).toBeVisible();
  expect(screen.getByRole('link', { name: /明/ })).toHaveAttribute('href', '/atom/character%3Aming');
  expect(requestedPaths).not.toContain('/api/atoms');
  expect(requestedPaths).toContain('/api/sessions/current/summary');
  expect(requestedPaths).not.toContain('/api/sessions/current');
  await userEvent.click(screen.getByRole('button', { name: 'Resume session' }));
  expect(screen.getByText('Session route')).toBeVisible();
});

it('treats only named 404 as no session, and retries other errors', async () => {
  let summaryCalls = 0;
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json({ items: [] });
    if (path === '/api/sessions/current/summary') {
      summaryCalls += 1;
      return summaryCalls === 1 ? json({ error: 'http_error' }, 404) : json({ error: 'no_open_session' }, 404);
    }
    throw new Error(path);
  }));
  renderToday();
  expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Start session' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('button', { name: 'Start session' })).toBeVisible();
  expect(summaryCalls).toBe(2);
});

it('handles zero-rep start honestly and blocks duplicate start posts', async () => {
  let resolveStart!: (value: Response) => void;
  const start = new Promise<Response>((resolve) => { resolveStart = resolve; });
  const fetchMock = vi.fn(async (path: string, _options?: RequestInit) => {
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json({ items: [] });
    if (path === '/api/sessions/current/summary') return json({ error: 'no_open_session' }, 404);
    if (path === '/api/sessions') return start;
    throw new Error(path);
  });
  vi.stubGlobal('fetch', fetchMock);
  renderToday();
  const button = await screen.findByRole('button', { name: 'Start session' });
  await userEvent.click(button);
  expect(button).toBeDisabled();
  await userEvent.click(button);
  expect(fetchMock.mock.calls.filter(([path]) => path === '/api/sessions')).toHaveLength(1);
  const post = fetchMock.mock.calls.find(([path]) => path === '/api/sessions');
  expect(post?.[1]).toMatchObject({ method: 'POST' });
  expect(JSON.parse((post?.[1] as RequestInit).body as string)).toEqual({ capabilities: { writing: false, guided: true } });
  resolveStart(json({ id: 'empty', goalReps: 20, completedAt: null, reps: [], counts: { total: 0, answered: 0, skipped: 0, pending: 0, unavailable: 0 } }, 201));
  expect(await screen.findByText('No practice is available right now.')).toBeVisible();
  expect(screen.getByText('4 of 20 reps')).toBeVisible();
  expect(screen.queryByText('Session route')).toBeNull();
});

it('starts without writing when SVGGraphicsElement is unavailable', async () => {
  vi.stubGlobal('PointerEvent', class PointerEvent {});
  vi.stubGlobal('SVGSVGElement', class SVGSVGElement { createSVGPoint(): void {} });
  vi.stubGlobal('SVGElement', class SVGElement { setPointerCapture(): void {} });
  vi.stubGlobal('SVGGraphicsElement', undefined);
  const fetchMock = vi.fn(async (path: string, _options?: RequestInit) => {
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json({ items: [] });
    if (path === '/api/sessions/current/summary') return json({ error: 'no_open_session' }, 404);
    if (path === '/api/sessions') return json({ id: 'empty', goalReps: 20, completedAt: null, reps: [], counts: { total: 0, answered: 0, skipped: 0, pending: 0, unavailable: 0 } }, 201);
    throw new Error(path);
  });
  vi.stubGlobal('fetch', fetchMock);
  renderToday();
  fireEvent.click(await screen.findByRole('button', { name: 'Start session' }));
  expect(await screen.findByText('No practice is available right now.')).toBeVisible();
  const post = fetchMock.mock.calls.find(([path]) => path === '/api/sessions');
  expect(JSON.parse((post?.[1] as RequestInit).body as string)).toEqual({ capabilities: { writing: false, guided: true } });
});

it('navigates after a nonempty start and reports start failures', async () => {
  let postCalls = 0;
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    if (path === '/api/stats') return json({ ...stats, repsToday: 20, goalMet: true });
    if (path === '/api/study/next-unlocks') return json({ items: [] });
    if (path === '/api/sessions/current/summary') return json({ error: 'no_open_session' }, 404);
    if (path === '/api/sessions') {
      postCalls += 1;
      if (postCalls === 1) return json({ error: 'service_unavailable' }, 503);
      return json({ id: 's', goalReps: 20, completedAt: null, reps: [{ id: 'r', position: 0, atom: { id: 'stroke:heng', kind: 'stroke', track: 'hanzi', form: '一', label: 'horizontal' }, audioUrl: null, skill: 'recognize', drill: 'recognize-choice', isNew: true, choices: [], slots: [], candidates: [], writing: null }], counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 } }, 201);
    }
    throw new Error(path);
  }));
  renderToday();
  await userEvent.click(await screen.findByRole('button', { name: 'Start session' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not start/i);
  expect(screen.getByText('Goal met today')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Start session' }));
  await waitFor(() => expect(screen.getByText('Session route')).toBeVisible());
});
