import type { Point } from '@app/contracts';

const distance = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

function cleanStroke(points: readonly Point[]): Point[] {
  if (points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) return [];
  return points.filter((point, i) => i === 0 || distance(point, points[i - 1]!) > 0);
}

function strokeLength(points: readonly Point[]): number {
  return points.reduce((length, point, i) => length + (i ? distance(points[i - 1]!, point) : 0), 0);
}

/** Invalid or zero-length strokes have no samples. Neither input nor source coordinates are changed. */
export function resampleStroke(points: readonly Point[], count: number): Point[] {
  if (!Number.isSafeInteger(count) || count < 2) return [];
  const clean = cleanStroke(points);
  const length = strokeLength(clean);
  if (clean.length < 2 || !Number.isFinite(length) || length === 0) return [];
  const cumulative = [0];
  for (let i = 1; i < clean.length; i++) {
    cumulative.push(cumulative[i - 1]! + distance(clean[i - 1]!, clean[i]!));
  }
  let segment = 1;
  return Array.from({ length: count }, (_, i): Point => {
    if (i === 0) return [...clean[0]!];
    if (i === count - 1) return [...clean.at(-1)!];
    const target = length * i / (count - 1);
    while (segment < clean.length - 1 && cumulative[segment]! < target) segment++;
    const start = clean[segment - 1]!;
    const end = clean[segment]!;
    const fraction = (target - cumulative[segment - 1]!) / (cumulative[segment]! - cumulative[segment - 1]!);
    return [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction];
  });
}

/** Ordered, directed tracing comparison; thresholds are calibrated examples, not recognition accuracy. */
export function gradeWriting(
  expected: readonly (readonly Point[])[],
  actual: readonly (readonly Point[])[],
): boolean {
  if (expected.length === 0 || expected.length !== actual.length) return false;
  const references = expected.map(cleanStroke);
  const submitted = actual.map(cleanStroke);
  if ([...references, ...submitted].some(s => s.length < 2 || strokeLength(s) < 4 || !Number.isFinite(strokeLength(s)))) return false;
  const all = references.flat();
  const minX = Math.min(...all.map(p => p[0]));
  const minY = Math.min(...all.map(p => p[1]));
  const scale = Math.max(Math.max(...all.map(p => p[0])) - minX, Math.max(...all.map(p => p[1])) - minY, 128);
  const normalize = ([x, y]: Point): Point => [(x - minX) / scale, (y - minY) / scale];
  return references.every((reference, i) => {
    const stroke = submitted[i]!;
    const ratio = strokeLength(stroke) / strokeLength(reference);
    if (ratio < 0.55 || ratio > 1.8) return false;
    const want = resampleStroke(reference, 32).map(normalize);
    const got = resampleStroke(stroke, 32).map(normalize);
    const errors = want.map((point, j) => distance(point, got[j]!));
    if (errors[0]! > 0.16 || errors.at(-1)! > 0.16) return false;
    if (errors.reduce((sum, error) => sum + error, 0) / errors.length > 0.10 || Math.max(...errors) > 0.22) return false;
    const start = want[0]!;
    const end = want.at(-1)!;
    if (distance(start, end) > 0.08) {
      const actualStart = got[0]!;
      const actualEnd = got.at(-1)!;
      const dot = (end[0] - start[0]) * (actualEnd[0] - actualStart[0]) + (end[1] - start[1]) * (actualEnd[1] - actualStart[1]);
      if (dot <= 0) return false;
    }
    return true;
  });
}
