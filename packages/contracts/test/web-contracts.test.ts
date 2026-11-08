import { describe, expect, it } from 'vitest';
import {
  answerSchema,
  atomDetailSchema,
  atomSummarySchema,
  currentSessionSummarySchema,
  drillSchema,
  nextUnlocksSchema,
  repReceiptSchema,
  sessionViewSchema,
  startSessionSchema,
  writingPromptSchema,
} from '../src/index.js';

const pendingReceipt = {
  sessionId: 'session-1', repId: 'rep-1', status: 'pending',
  correct: null, rating: null, provenance: null, answeredAt: null,
  sessionCompletedAt: null,
};

const atom = {
  id: 'character:ri', kind: 'character', track: 'hanzi', form: '日', label: '日',
  meaning: 'sun', pinyin: 'rì',
};

const rep = {
  id: 'rep-1', position: 0, atom, audioUrl: null, skill: 'write',
  drill: 'write-strokes', isNew: true, choices: [], slots: [], candidates: [], writing: null,
};

const session = {
  id: 'session-1', goalReps: 8, completedAt: null, reps: [rep],
  counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 },
};

describe('writing contracts', () => {
  it('accepts_negative_y_and_rejects_unbounded_or_untrusted_strokes', () => {
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[33, -80], [997, 867]]] }).success).toBe(true);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[0, NaN], [1, 2]]] }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: Array(33).fill([[0, 0], [1, 1]]) }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [Array(257).fill([0, 0])] }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[0, 0], [1, 1]]], correct: true }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[0, 0], [1, 1]]], source: 'trusted' }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[0, 0], [1, 1]]], viewBox: [0, 0, 10, 10] }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [] }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[0, 0]]] }).success).toBe(false);
    expect(answerSchema.safeParse({ kind: 'strokes', strokes: [[[4097, 0], [1, 2]]] }).success).toBe(false);
  });

  it('validates prompt geometry and matching paths', () => {
    const prompt = { mode: 'trace', paths: ['M 0 0 L 2 2'], medians: [[[0, 0], [2, 2]]], viewBox: [0, 0, 1024, 1024], representative: false };
    expect(writingPromptSchema.safeParse(prompt).success).toBe(true);
    expect(writingPromptSchema.safeParse({ ...prompt, paths: [] }).success).toBe(false);
    expect(writingPromptSchema.safeParse({ ...prompt, paths: ['M 0 0 L 2 2', 'M 1 1'] }).success).toBe(false);
    expect(writingPromptSchema.safeParse({ ...prompt, paths: ['<script>'] }).success).toBe(false);
    expect(writingPromptSchema.safeParse({ ...prompt, viewBox: [0, 0, 0, 1024] }).success).toBe(false);
    expect(writingPromptSchema.safeParse({ ...prompt, viewBox: [0, 0, Infinity, 1024] }).success).toBe(false);
    expect(drillSchema.safeParse('write-strokes').success).toBe(true);
    expect(drillSchema.safeParse('recall-text').success).toBe(true);
  });
});

