import { describe, expect, it } from 'vitest';
import { atomSchema, compositionSchema } from '../src/index.js';

describe('atomSchema', () => {
  it('accepts a well-formed hanzi component', () => {
    const parsed = atomSchema.parse({
      id: 'component:ri',
      kind: 'component',
      track: 'hanzi',
      form: '日',
      label: 'sun',
      meaning: 'sun, day',
      pinyin: 'ri4',
      mnemonic: null,
    });

    expect(parsed.kind).toBe('component');
    expect(parsed.mnemonic).toBeNull();
  });

  it('defaults the optional descriptive fields to null', () => {
    const parsed = atomSchema.parse({
      id: 'stroke:heng',
      kind: 'stroke',
      track: 'hanzi',
      form: '一',
      label: 'heng',
    });

    expect(parsed.meaning).toBeNull();
    expect(parsed.pinyin).toBeNull();
    expect(parsed.mnemonic).toBeNull();
    expect(parsed.mnemonicReviewed).toBe(false);
    expect(parsed.strokePaths).toBeNull();
    expect(parsed.strokeMedians).toBeNull();
    expect(parsed.audioBasename).toBeNull();
  });

  it('accepts canonical stroke geometry and a safe audio basename', () => {
    const parsed = atomSchema.parse({
      id: 'character:ming',
      kind: 'character',
      track: 'hanzi',
      form: '明',
      label: 'bright',
      strokePaths: ['M 0 0 L 2 2 Z', 'M 2 0 L 0 2 Z'],
      strokeMedians: [[[0, 0], [2, 2]], [[2, 0], [0, 2]]],
      audioBasename: 'ming2',
      mnemonicReviewed: true,
    });

    expect(parsed.strokeMedians).toEqual([[[0, 0], [2, 2]], [[2, 0], [0, 2]]]);
    expect(parsed.audioBasename).toBe('ming2');
    expect(parsed.mnemonicReviewed).toBe(true);
  });

  it.each(['../voice', 'folder/voice', 'voice.mp3', 'CON', 'nul', 'voice name'])(
    'rejects unsafe audio basename %s',
    (audioBasename) => {
      expect(() => atomSchema.parse({
        id: 'syllable:ming2', kind: 'syllable', track: 'pinyin', form: 'míng', label: 'ming2',
        audioBasename,
      })).toThrow();
    },
  );

  it('rejects mismatched stroke paths and medians', () => {
    expect(() => atomSchema.parse({
      id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright',
      strokePaths: ['M 0 0 L 2 2 Z'], strokeMedians: [[[0, 0]], [[2, 2]]],
    })).toThrow();
  });

  it('rejects non-finite stroke coordinates', () => {
    expect(() => atomSchema.parse({
      id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright',
      strokePaths: ['M 0 0 L 2 2 Z'], strokeMedians: [[[0, Number.NaN]]],
    })).toThrow();
  });

  it('rejects a path that contains no SVG move command', () => {
    expect(() => atomSchema.parse({
      id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright',
      strokePaths: ['   '], strokeMedians: [[[0, 0]]],
    })).toThrow();
  });

  it('rejects an unknown kind', () => {
    expect(() =>
      atomSchema.parse({
        id: 'x',
        kind: 'sentence',
        track: 'hanzi',
        form: 'x',
        label: 'x',
      }),
    ).toThrow();
  });
});

describe('compositionSchema', () => {
  it('accepts an edge with required skills', () => {
    const parsed = compositionSchema.parse({
      parentId: 'character:ming',
      childId: 'component:ri',
      slotIndex: 0,
      layout: 'left-right',
      requiredSkills: ['recognize', 'write'],
    });

    expect(parsed.requiredSkills).toEqual(['recognize', 'write']);
  });

  it('rejects an edge with no required skills, because it could never gate anything', () => {
    expect(() =>
      compositionSchema.parse({
        parentId: 'character:ming',
        childId: 'component:ri',
        slotIndex: 0,
        layout: 'left-right',
        requiredSkills: [],
      }),
    ).toThrow();
  });
});
