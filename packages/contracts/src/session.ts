import { z } from 'zod';
import { atomSchema, layoutSchema, skillSchema } from './atom.js';

/** Which drill a rep presents. Stroke-level writing arrives in a later plan. */
export const drillSchema = z.enum(['recognize-choice', 'recall-text', 'assemble', 'say-speech']);
export type Drill = z.infer<typeof drillSchema>;

export const ratingSchema = z.enum(['again', 'hard', 'good', 'easy']);
export type Rating = z.infer<typeof ratingSchema>;

export const effortSchema = z.enum(['hard', 'easy']);
export type Effort = z.infer<typeof effortSchema>;

export const provenanceSchema = z.enum(['verified', 'self_reported']);
export type Provenance = z.infer<typeof provenanceSchema>;

export const answerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('choice'), choiceId: z.string().min(1) }),
  z.object({ kind: z.literal('text'), text: z.string().min(1).max(64) }),
  z.object({
    kind: z.literal('assembly'),
    slots: z
      .array(z.object({ slotIndex: z.number().int().min(0), atomId: z.string().min(1) }))
      .min(1),
  }),
  z.object({ kind: z.literal('speech'), transcript: z.string().min(1).max(200) }),
]);
export type Answer = z.infer<typeof answerSchema>;

export const submitRepSchema = z.object({
  answer: answerSchema,
  effort: effortSchema.optional(),
});
export type SubmitRep = z.infer<typeof submitRepSchema>;

/** One option presented by a recognize drill. */
export const choiceSchema = z.object({ id: z.string().min(1), label: z.string().min(1) });

/** One empty position an assemble drill must fill. */
export const slotSchema = z.object({
  slotIndex: z.number().int().min(0),
  layout: layoutSchema,
});

/** Same-origin media route assembled from the atom ID, never a disk basename. */
export const audioUrlSchema = z.string().refine((value) => {
  const match = /^\/media\/([^/?#]+)$/.exec(value);
  if (match === null || match[1] === undefined) return false;
  try {
    const atomId = decodeURIComponent(match[1]);
    return /^[a-z]+:[A-Za-z0-9:_-]+$/.test(atomId)
      && match[1] === encodeURIComponent(atomId);
  } catch {
    return false;
  }
});

export const repViewSchema = z.object({
  id: z.string().min(1),
  position: z.number().int().min(0),
  atom: atomSchema,
  /** Transitional optionality until the API derives this for every rep. */
  audioUrl: audioUrlSchema.nullable().optional(),
  skill: skillSchema,
  drill: drillSchema,
  isNew: z.boolean(),
  choices: z.array(choiceSchema),
  slots: z.array(slotSchema),
  /** Each array position is a draggable tile; repeated atoms are separate occurrences. */
  candidates: z.array(atomSchema),
}).superRefine((rep, context) => {
  if (rep.audioUrl !== undefined && rep.audioUrl !== null
    && rep.audioUrl !== `/media/${encodeURIComponent(rep.atom.id)}`) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['audioUrl'],
      message: 'audio URL must resolve to the rep atom',
    });
  }
});
export type RepView = z.infer<typeof repViewSchema>;

export const sessionViewSchema = z.object({
  id: z.string().min(1),
  goalReps: z.number().int().min(1),
  completedAt: z.string().nullable(),
  reps: z.array(repViewSchema),
});
export type SessionView = z.infer<typeof sessionViewSchema>;

export const repResultSchema = z.object({
  correct: z.boolean(),
  rating: ratingSchema,
  provenance: provenanceSchema,
  expected: z.string(),
  newlyUnlocked: z.array(atomSchema),
});
export type RepResult = z.infer<typeof repResultSchema>;

export const statsSchema = z.object({
  dayKey: z.string().min(1),
  repsToday: z.number().int().min(0),
  goalReps: z.number().int().min(1),
  goalMet: z.boolean(),
  streakDays: z.number().int().min(0),
  overdueCount: z.number().int().min(0),
  newBudget: z.number().int().min(0),
});
export type Stats = z.infer<typeof statsSchema>;
