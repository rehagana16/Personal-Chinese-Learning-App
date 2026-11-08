import { describe, expect, it } from 'vitest';
import { buildGraph } from '@app/domain';
import type { Composition } from '@app/contracts';
import { findStrokeContext } from '../src/session/stroke-context.js';

const edge = (childId: string, parentId: string): Composition => ({
  childId, parentId, slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['recognize'],
});
const atoms = [
  { id: 'stroke:h', kind: 'stroke', form: 'h', label: 'horizontal', meaning: 'horizontal', pinyin: null, rank: 1 },
  { id: 'component:a', kind: 'component', form: 'a', label: 'a', meaning: null, pinyin: null, rank: 2 },
  { id: 'character:late', kind: 'character', form: '二', label: '二', meaning: 'two', pinyin: 'er4', rank: 5 },
  { id: 'character:early', kind: 'character', form: '一', label: '一', meaning: 'one', pinyin: 'yi1', rank: 3 },
];

describe('meaningful stroke context', () => {
  it('selects the earliest ranked meaningful character and returns the real path', () => {
    const graph = buildGraph([edge('stroke:h', 'character:late'), edge('stroke:h', 'component:a'), edge('component:a', 'character:early')]);
    expect(findStrokeContext('stroke:h', atoms, graph)).toEqual({
      character: atoms[3], path: [atoms[0], atoms[1], atoms[3]],
    });
  });

  it('handles cycles, missing meanings and absent examples', () => {
    const graph = buildGraph([edge('stroke:h', 'component:a'), edge('component:a', 'stroke:h')]);
    expect(findStrokeContext('stroke:h', atoms, graph)).toBeNull();
    expect(findStrokeContext('missing', atoms, graph)).toBeNull();
  });
});
