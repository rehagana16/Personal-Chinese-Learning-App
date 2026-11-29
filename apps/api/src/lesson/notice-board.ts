import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'notice-board';
const id = 'notice-board-1-1';
const listeningTarget = 'objective:notice-board:hear-time';
const readingTarget = 'objective:notice-board:read-time';

export const noticeReviewAtoms = [
  { id: listeningTarget, kind: 'course-objective', track: 'hanzi', form: '听时间', label: 'Hear a class start time' },
  { id: readingTarget, kind: 'course-objective', track: 'hanzi', form: '读通知', label: 'Read a class notice' },
] as const;

type Time = { day: 'today' | 'tomorrow'; hour: 1 | 2 | 3 };
const today = (hour: Time['hour']): Time => ({ day: 'today', hour });
const tomorrow = (hour: Time['hour']): Time => ({ day: 'tomorrow', hour });
const audio = (line: string) => `dialogue:${chapter}:${line}`;

function notice({ day, hour }: Time) {
  return { heading: '上课', detail: (day === 'today' ? '今天' : '明天') + '下午' + ['一', '两', '三'][hour - 1] + '点' };
}

function question(key: string, target: Time, distractor: Time, line?: string): ContextQuestion {
  const choices = [target, distractor].map(({ day, hour }) => ({
    id: `${day}-${hour}`, label: `${day === 'today' ? 'Today' : 'Tomorrow'} at ${hour} PM`, hour,
  }));
  return {
    id: `${id}@1/${key}`, objectiveId: line ? 'hear-time' : 'read-time',
    targetAtomId: line ? listeningTarget : readingTarget,
    skill: line ? 'hear' : 'recognize', presentation: line ? 'audio-choice' : 'reading-choice',
    prompt: line ? 'When does class start?' : 'Which time matches the notice?',
    audioId: line ? audio(line) : undefined, notice: line ? undefined : notice(target),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: choices[0]!.id,
  };
}

function step(
  id: string, title: string, text: string, options: Pick<LessonLearningStep, 'lines' | 'notice' | 'practice'>,
): LessonLearningStep {
  return {
    id, title, text, references: [], showCharacters: false,
    kind: options.practice ? 'practice' : options.notice ? 'example' : 'teach', ...options,
  };
}

const model = [
  { id: 'ask', text: '明天几点上课？', translation: 'What time does class start tomorrow?', audioId: audio('01') },
  { id: 'reply', text: '明天下午三点上课。', translation: 'Class starts tomorrow at three in the afternoon.', audioId: audio('02') },
];
const hearPractice = question('practice-hear', today(1), tomorrow(1), '03');
const readPractice = question('practice-read', tomorrow(2), tomorrow(3));

export const noticeBoard: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterTitle: 'Notice Board', chapterNumber: 3,
  title: 'Find the class time', objective: 'Hear when class starts and read the day and hour on a school notice.',
  resultText: 'You heard a class start time and read a school notice. Both skills will return in spaced reviews.',
  prerequisiteLessonIds: ['introductions-1-1'],
  learningSteps: [
    step('listen', 'Ask when class starts', 'Listen for 明天 (tomorrow), 下午 (afternoon), and 三点 (three o’clock).', { lines: model }),
    step('example', 'Read the notice', 'Read the day first, then the hour. At two o’clock, say 两点 (liǎng diǎn).', { notice: notice(tomorrow(3)) }),
    step('hear', 'Listen for the day and hour', 'Play the announcement, then choose the matching time.', { practice: hearPractice }),
    step('read', 'Match the notice to a clock', 'Read the day and time, then choose the matching clock.', { practice: readPractice }),
    step('speak', 'Say a class time aloud', 'Replay the question. Ask and answer it aloud using a day and time of your choice.', { lines: model }),
  ],
  quiz: [
    question('quiz-hear', tomorrow(1), today(1), '04'),
    question('quiz-read', today(3), today(2)),
  ],
  corrections: [
    { question: question('correct-hear', today(3), tomorrow(3), '05'), steps: [
      step('hear-example', 'Listen for the day', '今天 means today. 明天 means tomorrow. Listen for the day before the hour.', { lines: model }),
      step('hear-retry', 'Try another announcement', 'Listen to the day and hour again.', { practice: hearPractice }),
    ] },
    { question: question('correct-read', tomorrow(1), today(1)), steps: [
      step('read-example', 'Find the day and hour', 'Look for 明天 or 今天, then read the hour before 点.', { notice: notice(tomorrow(3)) }),
      step('read-retry', 'Try another notice', 'Use the day and hour together.', { practice: readPractice }),
    ] },
  ],
  reviews: [
    question('review-hear', tomorrow(2), tomorrow(1), '06'),
    question('review-read', today(2), tomorrow(2)),
  ],
};

export const noticeBoardV2: LessonDefinition = {
  ...noticeBoard, version: 2,
  learningSteps: [
    wordStep(chapter, 'calendar', 'Turn the calendar', 'Touch each day and listen. Which one will be tomorrow?', ['今天', '明天']),
    wordStep(chapter, 'clock', 'Read the clock', 'Add the hour marker to a number you know. 三点 means three o’clock.', ['下午', '点']),
    wordStep(chapter, 'two', 'Set the clock to two', 'You learned 二 (èr) for counting. At two o’clock, use 两点.', ['两点']),
    wordStep(chapter, 'bell', 'Ring the class bell', 'Ask what time class starts. Listen to each part before hearing them together.', ['上课', '几点']),
    ...noticeBoard.learningSteps.map((item) => item.lines ? { ...item, lines: item.lines.map((line) => ({
      ...line, pinyin: line.id === 'ask' ? 'Míngtiān jǐ diǎn shàngkè?' : 'Míngtiān xiàwǔ sān diǎn shàngkè.',
    })) } : item),
  ],
};
