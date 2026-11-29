import { answerSchema, lessonSubmitRepSchema, startSessionSchema, submitRepSchema } from '@app/contracts';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { LessonError, replyToLessonError } from '../lesson/errors.js';
import { loadCurrentSessionSummary, loadRepReceipt } from './rep-receipt.js';
import { previewGuidedPractice, submitRep } from './rep-service.js';
import { advanceGuidedPhase, completeSession, currentSession, loadGuidedSummary, startSession } from './session-service.js';

export interface SessionRouteDeps {
  db: Db;
  userId: string;
  now?: () => Date;
  audioDir?: string;
}

export function registerSessionRoutes(app: FastifyInstance, deps: SessionRouteDeps): void {
  const { db, userId } = deps;
  const clock = deps.now ?? (() => new Date());

  app.post('/sessions', async (request, reply) => {
    const input = startSessionSchema.safeParse(request.body === undefined ? {} : request.body);
    if (!input.success) return reply.code(400).send({ error: 'invalid_capabilities' });
    try {
      return reply.code(201).send(await startSession(db, userId, clock(), deps.audioDir, input.data.capabilities, input.data.reviewOnly));
    } catch (error) { return replyToLessonError(error, reply); }
  });

  app.get('/sessions/current', async (_request, reply) => {
    try {
      const session = await currentSession(db, userId, deps.audioDir);
      if (session === null) return reply.code(404).send({ error: 'no_open_session' });
      return reply.send(session);
    } catch (error) { return replyToLessonError(error, reply); }
  });

  app.get('/sessions/current/summary', async (_request, reply) => {
    const summary = await loadCurrentSessionSummary(db, userId);
    if (summary === null) return reply.code(404).send({ error: 'no_open_session' });
    return reply.send(summary);
  });

  app.get('/sessions/:id/reps/:repId', async (request, reply) => {
    const { id, repId } = request.params as { id: string; repId: string };
    const receipt = await loadRepReceipt(db, userId, id, repId);
    if (receipt === null) return reply.code(404).send({ error: 'rep_not_found' });
    return reply.send(receipt);
  });

  app.post('/sessions/:id/reps/:repId', async (request, reply) => {
    const { id, repId } = request.params as { id: string; repId: string };
    const submission = submitRepSchema.safeParse(request.body);
    if (!submission.success) return reply.code(400).send({ error: 'invalid_answer' });

    try {
      return reply.send(await submitRep(
        db, userId, id, repId, submission.data, clock(), deps.audioDir,
        lessonSubmitRepSchema.safeParse(request.body).success,
      ));
    } catch (error) {
      if (error instanceof LessonError) return replyToLessonError(error, reply);
      if (error instanceof Error) {
        switch (error.message) {
          case 'rep not found':
            return reply.code(404).send({ error: 'rep_not_found' });
          case 'rep already answered':
            return reply.code(409).send({ error: 'rep_answered' });
          case 'session completed':
            return reply.code(409).send({ error: 'session_completed' });
          case 'rep target is locked':
            return reply.code(409).send({ error: 'rep_locked' });
          case 'rep audio unavailable':
            return reply.code(409).send({ error: 'rep_skipped' });
          case 'guided practice incomplete':
            return reply.code(409).send({ error: 'guided_incomplete' });
        }
      }
      throw error;
    }
  });

  app.post('/sessions/:id/reps/:repId/guided', async (request, reply) => {
    const { id, repId } = request.params as { id: string; repId: string };
    const input = z.object({ expected: z.enum(['learn', 'example', 'practice']) }).strict().safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: 'invalid_phase' });
    try {
      return { phase: await advanceGuidedPhase(db, userId, id, repId, input.data.expected) };
    } catch (error) {
      if (error instanceof Error && error.message === 'rep not found') return reply.code(404).send({ error: 'rep_not_found' });
      if (error instanceof Error && ['session completed', 'rep already answered', 'guided phase changed'].includes(error.message)) {
        return reply.code(409).send({ error: 'guided_phase_changed' });
      }
      throw error;
    }
  });

  app.post('/sessions/:id/reps/:repId/practice', async (request, reply) => {
    const { id, repId } = request.params as { id: string; repId: string };
    const input = z.object({ answer: answerSchema }).strict().safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: 'invalid_answer' });
    try {
      return await previewGuidedPractice(db, userId, id, repId, input.data.answer, deps.audioDir);
    } catch (error) {
        if (error instanceof LessonError) return replyToLessonError(error, reply);
      if (error instanceof Error && error.message === 'rep not found') return reply.code(404).send({ error: 'rep_not_found' });
      if (error instanceof Error && ['session completed', 'guided phase changed', 'rep target is locked', 'rep audio unavailable'].includes(error.message)) {
        return reply.code(409).send({ error: 'practice_unavailable' });
      }
      throw error;
    }
  });

  app.post('/sessions/:id/complete', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      await completeSession(db, userId, id, clock());
      const summary = await loadGuidedSummary(db, userId, id);
      return reply.send(summary ? { status: 'completed', summary } : { status: 'completed' });
    } catch (error) {
      if (error instanceof Error && error.message === 'session not found') {
        return reply.code(404).send({ error: 'session_not_found' });
      }
      throw error;
    }
  });
}
