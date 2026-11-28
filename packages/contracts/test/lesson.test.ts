import { expect, it } from 'vitest';
import { lessonAdvanceSchema, lessonPracticeSchema, lessonQuestionViewSchema } from '../src/index.js';

it('rejects practice with a forged correctness flag', () => {
  const input = { expectedPhase: 'learn', stepId: 'practice-one', answer: { kind: 'choice', choiceId: 'n1' } };
  expect(lessonPracticeSchema.safeParse(input).success).toBe(true);
  expect(lessonPracticeSchema.safeParse({ ...input, correct: true }).success).toBe(false);
  expect(lessonPracticeSchema.safeParse({ ...input, answer: { ...input.answer, correct: true } }).success).toBe(false);
});

it('requires a step ID for teaching and a round number at the quiz boundary', () => {
  expect(lessonAdvanceSchema.safeParse({ expectedPhase: 'learn', stepId: 'intro' }).success).toBe(true);
  expect(lessonAdvanceSchema.safeParse({ expectedPhase: 'quiz', stepId: null, round: 0 }).success).toBe(true);
  expect(lessonAdvanceSchema.safeParse({ expectedPhase: 'correction-quiz', stepId: null }).success).toBe(false);
  expect(lessonAdvanceSchema.safeParse({ expectedPhase: 'learn', stepId: null }).success).toBe(false);
});

it('rejects answer keys in public question views', () => {
  const view = {
    id: 'first-numbers-1-1@1/Q1',
    repId: 'rep-one',
    presentation: 'audio-quantity',
    prompt: 'Which number did you hear?',
    choices: [{ id: 'n1', label: '1' }, { id: 'n2', label: '2' }, { id: 'n3', label: '3' }],
    audioUrl: '/media/syllable%3Ayi1',
    writing: null,
  };
  expect(lessonQuestionViewSchema.safeParse(view).success).toBe(true);
  expect(lessonQuestionViewSchema.safeParse({ ...view, correctChoiceId: 'n1' }).success).toBe(false);
});
