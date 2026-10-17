import type { AtomSummary } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { buildGraph, classifyProgress, type ProgressReview } from '../src/index.js';

const root: AtomSummary = {
  id: 'stroke:heng', kind: 'stroke', track: 'hanzi', form: '一', label: 'heng',
  meaning: null, pinyin: null,
};
const whole: AtomSummary = {
  id: 'component:two-heng', kind: 'component', track: 'hanzi', form: '二', label: 'two heng',
  meaning: null, pinyin: null,
};
const initial: AtomSummary = {
  id: 'initial:x', kind: 'initial', track: 'pinyin', form: 'x', label: 'x',
  meaning: null, pinyin: null,
};
const graph = buildGraph([
  { parentId: whole.id, childId: root.id, slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['recognize'] },
  { parentId: whole.id, childId: root.id, slotIndex: 1, layout: 'stroke-seq', requiredSkills: ['write'] },
]);
const mastered = (atomId: string, skill: ProgressReview['skill']): ProgressReview => ({
  atomId, skill, verifiedSuccesses: 2, intervalDays: 1,
});

describe('classifyProgress', () => {
  it('classifies partial mastery and prerequisite relapse', () => {
    const atoms = [root, whole, initial];
    const fresh = classifyProgress(atoms, graph, []);
    expect(fresh.atoms.map(({ state, frontier }) => ({ state, frontier }))).toEqual([
      { state: 'unlocked', frontier: true },
      { state: 'locked', frontier: false },
      { state: 'unlocked', frontier: true },
    ]);

    const oneSkill = classifyProgress(atoms, graph, [mastered(root.id, 'recognize')]);
    expect(oneSkill.atoms[0]).toMatchObject({ state: 'unlocked', frontier: true });
    expect(oneSkill.skillsByAtom.get(root.id)).toEqual([
      { skill: 'recognize', started: true, mastered: true },
      { skill: 'write', started: false, mastered: false },
    ]);
    expect(oneSkill.atoms[1]).toMatchObject({ state: 'locked', frontier: false });

    const allStarted = classifyProgress(atoms, graph, [
      mastered(root.id, 'recognize'),
      { atomId: root.id, skill: 'write', verifiedSuccesses: 0, intervalDays: 0 },
    ]);
    expect(allStarted.atoms[0]).toMatchObject({ state: 'unlocked', frontier: false });
    expect(allStarted.skillsByAtom.get(root.id)?.[1]).toEqual({
      skill: 'write', started: true, mastered: false,
    });

    const complete = classifyProgress(atoms, graph, [
      mastered(root.id, 'recognize'), mastered(root.id, 'write'),
      mastered(whole.id, 'recognize'), mastered(whole.id, 'write'), mastered(whole.id, 'assemble'),
      mastered(initial.id, 'hear'),
    ]);
    expect(complete.atoms.map(({ state, frontier }) => ({ state, frontier }))).toEqual([
      { state: 'mastered', frontier: false },
      { state: 'mastered', frontier: false },
      { state: 'mastered', frontier: false },
    ]);
    expect(complete.skillsByAtom.get(initial.id)).toEqual([
      { skill: 'hear', started: true, mastered: true },
    ]);

    const relapsed = classifyProgress(atoms, graph, [
      mastered(root.id, 'recognize'),
      { atomId: root.id, skill: 'write', verifiedSuccesses: 2, intervalDays: 0.5 },
      mastered(whole.id, 'recognize'), mastered(whole.id, 'write'), mastered(whole.id, 'assemble'),
      mastered(initial.id, 'hear'),
    ]);
    expect(relapsed.atoms[0]).toMatchObject({ state: 'unlocked', frontier: false });
    expect(relapsed.atoms[1]).toMatchObject({ state: 'locked', frontier: false });
    expect(relapsed.skillsByAtom.get(whole.id)?.every(({ mastered }) => mastered)).toBe(true);
  });
});
