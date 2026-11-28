import type { FastifyReply } from 'fastify';

export class LessonError extends Error {
  constructor(readonly status: 400 | 404 | 409, readonly code: string) {
    super(code);
  }
}

export class ActiveSessionError extends LessonError {
  constructor(readonly sessionId: string, readonly kind: 'lesson' | 'legacy') {
    super(409, 'active_session');
  }
}

export function replyToLessonError(error: unknown, reply: FastifyReply) {
  if (error instanceof ActiveSessionError) {
    return reply.code(409).send({ error: error.code, sessionId: error.sessionId, kind: error.kind });
  }
  if (error instanceof LessonError) return reply.code(error.status).send({ error: error.code });
  throw error;
}
