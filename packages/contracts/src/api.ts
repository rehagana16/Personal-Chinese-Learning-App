import { z } from 'zod';
import { atomSchema, layoutSchema, skillSchema } from './atom.js';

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

export const atomDetailSchema = z.object({
  atom: atomSchema,
  unlocked: z.boolean(),
  parts: z.array(atomPartSchema),
});
export type AtomDetail = z.infer<typeof atomDetailSchema>;

export const atomListQuerySchema = z.object({
  status: atomStatusSchema.default('all'),
});

export const atomListResponseSchema = z.object({
  atoms: z.array(z.object({ atom: atomSchema, unlocked: z.boolean() })),
});
export type AtomListResponse = z.infer<typeof atomListResponseSchema>;
