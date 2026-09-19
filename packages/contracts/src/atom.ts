import { z } from 'zod';

export const atomKindSchema = z.enum([
  'stroke',
  'component',
  'character',
  'initial',
  'final',
  'tone',
  'syllable',
]);
export type AtomKind = z.infer<typeof atomKindSchema>;

export const trackSchema = z.enum(['hanzi', 'pinyin']);
export type Track = z.infer<typeof trackSchema>;

export const skillSchema = z.enum(['recognize', 'write', 'assemble', 'hear', 'say']);
export type Skill = z.infer<typeof skillSchema>;

/**
 * How a parent arranges its children.
 * The first three mirror IDS operators for hanzi; the rest are structural slots
 * for stroke sequences and for pinyin syllables.
 */
export const layoutSchema = z.enum([
  'left-right',
  'top-bottom',
  'enclosure',
  'stroke-seq',
  'initial',
  'final',
  'tone',
]);
export type Layout = z.infer<typeof layoutSchema>;

export const atomSchema = z.object({
  id: z.string().min(1),
  kind: atomKindSchema,
  track: trackSchema,
  form: z.string().min(1),
  label: z.string().min(1),
  meaning: z.string().nullable().default(null),
  pinyin: z.string().nullable().default(null),
  mnemonic: z.string().nullable().default(null),
});
export type Atom = z.infer<typeof atomSchema>;

export const compositionSchema = z.object({
  parentId: z.string().min(1),
  childId: z.string().min(1),
  slotIndex: z.number().int().min(0),
  layout: layoutSchema,
  requiredSkills: z.array(skillSchema).min(1),
});
export type Composition = z.infer<typeof compositionSchema>;
