import { useEffect, useRef, useState } from 'react';
import type { Point, RepView, SampledStrokes } from '@app/contracts';
import { clientPoint, sampleStroke } from './stroke-input.js';

type Props = { rep: Pick<RepView, 'id' | 'writing'> & Partial<Pick<RepView, 'atom'>>; instruction?: string; disabled: boolean; value: SampledStrokes; onChange: (value: SampledStrokes) => void; onDrawingChange?: (drawing: boolean) => void; selfCheck?: boolean };
type Active = { pointerId: number; points: Point[]; target: SVGSVGElement };

function path(points: readonly Point[]): string {
  return points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join(' ');
}

export function WritingDrill({ rep, instruction, disabled, value, onChange, onDrawingChange, selfCheck = false }: Props): React.JSX.Element {
  const prompt = rep.writing;
  const group = useRef<SVGGElement>(null);
  const active = useRef<Active | null>(null);
  const [draft, setDraft] = useState<Point[]>([]);
  const [guidance, setGuidance] = useState('');

  function cancel(): void {
    const captured = active.current;
    active.current = null;
    if (captured?.target.hasPointerCapture(captured.pointerId)) {
      captured.target.releasePointerCapture(captured.pointerId);
    }
    setDraft([]);
    onDrawingChange?.(false);
  }

  useEffect(() => { if (disabled) cancel(); }, [disabled]);
  useEffect(() => { cancel(); setGuidance(''); }, [rep.id]);

  function point(event: React.PointerEvent<SVGSVGElement>): Point | null {
    return group.current ? clientPoint(group.current, event.clientX, event.clientY) : null;
  }

  function start(event: React.PointerEvent<SVGSVGElement>): void {
    if (disabled || active.current || !event.isPrimary) return;
    if (value.length >= 32) { setGuidance('Maximum 32 strokes. Use Undo stroke or Clear drawing.'); return; }
    const first = point(event);
    if (!first) { setGuidance('Could not locate this pointer on the writing surface. Try again.'); return; }
    active.current = { pointerId: event.pointerId, points: [first], target: event.currentTarget };
    setDraft([first]);
    onDrawingChange?.(true);
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { cancel(); setGuidance('Pointer capture failed. Try drawing again.'); }
  }

  function move(event: React.PointerEvent<SVGSVGElement>): void {
    if (disabled || active.current?.pointerId !== event.pointerId) return;
    const next = point(event);
    if (!next) { cancel(); setGuidance('Gesture moved outside supported coordinates. Draw again.'); return; }
    active.current.points.push(next);
    setDraft([...active.current.points]);
  }

  function finish(event: React.PointerEvent<SVGSVGElement>): void {
    if (active.current?.pointerId !== event.pointerId) return;
    const points = active.current.points;
    const last = point(event);
    if (last) points.push(last);
    cancel();
    if (disabled || !last) { setGuidance('Gesture could not be completed. Draw again.'); return; }
    const length = points.reduce((total, p, index) => total + (index ? Math.hypot(p[0] - points[index - 1]![0], p[1] - points[index - 1]![1]) : 0), 0);
    if (length < 4) { setGuidance('Stroke too short. Draw a longer stroke.'); return; }
    if (value.length >= 32) { setGuidance('Maximum 32 strokes. Use Undo stroke or Clear drawing.'); return; }
    onChange([...value, sampleStroke(points)]);
    setGuidance(selfCheck ? 'Stroke added. Show the model when finished.' : 'Stroke added. Submit when finished, or use Undo stroke to revise.');
  }

  function interrupted(event: React.PointerEvent<SVGSVGElement>): void {
    if (active.current?.pointerId !== event.pointerId) return;
    cancel();
    setGuidance('Gesture cancelled. Completed strokes are still here.');
  }

  if (!prompt) return <p role="alert">Writing reference is unavailable for this rep.</p>;
  const [x, y, width, height] = prompt.viewBox;
  const lines = [...value, draft].filter((stroke) => stroke.length >= 2);
  return <div className="writing-drill">
    <p>{instruction ?? (prompt.mode === 'trace' ? 'Trace the guide from first point to last point.'
      : rep.atom ? `Recall ${rep.atom.meaning ?? rep.atom.label}${rep.atom.pinyin ? ` (${rep.atom.pinyin})` : ''}. Draw from memory.`
        : 'Draw from memory.')}</p>
    {prompt.representative && <p className="study-note">Representative stroke example</p>}
    <svg className="writing-surface" aria-label="Writing surface" role="img" viewBox={`${x} ${y} ${width} ${height}`} onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={interrupted} onLostPointerCapture={interrupted}>
      <rect x={x} y={y} width={width} height={height} className="writing-paper" />
      <g transform="scale(1,-1)" ref={group} data-testid="source-geometry">
        {prompt.mode === 'trace' && <g data-testid="canonical-outlines" className="writing-guide">{prompt.paths.map((shape, index) => <path key={index} d={shape} />)}{prompt.medians.map((median, index) => <g key={index}><circle cx={median[0]![0]} cy={median[0]![1]} r="12" /><path d={path(median)} fill="none" markerEnd="url(#writing-direction)" /></g>)}</g>}
        <g className="writing-ink">{lines.map((stroke, index) => <path key={index} d={path(stroke)} />)}</g>
      </g>
      <defs><marker id="writing-direction" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" /></marker></defs>
    </svg>
    <p role="status" className="study-note">{guidance || (selfCheck
      ? 'Draw first, then show the model to check your work.'
      : 'Draw each stroke in order. Your drawing is checked when you submit.')}</p>
    <div className="writing-actions"><button className="study-button" type="button" aria-label="Undo stroke" disabled={disabled || value.length === 0 || !!active.current} onClick={() => onChange(value.slice(0, -1))}>Undo stroke</button><button className="study-button" type="button" aria-label="Clear drawing" disabled={disabled || value.length === 0 || !!active.current} onClick={() => onChange([])}>Clear drawing</button></div>
  </div>;
}
