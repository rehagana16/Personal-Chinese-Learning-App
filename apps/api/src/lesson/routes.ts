import { lessonAdvanceSchema, lessonPracticeSchema, sessionCapabilitiesSchema } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { SessionRouteDeps } from '../session/routes.js';
import { replyToLessonError } from './errors.js';
import { advanceLesson, checkLessonPractice, loadLessonCatalog, loadLessonSession, startLesson } from './lesson-service.js';

const startSchema = z.union([
  z.object({ capabilities: sessionCapabilitiesSchema.default({}) }).strict(),
  z.object({ upgradeFromVersion: z.number().int().positive(), sessionId: z.string().min(1), capabilities: sessionCapabilitiesSchema.default({}) }).strict(),
]);

export function registerLessonRoutes(app: FastifyInstance, { db, userId, audioDir, now = () => new Date() }: SessionRouteDeps) {
  app.get('/lessons', () => loadLessonCatalog(db, userId, now()));

  app.post<{ Params: { lessonId: string } }>('/lessons/:lessonId/start', async (request, reply) => {
    const input = startSchema.safeParse(request.body ?? {});
    if (!input.success) return reply.code(400).send({ error: 'invalid_capabilities' });
    try {
      const result = await startLesson(db, userId, request.params.lessonId, input.data.capabilities, now(), audioDir,
        'upgradeFromVersion' in input.data ? input.data : undefined);
      return reply.code(201).send(result);
    } catch (error) { return replyToLessonError(error, reply); }
  });

  app.get<{ Params: { id: string } }>('/lesson-sessions/:id', async (request, reply) => {
    try {
      return await loadLessonSession(db, userId, request.params.id, audioDir);
    } catch (error) { return replyToLessonError(error, reply); }
  });

  app.post<{ Params: { id: string } }>('/lesson-sessions/:id/practice', async (request, reply) => {
    const input = lessonPracticeSchema.safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: 'invalid_answer' });
    try {
      return await checkLessonPractice(db, userId, request.params.id, input.data, audioDir);
    } catch (error) { return replyToLessonError(error, reply); }
  });

  app.post<{ Params: { id: string } }>('/lesson-sessions/:id/advance', async (request, reply) => {
    const input = lessonAdvanceSchema.safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: 'invalid_step' });
    try {
      return await advanceLesson(db, userId, request.params.id, input.data, now(), audioDir);
    } catch (error) { return replyToLessonError(error, reply); }
  });
}
