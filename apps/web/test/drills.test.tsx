import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Answer, Atom, RepView } from '@app/contracts';
import { MemoryRouter, Route, Routes } from 'react-router';
import { DrillInput } from '../src/drills/drill.js';
import { AssemblyDrill } from '../src/drills/assembly.js';
import { SessionPage } from '../src/pages/session.js';
import { atomSchema, writingPromptSchema } from '@app/contracts';
import { fixtureAtoms } from '../../api/src/fixtures/fixture-graph.js';

const atom = (id: string, form = id): Atom => ({ id, kind: 'component', track: 'hanzi', form, label: form, meaning: null, pinyin: null, mnemonic: null, mnemonicReviewed: false, strokePaths: null, strokeMedians: null, audioBasename: null });
const base = (overrides: Partial<RepView> = {}): RepView => ({
  id: 'rep-1', position: 0, atom: atom('character:target', '目'), audioUrl: null,
  skill: 'recognize', drill: 'recognize-choice', isNew: true,
  choices: [{ id: 'a', label: 'eye' }, { id: 'b', label: 'sun' }], slots: [], candidates: [], writing: null,
  ...overrides,
});
const mount = (rep: RepView, onAnswer = vi.fn<(answer: Answer) => void>(), answer: Answer | null = null) => {
  const view = render(<DrillInput rep={rep} disabled={false} answer={answer} onAnswer={onAnswer} feedback={false} />);
  return { ...view, onAnswer };
};
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('shows the actual small choice pool and a representative stroke-root outline', () => {
  const root = base({ atom: { ...atom('stroke:heng', 'unknown'), kind: 'stroke', label: 'horizontal stroke' },
    writing: { mode: 'trace', representative: true, paths: ['M 0 0 L 100 0'], medians: [[[0, 0], [100, 0]]], viewBox: [0, 0, 1024, 1024] } });
  const { onAnswer } = mount(root);
  expect(screen.getAllByRole('radio')).toHaveLength(2);
  expect(screen.getByRole('img', { name: /representative stroke example/i }).querySelector('path')).not.toBeNull();
  expect(screen.queryByText('unknown')).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: 'eye' }));
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'choice', choiceId: 'a' });
});

it.each(fixtureAtoms.filter((item) => item.kind === 'stroke'))('accepts directly owned demo geometry for $id through the dispatcher', (fixture) => {
  const atom = atomSchema.parse(fixture);
  const writing = writingPromptSchema.parse({ mode: 'trace', representative: false, paths: atom.strokePaths, medians: atom.strokeMedians, viewBox: [-32, -1056, 1088, 1168] });
  const { onAnswer } = mount(base({ atom, writing, choices: [{ id: atom.id, label: atom.label }] }));
  const outline = screen.getByRole('img', { name: `Canonical stroke: ${atom.label}` });
  expect(outline.querySelector('path')).toHaveAttribute('d', atom.strokePaths![0]);
  expect(screen.queryByText(/representative/i)).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: atom.label }));
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'choice', choiceId: atom.id });
  expect(writing.representative).toBe(false);
});

it('rejects stroke recognition with genuinely missing resolved geometry', () => {
  const { onAnswer } = mount(base({ atom: { ...atom('stroke:missing'), kind: 'stroke' }, writing: null }));
  expect(screen.getByRole('alert')).toHaveTextContent('not supported');
  expect(screen.queryByRole('radio')).toBeNull();
  expect(onAnswer).not.toHaveBeenCalled();
});

