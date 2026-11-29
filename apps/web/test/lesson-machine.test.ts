import { afterEach, expect, it, vi } from 'vitest';
import type { LessonSessionView } from '@app/contracts';
import { lessonAdvanceInput, readLessonReceipt } from '../src/session/lesson-machine.js';

const view: LessonSessionView = {
  id: 'lesson-a', lessonId: 'first-numbers-1-1', version: 1, title: 'Hear your first numbers',
  objective: 'Match what you hear to a quantity.', phase: 'quiz', round: 0, stepIndex: 0, learningTotal: 0,
  step: null, question: null, answered: 5, total: 6, unresolvedObjectiveIds: [],
  completedAt: null, nextLessonId: null, unavailable: null,
};

afterEach(() => vi.unstubAllGlobals());

it('requires the server to confirm all answers before sending a round-boundary request', () => {
  expect(lessonAdvanceInput(view)).toBeNull();
  expect(lessonAdvanceInput({ ...view, answered: 6 })).toEqual({ expectedPhase: 'quiz', stepId: null, round: 0 });
  expect(lessonAdvanceInput({ ...view, phase: 'correction-quiz', answered: 1, total: 1, round: 3 }))
    .toEqual({ expectedPhase: 'correction-quiz', stepId: null, round: 3 });
  expect(lessonAdvanceInput({ ...view, phase: 'passed', answered: 6 })).toBeNull();
});

it('rejects a receipt for a different session or rep when reconciling a lost response', async () => {
  const receipt = {
    sessionId: 'lesson-a', repId: 'rep-b', status: 'answered', correct: true, rating: 'good', provenance: 'verified',
    answeredAt: '2026-11-18T01:00:00Z', sessionCompletedAt: null,
  };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(receipt))));
  await expect(readLessonReceipt('lesson-a', 'rep-a')).rejects.toThrow('Unexpected lesson receipt');
  await expect(readLessonReceipt('lesson-a', 'rep-b')).resolves.toEqual(receipt);
});
