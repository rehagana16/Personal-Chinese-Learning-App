export function writingAvailable(): boolean {
  return typeof PointerEvent !== 'undefined' && typeof SVGSVGElement !== 'undefined'
    && typeof SVGElement !== 'undefined' && typeof SVGGraphicsElement !== 'undefined'
    && typeof SVGSVGElement.prototype.createSVGPoint === 'function'
    && typeof SVGGraphicsElement.prototype.getScreenCTM === 'function'
    && typeof SVGElement.prototype.setPointerCapture === 'function';
}