it('conceals hearing target in text and accessible names until feedback and never autoplays', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const target = { ...atom('initial:x', 'x'), kind: 'initial' as const, track: 'pinyin' as const, pinyin: 'xi1' };
  const rep = base({ atom: target, skill: 'hear', audioUrl: '/media/initial%3Ax', choices: [{ id: 'initial:x', label: 'x' }, { id: 'initial:s', label: 's' }] });
  const { container, onAnswer, rerender } = mount(rep);
  expect(screen.getByRole('radio', { name: 'x' })).toBeVisible();
  expect(screen.getByRole('radio', { name: 's' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: target.form })).toBeNull();
  expect(screen.queryByText(/^Reference:/)).toBeNull();
  expect(screen.queryByText(/correct option/i)).toBeNull();
  expect(screen.queryByText(target.pinyin!)).toBeNull();
  expect(container.textContent).not.toContain(target.pinyin);
  const metadata = [...container.querySelectorAll('[aria-label],[title]')].map((node) => `${node.getAttribute('aria-label')} ${node.getAttribute('title')}`).join(' ');
  expect(metadata).not.toContain(target.pinyin);
  expect(metadata).not.toContain('initial:x');
  expect(screen.getAllByRole('radio').every((radio) => !(radio as HTMLInputElement).checked)).toBe(true);
  expect(play).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Play reference audio' }));
  await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('radio', { name: 's' }));
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'choice', choiceId: 'initial:s' });
  rerender(<DrillInput rep={rep} disabled={true} answer={null} onAnswer={onAnswer} feedback={true} />);
  expect(screen.getByText(/Reference: x/)).toBeVisible();
});

it.each([
  { kind: 'syllable' as const, drill: 'recognize-choice' as const },
  { kind: 'initial' as const, drill: 'recall-text' as const },
])('rejects unsupported hearing pair $kind/$drill instead of sending a mismatched answer', ({ kind, drill }) => {
  const rep = base({ atom: { ...atom(`${kind}:target`, 'x'), kind, track: 'pinyin' }, skill: 'hear', drill, choices: [{ id: 'a', label: 'x' }] });
  const { onAnswer } = mount(rep);
  expect(screen.getByRole('alert')).toHaveTextContent('not supported');
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByRole('radio')).toBeNull();
  expect(onAnswer).not.toHaveBeenCalled();
});

it('accepts exact numbered pinyin without a pronunciation claim and handles media failure', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new Error('blocked'));
  const target = { ...atom('syllable:ma3', '马'), kind: 'syllable' as const, track: 'pinyin' as const, pinyin: 'ma3' };
  const rep = base({ atom: target, skill: 'hear', drill: 'recall-text', audioUrl: '/media/syllable%3Ama3', choices: [] });
  const { onAnswer, rerender } = mount(rep);
  expect(screen.queryByText('马')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Play reference audio' }));
  expect(await screen.findByRole('status')).toHaveTextContent('could not play');
  fireEvent.change(screen.getByRole('textbox', { name: /numbered pinyin/i }), { target: { value: 'ma3' } });
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'text', text: 'ma3' });
  rerender(<DrillInput rep={{ ...rep, audioUrl: null }} disabled={false} answer={null} onAnswer={onAnswer} feedback={false} />);
  expect(screen.getByRole('status')).toHaveTextContent('unavailable');
});

it('assigns repeated candidate occurrences by keyboard and removes them', () => {
  const repeatedId = 'component:ri';
  const rep = base({ skill: 'assemble', drill: 'assemble', slots: [{ slotIndex: 0, layout: 'left-right' }, { slotIndex: 1, layout: 'left-right' }], candidates: [atom(repeatedId, '日'), atom(repeatedId, '日')] });
  const { onAnswer } = mount(rep);
  const tiles = screen.getAllByRole('button', { name: /^select tile \d/i });
  fireEvent.click(tiles[0]!);
  fireEvent.click(screen.getByRole('button', { name: /place in left part/i }));
  expect(tiles[0]).toBeDisabled();
  fireEvent.click(tiles[1]!);
  fireEvent.click(screen.getByRole('button', { name: /place in right part/i }));
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'assembly', slots: [{ slotIndex: 0, atomId: repeatedId }, { slotIndex: 1, atomId: repeatedId }] });
  fireEvent.click(screen.getByRole('button', { name: /remove from left part/i }));
  expect(tiles[0]).toBeEnabled();
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'assembly', slots: [{ slotIndex: 1, atomId: repeatedId }] });
});

