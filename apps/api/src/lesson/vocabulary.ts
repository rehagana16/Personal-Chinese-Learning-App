import { lessonWords as words } from '../media/lesson-words.js';
import type { LessonLearningStep } from './pilot.js';

export function wordStep(chapter: keyof typeof words, id: string, title: string, text: string, forms: string[]): LessonLearningStep {
  const vocabulary = forms.map((form) => {
    const word = words[chapter].find((item) => item.text === form);
    if (!word) throw new Error(`Missing ${chapter} vocabulary: ${form}`);
    return { ...word, audioId: `dialogue:${chapter}:${word.id}` };
  });
  return { id, kind: 'teach', title, text, vocabulary, references: [], showCharacters: false };
}
