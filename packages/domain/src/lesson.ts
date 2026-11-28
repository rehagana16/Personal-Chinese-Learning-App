import type { LessonPhase } from '@app/contracts';

export type LessonAttempt = { questionId: string; objectiveId: string; round: number; correct: boolean };

export function unresolvedLessonObjectives(
  questions: readonly { id: string; objectiveId: string }[],
  attempts: readonly LessonAttempt[],
): string[] {
  const initialObjectives = new Map(questions.map((question) => [question.id, question.objectiveId]));
  const missed = new Set<string>();
  const latest = new Map<string, LessonAttempt>();
  for (const attempt of attempts) {
    if (attempt.round === 0) {
      const objective = initialObjectives.get(attempt.questionId);
      if (objective === attempt.objectiveId && !attempt.correct) missed.add(objective);
      continue;
    }
    if ((latest.get(attempt.objectiveId)?.round ?? 0) < attempt.round) {
      latest.set(attempt.objectiveId, attempt);
    }
  }
  return [...new Set(initialObjectives.values())].filter((id) => missed.has(id) && !latest.get(id)?.correct);
}

export function nextLessonPhase(phase: LessonPhase, allQuestionsAnswered: boolean, unresolvedCount: number): LessonPhase {
  if (!allQuestionsAnswered || (phase !== 'quiz' && phase !== 'correction-quiz')) return phase;
  return unresolvedCount === 0 ? 'passed' : 'correction-learn';
}
