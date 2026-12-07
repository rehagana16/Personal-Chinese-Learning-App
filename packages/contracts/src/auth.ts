import { z } from 'zod';

export const authStatusSchema = z.object({
  enabled: z.boolean(),
  authenticated: z.boolean(),
});

export const authLoginInputSchema = z.object({
  password: z.string().min(1),
}).strict();

export const authLoginResultSchema = z.object({
  authenticated: z.boolean(),
});

export type AuthStatus = z.infer<typeof authStatusSchema>;
export type AuthLoginInput = z.infer<typeof authLoginInputSchema>;
export type AuthLoginResult = z.infer<typeof authLoginResultSchema>;
