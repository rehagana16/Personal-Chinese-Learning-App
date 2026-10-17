import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { ContentHealthPage } from '../src/pages/content-health.js';
import { App } from '../src/app.js';

const atom = (id: string, form: string, label: string) => ({ id, kind: 'component', track: 'hanzi', form, label, meaning: label, pinyin: null });
const ri = atom('component:ri', '日', 'sun');
const counts = {
  audio: { issues: 1, affectedAtoms: 1 }, orphans: { issues: 0, affectedAtoms: 0 },
  mnemonics: { issues: 0, affectedAtoms: 0 }, decompositions: { issues: null, affectedAtoms: null },
};
const report = (category: string, overrides: Record<string, unknown> = {}) => ({
  digest: 'digest', observedAt: '2026-10-15T00:00:00Z', diagnosticsCoverage: 'not-captured',
  counts, category, items: [], nextCursor: null, ...overrides,
});
const audioPage = (overrides: Record<string, unknown> = {}) => ({
  digest: 'digest', observedAt: '2026-10-15T00:00:00Z',
  items: [{ atom: ri, status: 'present-unverified' }],
  inspection: { distinctFiles: 1, inspectedFiles: 1, unavailableFiles: 0 }, nextCursor: null, ...overrides,
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
function Location(): React.JSX.Element { const location = useLocation(); return <output data-testid="location">{location.search}</output>; }
function mount(initial = '/health'): void {
  render(<MemoryRouter initialEntries={[initial]}><Location /><Routes><Route path="/health" element={<ContentHealthPage />} /></Routes></MemoryRouter>);
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.history.replaceState(null, '', '/'); });

it('does not paint unknown provenance healthy', async () => {
  const fetcher = vi.fn(async (path: string, options?: RequestInit) => {
    expect(options?.method ?? 'GET').toBe('GET');
    const category = new URL(path, 'http://localhost').searchParams.get('category') ?? 'audio';
    return json(report(category, category === 'decompositions' ? {
      items: [{ id: 'reading-warning', code: 'multiple_readings', atoms: [], subject: 'reading', message: 'Multiple readings found' }],
    } : {}));
  });
  vi.stubGlobal('fetch', fetcher);
  mount('/health?category=decompositions');
  expect(await screen.findByText(/provenance.*not captured/i)).toBeVisible();
  const diagnosticCard = screen.getByRole('region', { name: /source diagnostics/i });
  expect(within(diagnosticCard).getByText(/unknown/i)).toBeVisible();
  expect(screen.getByText(/compatible seed/i)).toBeVisible();
  expect(screen.getByText('Multiple readings found')).toBeVisible();
  expect(screen.queryByRole('link', { name: /reading/i })).toBeNull();
  expect(within(screen.getByRole('region', { name: /orphan atoms/i })).getByText(/0 issues/i)).toBeVisible();
  expect(fetcher.mock.calls.every(([path]) => String(path).startsWith('/api/content/health?'))).toBe(true);
});

it('shows captured zero and links only affected atoms', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json(report('decompositions', {
    diagnosticsCoverage: 'captured',
    counts: { ...counts, decompositions: { issues: 0, affectedAtoms: 0 } },
  }))));
  mount('/health?category=decompositions');
  await waitFor(() => expect(within(screen.getByRole('region', { name: 'Source diagnostics' })).getByText(/0 issues.*0 affected atoms/i)).toBeVisible());
  expect(screen.getByText(/Diagnostic provenance captured/i)).toBeVisible();
  cleanup();
  vi.stubGlobal('fetch', vi.fn(async () => json(report('audio', {
    items: [{ id: 'missing-ri', code: 'audio_missing', atoms: [ri], subject: 'Reading', message: 'Mapping is absent' }],
  }))));
  mount();
  expect(await screen.findByRole('link', { name: '日 sun' })).toHaveAttribute('href', '/atom/component%3Ari');
});

it('reports only inspected audio page coverage', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    const url = new URL(path, 'http://localhost');
    if (url.pathname.endsWith('/audio')) return json(url.searchParams.get('cursor')
      ? audioPage({ items: [{ atom: atom('component:second', '月', 'moon'), status: 'inspection-unavailable' }], inspection: { distinctFiles: 1, inspectedFiles: 0, unavailableFiles: 1 } })
      : audioPage({ nextCursor: 'next-audio' }));
    return json(report('audio'));
  }));
  mount();
  fireEvent.click(await screen.findByRole('button', { name: /file checks/i }));
  expect(await screen.findByText('Present; playback not verified')).toBeVisible();
  expect(screen.getByText(/1 inspected.*0 unavailable.*this page/i)).toBeVisible();
  expect(screen.queryByText(/total missing files/i)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Next files' }));
  expect(await screen.findByText(/inspection unavailable/i)).toBeVisible();
  expect(screen.getByText(/0 inspected.*1 unavailable.*this page/i)).toBeVisible();
  expect(screen.getByTestId('location')).toHaveTextContent('audioCursor=next-audio');
});

