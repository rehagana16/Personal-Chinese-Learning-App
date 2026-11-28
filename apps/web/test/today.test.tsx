import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { TodayPage } from '../src/pages/today.js';

const stats = { dayKey: '2026-10-01', repsToday: 4, goalReps: 20, goalMet: false, streakDays: 2, overdueCount: 3, newBudget: 5 };
const preview = { id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright', meaning: 'bright', pinyin: 'míng' };
const unlocks = { items: [{ atom: preview, unmet: [{ atom: { ...preview, id: 'component:ri', form: '日', label: 'sun' }, skills: ['recognize', 'write'] }] }] };
const lesson = { id: 'first-numbers-1-1', title: 'Hear your first numbers', objective: 'Choose a quantity you hear.', quizSize: 6, status: 'available', sessionId: null };
const catalog = { id: 'first-numbers', title: 'Your first Chinese numbers', lessons: [lesson] };
const json = (value: unknown, status = 200): Response => new Response(JSON.stringify(value), { status });
const LessonRoute = () => <p data-query={useLocation().search}>Lesson route</p>;
const renderToday = () => render(<MemoryRouter initialEntries={['/']}><Routes><Route path="/" element={<TodayPage />} /><Route path="/session" element={<p>Session route</p>} /><Route path="/lesson-session/:id" element={<LessonRoute />} /></Routes></MemoryRouter>);

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('lets learners inspect a locked adventure stop and return to the current stop', async () => {
  const recognize = { ...lesson, id: 'first-numbers-1-2', title: 'Recognize their characters', quizSize: 4, status: 'locked', prerequisiteLessonIds: [lesson.id] };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json(unlocks);
    if (path === '/api/sessions/current/summary') return json({ error: 'no_open_session' }, 404);
    if (path === '/api/lessons') return json({ ...catalog, lessons: [recognize, lesson] });
    throw new Error(path);
  });
  vi.stubGlobal('fetch', fetchMock);
  renderToday();
  const locked = await screen.findByRole('button', { name: 'Recognize, Recognize their characters, Locked' });
  await userEvent.click(locked);
  expect(locked).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('Pass Hear your first numbers to unlock this stop.')).toBeVisible();
  expect(screen.getByText('4-question quiz')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Start lesson' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Back to current stop' }));
  expect(screen.getByRole('button', { name: 'Listen, Hear your first numbers, Ready' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Start lesson' })).toBeVisible();
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it('opens a passed stop result without starting another session', async () => {
  const next = { ...lesson, id: 'first-numbers-1-2', title: 'Recognize their characters', quizSize: 4 };
  const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
    if (init?.method === 'POST') throw new Error('The map should open the existing result');
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json(unlocks);
    if (path === '/api/sessions/current/summary') return json({ error: 'no_open_session' }, 404);
    if (path === '/api/lessons') return json({ ...catalog, lessons: [{ ...lesson, status: 'passed', sessionId: 'finished' }, next] });
    throw new Error(path);
  });
  vi.stubGlobal('fetch', fetchMock);
  renderToday();
  const ready = await screen.findByRole('button', { name: /Recognize their characters, Ready$/ });
  expect(ready).toHaveAttribute('aria-current', 'step');
  expect(screen.getByRole('progressbar', { name: 'Adventure progress' })).toHaveAttribute('value', '1');
  await userEvent.click(screen.getByRole('button', { name: /Hear your first numbers, Passed$/ }));
  await userEvent.click(screen.getByRole('button', { name: 'View result' }));
  expect(await screen.findByText('Lesson route')).toHaveAttribute('data-query', '?view=result');
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it('resumes an in-progress catalog stop when the separately loaded summary is empty', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json(unlocks);
    if (path === '/api/sessions/current/summary') return json({ error: 'no_open_session' }, 404);
    if (path === '/api/lessons') return json({ ...catalog, lessons: [{ ...lesson, status: 'in-progress', sessionId: 'started-in-another-tab' }] });
    throw new Error(path);
  }));
  renderToday();
  await userEvent.click(await screen.findByRole('button', { name: 'Resume lesson' }));
  expect(await screen.findByText('Lesson route')).toBeVisible();
});

it('shows the chapter path and resumes an active lesson without using the legacy session endpoint', async () => {
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/stats') return json(stats);
    if (path === '/api/study/next-unlocks') return json(unlocks);
    if (path === '/api/sessions/current/summary') return json({ id: 'active-lesson', pendingReps: 0, lessonId: lesson.id });
    if (path === '/api/lessons') return json({ ...catalog, lessons: [{ ...lesson, status: 'in-progress', sessionId: 'active-lesson' }] });
    throw new Error(path);
  });
  vi.stubGlobal('fetch', fetchMock);
  renderToday();
  expect(await screen.findByRole('heading', { name: 'Your first Chinese numbers' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Resume session' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Resume lesson' }));
  expect(await screen.findByText('Lesson route')).toBeVisible();
  expect(fetchMock.mock.calls.some(([path]) => path === '/api/sessions/current')).toBe(false);
});

it('shows bounded server facts and resumes using only read-only summary', async () => {
  const requestedPaths: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    requestedPaths.push(path);
    if (path === '/api/lessons') return json(catalog);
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
    if (path === '/api/lessons') return json(catalog);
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
    if (path === '/api/lessons') return json(catalog);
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
    if (path === '/api/lessons') return json(catalog);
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
    if (path === '/api/lessons') return json(catalog);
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
