import { describe, expect, it } from 'vitest';
import {
  progressNeighborhoodQuerySchema,
  progressNeighborhoodSchema,
  progressPageSchema,
  progressQuerySchema,
} from '../src/index.js';

const atom = {
  id: 'character:ri', kind: 'character', track: 'hanzi', form: '日', label: '日',
  meaning: 'sun', pinyin: 'rì',
};
const focus = { atom, state: 'unlocked', frontier: true };
const counts = { total: 1, locked: 0, unlocked: 1, mastered: 0, frontier: 1 };
const page = {
  digest: null, observedAt: '2026-10-14T00:00:00.000Z', counts, filteredCounts: counts,
  items: [focus], nextCursor: null,
};
const child = { ...atom, id: 'component:ri', kind: 'component' };
const edge = {
  parentId: atom.id, childId: child.id, slotIndex: 0, layout: 'left-right',
  requiredSkills: ['recognize'], satisfied: false,
};
const neighborhood = {
  digest: null, observedAt: page.observedAt, focus,
  skills: [{ skill: 'recognize', started: false, mastered: false }],
  nodes: [focus, { atom: child, state: 'locked', frontier: false }],
  parts: { items: [], total: 0, nextCursor: null },
  builds: { items: [edge], total: 1, nextCursor: null },
};

describe('progress contracts', () => {
  it('bounds pages and edge occurrences', () => {
    expect(progressPageSchema.safeParse({ ...page, items: [] }).success).toBe(true);
    const catalogItems = Array.from({ length: 51 }, (_, index) => ({
      ...focus, atom: { ...atom, id: `atom:${index}` },
    }));
    const catalogCounts = { total: 51, locked: 0, unlocked: 51, mastered: 0, frontier: 51 };
    expect(progressPageSchema.safeParse({ ...page, counts: catalogCounts, filteredCounts: catalogCounts, items: catalogItems.slice(0, 50) }).success).toBe(true);
    expect(progressPageSchema.safeParse({ ...page, counts: catalogCounts, filteredCounts: catalogCounts, items: catalogItems }).success).toBe(false);
    expect(progressPageSchema.safeParse({ ...page, counts: { ...counts, total: 2 } }).success).toBe(false);
    const lockedCounts = { total: 1, locked: 1, unlocked: 0, mastered: 0, frontier: 0 };
    expect(progressPageSchema.safeParse({ ...page, counts: lockedCounts, filteredCounts: lockedCounts }).success).toBe(false);
    expect(progressPageSchema.safeParse({ ...page, extra: true }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse(neighborhood).success).toBe(true);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, parts: { items: [], total: 0, nextCursor: null }, builds: { items: [], total: 0, nextCursor: null }, nodes: [focus] }).success).toBe(true);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, builds: { items: Array(25).fill(edge), total: 25, nextCursor: null } }).success).toBe(false);
    const nodes = [focus, neighborhood.nodes[1], ...Array.from({ length: 48 }, (_, index) => ({
      ...focus, atom: { ...atom, id: `atom:${index}` },
    }))];
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, nodes: nodes.slice(0, 49) }).success).toBe(true);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, nodes }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, nodes: [focus, focus] }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, nodes: [{ ...focus, state: 'mastered', frontier: false }, neighborhood.nodes[1]] }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, nodes: [{ ...focus, atom: child }] }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, nodes: [focus] }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, skills: [{ skill: 'say', started: false, mastered: false }] }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, builds: { items: [{ ...edge, requiredSkills: ['say'] }], total: 1, nextCursor: null } }).success).toBe(false);
    expect(progressNeighborhoodSchema.safeParse({ ...neighborhood, builds: { items: [{ ...edge, requiredSkills: Array(5).fill('recognize') }], total: 1, nextCursor: null } }).success).toBe(false);
  });

  it('rejects unsafe queries', () => {
    expect(progressQuerySchema.parse({})).toEqual({ track: 'all', state: 'unlocked', limit: 50 });
    expect(progressNeighborhoodQuerySchema.parse({})).toEqual({ limit: 24 });
    expect(progressQuerySchema.parse({ limit: '7', track: 'hanzi', state: 'mastered' }).limit).toBe(7);
    for (const limit of ['0', '-1', '1.5', '51', '', 'Infinity', 'NaN', true]) {
      expect(progressQuerySchema.safeParse({ limit }).success).toBe(false);
    }
    for (const limit of ['0', '1.5', '25']) {
      expect(progressNeighborhoodQuerySchema.safeParse({ limit }).success).toBe(false);
    }
    expect(progressQuerySchema.safeParse({ track: 'say' }).success).toBe(false);
    expect(progressQuerySchema.safeParse({ state: 'new' }).success).toBe(false);
    expect(progressQuerySchema.safeParse({ surprise: 'yes' }).success).toBe(false);
    expect(progressNeighborhoodQuerySchema.safeParse({ partsCursor: 'x'.repeat(1025) }).success).toBe(false);
    expect(progressNeighborhoodQuerySchema.safeParse({ buildsCursor: '' }).success).toBe(false);
    expect(progressPageSchema.safeParse({ ...page, nextCursor: 'x'.repeat(1025) }).success).toBe(false);
  });
});
