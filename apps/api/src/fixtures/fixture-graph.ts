import { atomSchema, type Composition } from '@app/contracts';
import type { z } from 'zod';

export const DEFAULT_USER_ID = 'user:default';

export const fixtureAtoms = [
  { id: 'stroke:heng', kind: 'stroke', track: 'hanzi', form: '一', label: 'heng', meaning: 'horizontal stroke', pinyin: null, mnemonic: null },
  { id: 'stroke:shu', kind: 'stroke', track: 'hanzi', form: '丨', label: 'shu', meaning: 'vertical stroke', pinyin: null, mnemonic: null },
  { id: 'stroke:pie', kind: 'stroke', track: 'hanzi', form: '丿', label: 'pie', meaning: 'left-falling stroke', pinyin: null, mnemonic: null },
  { id: 'component:ri', kind: 'component', track: 'hanzi', form: '日', label: 'sun', meaning: 'sun, day', pinyin: 'ri4', mnemonic: null },
  { id: 'component:yue', kind: 'component', track: 'hanzi', form: '月', label: 'moon', meaning: 'moon, month', pinyin: 'yue4', mnemonic: null },
  { id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright', meaning: 'bright, clear', pinyin: 'ming2', mnemonic: null },
  { id: 'initial:x', kind: 'initial', track: 'pinyin', form: 'x', label: 'initial x', meaning: null, pinyin: 'x', mnemonic: null },
  { id: 'final:iang', kind: 'final', track: 'pinyin', form: 'iang', label: 'final iang', meaning: null, pinyin: 'iang', mnemonic: null },
  { id: 'tone:3', kind: 'tone', track: 'pinyin', form: 'v', label: 'third tone', meaning: 'dipping tone', pinyin: null, mnemonic: null },
  { id: 'tone:2', kind: 'tone', track: 'pinyin', form: '/', label: 'second tone', meaning: 'rising tone', pinyin: null, mnemonic: null },
  { id: 'syllable:xiang3', kind: 'syllable', track: 'pinyin', form: 'xiǎng', label: 'xiang3', meaning: null, pinyin: 'xiang3', mnemonic: null },
] satisfies z.input<typeof atomSchema>[];

/**
 * Note: syllable:xiang3 is wired to only two of its three parts here, and
 * component:yue to a single stroke. That keeps several atoms locked on a fresh
 * database, which is what the route tests in Task 9 assert against.
 */
export const fixtureEdges: Composition[] = [
  { parentId: 'component:ri', childId: 'stroke:shu', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] },
  { parentId: 'component:ri', childId: 'stroke:heng', slotIndex: 1, layout: 'stroke-seq', requiredSkills: ['write'] },
  { parentId: 'component:yue', childId: 'stroke:pie', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] },
  { parentId: 'character:ming', childId: 'component:ri', slotIndex: 0, layout: 'left-right', requiredSkills: ['recognize', 'write'] },
  { parentId: 'character:ming', childId: 'component:yue', slotIndex: 1, layout: 'left-right', requiredSkills: ['recognize', 'write'] },
  { parentId: 'syllable:xiang3', childId: 'initial:x', slotIndex: 0, layout: 'initial', requiredSkills: ['hear'] },
  { parentId: 'syllable:xiang3', childId: 'final:iang', slotIndex: 1, layout: 'final', requiredSkills: ['hear'] },
];