describe('receipt and session contracts', () => {
  it('enforces receipt status consistency', () => {
    const answered = { ...pendingReceipt, status: 'answered', correct: false, rating: 'again', provenance: 'verified', answeredAt: '2026-10-01T00:00:00.000Z' };
    const skipped = { ...pendingReceipt, status: 'skipped' };
    expect(repReceiptSchema.safeParse(pendingReceipt).success).toBe(true);
    expect(repReceiptSchema.safeParse({ ...pendingReceipt, correct: true }).success).toBe(false);
    expect(repReceiptSchema.safeParse({ ...skipped, rating: 'easy' }).success).toBe(false);
    expect(repReceiptSchema.safeParse(answered).success).toBe(true);
    expect(repReceiptSchema.safeParse({ ...answered, answeredAt: null }).success).toBe(false);
    expect(repReceiptSchema.safeParse({ ...answered, provenance: null }).success).toBe(false);
  });

  it('counts all persisted pending rows and separately records unavailable reps', () => {
    expect(sessionViewSchema.safeParse({ ...session, reps: [{ ...rep, writing: undefined }] }).success).toBe(false);
    expect(sessionViewSchema.safeParse({ ...session, counts: { total: 3, answered: 1, skipped: 1, pending: 1, unavailable: 0 } }).success).toBe(true);
    expect(sessionViewSchema.safeParse({ ...session, reps: [], counts: { total: 3, answered: 1, skipped: 1, pending: 1, unavailable: 1 } }).success).toBe(true);
    expect(sessionViewSchema.safeParse({ ...session, counts: { total: 4, answered: 1, skipped: 1, pending: 1, unavailable: 0 } }).success).toBe(false);
    expect(sessionViewSchema.safeParse({ ...session, counts: { total: 3, answered: 1, skipped: 1, pending: 1, unavailable: 1 } }).success).toBe(false);
    expect(sessionViewSchema.safeParse({ ...session, counts: { total: 1, answered: 0, skipped: 0, pending: -1, unavailable: 0 } }).success).toBe(false);
  });

  it('defaults omitted writing capability and keeps current summary small', () => {
    expect(startSessionSchema.parse({})).toEqual({ capabilities: { writing: true } });
    expect(startSessionSchema.parse({ capabilities: {} })).toEqual({ capabilities: { writing: true } });
    expect(startSessionSchema.parse({ capabilities: { writing: false } })).toEqual({ capabilities: { writing: false } });
    expect(startSessionSchema.safeParse({ capabilities: { writing: true, camera: true } }).success).toBe(false);
    expect(currentSessionSummarySchema.safeParse({ id: 'session-1', pendingReps: 0 }).success).toBe(true);
    expect(currentSessionSummarySchema.safeParse({ id: 'session-1', pendingReps: -1 }).success).toBe(false);
    expect(currentSessionSummarySchema.safeParse({ id: 'session-1', pendingReps: 1, reps: [rep] }).success).toBe(false);
  });
});

describe('atom web summaries', () => {
  it('selects public fields without geometry or audio metadata', () => {
    expect(atomSummarySchema.parse(atom)).toEqual(atom);
    expect(atomSummarySchema.safeParse({ ...atom, strokePaths: ['M 0 0'] }).success).toBe(false);
    expect(nextUnlocksSchema.safeParse({ items: [{ atom, unmet: [{ atom, skills: ['write'] }] }] }).success).toBe(true);
    expect(nextUnlocksSchema.safeParse({ items: Array(4).fill({ atom, unmet: [] }) }).success).toBe(false);
    expect(atomDetailSchema.safeParse({ atom, unlocked: true, parts: [], dependents: [atom], history: [] }).success).toBe(true);
    const history = { repId: 'rep-1', skill: 'write', correct: true, rating: 'good', provenance: 'verified', answeredAt: '2026-10-01T00:00:00.000Z' };
    expect(atomDetailSchema.safeParse({ atom, unlocked: true, parts: [], dependents: [], history: Array(21).fill(history) }).success).toBe(false);
  });

  it('defaults other readings to empty and bounds their shape', () => {
    const base = { atom, unlocked: true, parts: [], dependents: [], history: [] };
    const reading = { pinyin: 'zhang3', form: 'zhǎng', meaning: 'chief' };
    expect(atomDetailSchema.parse(base).otherReadings).toEqual([]);
    expect(atomDetailSchema.parse({ ...base, otherReadings: [reading] }).otherReadings).toEqual([reading]);
    expect(atomDetailSchema.safeParse({ ...base, otherReadings: Array(7).fill(reading) }).success).toBe(false);
    expect(atomDetailSchema.safeParse({ ...base, otherReadings: [{ ...reading, meaning: '' }] }).success).toBe(false);
    expect(atomDetailSchema.safeParse({ ...base, otherReadings: [{ ...reading, extra: 'x' }] }).success).toBe(false);
  });
});
