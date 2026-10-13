import { atomSchema, type Composition } from '@app/contracts';
import type { z } from 'zod';

export const DEFAULT_USER_ID = 'user:default';

export const fixtureAtoms = [
  { strokePaths: ['M 100 500 L 900 500'], strokeMedians: [[[100, 500], [900, 500]]], id: 'stroke:heng', kind: 'stroke', track: 'hanzi', form: '一', label: 'heng', meaning: 'horizontal stroke', pinyin: null, mnemonic: null },
  { strokePaths: ['M 500 900 L 500 100'], strokeMedians: [[[500, 900], [500, 100]]], id: 'stroke:shu', kind: 'stroke', track: 'hanzi', form: '丨', label: 'shu', meaning: 'vertical stroke', pinyin: null, mnemonic: null },
  { strokePaths: ['M 800 900 L 200 100'], strokeMedians: [[[800, 900], [200, 100]]], id: 'stroke:pie', kind: 'stroke', track: 'hanzi', form: '丿', label: 'pie', meaning: 'left-falling stroke', pinyin: null, mnemonic: null },
  { strokePaths: ['M 200 900 L 200 100', 'M 200 900 L 800 900 L 800 100', 'M 200 500 L 800 500', 'M 200 100 L 800 100'], strokeMedians: [[[200, 900], [200, 100]], [[200, 900], [800, 900], [800, 100]], [[200, 500], [800, 500]], [[200, 100], [800, 100]]], id: 'component:ri', kind: 'component', track: 'hanzi', form: '日', label: 'sun', meaning: 'sun, day', pinyin: 'ri4', mnemonic: null },
  { strokePaths: ['M 300 900 L 300 400 L 200 100', 'M 300 900 L 800 900 L 800 100', 'M 300 600 L 800 600', 'M 300 350 L 800 350'], strokeMedians: [[[300, 900], [300, 400], [200, 100]], [[300, 900], [800, 900], [800, 100]], [[300, 600], [800, 600]], [[300, 350], [800, 350]]], id: 'component:yue', kind: 'component', track: 'hanzi', form: '月', label: 'moon', meaning: 'moon, month', pinyin: 'yue4', mnemonic: null },
  { strokePaths: ['M 100 800 L 100 200', 'M 100 800 L 400 800 L 400 200', 'M 100 500 L 400 500', 'M 100 200 L 400 200', 'M 600 900 L 600 400 L 500 100', 'M 600 900 L 900 900 L 900 100', 'M 600 600 L 900 600', 'M 600 350 L 900 350'], strokeMedians: [[[100, 800], [100, 200]], [[100, 800], [400, 800], [400, 200]], [[100, 500], [400, 500]], [[100, 200], [400, 200]], [[600, 900], [600, 400], [500, 100]], [[600, 900], [900, 900], [900, 100]], [[600, 600], [900, 600]], [[600, 350], [900, 350]]], id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright', meaning: 'bright, clear', pinyin: 'ming2', mnemonic: null },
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
