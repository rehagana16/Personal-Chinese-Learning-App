import { useState } from 'react';
import type { Answer, RepView } from '@app/contracts';

type Props = { rep: RepView; disabled: boolean; answer: Answer | null; onAnswer: (answer: Answer) => void; feedback: boolean };
type Assignment = Record<number, string>;

function restored(rep: RepView, answer: Answer | null): Assignment {
  if (answer?.kind !== 'assembly') return {};
  const used = new Set<string>();
  const assigned: Assignment = {};
  for (const slot of answer.slots) {
    const index = rep.candidates.findIndex((candidate, candidateIndex) => candidate.id === slot.atomId && !used.has(`${rep.id}:${candidateIndex}`));
    if (index < 0) continue;
    const key = `${rep.id}:${index}`;
    assigned[slot.slotIndex] = key;
    used.add(key);
  }
  return assigned;
}

const pinyinLayouts = new Set<string>(['initial', 'final', 'tone']);

function slotLabel(layout: RepView['slots'][number]['layout'], index: number, count: number): string {
  if (layout === 'left-right') return count === 3 ? ['Left part', 'Middle part', 'Right part'][index]! : ['Left part', 'Right part'][index] ?? `Part ${index + 1}`;
  if (layout === 'top-bottom') return count === 3 ? ['Top part', 'Middle part', 'Bottom part'][index]! : ['Top part', 'Bottom part'][index] ?? `Part ${index + 1}`;
  if (layout === 'enclosure') return ['Outer part', 'Inner part'][index] ?? `Part ${index + 1}`;
  if (layout === 'stroke-seq') return `Stroke ${index + 1}`;
  return layout[0]!.toUpperCase() + layout.slice(1);
}

export function AssemblyDrill({ rep, disabled, answer, onAnswer }: Props): React.JSX.Element {
  const [assignments, setAssignments] = useState<Assignment>(() => restored(rep, answer));
  const [selected, setSelected] = useState<string | null>(null);
  const slots = [...rep.slots].sort((a, b) => a.slotIndex - b.slotIndex);
  const uniform = slots.every((slot) => slot.layout === slots[0]?.layout);
  const structural = slots.every((slot) => !pinyinLayouts.has(slot.layout) && slot.layout !== 'stroke-seq');
  const positional = structural && (!uniform || slots.length > 3);
  const layout = uniform ? slots[0]?.layout : undefined;
  const className = positional ? 'assembly-parts' : layout === 'left-right' ? 'assembly-row' : layout === 'top-bottom' ? 'assembly-column' : layout === 'stroke-seq' ? 'assembly-sequence' : 'assembly-parts';

  function update(next: Assignment): void {
    setAssignments(next);
    onAnswer({ kind: 'assembly', slots: slots.filter((slot) => next[slot.slotIndex]).map((slot) => ({ slotIndex: slot.slotIndex, atomId: rep.candidates[Number(next[slot.slotIndex]!.slice(`${rep.id}:`.length))]!.id })) });
  }
  function assign(slotIndex: number, tileKey: string): void {
    const next = { ...assignments };
    for (const [index, key] of Object.entries(next)) if (key === tileKey) delete next[Number(index)];
    next[slotIndex] = tileKey;
    update(next);
    setSelected(null);
  }
  function drop(event: React.DragEvent<HTMLButtonElement>, slotIndex: number): void {
    event.preventDefault();
    if (disabled) return;
    const key = event.dataTransfer.getData('text/plain');
    if (!rep.candidates.some((_, index) => `${rep.id}:${index}` === key)) return;
    assign(slotIndex, key);
  }

  return <div className="assembly-drill">
    <p>Build {rep.atom.form}. Select a tile, then choose its slot. You can also drag a tile.</p>
    <div className={`assembly-slots ${className}`} style={className === 'assembly-row' || className === 'assembly-parts' ? { gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` } : undefined}>{slots.map((slot, index) => {
      const label = positional ? `Part ${index + 1}` : slotLabel(slot.layout, index, slots.length);
      const key = assignments[slot.slotIndex];
      const tile = key ? rep.candidates[Number(key.slice(`${rep.id}:`.length))] : null;
      return <div className="assembly-slot" key={slot.slotIndex}><span>{label}</span><button type="button" disabled={disabled} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(event, slot.slotIndex)} aria-label={selected ? `Place in ${label}` : key ? `Remove from ${label}` : `Select tile for ${label}`} onClick={() => {
        if (selected) assign(slot.slotIndex, selected);
        else if (key) { const next = { ...assignments }; delete next[slot.slotIndex]; update(next); }
      }}>{tile?.form ?? 'Empty'}</button></div>;
    })}</div>
    {slots.some((slot) => slot.layout === 'enclosure') && <p className="study-note">The opening direction is not available in this content.</p>}
    <div className="assembly-tiles" aria-label="Available tiles">{rep.candidates.map((candidate, index) => {
      const key = `${rep.id}:${index}`;
      const used = Object.values(assignments).includes(key);
      return <button type="button" className="study-button" key={key} disabled={disabled || used} aria-label={`Select tile ${index + 1}: ${candidate.form}`} aria-pressed={selected === key} draggable={!disabled && !used} onDragStart={(event) => event.dataTransfer.setData('text/plain', key)} onClick={() => setSelected(key)}>{candidate.form}</button>;
    })}</div>
  </div>;
}
