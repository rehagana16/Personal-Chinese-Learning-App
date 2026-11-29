import {
  repReceiptSchema, type LessonAdvanceInput, type LessonSessionView, type RepReceipt,
} from '@app/contracts';
import { apiGet } from '../api.js';

export type LessonClientState =
  | { kind: 'loading' | 'error'; view: null }
  | { kind: 'ready' | 'submitting' | 'reconciling'; view: LessonSessionView };

export function lessonAdvanceInput(view: LessonSessionView): LessonAdvanceInput | null {
  if (view.phase === 'learn' || view.phase === 'correction-learn') {
    return view.step && (!view.step.practice || view.step.practicePassed)
      ? { expectedPhase: view.phase, stepId: view.step.id } : null;
  }
  if ((view.phase === 'quiz' || view.phase === 'correction-quiz') && view.total > 0 && view.answered === view.total) {
    return { expectedPhase: view.phase, stepId: null, round: view.round };
  }
  return null;
}

export async function readLessonReceipt(sessionId: string, repId: string, signal?: AbortSignal): Promise<RepReceipt> {
  const receipt = await apiGet(`/sessions/${encodeURIComponent(sessionId)}/reps/${encodeURIComponent(repId)}`,
    repReceiptSchema, signal);
  if (receipt.sessionId !== sessionId || receipt.repId !== repId) throw new Error('Unexpected lesson receipt');
  return receipt;
}

export function lessonPosition(view: LessonSessionView): string {
  return [view.id, view.phase, view.round, view.step?.id, view.question?.repId].join('/');
}
