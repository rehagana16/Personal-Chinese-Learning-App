import type { Tx } from '../db.js';
import { getLessonDefinition } from './catalog.js';
import type { LessonQuestionDefinition } from './pilot.js';
import { lessonQuestionView, questionAvailability } from './question-view.js';

export const lessonPairKey = (atomId: string, skill: string) => atomId + '\u0000' + skill;

/** Only completed, version-resolved lessons grant review of their exact taught pairs. */
export async function loadLessonReviewTemplates(db: Tx, userId: string): Promise<ReadonlyMap<string, LessonQuestionDefinition>> {
  const passes = await db.session.findMany({
    where: { userId, lessonId: { not: null }, lessonPhase: 'passed', completedAt: { not: null } },
    select: { lessonId: true, lessonVersion: true },
    orderBy: [{ completedAt: 'asc' }, { id: 'asc' }],
  });
  const templates = new Map<string, LessonQuestionDefinition>();
  for (const pass of passes) {
    if (!pass.lessonId || pass.lessonVersion === null) continue;
    for (const question of getLessonDefinition(pass.lessonId, pass.lessonVersion)?.reviews ?? []) {
      const key = lessonPairKey(question.targetAtomId, question.skill);
      if (!templates.has(key)) templates.set(key, question);
    }
  }
  return templates;
}

export async function canOfferLessonReview(db: Tx, question: LessonQuestionDefinition, audioDir?: string): Promise<boolean> {
  const view = await lessonQuestionView(db, question, null, question.choiceIds, audioDir);
  return questionAvailability(view) === null;
}
