import { describe, expect, it } from 'vitest';
import { drillFor, gradeAnswer } from '../src/index.js';

describe('drillFor', () => {
  it('maps recognize to a choice drill', () => {
    expect(drillFor('component', 'recognize')).toBe('recognize-choice');
  });

  it('maps write to sampled handwriting', () => {
    expect(drillFor('component', 'write')).toBe('write-strokes');
  });

  it('maps assemble to the assembly drill', () => {
    expect(drillFor('character', 'assemble')).toBe('assemble');
  });

  it('maps say to the speech drill', () => {
    expect(drillFor('syllable', 'say')).toBe('say-speech');
  });

  it('maps pinyin root hearing to choice and syllable hearing to typed recall', () => {
    expect(drillFor('initial', 'hear')).toBe('recognize-choice');
    expect(drillFor('final', 'hear')).toBe('recognize-choice');
    expect(drillFor('tone', 'hear')).toBe('recognize-choice');
    expect(drillFor('syllable', 'hear')).toBe('recall-text');
  });
});

describe('gradeAnswer: recognize-choice', () => {
  const expected = { drill: 'recognize-choice' as const, atomId: 'component:ri', form: '日' };

  it('accepts the right choice', () => {
    expect(gradeAnswer(expected, { kind: 'choice', choiceId: 'component:ri' })).toMatchObject({
      correct: true,
      provenance: 'verified',
    });
  });

  it('rejects a wrong choice', () => {
    expect(gradeAnswer(expected, { kind: 'choice', choiceId: 'component:yue' })).toMatchObject({
      correct: false,
      provenance: 'verified',
    });
  });

  it('rejects an answer of the wrong shape rather than crediting it', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '日' })).toMatchObject({ correct: false });
  });
});

describe('gradeAnswer: recall-text', () => {
  const expected = { drill: 'recall-text' as const, atomId: 'component:ri', form: '日' };

  it('accepts the exact glyph', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '日' })).toMatchObject({ correct: true });
  });

  it('ignores surrounding whitespace', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '  日 ' })).toMatchObject({ correct: true });
  });

  it('rejects a different glyph', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '月' })).toMatchObject({ correct: false });
  });

  it('compares canonically composed text so a decomposed form still matches', () => {
    const latin = { drill: 'recall-text' as const, atomId: 'syllable:xiang3', form: 'xiǎng' };

    expect(gradeAnswer(latin, { kind: 'text', text: 'xiǎng' })).toMatchObject({ correct: true });
  });

  it('reports what was expected so the client can show it', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '月' }).expected).toBe('日');
  });

  it('grades syllable hearing against numbered pinyin server truth', () => {
    const expected = {
      drill: 'recall-text' as const,
      atomId: 'syllable:xiang3',
      form: 'xiǎng',
      answerText: 'xiang3',
    };

    expect(gradeAnswer(expected, { kind: 'text', text: 'xiang3' })).toMatchObject({
      correct: true,
      provenance: 'verified',
      expected: 'xiang3',
    });
    expect(gradeAnswer(expected, { kind: 'text', text: 'xiǎng' }).correct).toBe(false);
  });
});

describe('gradeAnswer: assemble', () => {
  const expected = {
    drill: 'assemble' as const,
    atomId: 'character:ming',
    form: '明',
    slots: [
      { slotIndex: 0, atomId: 'component:ri' },
      { slotIndex: 1, atomId: 'component:yue' },
    ],
  };

  it('accepts every component in the right slot', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 0, atomId: 'component:ri' },
          { slotIndex: 1, atomId: 'component:yue' },
        ],
      }),
    ).toMatchObject({ correct: true, provenance: 'verified' });
  });

  it('accepts slots submitted out of order', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 1, atomId: 'component:yue' },
          { slotIndex: 0, atomId: 'component:ri' },
        ],
      }).correct,
    ).toBe(true);
  });

  it('rejects the right components in the wrong slots, because position is the point', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 0, atomId: 'component:yue' },
          { slotIndex: 1, atomId: 'component:ri' },
        ],
      }).correct,
    ).toBe(false);
  });

  it('rejects a partial assembly', () => {
    expect(
      gradeAnswer(expected, { kind: 'assembly', slots: [{ slotIndex: 0, atomId: 'component:ri' }] })
        .correct,
    ).toBe(false);
  });

  it('rejects an extra slot', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 0, atomId: 'component:ri' },
          { slotIndex: 1, atomId: 'component:yue' },
          { slotIndex: 2, atomId: 'component:ri' },
        ],
      }).correct,
    ).toBe(false);
  });
});

describe('gradeAnswer: say-speech', () => {
  const expected = { drill: 'say-speech' as const, atomId: 'syllable:xiang3', form: 'xiǎng' };

  it('marks a matching transcript correct but self reported, never verified', () => {
    expect(gradeAnswer(expected, { kind: 'speech', transcript: 'xiǎng' })).toMatchObject({
      correct: true,
      provenance: 'self_reported',
    });
  });

  it('marks a mismatched transcript incorrect, still self reported', () => {
    expect(gradeAnswer(expected, { kind: 'speech', transcript: 'qiang' })).toMatchObject({
      correct: false,
      provenance: 'self_reported',
    });
  });
});
