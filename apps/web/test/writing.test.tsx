import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Point, RepView, SampledStrokes } from '@app/contracts';
import { MemoryRouter, Route, Routes } from 'react-router';
import { clientPoint } from '../src/drills/stroke-input.js';
import { WritingDrill } from '../src/drills/writing.js';
import { SessionPage } from '../src/pages/session.js';

const rep = (mode: 'trace' | 'recall', representative = false): RepView => ({
  id: 'r1', position: 0, atom: { id: 'stroke:heng', kind: 'stroke', track: 'hanzi', form: '一', label: 'horizontal', meaning: null, pinyin: null, mnemonic: null, mnemonicReviewed: false, strokePaths: null, strokeMedians: null, audioBasename: null },
  audioUrl: null, skill: 'write', drill: 'write-strokes', isNew: true, choices: [], slots: [], candidates: [],
  writing: { mode, representative, paths: ['M 0 0 L 100 0'], medians: [[[0, 0], [100, 0]]], viewBox: [0, 0, 1024, 1024] },
});

function pointer(element: Element, type: string, id: number, x: number, y: number): void {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, { pointerId: id, isPrimary: true, clientX: x, clientY: y });
  fireEvent(element, event);
}

function setup(value: SampledStrokes = [], mode: 'trace' | 'recall' = 'trace') {
  const onChange = vi.fn();
  const view = render(<WritingDrill rep={rep(mode, true)} disabled={false} value={value} onChange={onChange} />);
  const surface = screen.getByLabelText('Writing surface');
  Object.assign(surface, { setPointerCapture: vi.fn(), hasPointerCapture: vi.fn(() => true), releasePointerCapture: vi.fn() });
  const group = view.container.querySelector('[data-testid="source-geometry"]') as SVGGraphicsElement;
  Object.assign(group, { getScreenCTM: () => ({ inverse: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }) });
  return { ...view, surface, group, onChange };
}

afterEach(() => cleanup());

it('uses inverse group CTM once, including negative source y', () => {
  const group = { getScreenCTM: () => ({ inverse: () => ({ a: 1, b: 0, c: 0, d: -1, e: 0, f: 0 }) }) } as unknown as SVGGraphicsElement;
  expect(clientPoint(group, 33, 80)).toEqual([33, -80]);
  expect(clientPoint({ getScreenCTM: () => null } as unknown as SVGGraphicsElement, 1, 2)).toBeNull();
  expect(clientPoint({ getScreenCTM: () => ({ inverse: () => { throw new Error('singular'); } }) } as unknown as SVGGraphicsElement, 1, 2)).toBeNull();
});

it('keeps finished strokes on cancellation, ignores second pointer, and supports undo', () => {
  const completed: SampledStrokes = [[[10, 10], [20, 20]]];
  const { surface, onChange, rerender } = setup(completed);
  pointer(surface, 'pointerdown', 1, 1, 1);
  pointer(surface, 'pointerdown', 2, 40, 40);
  pointer(surface, 'pointermove', 2, 50, 50);
  const loss = new Event('lostpointercapture', { bubbles: true });
  Object.assign(loss, { pointerId: 1 });
  fireEvent(surface, loss);
  expect(onChange).not.toHaveBeenCalled();
  rerender(<WritingDrill rep={rep('trace', true)} disabled={false} value={completed} onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Undo stroke' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Undo stroke' }));
  expect(onChange.mock.lastCall?.[0]).toEqual([]);
});

it('reads the current CTM after a resize and keeps completed strokes after cancellation', () => {
  const { surface, group, onChange, rerender } = setup();
  pointer(surface, 'pointerdown', 1, 10, 10);
  pointer(surface, 'pointermove', 1, 20, 20);
  pointer(surface, 'pointerup', 1, 30, 30);
  const completed = onChange.mock.lastCall?.[0] as SampledStrokes;
  expect(completed).toEqual([[[10, 10], [20, 20], [30, 30]]]);
  rerender(<WritingDrill rep={rep('trace', true)} disabled={false} value={completed} onChange={onChange} />);
  Object.assign(group, { getScreenCTM: () => ({ inverse: () => ({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }) }) });
  pointer(surface, 'pointerdown', 2, 10, 10);
  pointer(surface, 'pointermove', 2, 20, 20);
  pointer(surface, 'pointercancel', 2, 30, 30);
  expect(onChange.mock.lastCall?.[0]).toEqual(completed);
  pointer(surface, 'pointerdown', 3, 10, 10);
  pointer(surface, 'pointerup', 3, 20, 20);
  expect(onChange.mock.lastCall?.[0][1]).toEqual([[20, 20], [40, 40]]);
});

it('resamples large captures to 256 endpoints and rejects taps', () => {
  const { surface, onChange } = setup();
  pointer(surface, 'pointerdown', 1, 0, 0);
  pointer(surface, 'pointerup', 1, 0, 0);
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole('status')).toHaveTextContent('Stroke too short');
  pointer(surface, 'pointerdown', 2, 0, 0);
  for (let x = 1; x <= 300; x++) pointer(surface, 'pointermove', 2, x, 0);
  pointer(surface, 'pointerup', 2, 301, 0);
  expect(onChange.mock.lastCall?.[0][0]).toHaveLength(256);
  expect(onChange.mock.lastCall?.[0][0][0]).toEqual([0, 0]);
  expect(onChange.mock.lastCall?.[0][0][255]).toEqual([301, 0]);
});

