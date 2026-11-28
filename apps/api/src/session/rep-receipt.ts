import {
  currentSessionSummarySchema,
  repReceiptSchema,
  type CurrentSessionSummary,
  type RepReceipt,
} from '@app/contracts';
import type { Db } from '../db.js';

export async function loadRepReceipt(
  db: Db, userId: string, sessionId: string, repId: string,
): Promise<RepReceipt | null> {
  const row = await db.rep.findFirst({
    where: { id: repId, sessionId, session: { userId } },
    select: {
      id: true, sessionId: true, status: true, correct: true, rating: true,
      provenance: true, answeredAt: true, session: { select: { completedAt: true } },
    },
  });
  if (row === null) return null;
  return repReceiptSchema.parse({
    sessionId: row.sessionId,
    repId: row.id,
    status: row.status,
    correct: row.correct,
    rating: row.rating,
    provenance: row.provenance,
    answeredAt: row.answeredAt?.toISOString() ?? null,
    sessionCompletedAt: row.session.completedAt?.toISOString() ?? null,
  });
}

export async function loadCurrentSessionSummary(
  db: Db, userId: string,
): Promise<CurrentSessionSummary | null> {
  const row = await db.session.findFirst({
    where: { userId, completedAt: null },
    orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
    select: { id: true, lessonId: true, _count: { select: { reps: { where: { status: 'pending' } } } } },
  });
  if (row === null) return null;
  return currentSessionSummarySchema.parse({
    id: row.id, pendingReps: row._count.reps, ...(row.lessonId ? { lessonId: row.lessonId } : {}),
  });
}