it('recovers stale cursor without restoring old category', async () => {
  let resolveOld!: (response: Response) => void;
  const old = new Promise<Response>((resolve) => { resolveOld = resolve; });
  const signals: AbortSignal[] = [];
  const fetcher = vi.fn((path: string, options?: RequestInit) => {
    signals.push(options?.signal as AbortSignal);
    const url = new URL(path, 'http://localhost');
    if (url.searchParams.get('category') === 'audio' && url.searchParams.get('cursor') === 'old') return old;
    if (url.searchParams.get('category') === 'orphans' && url.searchParams.has('cursor')) return Promise.resolve(json({ error: 'stale_cursor' }, 409));
    return Promise.resolve(json(report(url.searchParams.get('category') ?? 'audio')));
  });
  vi.stubGlobal('fetch', fetcher);
  mount('/health?category=audio&cursor=old');
  fireEvent.click(screen.getByRole('button', { name: 'View orphan atoms' }));
  await waitFor(() => expect(within(screen.getByRole('region', { name: 'Orphan atoms' })).getByText(/0 issues.*0 affected atoms/i)).toBeVisible());
  expect(screen.getByTestId('location')).toHaveTextContent('category=orphans');
  expect(screen.getByTestId('location')).not.toHaveTextContent('cursor=');
  await act(async () => { resolveOld(json({ error: 'stale_cursor' }, 409)); });
  expect(screen.queryByRole('button', { name: 'Restart issues' })).toBeNull();
  expect(signals.some((signal) => signal.aborted)).toBe(true);
  expect(fetcher.mock.calls.every(([, options]) => (options?.method ?? 'GET') === 'GET')).toBe(true);
});

it('shows retry and explicit restart for failed and stale issue pages', async () => {
  let failures = 0;
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    const url = new URL(path, 'http://localhost');
    if (url.searchParams.has('cursor')) return json({ error: 'stale_cursor' }, 409);
    if (failures++ === 0) return json({ error: 'unavailable' }, 503);
    return json(report('audio'));
  }));
  mount('/health?category=audio');
  await waitFor(() => expect(within(screen.getByRole('region', { name: 'Audio mappings' })).getByText('Counts unavailable')).toBeVisible());
  fireEvent.click(await screen.findByRole('button', { name: 'Retry issues' }));
  expect(await screen.findByText(/1 issue.*1 affected atom/i)).toBeVisible();
  // A direct cursor URL uses the same restart path as forward pagination.
  cleanup();
  mount('/health?category=audio&cursor=stale');
  fireEvent.click(await screen.findByRole('button', { name: 'Restart issues' }));
  await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('cursor='));
});

it('retries file inspection and restarts only its stale cursor', async () => {
  let first = true;
  const fetcher = vi.fn(async (path: string, options?: RequestInit) => {
    expect(options?.method ?? 'GET').toBe('GET');
    const url = new URL(path, 'http://localhost');
    if (!url.pathname.endsWith('/audio')) return json(report('audio'));
    if (url.searchParams.has('cursor')) return json({ error: 'stale_cursor' }, 409);
    if (first) { first = false; return json({ error: 'unavailable' }, 503); }
    return json(audioPage());
  });
  vi.stubGlobal('fetch', fetcher);
  mount('/health?category=audio&view=files&cursor=issue-position');
  fireEvent.click(await screen.findByRole('button', { name: 'Retry files' }));
  expect(await screen.findByText('Present; playback not verified')).toBeVisible();
  cleanup();
  mount('/health?category=audio&view=files&audioCursor=old');
  fireEvent.click(await screen.findByRole('button', { name: 'Restart files' }));
  await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('audioCursor='));
  expect(screen.getByTestId('location')).toHaveTextContent('category=audio');
  expect(fetcher.mock.calls.every(([path]) => String(path).startsWith('/api/content/health'))).toBe(true);
});

it('links content health from the shell outside a session', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json(report('audio'))));
  window.history.replaceState(null, '', '/health');
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Content health' })).toBeVisible();
  expect(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', { name: 'Content health' })).toHaveAttribute('href', '/health');
  window.history.replaceState(null, '', '/');
});

it('restarts a rejected issue cursor', async () => {
  vi.stubGlobal('fetch', vi.fn(async (path: string) => {
    const url = new URL(path, 'http://localhost');
    if (url.searchParams.has('cursor')) return json({ error: 'invalid_cursor' }, 400);
    return json(report('orphans'));
  }));
  mount('/health?category=orphans&cursor=bad');
  fireEvent.click(await screen.findByRole('button', { name: 'Restart issues' }));
  expect(screen.queryByRole('button', { name: 'Retry issues' })).toBeNull();
  await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('cursor='));
  expect(screen.getByTestId('location')).toHaveTextContent('category=orphans');
  cleanup();
  vi.stubGlobal('fetch', vi.fn(async () => json({ error: 'invalid_query' }, 400)));
  mount('/health?category=orphans');
  expect(await screen.findByRole('button', { name: 'Retry issues' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Restart issues' })).toBeNull();
});

it('ignores a hidden issue cursor while the file view is open', async () => {
  const fetchMock = vi.fn(async (path: string) => {
    const url = new URL(path, 'http://localhost');
    if (url.pathname === '/api/content/health/audio') return json(audioPage());
    if (url.searchParams.has('cursor')) return json({ error: 'invalid_cursor' }, 400);
    return json(report('audio'));
  });
  vi.stubGlobal('fetch', fetchMock);
  mount('/health?category=audio&view=files&cursor=bad');
  expect(await screen.findByText('1 issue; 1 affected atom')).toBeVisible();
  expect(await screen.findByText('Present; playback not verified')).toBeVisible();
  expect(screen.queryByText('Counts unavailable')).toBeNull();
  expect(fetchMock.mock.calls.map(([path]) => path).filter((path) => path.startsWith('/api/content/health?'))
    .every((path) => !path.includes('cursor='))).toBe(true);
});
