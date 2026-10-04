import { describe, expect, it } from 'vitest';
import { sessionViewSchema, type RepReceipt } from '@app/contracts';
import { initialSessionState, reduceSession } from '../src/session/session-machine.js';

export const session = sessionViewSchema.parse({ id: 's1', goalReps: 20, completedAt: null, counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 }, reps: [{ id: 'r1', position: 0, atom: { id: 'component:ri', kind: 'component', track: 'hanzi', form: '日', label: 'sun' }, audioUrl: null, skill: 'recognize', drill: 'recognize-choice', isNew: true, choices: [{ id: 'sun', label: 'sun' }], slots: [], candidates: [], writing: null }] });
const payload = { answer: { kind: 'choice' as const, choiceId: 'sun' }, effort: 'hard' as const };
const pending: RepReceipt = { sessionId: 's1', repId: 'r1', status: 'pending', correct: null, rating: null, provenance: null, answeredAt: null, sessionCompletedAt: null };
const submitting = () => reduceSession(reduceSession(reduceSession(initialSessionState, { type: 'loaded', session }), { type: 'input', submission: payload }), { type: 'submit' });
const reconciling = () => reduceSession(submitting(), { type: 'submit-failed', code: 'network_error' });

describe('durable session transitions', () => {
  it('recovers only persisted receipt values after a lost response', () => {
    const state = reduceSession(reconciling(), { type: 'receipt', receipt: { ...pending, status: 'answered', correct: true, rating: 'hard', provenance: 'verified', answeredAt: 'now' } });
    expect(state.phase).toBe('feedback');
    expect(state.receipt?.status).toBe('answered');
    expect(state.result).toBeNull();
    expect(state.rep?.id).toBe('r1');
    expect(state.message).toContain('unavailable');
    expect(reduceSession(state, { type: 'submit' })).toEqual(state);
  });
  it('retains exact payload for explicit pending retry', () => {
    const state = reduceSession(reconciling(), { type: 'receipt', receipt: pending });
    expect(state.phase).toBe('retry');
    expect(state.submission).toEqual(payload);
    expect(reduceSession(state, { type: 'retry' }).phase).toBe('submitting');
  });
  it.each(['skipped', 'closed', 'foreign', 'missing'] as const)('blocks %s without claiming saved', (kind) => {
    const state = kind === 'missing'
      ? reduceSession(reconciling(), { type: 'receipt-failed', message: 'Rep not found.' })
      : reduceSession(reconciling(), { type: 'receipt', receipt: { ...pending, ...(kind === 'skipped' ? { status: 'skipped' } : kind === 'closed' ? { sessionCompletedAt: 'now' } : { repId: 'foreign' }) } });
    expect(state.phase).toBe('blocked');
    expect(state.message).not.toContain('saved');
    expect(reduceSession(state, { type: 'retry' })).toEqual(state);
  });
  it('does not infer a saved answer from disappearing queue entries', () => {
    const state = reduceSession(reconciling(), { type: 'loaded', session: { ...session, reps: [], counts: { total: 1, answered: 1, skipped: 0, pending: 0, unavailable: 0 } } });
    expect(state.phase).toBe('blocked');
    expect(state.rep?.id).toBe('r1');
    expect(state.submission).toEqual(payload);
    expect(state.message).not.toContain('saved');
  });
  it('keeps authoritative feedback when completion fails', () => {
    const state = reduceSession(submitting(), { type: 'submitted', result: { correct: true, rating: 'hard', provenance: 'verified', expected: 'sun', newlyUnlocked: [] } });
    const failed = reduceSession(reduceSession(state, { type: 'complete' }), { type: 'complete-failed', message: 'Could not finish.' });
    expect(failed.phase).toBe('feedback');
    expect(failed.result).toEqual(state.result);
  });
});
it.each([false, true])('preserves an authoritative skipped outcome when refresh removes the rep (closed=%s)', (closed) => {
  const receiptState = reduceSession(reconciling(), { type: 'receipt', receipt: { ...pending, status: 'skipped', sessionCompletedAt: closed ? 'now' : null } });
  const refreshed = reduceSession(receiptState, { type: 'loaded', session: { ...session, completedAt: closed ? 'now' : null, reps: [], counts: { total: 1, answered: 0, skipped: 1, pending: 0, unavailable: 0 } } });
  expect(refreshed.message).toContain('skipped');
  expect(refreshed.message).not.toContain('saved');
  expect(refreshed.session?.counts.skipped).toBe(1);
  expect(refreshed.rep?.id).toBe('r1');
  expect(reduceSession(refreshed, { type: 'retry' })).toEqual(refreshed);
  if (closed) {
    expect(refreshed.message).toContain('closed');
    expect(reduceSession(refreshed, { type: 'next' })).toEqual(refreshed);
  } else expect(reduceSession(refreshed, { type: 'next' }).phase).toBe('loading');
});
