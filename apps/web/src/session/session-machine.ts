import type { RepReceipt, RepResult, RepView, SessionView, SubmitRep } from '@app/contracts';

export type SessionState = {
  phase: 'loading' | 'answering' | 'submitting' | 'reconciling' | 'feedback' | 'retry' | 'blocked' | 'empty' | 'completing' | 'error';
  session: SessionView | null;
  rep: RepView | null;
  submission: SubmitRep | null;
  result: RepResult | null;
  receipt: RepReceipt | null;
  message: string | null;
  beforeCompletion?: SessionState['phase'];
};

export type SessionEvent =
  | { type: 'loaded'; session: SessionView }
  | { type: 'load-failed'; message: string }
  | { type: 'input'; submission: SubmitRep }
  | { type: 'guided'; phase: RepView['guidedPhase'] }
  | { type: 'submit' }
  | { type: 'submitted'; result: RepResult }
  | { type: 'submit-failed'; code: string }
  | { type: 'receipt'; receipt: RepReceipt }
  | { type: 'receipt-failed'; message: string }
  | { type: 'retry' }
  | { type: 'next' }
  | { type: 'complete' }
  | { type: 'completed' }
  | { type: 'complete-failed'; message: string };

export const initialSessionState: SessionState = {
  phase: 'loading', session: null, rep: null, submission: null, result: null, receipt: null, message: null,
};
const saved = (state: SessionState): boolean => state.result !== null || state.receipt?.status === 'answered';
const closed = (state: SessionState): boolean => state.session?.completedAt != null || state.receipt?.sessionCompletedAt != null;
const skippedMessage = (state: SessionState): string => `This rep was skipped. No answer result is available.${closed(state) ? ' This session is closed. Return to Today.' : ''}`;

export function reduceSession(state: SessionState, event: SessionEvent): SessionState {
  switch (event.type) {
    case 'loaded': {
      const session = event.session;
      if (state.session && state.rep && session.id !== state.session.id) {
        return { ...state, phase: saved(state) ? 'feedback' : 'blocked', message: 'The current session changed. End this session or return to Today.' };
      }
      if (saved(state)) return { ...state, session };
      if (state.receipt?.status === 'skipped') {
        const refreshed = { ...state, session };
        return { ...refreshed, phase: 'blocked', message: skippedMessage(refreshed) };
      }
      if (state.rep && state.submission) {
        if (session.completedAt !== null) return { ...state, session, phase: 'blocked', message: 'This session is closed. This answer cannot be retried.' };
        if (state.phase === 'blocked' && state.message?.includes('Availability changed')) return { ...state, session };
        if (!session.reps.some((rep) => rep.id === state.rep?.id)) {
          return { ...state, session, phase: 'blocked', message: 'This rep is no longer available. Only an answered receipt can confirm its outcome.' };
        }
        return { ...state, session };
      }
      if (session.completedAt !== null) return { ...state, session, phase: 'blocked', message: 'This session is closed. Return to Today.' };
      const rep = [...session.reps].sort((a, b) => a.position - b.position)[0] ?? null;
      return { ...initialSessionState, session, rep, phase: rep ? 'answering' : 'empty', message: rep ? null : session.counts.pending === 0 ? 'No pending reps remain.' : 'Pending reps are unavailable because their prerequisites are not currently met.' };
    }
    case 'load-failed':
      if (state.receipt?.status === 'skipped') return { ...state, phase: 'blocked', message: `${skippedMessage(state)} ${event.message}` };
      return { ...state, phase: saved(state) ? 'feedback' : state.rep ? 'blocked' : 'error', message: event.message };
    case 'input':
      return state.phase === 'answering' ? { ...state, submission: event.submission } : state;
    case 'guided':
      return state.phase === 'answering' && state.rep ? { ...state, rep: { ...state.rep, guidedPhase: event.phase }, submission: null } : state;
    case 'submit':
      return state.phase === 'answering' && state.submission ? { ...state, phase: 'submitting', message: null } : state;
    case 'submitted':
      return state.phase === 'submitting' ? { ...state, phase: 'feedback', result: event.result, message: 'Answer saved.' } : state;
    case 'submit-failed':
      if (state.phase !== 'submitting') return state;
      if (event.code === 'rep_locked' || event.code === 'rep_skipped') {
        return { ...state, phase: 'blocked', message: event.code === 'rep_locked' ? 'This rep is now locked. Availability changed.' : 'This rep was skipped. Availability changed.' };
      }
      return { ...state, phase: 'reconciling', message: 'Checking the stored outcome before any retry.' };
    case 'receipt': {
      if (saved(state)) return state;
      const receipt = event.receipt;
      if (receipt.sessionId !== state.session?.id || receipt.repId !== state.rep?.id) {
        return { ...state, phase: 'blocked', message: 'Receipt does not belong to this rep. Outcome remains unresolved.' };
      }
      if (receipt.status === 'answered') return { ...state, receipt, result: null, phase: 'feedback', message: 'Answer saved. Detailed expected-answer and unlock feedback is unavailable for this recovered answer.' };
      if (receipt.status === 'skipped') return { ...state, receipt, phase: 'blocked', message: skippedMessage({ ...state, receipt }) };
      if (receipt.sessionCompletedAt !== null) return { ...state, receipt, phase: 'blocked', message: 'This session is closed. The pending answer cannot be retried.' };
      return { ...state, receipt, phase: 'retry', message: 'The answer is still pending. Retry explicitly with the same answer and effort.' };
    }
    case 'receipt-failed':
      return saved(state) ? state : { ...state, phase: 'blocked', message: event.message };
    case 'retry':
      return state.phase === 'retry' && state.submission && state.receipt?.status === 'pending' && state.receipt.sessionCompletedAt === null
        ? { ...state, phase: 'submitting', message: null } : state;
    case 'next':
      return state.phase === 'feedback' || (state.phase === 'blocked' && !closed(state) && (state.receipt?.status === 'skipped' || state.message?.includes('Availability changed')))
        ? { ...initialSessionState, session: state.session } : state;
    case 'complete':
      return state.session && !['submitting', 'reconciling', 'completing', 'loading'].includes(state.phase)
        ? { ...state, beforeCompletion: state.phase, phase: 'completing' } : state;
    case 'completed':
      return state.phase === 'completing' ? { ...state, phase: 'empty', message: 'Session completed.' } : state;
    case 'complete-failed':
      return state.phase === 'completing' ? { ...state, phase: state.beforeCompletion ?? 'blocked', message: event.message } : state;
  }
}
