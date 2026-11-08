import { describe, expect, it } from 'vitest';
import { buildQueue, orderNewItems, type DueItem, type FrontierItem } from '../src/index.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

function due(atomId: string, skill: 'recognize' | 'write', minutesAgo: number): DueItem {
  return { atomId, skill, dueAt: new Date(NOW.getTime() - minutesAgo * 60_000) };
}

function frontier(atomId: string, rank: number, track: 'hanzi' | 'pinyin', introducedBy: string | null = null): FrontierItem {
  return { atomId, skill: 'recognize', rank, introducedBy, track, kind: 'component' };
}

describe('buildQueue', () => {
  it('returns nothing when there is nothing due and no budget', () => {
    expect(buildQueue({ now: NOW, due: [], frontier: [], newBudget: 0, overdueCap: 60 })).toEqual([]);
  });

  it('puts overdue reviews before new atoms', () => {
    const queue = buildQueue({
      now: NOW,
      due: [due('stroke:heng', 'write', 30)],
      frontier: [frontier('component:ri', 1, 'hanzi')],
      newBudget: 8,
      overdueCap: 60,
    });

    expect(queue).toHaveLength(2);
    expect(queue[0]).toMatchObject({ atomId: 'stroke:heng', isNew: false });
    expect(queue[1]).toMatchObject({ atomId: 'component:ri', isNew: true });
  });

  it('orders overdue reviews oldest first', () => {
    const queue = buildQueue({
      now: NOW,
      due: [due('b', 'write', 10), due('a', 'write', 90), due('c', 'write', 50)],
      frontier: [],
      newBudget: 0,
      overdueCap: 60,
    });

    expect(queue.map((item) => item.atomId)).toEqual(['a', 'c', 'b']);
  });

  it('caps the overdue block so a large backlog is not an unfinishable session', () => {
    const many = Array.from({ length: 100 }, (_, i) => due(`atom:${i}`, 'write', 100 - i));

    const queue = buildQueue({ now: NOW, due: many, frontier: [], newBudget: 0, overdueCap: 60 });

    expect(queue).toHaveLength(60);
    expect(queue[0]?.atomId).toBe('atom:0');
  });

  it('honours the new-atom budget', () => {
    const wide = Array.from({ length: 20 }, (_, i) => frontier(`atom:${i}`, 1, 'hanzi'));

    expect(buildQueue({ now: NOW, due: [], frontier: wide, newBudget: 3, overdueCap: 60 })).toHaveLength(3);
  });

  it('introduces shallower atoms first so parts precede wholes', () => {
    const queue = buildQueue({
      now: NOW,
      due: [],
      frontier: [
        frontier('character:ming', 3, 'hanzi'),
        frontier('stroke:heng', 1, 'hanzi'),
        frontier('component:ri', 2, 'hanzi'),
      ],
      newBudget: 2,
      overdueCap: 60,
    });

    expect(queue.map((item) => item.atomId)).toEqual(['stroke:heng', 'component:ri']);
  });

  it('schedules hear but keeps say unscheduled', () => {
    const queue = buildQueue({
      now: NOW,
      due: [
        { atomId: 'initial:x', skill: 'hear', dueAt: new Date(NOW.getTime() - 60_000) },
        { atomId: 'final:iang', skill: 'say', dueAt: new Date(NOW.getTime() - 60_000) },
        due('stroke:heng', 'write', 30),
      ],
      frontier: [{ atomId: 'tone:2', skill: 'hear', rank: 1, introducedBy: null, track: 'pinyin', kind: 'tone' }],
      newBudget: 8,
      overdueCap: 60,
    });

    expect(queue.map((item) => item.atomId)).toEqual(['stroke:heng', 'initial:x', 'tone:2']);
  });

  it('leaves items that are not yet due out of the queue', () => {
    const queue = buildQueue({
      now: NOW,
      due: [{ atomId: 'stroke:heng', skill: 'write', dueAt: new Date(NOW.getTime() + 60_000) }],
      frontier: [],
      newBudget: 0,
      overdueCap: 60,
    });

    expect(queue).toEqual([]);
  });

  it('is deterministic: the same input yields the same order', () => {
    const input = {
      now: NOW,
      due: [due('a', 'write', 10), due('b', 'recognize', 20)],
      frontier: [frontier('c', 1, 'hanzi'), frontier('d', 1, 'pinyin')],
      newBudget: 8,
      overdueCap: 60,
    };

    expect(buildQueue(input)).toEqual(buildQueue(input));
  });
});

describe('orderNewItems', () => {
  it('orders by rank, not by ID', () => {
    const items = [frontier('a', 2, 'hanzi'), frontier('b', 0, 'hanzi'), frontier('c', 1, 'hanzi')];
    expect(orderNewItems(items, new Set()).map((item) => item.atomId)).toEqual(['b', 'c', 'a']);
  });

  it('holds a sound back until its character has started', () => {
    const items = [frontier('stroke:horizontal', 0, 'hanzi'), frontier('final:i', 2, 'pinyin', 'character:yi')];
    expect(orderNewItems(items, new Set()).map((item) => item.atomId)).toEqual(['stroke:horizontal']);
    expect(orderNewItems(items, new Set(['character:yi'])).map((item) => item.atomId)).toEqual(['stroke:horizontal', 'final:i']);
  });

  it('applies the same rule inside buildQueue', () => {
    const queue = buildQueue({ now: NOW, due: [], frontier: [frontier('final:i', 0, 'pinyin', 'character:yi'), frontier('stroke:x', 1, 'hanzi')], newBudget: 8, overdueCap: 60 });
    expect(queue.map((item) => item.atomId)).toEqual(['stroke:x']);
  });
});
