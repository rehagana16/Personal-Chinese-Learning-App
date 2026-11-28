import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { MapPage } from '../src/pages/map.js';

const atom = (id: string, form: string, label: string) => ({ id, kind: 'component', track: 'hanzi', form, label, meaning: label, pinyin: null });
const focus = { atom: atom('component:whole', '明', 'bright'), state: 'unlocked', frontier: true };
const part = { atom: atom('component:ri', '日', 'sun'), state: 'mastered', frontier: false };
const build = { atom: atom('component:next', '晴', 'clear'), state: 'locked', frontier: false };
const counts = { total: 3, locked: 1, unlocked: 1, mastered: 1, frontier: 1 };
const page = { digest: 'digest', observedAt: '2026-10-15T00:00:00Z', counts, filteredCounts: counts, items: [focus, part, build], nextCursor: null };
const edge = (slotIndex: number) => ({ parentId: focus.atom.id, childId: part.atom.id, slotIndex, layout: 'left-right', requiredSkills: ['recognize'], satisfied: true });
const neighborhood = {
  digest: 'digest', observedAt: page.observedAt, focus,
  skills: [{ skill: 'recognize', started: true, mastered: true }, { skill: 'write', started: true, mastered: false }],
  nodes: [focus, part, build],
  parts: { items: [edge(0), edge(1)], total: 3, nextCursor: 'parts-next' },
  builds: { items: [{ parentId: build.atom.id, childId: focus.atom.id, slotIndex: 0, layout: 'left-right', requiredSkills: ['recognize'], satisfied: false }], total: 2, nextCursor: 'builds-next' },
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
function Location(): React.JSX.Element { const location = useLocation(); return <output data-testid="location">{location.search}</output>; }
function Back(): React.JSX.Element { const navigate = useNavigate(); return <button onClick={() => navigate(-1)}>History back</button>; }
function mount(initial = '/map?focus=component%3Awhole'): void {
  render(<MemoryRouter initialEntries={[initial]}><Location /><Back /><Routes><Route path="/map" element={<MapPage />} /></Routes></MemoryRouter>);
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('shows structural frontier and every required occurrence', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string) => json(path.includes('/progress/') ? neighborhood : page)));
  mount();
  expect(await screen.findByRole('heading', { name: 'Notebook' })).toBeVisible();
  expect(await screen.findByText('New skills available', { selector: 'strong' })).toBeVisible();
  expect(screen.getByText(/daily limits, backlog, and usable media/i)).toBeVisible();
  expect(screen.getByText(/write: started/i)).toBeVisible();
  const parts = screen.getByRole('region', { name: 'Prerequisites' });
  expect(within(parts).getByText(/3 occurrences; 2 on this page/)).toBeVisible();
  expect(within(parts).getByText(/Slot 1/)).toBeVisible();
  expect(within(parts).getByText(/Slot 2/)).toBeVisible();
  expect(within(parts).getAllByRole('link', { name: /日 sun/ })).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'More prerequisites' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'More dependents' })).toBeVisible();
  expect(screen.getByRole('link', { name: /Atom detail/ })).toHaveAttribute('href', '/atom/component%3Awhole');
  expect(screen.queryByRole('button', { name: /practice/i })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'More prerequisites' }));
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('partsCursor=parts-next'));
  expect(screen.getByTestId('location')).not.toHaveTextContent('buildsCursor=');
  fireEvent.click(screen.getByRole('button', { name: 'More dependents' }));
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('buildsCursor=builds-next'));
  expect(screen.getByTestId('location')).toHaveTextContent('partsCursor=parts-next');
  fireEvent.click(screen.getByRole('button', { name: 'History back' }));
  await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('buildsCursor='));
  expect(screen.getByTestId('location')).toHaveTextContent('partsCursor=parts-next');
});

it('clears catalog cursor when a filter changes', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json(page)));
  mount('/map?state=all&cursor=old');
  fireEvent.change(await screen.findByRole('combobox', { name: 'State' }), { target: { value: 'locked' } });
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('state=locked'));
  expect(screen.getByTestId('location')).not.toHaveTextContent('cursor=');
});

it('keeps newer URL selection after stale response', async () => {
  let resolveOld!: (response: Response) => void;
  const old = new Promise<Response>((resolve) => { resolveOld = resolve; });
  const signals: AbortSignal[] = [];
  vi.stubGlobal('fetch', vi.fn((path: string, options: RequestInit) => {
    signals.push(options.signal as AbortSignal);
    if (path.includes('/progress/component%3Awhole')) return old;
    if (path.includes('/progress/component%3Ari')) return Promise.resolve(json({ ...neighborhood, focus: part, nodes: [part, focus, build] }));
    return Promise.resolve(json(page));
  }));
  mount();
  fireEvent.click(await screen.findByRole('button', { name: /Focus 日 sun/ }));
  expect(await screen.findByRole('heading', { name: /日 sun/ })).toBeVisible();
  expect(screen.getByTestId('location')).toHaveTextContent('focus=component%3Ari');
  await act(async () => { resolveOld(json(neighborhood)); });
  expect(screen.getByRole('heading', { name: /日 sun/ })).toBeVisible();
  expect(signals.some((signal) => signal.aborted)).toBe(true);
  fireEvent.change(screen.getByRole('combobox', { name: 'State' }), { target: { value: 'locked' } });
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('state=locked'));
});

it('restarts stale pagination explicitly and clears only affected cursors', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    if (path.includes('partsCursor=')) return json({ error: 'stale_cursor' }, 409);
    return json(path.includes('/progress/') ? neighborhood : page);
  }));
  mount('/map?focus=component%3Awhole&partsCursor=old&buildsCursor=keep');
  expect(await screen.findByRole('button', { name: 'Restart prerequisites' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Restart prerequisites' }));
  await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('partsCursor='));
  expect(screen.getByTestId('location')).toHaveTextContent('buildsCursor=keep');
});

it('restarts a rejected catalog cursor', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    if (path.startsWith('/api/progress?') && path.includes('cursor=')) return json({ error: 'invalid_cursor' }, 400);
    return json(path.includes('/progress/') ? neighborhood : page);
  }));
  mount('/map?track=hanzi&cursor=bad');
  fireEvent.click(await screen.findByRole('button', { name: 'Restart catalog' }));
  expect(screen.queryByRole('button', { name: 'Retry catalog' })).toBeNull();
  await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('cursor='));
  expect(screen.getByTestId('location')).toHaveTextContent('track=hanzi');
  cleanup();
  vi.stubGlobal('fetch', vi.fn(async () => json({ error: 'invalid_query' }, 400)));
  mount('/map?track=hanzi');
  expect(await screen.findByRole('button', { name: 'Retry catalog' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Restart catalog' })).toBeNull();
});
