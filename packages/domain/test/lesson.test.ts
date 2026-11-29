import { expect, it } from 'vitest';
import { nextLessonPhase, unresolvedLessonObjectives } from '../src/index.js';

const questions = [
  { id: 'q1', objectiveId: 'hear-one' },
  { id: 'q2', objectiveId: 'hear-two' },
  { id: 'q3', objectiveId: 'hear-one' },
];

it('requires a fresh correction for any initial mistake', () => {
  const quiz = [
    { questionId: 'q1', objectiveId: 'hear-one', correct: false, round: 0 },
    { questionId: 'q2', objectiveId: 'hear-two', correct: true, round: 0 },
    { questionId: 'q3', objectiveId: 'hear-one', correct: true, round: 0 },
  ];
  expect(unresolvedLessonObjectives(questions, quiz)).toEqual(['hear-one']);
  const correction = { questionId: 'correction-one', objectiveId: 'hear-one', correct: false, round: 1 };
  expect(unresolvedLessonObjectives(questions, [...quiz, correction])).toEqual(['hear-one']);
  expect(unresolvedLessonObjectives(questions, [...quiz, correction, { ...correction, correct: true, round: 2 }])).toEqual([]);
});

it('keeps practice separate from quiz completion', () => {
  expect(nextLessonPhase('learn', true, 0)).toBe('learn');
  expect(nextLessonPhase('correction-learn', true, 0)).toBe('correction-learn');
  expect(nextLessonPhase('quiz', false, 0)).toBe('quiz');
});

it('passes completed rounds immediately and preserves a pass', () => {
  expect(nextLessonPhase('quiz', true, 0)).toBe('passed');
  expect(nextLessonPhase('quiz', true, 1)).toBe('correction-learn');
  expect(nextLessonPhase('correction-quiz', true, 1)).toBe('correction-learn');
  expect(nextLessonPhase('correction-quiz', true, 0)).toBe('passed');
  expect(nextLessonPhase('passed', true, 1)).toBe('passed');
});
