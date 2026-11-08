import { z } from 'zod';
import { atomSchema, layoutSchema, skillSchema } from './atom.js';
import { provenanceSchema, ratingSchema } from './session.js';

export const atomSummarySchema = atomSchema.innerType().pick({
  id: true, kind: true, track: true, form: true, label: true, meaning: true, pinyin: true,
});
export type AtomSummary = z.infer<typeof atomSummarySchema>;

export const nextUnlocksSchema = z.object({
  items: z.array(z.object({
    atom: atomSummarySchema,
    unmet: z.array(z.object({ atom: atomSummarySchema, skills: z.array(skillSchema) })),
  })).max(3),
});
export type NextUnlocks = z.infer<typeof nextUnlocksSchema>;

export const atomHistoryEntrySchema = z.object({
  repId: z.string().min(1),
  skill: skillSchema,
  correct: z.boolean(),
  rating: ratingSchema,
  provenance: provenanceSchema,
  answeredAt: z.string().min(1),
});
export type AtomHistoryEntry = z.infer<typeof atomHistoryEntrySchema>;

export const atomStatusSchema = z.enum(['unlocked', 'locked', 'all']);
export type AtomStatus = z.infer<typeof atomStatusSchema>;

export const atomPartSchema = z.object({
  atom: atomSchema,
  slotIndex: z.number().int().min(0),
  layout: layoutSchema,
  requiredSkills: z.array(skillSchema).min(1),
  mastered: z.boolean(),
});
export type AtomPart = z.infer<typeof atomPartSchema>;

export const atomOtherReadingSchema = z.object({
  pinyin: z.string().min(1),
  form: z.string().min(1),
  meaning: z.string().min(1),
}).strict();
export type AtomOtherReading = z.infer<typeof atomOtherReadingSchema>;

export const atomDetailSchema = z.object({
  atom: atomSchema,
  unlocked: z.boolean(),
  parts: z.array(atomPartSchema),
  dependents: z.array(atomSummarySchema),
  history: z.array(atomHistoryEntrySchema).max(20),
  otherReadings: z.array(atomOtherReadingSchema).max(6).default([]),
});
export type AtomDetail = z.infer<typeof atomDetailSchema>;

export const atomListQuerySchema = z.object({
  status: atomStatusSchema.default('all'),
});

export const atomListResponseSchema = z.object({
  atoms: z.array(z.object({ atom: atomSchema, unlocked: z.boolean() })),
});
export type AtomListResponse = z.infer<typeof atomListResponseSchema>;
