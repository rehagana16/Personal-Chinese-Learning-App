import { describe, expect, it } from 'vitest';
import { answerSchema, repViewSchema, submitRepSchema } from '../src/index.js';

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

  it('strips client-supplied media fields from a submission', () => {
    const parsed = submitRepSchema.parse({
      answer: { kind: 'choice', choiceId: 'syllable:ming2' },
      audioUrl: 'https://attacker.example/voice.mp3',
      audioBasename: '../voice',
    }) as Record<string, unknown>;

    expect(parsed.audioUrl).toBeUndefined();
    expect(parsed.audioBasename).toBeUndefined();
  });
});

describe('repViewSchema', () => {
  const rep = {
    id: 'rep-1', position: 0,
    atom: {
      id: 'syllable:ming2', kind: 'syllable', track: 'pinyin', form: 'míng', label: 'ming2',
    },
    skill: 'hear', drill: 'say-speech', isNew: true,
    choices: [], slots: [], candidates: [], writing: null,
  };

  it('exposes nullable server-derived audio with canonical atom geometry', () => {
    const parsed = repViewSchema.parse({
      ...rep,
      audioUrl: '/media/syllable%3Aming2',
      atom: {
        ...rep.atom,
        strokePaths: ['M 0 0 L 2 2 Z'],
        strokeMedians: [[[0, 0], [2, 2]]],
      },
    });

    expect(parsed.audioUrl).toBe('/media/syllable%3Aming2');
    expect(parsed.atom.strokePaths).toEqual(['M 0 0 L 2 2 Z']);
    expect(repViewSchema.parse({ ...rep, audioUrl: null }).audioUrl).toBeNull();
  });

  it('requires the server to state media availability for every rep', () => {
    expect(() => repViewSchema.parse(rep)).toThrow();
  });

  it.each([
    'https://attacker.example/media/syllable%3Aming2',
    '/media/../syllable%3Aming2',
    '/media/syllable:ming2',
    '/media/syllable%3aming2',
    '/media/syllable%3Aming2?download=1',
    '/media/syllable%3Aming2#fragment',
    '/media/character%3Aming2',
  ])(
    'rejects unsafe audio URL %s',
    (audioUrl) => expect(() => repViewSchema.parse({ ...rep, audioUrl })).toThrow(),
  );
});