it('supports keyboard assignment and drag replacement without consuming a tile twice', async () => {
  const user = userEvent.setup();
  const rep = base({ skill: 'assemble', drill: 'assemble', slots: [{ slotIndex: 0, layout: 'left-right' }, { slotIndex: 1, layout: 'left-right' }], candidates: [atom('component:a', 'A'), atom('component:b', 'B')] });
  const { onAnswer } = mount(rep);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Select tile for Left part' })).toHaveFocus();
  await user.tab();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Select tile 1: A' })).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.tab({ shift: true });
  await user.tab({ shift: true });
  await user.keyboard('{Enter}');
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'assembly', slots: [{ slotIndex: 0, atomId: 'component:a' }] });
  const transfer = { value: '', setData(_type: string, value: string) { this.value = value; }, getData() { return this.value; } };
  fireEvent.dragStart(screen.getByRole('button', { name: 'Select tile 2: B' }), { dataTransfer: transfer });
  fireEvent.dragOver(screen.getByRole('button', { name: 'Remove from Left part' }), { dataTransfer: transfer });
  fireEvent.drop(screen.getByRole('button', { name: 'Remove from Left part' }), { dataTransfer: transfer });
  expect(screen.getByRole('button', { name: 'Select tile 1: A' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Select tile 2: B' })).toBeDisabled();
  expect(onAnswer).toHaveBeenLastCalledWith({ kind: 'assembly', slots: [{ slotIndex: 0, atomId: 'component:b' }] });
});

it('renders three-part rows and columns, ordered strokes, pinyin slots, and honest enclosure', () => {
  const layouts = [
    { layout: 'left-right', labels: ['Left part', 'Middle part', 'Right part'], className: 'assembly-row' },
    { layout: 'top-bottom', labels: ['Top part', 'Middle part', 'Bottom part'], className: 'assembly-column' },
    { layout: 'stroke-seq', labels: ['Stroke 1', 'Stroke 2', 'Stroke 3'], className: 'assembly-sequence' },
  ] as const;
  for (const item of layouts) {
    const rep = base({ skill: 'assemble', drill: 'assemble', slots: [0, 1, 2].map((slotIndex) => ({ slotIndex, layout: item.layout })) });
    const view = mount(rep);
    for (const label of item.labels) expect(screen.getByText(label)).toBeVisible();
    expect(view.container.querySelector(`.${item.className}`)).not.toBeNull();
    view.unmount();
  }
  const pinyin = base({ skill: 'assemble', drill: 'assemble', slots: ['initial', 'final', 'tone'].map((layout, slotIndex) => ({ slotIndex, layout: layout as 'initial' | 'final' | 'tone' })) });
  const p = mount(pinyin);
  for (const label of ['Initial', 'Final', 'Tone']) expect(screen.getByText(label)).toBeVisible();
  p.unmount();
  mount(base({ skill: 'assemble', drill: 'assemble', slots: [0, 1].map((slotIndex) => ({ slotIndex, layout: 'enclosure' })) }));
  expect(screen.getByText('Outer part')).toBeVisible();
  expect(screen.getByText('Inner part')).toBeVisible();
  expect(screen.getByText('The opening direction is not available in this content.')).toBeVisible();
});

it('keeps the hearing target concealed in the session and sends exact typed pinyin', async () => {
  const target = { ...atom('syllable:ma3', '马'), kind: 'syllable' as const, track: 'pinyin' as const, pinyin: 'ma3' };
  const rep = base({ atom: target, skill: 'hear', drill: 'recall-text', audioUrl: '/media/syllable%3Ama3', choices: [] });
  const posts: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn(async (_path: string, options?: RequestInit) => {
    if (options?.method === 'POST') { posts.push(JSON.parse(options.body as string)); return new Response(JSON.stringify({ correct: true, rating: 'good', provenance: 'verified', expected: 'ma3', newlyUnlocked: [] })); }
    return new Response(JSON.stringify({ id: 'session-1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [rep] }));
  }));
  const view = render(<MemoryRouter initialEntries={['/session']}><Routes><Route path="/session" element={<SessionPage />} /></Routes></MemoryRouter>);
  await screen.findByRole('textbox', { name: /numbered pinyin/i });
  expect(screen.queryByText(target.form)).toBeNull();
  expect(screen.queryByText(target.pinyin)).toBeNull();
  expect([...view.container.querySelectorAll('[aria-label],[title]')].map((node) => `${node.getAttribute('aria-label')} ${node.getAttribute('title')}`).join(' ')).not.toContain(target.pinyin);
  fireEvent.change(screen.getByRole('textbox', { name: /numbered pinyin/i }), { target: { value: 'ma3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
  await waitFor(() => expect(posts).toEqual([{ answer: { kind: 'text', text: 'ma3' } }]));
});

it.each(['response', 'recovered receipt'])('shows hearing form and pinyin after %s feedback', async (outcome) => {
  const target = { ...atom('initial:x', 'x'), kind: 'initial' as const, track: 'pinyin' as const, pinyin: 'xi1' };
  const rep = base({ atom: target, skill: 'hear', audioUrl: '/media/initial%3Ax', choices: [{ id: 'initial:x', label: 'x' }, { id: 'initial:s', label: 's' }] });
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (options?.method === 'POST') {
      if (outcome === 'recovered receipt') throw new Error('lost response');
      return new Response(JSON.stringify({ correct: true, rating: 'good', provenance: 'verified', expected: 'x', newlyUnlocked: [] }));
    }
    if (path.endsWith('/rep-1')) return new Response(JSON.stringify({ sessionId: 'session-1', repId: 'rep-1', status: 'answered', correct: true, rating: 'good', provenance: 'verified', answeredAt: 'now', sessionCompletedAt: null }));
    return new Response(JSON.stringify({ id: 'session-1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [rep] }));
  }));
  render(<MemoryRouter initialEntries={['/session']}><Routes><Route path="/session" element={<SessionPage />} /></Routes></MemoryRouter>);
  expect(await screen.findByRole('heading', { name: 'Listen and answer' })).toBeVisible();
  expect(screen.queryByText(/^Reference:/)).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: 's' }));
  fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
  expect(await screen.findByText('Reference: x (xi1)')).toBeVisible();
  expect(screen.getByText('Rating: good')).toBeVisible();
  if (outcome === 'recovered receipt') {
    expect(screen.getByText(/detailed expected-answer and unlock feedback is unavailable/i)).toBeVisible();
    expect(screen.queryByText('Expected: x')).toBeNull();
  }
});

it('labels flattened mixed-layout slots by position', () => {
  const part = { id: 'component:kou', kind: 'component', track: 'hanzi', form: '口', label: '口', meaning: 'mouth', pinyin: null, mnemonic: null, mnemonicReviewed: false, strokePaths: null, strokeMedians: null, audioBasename: null };
  const rep = { id: 'r1', position: 0, atom: { ...part, id: 'character:pin', kind: 'character', form: '品' }, audioUrl: null, writing: null, skill: 'assemble', drill: 'assemble', isNew: true, choices: [],
    slots: [{ slotIndex: 0, layout: 'top-bottom' }, { slotIndex: 1, layout: 'left-right' }, { slotIndex: 2, layout: 'left-right' }], candidates: [part, part, part] } as unknown as RepView;
  const { container } = render(<AssemblyDrill rep={rep} disabled={false} answer={null} onAnswer={() => undefined} feedback={false} />);
  expect(screen.getByText('Part 1')).toBeVisible();
  expect(screen.getByText('Part 3')).toBeVisible();
  expect(container.querySelector('.assembly-slots')).toHaveClass('assembly-parts');
});

it('labels four same-layout slots by position and notes any enclosure slot', () => {
  const part = { id: 'component:kou', kind: 'component', track: 'hanzi', form: '口', label: '口', meaning: 'mouth', pinyin: null, mnemonic: null, mnemonicReviewed: false, strokePaths: null, strokeMedians: null, audioBasename: null };
  const make = (layouts: string[]) => ({ id: 'r1', position: 0, atom: { ...part, id: 'character:x', kind: 'character', form: '亮' }, audioUrl: null, writing: null, skill: 'assemble', drill: 'assemble', isNew: true, choices: [],
    slots: layouts.map((layout, slotIndex) => ({ slotIndex, layout })), candidates: layouts.map(() => part) }) as unknown as RepView;
  const four = render(<AssemblyDrill rep={make(['top-bottom', 'top-bottom', 'top-bottom', 'top-bottom'])} disabled={false} answer={null} onAnswer={() => undefined} feedback={false} />);
  for (const n of [1, 2, 3, 4]) expect(screen.getByText(`Part ${n}`)).toBeVisible();
  expect(four.container.querySelector('.assembly-slots')).toHaveClass('assembly-parts');
  four.unmount();
  render(<AssemblyDrill rep={make(['left-right', 'enclosure'])} disabled={false} answer={null} onAnswer={() => undefined} feedback={false} />);
  expect(screen.getByText('The opening direction is not available in this content.')).toBeVisible();
});

it('offers the character sound in session feedback only after answering a character recognition rep', async () => {
  const target = { ...atom('character:ming', '明'), kind: 'character' as const, label: '明', meaning: 'bright', pinyin: 'ming2', audioBasename: 'clip' };
  const rep = base({ atom: target, audioUrl: '/media/character%3Aming', choices: [{ id: 'character:ming', label: 'bright' }, { id: 'character:ri', label: 'sun' }] });
  vi.stubGlobal('fetch', vi.fn(async (_path: string, options?: RequestInit) => {
    if (options?.method === 'POST') return new Response(JSON.stringify({ correct: true, rating: 'good', provenance: 'verified', expected: 'bright', newlyUnlocked: [] }));
    return new Response(JSON.stringify({ id: 'session-1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [rep] }));
  }));
  render(<MemoryRouter initialEntries={['/session']}><Routes><Route path="/session" element={<SessionPage />} /></Routes></MemoryRouter>);
  fireEvent.click(await screen.findByRole('radio', { name: 'bright' }));
  expect(screen.queryByRole('button', { name: 'Play sound' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
  expect(await screen.findByText('Correct')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Play sound' })).toBeVisible();
  expect(document.querySelector('.session-feedback audio')).toHaveAttribute('src', '/media/character%3Aming');
});

it('offers no session feedback sound for a character recognition rep without audio', async () => {
  const target = { ...atom('character:ming', '明'), kind: 'character' as const, label: '明', meaning: 'bright', pinyin: 'ming2' };
  const rep = base({ atom: target, audioUrl: null, choices: [{ id: 'character:ming', label: 'bright' }, { id: 'character:ri', label: 'sun' }] });
  vi.stubGlobal('fetch', vi.fn(async (_path: string, options?: RequestInit) => {
    if (options?.method === 'POST') return new Response(JSON.stringify({ correct: true, rating: 'good', provenance: 'verified', expected: 'bright', newlyUnlocked: [] }));
    return new Response(JSON.stringify({ id: 'session-1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [rep] }));
  }));
  render(<MemoryRouter initialEntries={['/session']}><Routes><Route path="/session" element={<SessionPage />} /></Routes></MemoryRouter>);
  fireEvent.click(await screen.findByRole('radio', { name: 'bright' }));
  fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
  expect(await screen.findByText('Correct')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Play sound' })).toBeNull();
});
