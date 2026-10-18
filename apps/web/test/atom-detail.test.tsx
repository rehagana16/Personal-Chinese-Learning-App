import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { AtomDetailPage } from '../src/pages/atom-detail.js';

const atom = { id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright', meaning: 'bright', pinyin: 'míng', mnemonic: 'Sun and moon', mnemonicReviewed: false };
const child = { ...atom, id: 'component:ri', form: '日', label: 'sun', meaning: 'sun' };
const detail = { atom, unlocked: false, parts: [{ atom: child, slotIndex: 0, layout: 'left-right', requiredSkills: ['recognize', 'write'], mastered: false }], dependents: [{ id: 'character:qing', kind: 'character', track: 'hanzi', form: '晴', label: 'clear', meaning: 'clear', pinyin: 'qíng' }], history: [{ repId: 'r1', skill: 'recognize', correct: true, rating: 'good', provenance: 'verified', answeredAt: '2026-10-01T10:00:00Z' }] };
const json = (value: unknown, status = 200): Response => new Response(JSON.stringify(value), { status });
function SwitchAtom(): React.JSX.Element { const navigate = useNavigate(); return <button onClick={() => navigate('/atom/character:qing')}>Next atom</button>; }
const renderDetail = () => render(<MemoryRouter initialEntries={['/atom/character:ming']}><SwitchAtom /><Routes><Route path="/atom/:id" element={<AtomDetailPage />} /></Routes></MemoryRouter>);

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('shows locked atom as information with parts, dependents and history', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json(detail)));
  renderDetail();
  expect(screen.getByText('Loading atom…')).toBeVisible();
  expect(await screen.findByText('Mnemonic not reviewed')).toBeVisible();
  expect(screen.getByText('Locked')).toBeVisible();
  expect(screen.getByText('míng')).toBeVisible();
  expect(screen.getByText('Sun and moon')).toBeVisible();
  expect(screen.getByText(/recognize, write/)).toBeVisible();
  expect(screen.getByText('Not mastered')).toBeVisible();
  expect(screen.getByText(/2026-10-01/)).toBeVisible();
  expect(screen.getByRole('link', { name: /日/ })).toHaveAttribute('href', '/atom/component%3Ari');
  expect(screen.getByRole('link', { name: /晴/ })).toHaveAttribute('href', '/atom/character%3Aqing');
  expect(screen.queryByRole('button', { name: /practice this atom/i })).toBeNull();
});

it('retries a failed detail read', async () => {
  let calls = 0;
  vi.stubGlobal('fetch', vi.fn(async () => { calls += 1; return calls === 1 ? json({ error: 'unavailable' }, 503) : json(detail); }));
  renderDetail();
  expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
  screen.getByRole('button', { name: 'Retry' }).click();
  expect(await screen.findByText('Mnemonic not reviewed')).toBeVisible();
});

it('discards a slower old atom response after route changes', async () => {
  let resolveOld!: (value: Response) => void;
  const old = new Promise<Response>((resolve) => { resolveOld = resolve; });
  const signals: AbortSignal[] = [];
  vi.stubGlobal('fetch', vi.fn((path: string, options: RequestInit) => {
    signals.push(options.signal as AbortSignal);
    return path.endsWith('ming') ? old : Promise.resolve(json({ ...detail, atom: { ...atom, id: 'character:qing', form: '晴', label: 'clear' } }));
  }));
  renderDetail();
  screen.getByRole('button', { name: 'Next atom' }).click();
  expect(await screen.findByRole('heading', { name: '晴' })).toBeVisible();
  expect(signals[0]?.aborted).toBe(true);
  resolveOld(json(detail));
  await waitFor(() => expect(screen.getByRole('heading', { name: '晴' })).toBeVisible());
  expect(screen.queryByRole('heading', { name: '明' })).toBeNull();
});

it('links a character to its syllable and offers its sound', async () => {
  const sounded = { ...detail, atom: { ...atom, pinyin: 'ming2', audioBasename: 'clip' } };
  vi.stubGlobal('fetch', vi.fn(async () => json(sounded)));
  const { container } = renderDetail();
  expect(await screen.findByRole('heading', { name: 'Sound' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Syllable ming2' })).toHaveAttribute('href', '/atom/syllable%3Aming2');
  expect(screen.getByRole('button', { name: 'Play sound' })).toBeVisible();
  expect(container.querySelector('audio')).toHaveAttribute('src', '/media/character%3Aming');
});

it('lists other readings inside the sound section', async () => {
  const polyphone = { ...detail, atom: { ...atom, id: 'character:chang', form: '长', meaning: 'long', pinyin: 'chang2' },
    otherReadings: [{ pinyin: 'zhang3', form: 'zhǎng', meaning: 'chief' }] };
  vi.stubGlobal('fetch', vi.fn(async () => json(polyphone)));
  renderDetail();
  const heading = await screen.findByRole('heading', { name: 'Other readings' });
  const section = screen.getByRole('heading', { name: 'Sound' }).closest('section') as HTMLElement;
  expect(heading.closest('section')).toBe(section);
  expect(within(section).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['zhǎng - chief']);
  expect(screen.queryByRole('link', { name: /zhǎng/ })).toBeNull();
});

it('shows no other readings section when the list is empty', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json({ ...detail, atom: { ...atom, pinyin: 'ming2' } })));
  renderDetail();
  expect(await screen.findByRole('heading', { name: 'Sound' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Other readings' })).toBeNull();
  expect(screen.queryByText(/ - /)).toBeNull();
});