it('blocks a 33rd stroke and disabled input with visible guidance', () => {
  const full = Array.from({ length: 32 }, (): Point[] => [[0, 0], [10, 0]]);
  const { surface, onChange, rerender } = setup(full);
  pointer(surface, 'pointerdown', 1, 0, 0);
  expect(screen.getByRole('status')).toHaveTextContent('Maximum 32 strokes');
  expect(onChange).not.toHaveBeenCalled();
  rerender(<WritingDrill rep={rep('trace', true)} disabled={true} value={[]} onChange={onChange} />);
  pointer(surface, 'pointerdown', 2, 0, 0);
  pointer(surface, 'pointerup', 2, 20, 0);
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Undo stroke' })).toBeDisabled();
});

it('drops an active gesture when disabled but keeps completed strokes', () => {
  const complete: SampledStrokes = [[[1, 1], [20, 20]]];
  const onDrawingChange = vi.fn();
  const { surface, onChange, rerender } = setup(complete);
  rerender(<WritingDrill rep={rep('trace', true)} disabled={false} value={complete} onChange={onChange} onDrawingChange={onDrawingChange} />);
  pointer(surface, 'pointerdown', 1, 10, 10);
  expect(onDrawingChange).toHaveBeenLastCalledWith(true);
  rerender(<WritingDrill rep={rep('trace', true)} disabled={true} value={complete} onChange={onChange} onDrawingChange={onDrawingChange} />);
  expect(surface.releasePointerCapture).toHaveBeenCalledWith(1);
  expect(onDrawingChange).toHaveBeenLastCalledWith(false);
  pointer(surface, 'pointerup', 1, 30, 30);
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Undo stroke' })).toBeDisabled();
});

it('keeps strokes and effort when a lost POST response needs explicit retry', async () => {
  const originalPoint = Object.getOwnPropertyDescriptor(SVGSVGElement.prototype, 'createSVGPoint');
  const originalMatrix = Object.getOwnPropertyDescriptor(SVGElement.prototype, 'getScreenCTM');
  const originalCapture = Object.getOwnPropertyDescriptor(SVGElement.prototype, 'setPointerCapture');
  const originalHasCapture = Object.getOwnPropertyDescriptor(SVGElement.prototype, 'hasPointerCapture');
  const originalRelease = Object.getOwnPropertyDescriptor(SVGElement.prototype, 'releasePointerCapture');
  Object.defineProperty(SVGSVGElement.prototype, 'createSVGPoint', { configurable: true, value: () => ({}) });
  Object.defineProperty(SVGElement.prototype, 'getScreenCTM', { configurable: true, value: () => ({ inverse: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }) });
  Object.defineProperty(SVGElement.prototype, 'setPointerCapture', { configurable: true, value: () => {} });
  Object.defineProperty(SVGElement.prototype, 'hasPointerCapture', { configurable: true, value: () => true });
  Object.defineProperty(SVGElement.prototype, 'releasePointerCapture', { configurable: true, value: () => {} });
  vi.stubGlobal('SVGGraphicsElement', SVGElement);
  vi.stubGlobal('PointerEvent', Event);
  const session = { id: 's1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [rep('trace')] };
  const posts: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    if (options?.method === 'POST') { posts.push(JSON.parse(options.body as string)); throw new Error('lost'); }
    if (url.endsWith('/r1')) return new Response(JSON.stringify({ sessionId: 's1', repId: 'r1', status: 'pending', correct: null, rating: null, provenance: null, answeredAt: null, sessionCompletedAt: null }));
    return new Response(JSON.stringify(session));
  }));
  try {
    render(<MemoryRouter initialEntries={['/session']}><Routes><Route path="/session" element={<SessionPage />} /></Routes></MemoryRouter>);
    const surface = await screen.findByLabelText('Writing surface');
    fireEvent.change(screen.getByLabelText('Effort'), { target: { value: 'easy' } });
    pointer(surface, 'pointerdown', 1, 10, 10);
    expect(screen.getByRole('button', { name: 'Submit answer' })).toBeDisabled();
    pointer(surface, 'pointerup', 1, 30, 30);
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }));
    await screen.findByRole('button', { name: 'Retry same answer' });
    expect(screen.getByText('The answer is still pending. Retry explicitly with the same answer and effort.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Retry same answer' }));
    await waitFor(() => expect(posts).toHaveLength(2));
    expect(posts[0]).toEqual({ answer: { kind: 'strokes', strokes: [[[10, 10], [30, 30]]] }, effort: 'easy' });
    expect(posts[1]).toEqual(posts[0]);
  } finally {
    for (const [target, name, descriptor] of [[SVGSVGElement.prototype, 'createSVGPoint', originalPoint], [SVGElement.prototype, 'getScreenCTM', originalMatrix], [SVGElement.prototype, 'setPointerCapture', originalCapture], [SVGElement.prototype, 'hasPointerCapture', originalHasCapture], [SVGElement.prototype, 'releasePointerCapture', originalRelease]] as const) {
      if (descriptor) Object.defineProperty(target, name, descriptor);
      else Reflect.deleteProperty(target, name);
    }
    vi.unstubAllGlobals();
  }
});

it('hides outlines during recall and labels representative geometry', () => {
  setup([], 'recall');
  expect(screen.queryByTestId('canonical-outlines')).toBeNull();
  expect(screen.getByText('Representative stroke example')).toBeVisible();
});
