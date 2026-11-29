import { z } from 'zod';
import { audioUrlSchema, effortSchema, lessonNoticeSchema, lessonQuestionViewSchema, studentCardSchema } from './session.js';
import { sampledStrokesSchema, writingPromptSchema, writingSelfCheckSchema } from './writing.js';

export const lessonPhaseSchema = z.enum(['learn', 'quiz', 'correction-learn', 'correction-quiz', 'passed']);
export type LessonPhase = z.infer<typeof lessonPhaseSchema>;

const teachingPhaseSchema = z.enum(['learn', 'correction-learn']);
const stepIdSchema = z.string().min(1);
const countSchema = z.number().int().nonnegative();

const lessonAnswerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('choice'), choiceId: z.string().min(1) }).strict(),
  z.object({ kind: z.literal('strokes'), strokes: sampledStrokesSchema }).strict(),
  writingSelfCheckSchema,
]);

export const lessonSubmitRepSchema = z.object({ answer: lessonAnswerSchema, effort: effortSchema.optional() }).strict();

export const lessonPracticeSchema = z.object({
  expectedPhase: teachingPhaseSchema,
  stepId: stepIdSchema,
  answer: lessonAnswerSchema,
}).strict();
export type LessonPracticeInput = z.infer<typeof lessonPracticeSchema>;

export const lessonAdvanceSchema = z.union([
  z.object({ expectedPhase: teachingPhaseSchema, stepId: stepIdSchema }).strict(),
  z.object({
    expectedPhase: z.enum(['quiz', 'correction-quiz']), stepId: z.null(), round: countSchema,
  }).strict(),
]);
export type LessonAdvanceInput = z.infer<typeof lessonAdvanceSchema>;

const lessonReferenceSchema = z.object({
  label: z.string(),
  quantity: countSchema,
  character: z.string().nullable(),
  pinyin: z.string().nullable(),
  audioUrl: audioUrlSchema.nullable(),
}).strict();

const wordSchema = z.object({
  id: z.string(), text: z.string(), pinyin: z.string(), meaning: z.string(), audioUrl: audioUrlSchema.nullable(),
}).strict();

const lessonStepViewSchema = z.object({
  id: stepIdSchema,
  kind: z.enum(['teach', 'example', 'practice']),
  title: z.string(),
  text: z.string(),
  references: z.array(lessonReferenceSchema),
  vocabulary: z.array(wordSchema).optional(),
  reviewVocabulary: z.array(wordSchema).optional(),
  lines: z.array(z.object({
    id: z.string(), text: z.string(), translation: z.string(), pinyin: z.string().optional(), audioUrl: audioUrlSchema.nullable(),
  }).strict()).optional(),
  reading: studentCardSchema.optional(),
  notice: lessonNoticeSchema.optional(),
  demonstration: writingPromptSchema.nullable(),
  practice: lessonQuestionViewSchema.nullable(),
  practicePassed: z.boolean(),
}).strict();

export const lessonSessionViewSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  version: z.number().int().positive(),
  upgradeAvailable: z.boolean().optional(),
  title: z.string(),
  objective: z.string(),
  phase: lessonPhaseSchema,
  stepIndex: countSchema,
  learningTotal: countSchema,
  round: countSchema,
  step: lessonStepViewSchema.nullable(),
  question: lessonQuestionViewSchema.nullable(),
  answered: countSchema,
  total: countSchema,
  unresolvedObjectiveIds: z.array(z.string()),
  completedAt: z.string().nullable(),
  nextLessonId: z.string().nullable(),
  chapterComplete: z.boolean().optional(),
  resultText: z.string().optional(),
  unavailable: z.enum(['audio', 'writing', 'content']).nullable(),
}).strict();
export type LessonSessionView = z.infer<typeof lessonSessionViewSchema>;
export type LessonStepView = z.infer<typeof lessonStepViewSchema>;
export type LessonReference = z.infer<typeof lessonReferenceSchema>;

export const lessonCatalogViewSchema = z.object({
  id: z.string(),
  title: z.string(),
  lessons: z.array(z.object({
    id: z.string(),
    title: z.string(),
    objective: z.string(),
    quizSize: z.number().int().positive(),
    chapter: z.string().optional(),
    chapterNumber: z.number().int().positive().optional(),
    prerequisiteLessonIds: z.array(z.string()).optional(),
    status: z.enum(['locked', 'available', 'in-progress', 'passed']),
    sessionId: z.string().nullable(),
    dueReviewCount: z.number().int().nonnegative().optional(),
  }).strict()),
}).strict();
export type LessonCatalogView = z.infer<typeof lessonCatalogViewSchema>;

export const lessonPracticeResultSchema = z.object({ correct: z.boolean(), expected: z.string() }).strict();
