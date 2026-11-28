import { z } from 'zod';

export const atomKindSchema = z.enum([
  'stroke',
  'component',
  'character',
  'initial',
  'final',
  'tone',
  'syllable',
  'course-objective',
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

/** A filename stem only; media paths are derived by the server. */
export const audioBasenameSchema = z.string().min(1).max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/)
  .refine((value) => !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(value));

export const strokePathSchema = z.string().min(1)
  .regex(/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]+$/);
const strokePointSchema = z.tuple([z.number().finite(), z.number().finite()]);

export const atomSchema = z.object({
  id: z.string().min(1),
  kind: atomKindSchema,
  track: trackSchema,
  form: z.string().min(1),
  label: z.string().min(1),
  meaning: z.string().nullable().default(null),
  pinyin: z.string().nullable().default(null),
  mnemonic: z.string().nullable().default(null),
  mnemonicReviewed: z.boolean().default(false),
  strokePaths: z.array(strokePathSchema).min(1).nullable().default(null),
  strokeMedians: z.array(z.array(strokePointSchema).min(1)).min(1).nullable().default(null),
  audioBasename: audioBasenameSchema.nullable().default(null),
}).strict().superRefine((atom, context) => {
  if ((atom.strokePaths === null) !== (atom.strokeMedians === null)
    || (atom.strokePaths !== null && atom.strokeMedians !== null
      && atom.strokePaths.length !== atom.strokeMedians.length)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['strokeMedians'],
      message: 'stroke medians must match stroke paths',
    });
  }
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
