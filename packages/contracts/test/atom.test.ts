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
