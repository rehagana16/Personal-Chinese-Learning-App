import { z } from 'zod';
import { strokePathSchema } from './atom.js';

export const pointSchema = z.tuple([
  z.number().finite().min(-4096).max(4096),
  z.number().finite().min(-4096).max(4096),
]);
export type Point = z.infer<typeof pointSchema>;

export const sampledStrokesSchema = z.array(z.array(pointSchema).min(2).max(256)).min(1).max(32);
export type SampledStrokes = z.infer<typeof sampledStrokesSchema>;

export const writingSelfCheckSchema = z.object({
  kind: z.literal('writing-self-check'),
  strokes: sampledStrokesSchema,
  correct: z.boolean(),
}).strict();

export const writingPromptSchema = z.object({
  mode: z.enum(['trace', 'recall']),
  paths: z.array(strokePathSchema).min(1).max(32),
  medians: sampledStrokesSchema,
  viewBox: z.tuple([
    z.number().finite(), z.number().finite(),
    z.number().finite().positive(), z.number().finite().positive(),
  ]),
  representative: z.boolean(),
}).strict().superRefine((prompt, context) => {
  if (prompt.paths.length !== prompt.medians.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['medians'],
      message: 'stroke medians must match stroke paths',
    });
  }
});
export type WritingPrompt = z.infer<typeof writingPromptSchema>;
