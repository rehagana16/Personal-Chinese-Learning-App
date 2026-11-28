import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'classroom';
const id = 'classroom-1-1';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;
const hear = 'objective:classroom:hear-class';
const read = 'objective:classroom:read-timetable';
const subjects = { chinese: '汉语课', computer: '电脑课', writing: '写字课' } as const;
const days = { Monday: '星期一', Tuesday: '星期二' } as const;
const periods = { morning: '上午', afternoon: '下午' } as const;
const choices = [{ id: 'chinese', label: 'Chinese language' }, { id: 'computer', label: 'Computing' }, { id: 'writing', label: 'Handwriting' }];
const choiceIds = choices.map(({ id }) => id);
type Subject = keyof typeof subjects;
type Period = keyof typeof periods;
type Slot = readonly [keyof typeof days, Period, Subject];

export const classroomReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '汉语课 / 电脑课 / 写字课', label: 'Identify a class in a spoken study plan' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '星期一 / 星期二 · 上午 / 下午', label: 'Find a class on a weekly timetable' },
] as const;

function hearClass(key: string, clip: string, period: Period, subject: Subject): ContextQuestion {
  return {
    id: `${id}@1/${key}`, objectiveId: 'hear-class', targetAtomId: hear, skill: 'hear', presentation: 'audio-choice',
    prompt: `Which class does the student take in the ${period}?`, audioId: audio(clip), choices, choiceIds, correctChoiceId: subject,
  };
}

function timetable(key: string, slots: [Slot, Slot, Slot], selected: 0 | 1 | 2): ContextQuestion {
  const [day, period, subject] = slots[selected];
  const detail = slots.map(([d, p, s]) => [days[d], periods[p], subjects[s]].join('　')).join('\n');
  return {
    id: `${id}@1/${key}`, objectiveId: 'read-timetable', targetAtomId: read, skill: 'recognize', presentation: 'reading-choice',
    prompt: `Which class meets on ${day} ${period}?`, notice: { heading: 'Class timetable', detail },
    choices, choiceIds, correctChoiceId: subject,
  };
}

const books = wordStep(chapter, 'class-subjects', 'Explore two subject desks',
  'Tap the phrasebook for Chinese language class. Tap the laptop for computer class. Both end with kè, “class.”', ['汉语课', '电脑课']);
const writing = wordStep(chapter, 'class-attend', 'Visit the handwriting desk',
  'Tap the brush to hear the third subject. Before a class name, shàng means “attend.”', ['写字课', '上']);
const times = wordStep(chapter, 'class-periods', 'Listen for the part of the day',
  'A student may mention two classes. Listen for the time just before each one.', ['上午', '下午']);
const weekdays = wordStep(chapter, 'class-days', 'Read the school week',
  'Monday and Tuesday begin with the same sound. Listen for the number at the end of each day.', ['星期一', '星期二']);
const people = wordStep(chapter, 'class-people', 'Ask a classmate',
  'Use nǐ when asking a classmate. Use wǒ when you answer for yourself.', ['你', '我']);
const ask = wordStep(chapter, 'class-question', 'Ask which class',
  'Use this phrase in place of a subject name when you want someone to tell you which class they take.', ['什么课']);
const dialogue: LessonLearningStep = {
  id: 'class-model', kind: 'example', title: 'Compare morning classes', references: [], showCharacters: false,
  text: 'Hear the question, then listen for the subject in the reply.',
  lines: [
    { id: 'question', text: '你上午上什么课？', pinyin: 'Nǐ shàngwǔ shàng shénme kè?', translation: 'Which class do you take in the morning?', audioId: audio('01') },
    { id: 'reply', text: '我上午上汉语课。', pinyin: 'Wǒ shàngwǔ shàng Hànyǔ kè.', translation: 'I take Chinese language class in the morning.', audioId: audio('02') },
  ],
};
const listening: LessonLearningStep = {
  id: 'class-listen', kind: 'practice', title: 'Follow a student’s day', references: [], showCharacters: false,
  text: 'Listen to the student, then tap the subject desk for the time in the question.',
  practice: hearClass('practice-hear', '03', 'morning', 'computer'),
};
const reading: LessonLearningStep = {
  id: 'class-read', kind: 'practice', title: 'Find your desk on the timetable', references: [], showCharacters: false,
  text: 'Tap the chalkboard. Read the day, then the time on the same line. Tap the desk for that class.',
  practice: timetable('practice-read', [['Monday', 'morning', 'computer'], ['Monday', 'afternoon', 'writing'], ['Tuesday', 'afternoon', 'chinese']], 1),
};
const quizSlots: [Slot, Slot, Slot] = [['Monday', 'morning', 'writing'], ['Tuesday', 'morning', 'computer'], ['Tuesday', 'afternoon', 'chinese']];

export const classroom: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 13, chapterTitle: 'Classroom', title: 'Find your next class',
  prerequisiteLessonIds: ['garden-1-1'], objective: 'Follow a student’s spoken study plan and find a subject on a weekly timetable.',
  resultText: 'You followed a student’s day and found a class by weekday and time. Both skills will return in review.',
  learningSteps: [books, writing, times, weekdays, people, ask, dialogue, listening, reading, {
    ...dialogue, id: 'class-speak', title: 'Share your class schedule',
    text: 'Ask a classmate about their afternoon class. Answer for yourself with wǒ, a time, shàng, and the subject you choose.',
  }],
  quiz: [hearClass('quiz-hear', '04', 'afternoon', 'chinese'), timetable('quiz-read', quizSlots, 1)],
  corrections: [
    { steps: [times, { ...listening, id: 'class-rehear', practice: hearClass('retry-hear', '04', 'afternoon', 'chinese') }],
      question: hearClass('correct-hear', '05', 'afternoon', 'computer') },
    { steps: [weekdays, { ...reading, id: 'class-reread', practice: timetable('retry-read', quizSlots, 1) }],
      question: timetable('correct-read', [['Monday', 'morning', 'writing'], ['Monday', 'afternoon', 'computer'], ['Tuesday', 'morning', 'chinese']], 0) },
  ],
  reviews: [hearClass('review-hear', '06', 'morning', 'writing'),
    timetable('review-read', [['Monday', 'afternoon', 'writing'], ['Tuesday', 'morning', 'chinese'], ['Tuesday', 'afternoon', 'computer']], 2)],
};
