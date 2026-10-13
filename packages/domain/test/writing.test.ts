import { describe, expect, it } from 'vitest';
import type { Point } from '@app/contracts';
import calibration from './fixtures/writing-calibration.json';
import { gradeWriting, resampleStroke } from '../src/writing.js';
import { gradeAnswer } from '../src/index.js';

const samples = calibration.samples.map(sample => ({
  ...sample, medians: sample.medians as Point[][],
}));
const jitter = (strokes: Point[][]): Point[][] => strokes.map(stroke => stroke.map(
  ([x, y], i): Point => [x + (i % 2 ? 8 : -8), y + (i % 3 ? -8 : 8)],
));

describe('real-source writing calibration', () => {
  for (const sample of samples) {
    it(`${sample.name}: accepts canonical and deterministic 8-unit jitter`, () => {
      expect(gradeWriting(sample.medians, sample.medians)).toBe(true);
      expect(gradeWriting(sample.medians, jitter(sample.medians))).toBe(true);
    });
    it(`${sample.name}: rejects reversed direction, missing and duplicate strokes`, () => {
      expect(gradeWriting(sample.medians, sample.medians.map(s => [...s].reverse()))).toBe(false);
      expect(gradeWriting(sample.medians, sample.medians.slice(1))).toBe(false);
      expect(gradeWriting(sample.medians, [...sample.medians, sample.medians[0]!])).toBe(false);
    });
    if (sample.name.includes('hook')) {
      it(`${sample.name}: rejects a straightened hook`, () => {
        expect(gradeWriting(sample.medians, sample.medians.map(s => [s[0]!, s.at(-1)!]))).toBe(false);
      });
    }
  }
  it('rejects wrong stroke order', () => {
    const strokes = samples.find(s => s.name === 'ordered')!.medians;
    expect(gradeWriting(strokes, [...strokes].reverse())).toBe(false);
  });
  it('retains negative source coordinates', () => {
    expect(samples.find(s => s.name === 'negative-y')!.medians.flat().some(p => p[1] === -80)).toBe(true);
  });
});

describe('resampleStroke', () => {
  it('interpolates arc length, keeps endpoints, removes adjacent duplicates without mutation', () => {
    const points: Point[] = [[0, 0], [0, 0], [3, 0], [3, 4]];
    expect(resampleStroke(points, 8)).toEqual([[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [3, 4]]);
    expect(points).toHaveLength(4);
  });
  it('returns no samples for invalid count or degenerate/nonfinite geometry', () => {
    for (const count of [0, 1, 2.5, NaN, Infinity]) expect(resampleStroke([[0, 0], [10, 0]], count)).toEqual([]);
    for (const points of [[], [[1, 1]], [[1, 1], [1, 1]], [[0, 0], [Infinity, 0]]] as Point[][]) {
      expect(resampleStroke(points, 32)).toEqual([]);
    }
  });
});

describe('writing safety and whole-glyph alignment', () => {
  const strokes: Point[][] = [[[0, 0], [100, 0]], [[0, 100], [100, 100]]];
  it('rejects empty, tiny, degenerate and nonfinite strokes', () => {
    expect(gradeWriting([], [])).toBe(false);
    for (const bad of [[[10, 10], [10, 10]], [[0, 0], [3, 0]], [[0, 0], [NaN, 0]]] as Point[][]) {
      expect(gradeWriting([bad], [bad])).toBe(false);
      expect(gradeWriting([strokes[0]!], [bad])).toBe(false);
    }
  });
  it('accepts adjacent duplicate points but rejects translated or individually shifted strokes', () => {
    expect(gradeWriting(strokes, strokes.map(s => [s[0]!, ...s]))).toBe(true);
    expect(gradeWriting(strokes, strokes.map(s => s.map(([x, y]): Point => [x + 200, y])))).toBe(false);
    expect(gradeWriting(strokes, [strokes[0]!, strokes[1]!.map(([x, y]): Point => [x + 100, y])])).toBe(false);
  });
  it('rejects reverse traversal for loops', () => {
    const loop: Point[] = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]];
    expect(gradeWriting([loop], [loop])).toBe(true);
    expect(gradeWriting([loop], [[...loop].reverse()])).toBe(false);
  });
  it('compares arc length independently of input sampling density', () => {
    expect(gradeWriting(strokes, strokes.map(s => resampleStroke(s, 200)))).toBe(true);
  });
  it('rejects excessive retracing even when endpoints match', () => {
    expect(gradeWriting([strokes[0]!], [[[0, 0], [100, 0], [0, 0], [100, 0]]])).toBe(false);
  });
  it('credits only stroke answers with server reference medians', () => {
    const expected = { drill: 'write-strokes' as const, atomId: 'x', form: 'x', strokeMedians: strokes };
    expect(gradeAnswer(expected, { kind: 'strokes', strokes })).toEqual({ correct: true, provenance: 'verified', expected: 'x' });
    expect(gradeAnswer(expected, { kind: 'text', text: 'x' }).correct).toBe(false);
    expect(gradeAnswer(expected, { kind: 'speech', transcript: 'x' }).correct).toBe(false);
    expect(gradeAnswer({ ...expected, strokeMedians: undefined }, { kind: 'strokes', strokes }).correct).toBe(false);
  });
});
