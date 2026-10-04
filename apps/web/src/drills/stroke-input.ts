import type { Point } from '@app/contracts';
import { resampleStroke } from '@app/domain';

/** Convert a viewport pointer position through the source group's inverse CTM. */
export function clientPoint(svg: SVGGraphicsElement, clientX: number, clientY: number): Point | null {
  try {
    const inverse = svg.getScreenCTM()?.inverse();
    if (!inverse) return null;
    const x = inverse.a * clientX + inverse.c * clientY + inverse.e;
    const y = inverse.b * clientX + inverse.d * clientY + inverse.f;
    return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) <= 4096 && Math.abs(y) <= 4096 ? [x, y] : null;
  } catch {
    return null;
  }
}

/** Bound a captured gesture while preserving its endpoints and travelled shape. */
export function sampleStroke(points: Point[], count = 256): Point[] {
  return points.length <= count ? points : resampleStroke(points, count);
}
