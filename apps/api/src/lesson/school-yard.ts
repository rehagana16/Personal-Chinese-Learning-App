import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'school-yard';
const id = 'school-yard-1-1';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;
const hear = 'objective:school-yard:hear-plan';
const read = 'objective:school-yard:read-student-card';
const actions = { book: '看书', song: '唱歌', slate: '写字' } as const;
const students = { elementary: '小学生', secondary: '中学生', university: '大学生' } as const;
const choices = [{ id: 'book', label: 'Read a book' }, { id: 'song', label: 'Sing' }, { id: 'slate', label: 'Write characters' }];
const choiceIds = choices.map(({ id }) => id);
type Activity = keyof typeof actions;
type Card = readonly [keyof typeof students, Activity];

export const schoolYardReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '下课后 / 我和同学 / 老师', label: 'Hear who will do an activity after class' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '小学生 / 中学生 / 大学生', label: 'Find an after-class plan on a student card' },
] as const;

function spoken(key: string, clip: string, who: 'speaker' | 'teacher', activity: Activity): ContextQuestion {
  return {
    id: `${id}@1/${key}`, objectiveId: 'hear-plan', targetAtomId: hear, skill: 'hear', presentation: 'audio-choice',
    prompt: who === 'teacher' ? 'What will the teacher do after class?' : 'What will the speaker do with a classmate after class?',
    audioId: audio(clip), choices, choiceIds, correctChoiceId: activity,
  };
}

function cards(key: string, entries: [Card, Card, Card], selected: 0 | 1 | 2): ContextQuestion {
  const [school, activity] = entries[selected];
  const detail = entries.map(([s, a]) => students[s] + '　' + actions[a]).join('\n');
  return {
    id: `${id}@1/${key}`, objectiveId: 'read-student-card', targetAtomId: read, skill: 'recognize', presentation: 'reading-choice',
    prompt: `What will the ${school}${school === 'university' ? '' : ' school'} student do after class?`,
    notice: { heading: 'After-class student cards', detail }, choices, choiceIds, correctChoiceId: activity,
  };
}

const activities = wordStep(chapter, 'yard-activities', 'Explore the reading bench and microphone',
  'Tap the open book to hear “read a book.” Tap the microphone to hear “sing.”', ['看书', '唱歌']);
const after = wordStep(chapter, 'yard-after', 'Make plans for after class',
  'Tap the writing slate for the third activity. Listen to how you say “after class.”', ['写字', '下课后']);
const people = wordStep(chapter, 'yard-people', 'Listen for the people',
  'One word means a classmate. The other means a teacher. Listen for who will do each activity.', ['同学', '老师']);
const together = wordStep(chapter, 'yard-together', 'Invite a classmate along',
  'Listen to the two words. Wǒ hé tóngxué means “my classmate and I.”', ['我', '和']);
const ask = wordStep(chapter, 'yard-question', 'Ask about a plan',
  'Use nǐ when asking someone directly. Put zuò shénme at the end to ask what they will do.', ['你', '做什么']);
const schools = wordStep(chapter, 'yard-schools', 'Meet two students',
  'Both names end in xuéshēng, “student.” Listen to the first syllable to tell the two school levels apart.', ['小学生', '中学生']);
const university = wordStep(chapter, 'yard-university', 'Meet the university student',
  'The third student label begins with dà. Each student has a card with an after-class plan.', ['大学生']);
const model: LessonLearningStep = {
  id: 'yard-model', kind: 'example', title: 'Ask what happens after class', references: [], showCharacters: false,
  text: 'Hear the question, then listen for who will join the speaker and what they plan to do.',
  lines: [
    { id: 'question', text: '你下课后做什么？', pinyin: 'Nǐ xiàkè hòu zuò shénme?', translation: 'What do you do after class?', audioId: audio('01') },
    { id: 'reply', text: '我下课后和同学唱歌。', pinyin: 'Wǒ xiàkè hòu hé tóngxué chàng gē.', translation: 'I sing with a classmate after class.', audioId: audio('02') },
  ],
};
const listening: LessonLearningStep = {
  id: 'yard-listen', kind: 'practice', title: 'Follow the right person', references: [], showCharacters: false,
  text: 'Listen for the speaker and the teacher. Tap the activity for the person in the question.',
  practice: spoken('practice-hear', '03', 'speaker', 'book'),
};
const reading: LessonLearningStep = {
  id: 'yard-read', kind: 'practice', title: 'Explore the student cards', references: [], showCharacters: false,
  text: 'Tap the hanging cards to read them. Find the student in the question, then choose their activity.',
  practice: cards('practice-read', [['university', 'slate'], ['elementary', 'book'], ['secondary', 'song']], 2),
};
const quizCards: [Card, Card, Card] = [['secondary', 'slate'], ['university', 'book'], ['elementary', 'song']];

export const schoolYard: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 14, chapterTitle: 'School Yard', title: 'Meet after class',
  prerequisiteLessonIds: ['classroom-1-1'], objective: 'Hear who will do an activity after class and find a student’s plan on their card.',
  resultText: 'You followed a spoken after-class plan and read student cards. Both skills will return in review.',
  learningSteps: [activities, after, people, together, ask, schools, university, model, listening, reading, {
    ...model, id: 'yard-speak', title: 'Tell a classmate your plan',
    text: 'Ask the model question aloud. Then answer with an activity of your choice. Include hé tóngxué if a classmate will join you.',
  }],
  quiz: [spoken('quiz-hear', '04', 'teacher', 'song'), cards('quiz-read', quizCards, 1)],
  corrections: [
    { steps: [people, { ...listening, id: 'yard-rehear', practice: spoken('retry-hear', '04', 'teacher', 'song') }],
      question: spoken('correct-hear', '05', 'teacher', 'book') },
    { steps: [schools, { ...reading, id: 'yard-reread', practice: cards('retry-read', quizCards, 1) }],
      question: cards('correct-read', [['elementary', 'slate'], ['secondary', 'book'], ['university', 'song']], 0) },
  ],
  reviews: [spoken('review-hear', '06', 'speaker', 'book'),
    cards('review-read', [['university', 'song'], ['secondary', 'slate'], ['elementary', 'book']], 1)],
};
