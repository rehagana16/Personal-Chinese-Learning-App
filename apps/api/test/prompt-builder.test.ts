import { describe, expect, it } from 'vitest';
import { atomSchema } from '@app/contracts';
import { buildGraph } from '@app/domain';
import { CHOICE_COUNT, buildPrompt } from '../src/session/prompt-builder.js';
import { fixtureAtoms, fixtureEdges } from '../src/fixtures/fixture-graph.js';

const graph = buildGraph(fixtureEdges);
const pool = fixtureAtoms.map((atom) => atomSchema.parse(atom));
const ri = pool.find((atom) => atom.id === 'component:ri')!;
const ming = pool.find((atom) => atom.id === 'character:ming')!;
const heng = pool.find((atom) => atom.id === 'stroke:heng')!;

describe('buildPrompt: recognize-choice', () => {
  it('offers exactly four distinct choices including the answer', () => {
    const prompt = buildPrompt('recognize-choice', ri, pool, graph);

    expect(prompt.choices).toHaveLength(CHOICE_COUNT);
    expect(new Set(prompt.choices.map((choice) => choice.id)).size).toBe(CHOICE_COUNT);
    expect(prompt.choices.map((choice) => choice.id)).toContain('component:ri');
  });

  it('prefers distractors of the same kind, which is what trains discrimination', () => {
    const prompt = buildPrompt('recognize-choice', ri, pool, graph);
    const kinds = prompt.choices.map((choice) => pool.find((atom) => atom.id === choice.id)?.kind);

    expect(kinds.filter((kind) => kind === 'component').length).toBeGreaterThan(1);
  });

  it('uses every eligible atom when the supplied pool has fewer than four choices', () => {
    const smallPool = [ri, pool.find((atom) => atom.id === 'component:yue')!];

    expect(buildPrompt('recognize-choice', ri, smallPool, graph).choices.map((choice) => choice.id)).toEqual([
      'component:ri',
      'component:yue',
    ]);
  });

  it('rejects a target that is absent from the eligible pool', () => {
    expect(() => buildPrompt('recognize-choice', ri, [heng], graph)).toThrow(
      'prompt atom component:ri is missing from the eligible pool',
    );
  });

  it('is deterministic', () => {
    expect(buildPrompt('recognize-choice', ri, pool, graph)).toEqual(
      buildPrompt('recognize-choice', ri, [...pool].reverse(), graph),
    );
  });
});

describe('buildPrompt: assemble', () => {
  it('produces one slot per composition edge, in order', () => {
    const prompt = buildPrompt('assemble', ming, pool, graph);

    expect(prompt.slots.map((slot) => slot.slotIndex)).toEqual([0, 1]);
    expect(prompt.slots[0]?.layout).toBe('left-right');
  });

  it('offers every correct child plus distractors', () => {
    const prompt = buildPrompt('assemble', ming, pool, graph);
    const ids = prompt.candidates.map((atom) => atom.id);

    expect(ids).toContain('component:ri');
    expect(ids).toContain('component:yue');
    expect(prompt.candidates.length).toBeGreaterThan(2);
  });

  it('offers a separate tile for each slot that uses the same child', () => {
    const repeatedChildGraph = buildGraph([
      ...fixtureEdges,
      {
        parentId: 'character:ming',
        childId: 'component:ri',
        slotIndex: 2,
        layout: 'left-right',
        requiredSkills: ['recognize', 'write'],
      },
    ]);
    const prompt = buildPrompt('assemble', ming, pool, repeatedChildGraph);

    expect(prompt.slots.map((slot) => slot.slotIndex)).toEqual([0, 1, 2]);
    expect(prompt.candidates.map((atom) => atom.id).filter((id) => id === 'component:ri')).toHaveLength(2);
    expect(prompt.candidates.map((atom) => atom.id).filter((id) => id === 'component:yue')).toHaveLength(1);
  });

  it('never offers the answer itself as a candidate part', () => {
    expect(
      buildPrompt('assemble', ming, pool, graph).candidates.map((atom) => atom.id),
    ).not.toContain('character:ming');
  });

  it('rejects an assembly pool that omits a correct child', () => {
    expect(() => buildPrompt('assemble', ming, [ming, ri, heng], graph)).toThrow(
      'assembly child component:yue is missing from the eligible pool',
    );
  });
});

describe('buildPrompt: recall-text', () => {
  it('needs no choices or slots', () => {
    expect(buildPrompt('recall-text', heng, pool, graph)).toEqual({
      choices: [],
      slots: [],
      candidates: [],
    });
  });
});
