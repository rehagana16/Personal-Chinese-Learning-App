import { describe, expect, it } from 'vitest';
import { buildGraph, computeNewlyUnlocked, dependentsOf, isUnlocked } from '../src/index.js';
import { fixtureEdges, masteredSet } from './fixture.js';

const graph = buildGraph(fixtureEdges);

describe('isUnlocked', () => {
  it('unlocks an atom with no parts, which is how a fresh profile gets anything to do', () => {
    expect(isUnlocked('stroke:heng', graph, masteredSet([]))).toBe(true);
    expect(isUnlocked('initial:x', graph, masteredSet([]))).toBe(true);
  });

  it('locks a component until every one of its strokes is mastered at write', () => {
    const oneStroke = masteredSet(['stroke:shu:write']);
    expect(isUnlocked('component:ri', graph, oneStroke)).toBe(false);

    const bothStrokes = masteredSet(['stroke:shu:write', 'stroke:heng:write']);
    expect(isUnlocked('component:ri', graph, bothStrokes)).toBe(true);
  });

  it('locks a character until both components are mastered at every required skill', () => {
    const partial = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
    ]);
    expect(isUnlocked('character:ming', graph, partial)).toBe(false);

    const complete = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
      'component:yue:write',
    ]);
    expect(isUnlocked('character:ming', graph, complete)).toBe(true);
  });

  it('gates on the specific skill an edge requires, not on any mastery at all', () => {
    const wrongSkill = masteredSet([
      'component:ri:recognize',
      'component:ri:hear',
      'component:yue:recognize',
      'component:yue:hear',
    ]);
    expect(isUnlocked('character:ming', graph, wrongSkill)).toBe(false);
  });

  it('applies the identical rule to a pinyin syllable', () => {
    const twoOfThree = masteredSet(['initial:x:hear', 'final:iang:hear']);
    expect(isUnlocked('syllable:xiang3', graph, twoOfThree)).toBe(false);

    const allThree = masteredSet(['initial:x:hear', 'final:iang:hear', 'tone:3:hear']);
    expect(isUnlocked('syllable:xiang3', graph, allThree)).toBe(true);
  });
});

describe('dependentsOf', () => {
  it('lists the parents that a given atom feeds into', () => {
    expect(dependentsOf('stroke:heng', graph)).toEqual(['component:ri']);
    expect(dependentsOf('component:yue', graph)).toEqual(['character:ming']);
    expect(dependentsOf('character:ming', graph)).toEqual([]);
  });
});

describe('computeNewlyUnlocked', () => {
  it('reports a parent that the latest mastery just opened up', () => {
    const mastered = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
      'component:yue:write',
    ]);

    const unlocked = computeNewlyUnlocked('component:yue', graph, mastered, () => false);
    expect(unlocked).toEqual(['character:ming']);
  });

  it('does not re-report a parent that was already unlocked', () => {
    const mastered = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
      'component:yue:write',
    ]);

    const unlocked = computeNewlyUnlocked(
      'component:yue',
      graph,
      mastered,
      (atomId) => atomId === 'character:ming',
    );
    expect(unlocked).toEqual([]);
  });

  it('reports nothing when the parent still has an unmastered sibling part', () => {
    const mastered = masteredSet(['component:yue:recognize', 'component:yue:write']);
    expect(computeNewlyUnlocked('component:yue', graph, mastered, () => false)).toEqual([]);
  });

  it('reports a parent only once even though the atom feeds several of its slots', () => {
    const selfEdges = buildGraph([
      {
        parentId: 'component:double',
        childId: 'stroke:heng',
        slotIndex: 0,
        layout: 'stroke-seq',
        requiredSkills: ['write'],
      },
      {
        parentId: 'component:double',
        childId: 'stroke:heng',
        slotIndex: 1,
        layout: 'stroke-seq',
        requiredSkills: ['write'],
      },
    ]);

    const mastered = masteredSet(['stroke:heng:write']);
    expect(computeNewlyUnlocked('stroke:heng', selfEdges, mastered, () => false)).toEqual([
      'component:double',
    ]);
  });
});
