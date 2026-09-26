import { describe, expect, it } from 'vitest';
import { answerSchema, submitRepSchema } from '../src/index.js';

describe('answerSchema', () => {
  it('accepts a choice answer', () => {
    expect(answerSchema.parse({ kind: 'choice', choiceId: 'component:ri' })).toEqual({
      kind: 'choice',
      choiceId: 'component:ri',
    });
  });

  it('accepts a text answer', () => {
    expect(answerSchema.parse({ kind: 'text', text: '日' })).toEqual({ kind: 'text', text: '日' });
  });

  it('accepts an assembly answer with ordered slots', () => {
    const parsed = answerSchema.parse({
      kind: 'assembly',
      slots: [
        { slotIndex: 0, atomId: 'component:ri' },
        { slotIndex: 1, atomId: 'component:yue' },
      ],
    });

    expect(parsed.kind).toBe('assembly');
  });

  it('accepts a speech answer', () => {
    expect(answerSchema.parse({ kind: 'speech', transcript: 'ming' })).toMatchObject({
      kind: 'speech',
    });
  });

  it('rejects an unknown answer kind', () => {
    expect(() => answerSchema.parse({ kind: 'telepathy' })).toThrow();
  });

  it('rejects an empty text answer, which would otherwise grade as a wrong guess', () => {
    expect(() => answerSchema.parse({ kind: 'text', text: '' })).toThrow();
  });

  it('rejects an assembly answer with no slots', () => {
    expect(() => answerSchema.parse({ kind: 'assembly', slots: [] })).toThrow();
  });
});

describe('submitRepSchema', () => {
  it('accepts an optional effort hint', () => {
    expect(submitRepSchema.parse({ answer: { kind: 'text', text: '日' }, effort: 'hard' })).toEqual({
      answer: { kind: 'text', text: '日' },
      effort: 'hard',
    });
  });

  it('rejects an unknown effort value', () => {
    expect(() =>
      submitRepSchema.parse({ answer: { kind: 'text', text: '日' }, effort: 'trivial' }),
    ).toThrow();
  });

  it('strips a client-supplied correctness claim', () => {
    const parsed = submitRepSchema.parse({
      answer: { kind: 'text', text: '日' },
      correct: true,
    }) as Record<string, unknown>;

    expect(parsed.correct).toBeUndefined();
  });
});
