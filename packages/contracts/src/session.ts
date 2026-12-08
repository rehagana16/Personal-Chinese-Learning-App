import { z } from 'zod';
import { atomSchema, layoutSchema, skillSchema } from './atom.js';
import { sampledStrokesSchema, writingPromptSchema, writingSelfCheckSchema } from './writing.js';

/** Which drill a rep presents. */
export const drillSchema = z.enum(['recognize-choice', 'recall-text', 'assemble', 'say-speech', 'write-strokes']);
export type Drill = z.infer<typeof drillSchema>;

export const ratingSchema = z.enum(['again', 'hard', 'good', 'easy']);
export type Rating = z.infer<typeof ratingSchema>;

export const effortSchema = z.enum(['hard', 'easy']);
export type Effort = z.infer<typeof effortSchema>;
export const guidedPhaseSchema = z.enum(['learn', 'example', 'practice', 'quiz']);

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
  z.object({ kind: z.literal('strokes'), strokes: sampledStrokesSchema }).strict(),
  writingSelfCheckSchema,
]);
export type Answer = z.infer<typeof answerSchema>;

export const submitRepSchema = z.object({
  answer: answerSchema,
  effort: effortSchema.optional(),
});
export type SubmitRep = z.infer<typeof submitRepSchema>;

export const sessionCapabilitiesSchema = z.object({ writing: z.boolean().default(true), guided: z.boolean().optional() }).strict();
export type SessionCapabilities = { writing: boolean; guided?: boolean };

export const startSessionSchema = z.object({
  capabilities: sessionCapabilitiesSchema.default({}),
  reviewOnly: z.boolean().optional(),
}).strict();
export type StartSession = z.infer<typeof startSessionSchema>;

export const currentSessionSummarySchema = z.object({
  id: z.string().min(1),
  pendingReps: z.number().int().min(0),
  lessonId: z.string().min(1).optional(),
}).strict();
export type CurrentSessionSummary = z.infer<typeof currentSessionSummarySchema>;

/** One option presented by a recognize drill. */
export const choiceSchema = z.object({ id: z.string().min(1), label: z.string().min(1) });

/** One empty position an assemble drill must fill. */
export const slotSchema = z.object({
  slotIndex: z.number().int().min(0),
  layout: layoutSchema,
});

const contextAtomSchema = atomSchema.innerType().pick({
  id: true, kind: true, form: true, label: true, meaning: true, pinyin: true,
}).strip();
export const strokeContextSchema = z.object({
  character: contextAtomSchema,
  path: z.array(contextAtomSchema).min(2),
}).strict();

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

export const lessonPresentationSchema = z.enum([
  'audio-quantity', 'character-quantity', 'quantity-character', 'write-character', 'audio-character', 'audio-choice', 'reading-choice',
]);
export type LessonPresentation = z.infer<typeof lessonPresentationSchema>;

export const lessonNoticeSchema = z.object({ heading: z.string().min(1), detail: z.string().min(1) }).strict();
export type LessonNotice = z.infer<typeof lessonNoticeSchema>;

export const studentCardSchema = z.object({
  name: z.string(), number: z.number().int().positive(), age: z.string().min(1).optional(),
  country: z.string().min(1).optional(),
}).strict();
export type StudentCardReading = z.infer<typeof studentCardSchema>;

export const lessonQuestionViewSchema = z.object({
  id: z.string(),
  repId: z.string().nullable(),
  presentation: lessonPresentationSchema,
  prompt: z.string(),
  glyph: z.string().optional(),
  reading: studentCardSchema.optional(),
  notice: lessonNoticeSchema.optional(),
  quantity: z.number().int().positive().optional(),
  choices: z.array(choiceSchema.extend({
    glyph: z.string().optional(), quantity: z.number().int().positive().optional(),
    hour: z.number().int().min(1).max(12).optional(),
  }).strict()),
  audioUrl: audioUrlSchema.nullable(),
  writing: writingPromptSchema.nullable(),
}).strict();
export type LessonQuestionView = z.infer<typeof lessonQuestionViewSchema>;

export const repViewSchema = z.object({
  id: z.string().min(1),
  position: z.number().int().min(0),
  atom: atomSchema,
  audioUrl: audioUrlSchema.nullable(),
  skill: skillSchema,
  drill: drillSchema,
  isNew: z.boolean(),
  guidedPhase: guidedPhaseSchema.optional(),
  lessonId: z.string().min(1).optional(),
  lessonQuestion: lessonQuestionViewSchema.optional(),
  strokeContext: strokeContextSchema.nullable().optional(),
  exampleParts: z.array(contextAtomSchema).optional(),
  choices: z.array(choiceSchema),
  slots: z.array(slotSchema),
  /** Each array position is a draggable tile; repeated atoms are separate occurrences. */
  candidates: z.array(atomSchema),
  writing: writingPromptSchema.nullable(),
}).superRefine((rep, context) => {
  if (rep.audioUrl !== null
    && rep.audioUrl !== `/media/${encodeURIComponent(rep.atom.id)}`) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['audioUrl'],
      message: 'audio URL must resolve to the rep atom',
    });
  }
});
export type RepView = z.infer<typeof repViewSchema>;

export const sessionCountsSchema = z.object({
  total: z.number().int().min(0),
  answered: z.number().int().min(0),
  skipped: z.number().int().min(0),
  pending: z.number().int().min(0),
  unavailable: z.number().int().min(0),
}).strict();
export type SessionCounts = z.infer<typeof sessionCountsSchema>;

const summaryItemSchema = z.object({ id: z.string(), form: z.string(), label: z.string(), meaning: z.string().nullable() }).strict();
export const guidedSummarySchema = z.object({
  introduced: z.array(summaryItemSchema),
  practiceAgain: z.array(summaryItemSchema.extend({ skill: skillSchema })),
}).strict();

export const sessionViewSchema = z.object({
  id: z.string().min(1),
  goalReps: z.number().int().min(1),
  completedAt: z.string().nullable(),
  reps: z.array(repViewSchema),
  counts: sessionCountsSchema,
}).superRefine((session, context) => {
  const { counts } = session;
  if (counts.total !== counts.answered + counts.skipped + counts.pending) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['counts', 'total'],
      message: 'total must equal answered, skipped, and pending rows',
    });
  }
  if (counts.pending !== session.reps.length + counts.unavailable) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['counts', 'pending'],
      message: 'pending must equal visible and unavailable reps',
    });
  }
});
export type SessionView = z.infer<typeof sessionViewSchema>;

export const repReceiptSchema = z.object({
  sessionId: z.string().min(1),
  repId: z.string().min(1),
  status: z.enum(['pending', 'answered', 'skipped']),
  correct: z.boolean().nullable(),
  rating: ratingSchema.nullable(),
  provenance: provenanceSchema.nullable(),
  answeredAt: z.string().min(1).nullable(),
  sessionCompletedAt: z.string().min(1).nullable(),
}).strict().superRefine((receipt, context) => {
  const answered = receipt.status === 'answered';
  for (const field of ['correct', 'rating', 'provenance', 'answeredAt'] as const) {
    if ((receipt[field] !== null) !== answered) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [field],
        message: answered ? 'answered receipt requires stored value' : 'pending or skipped receipt requires null',
      });
    }
  }
});
export type RepReceipt = z.infer<typeof repReceiptSchema>;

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
