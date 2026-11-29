import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'school-yard-1-2';
const hear = 'objective:yard-campus:hear-campus-routine';
const read = 'objective:yard-campus:read-campus-board';
export const yardCampusReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听校园日常', label: 'Match a school-day time to its spoken campus activity' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读校园日程', label: 'Find a campus activity by time of day on a routine board' },
] as const;

const routines = {
  read: 'Read books',
  talk: 'Talk together',
  ask: 'Ask questions',
} as const;
type Routine = keyof typeof routines;
const choices = Object.entries(routines).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, routine: Routine, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-campus-routine' : 'read-campus-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:yard-campus:' + source.clip } : { notice: { heading: 'Campus routine', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: routine,
  };
}

const lines = [
  { id: 'ask', text: '学校房间里有桌子、椅子吗？', pinyin: 'Xuéxiào fángjiān lǐ yǒu zhuōzi, yǐzi ma?', translation: 'Are there desks and chairs in the school room?', audioId: 'dialogue:yard-campus:01' },
  { id: 'reply', text: '有。大家早上起床上学，中午在房间里读书，下课大家问问题、说话。', pinyin: 'Yǒu. Dàjiā zǎoshang qǐchuáng shàngxué, zhōngwǔ zài fángjiān lǐ dúshū, xiàkè dàjiā wèn wèntí, shuōhuà.', translation: 'Yes. Everyone gets up and goes to school in the early morning, reads in the room at noon, and asks questions and talks when class ends.', audioId: 'dialogue:yard-campus:02' },
];
const exchange = contextStep('ask-campus', 'Describe your school rooms and day', 'Listen for 房间里有桌子、椅子 to describe a room and 早上 / 中午 / 下课 to track the school day.', { lines });
const example = contextStep('campus-board-example', 'Read the campus routine board', 'Tap the ivory campus board. Each line pairs a part of the school day with a campus activity.', {
  notice: { heading: 'Campus routine', detail: '早上　读书\n中午　说话\n下课　问问题' },
});
const listen = contextStep('listen', 'Hear the daily campus schedule', 'Play the voice and select the activity for the part of the school day asked for.', {
  practice: question('practice-hear', 'What does everyone do at noon?', 'ask', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the campus routine board', 'Open the campus board and choose the activity paired with the time asked for.', {
  practice: question('practice-read', 'What happens when class ends?', 'ask', { board: '早上　读书\n中午　说话\n下课　问问题' }),
});

export const yardCampus: LessonDefinition = {
  id, version: 1, chapterId: 'school-yard', chapterTitle: 'School Yard', chapterNumber: 14,
  title: 'Describe campus rooms and routines', objective: 'Describe school rooms and furnishings and match morning, noon and after-class campus routines by ear and on a routine board.',
  prerequisiteLessonIds: ['school-yard-1-1'],
  resultText: 'You matched school rooms and daily campus routines by ear and on the routine board. Both skills will return in review.',
  learningSteps: [
    wordStep('yard-campus', 'campus-school', 'School and room', 'Review 学校 (school) and hear 房间 (room).', ['学校', '房间']),
    wordStep('yard-campus', 'campus-furniture', 'Desk and chair', 'Tap the study desk for 桌子 and the chairs for 椅子.', ['桌子', '椅子']),
    wordStep('yard-campus', 'campus-inside', 'Inside and there is', 'Combine 里 (inside) with 有 (there is) to say 房间里有.', ['里', '有']),
    wordStep('yard-campus', 'campus-morning', 'Early morning and get up', 'Hear 早上 (early morning) and 起床 (to get up).', ['早上', '起床']),
    wordStep('yard-campus', 'campus-day', 'Go to school and noon', 'Pair 上学 (go to school) with 中午 (noon).', ['上学', '中午']),
    wordStep('yard-campus', 'campus-after', 'Finish class and everyone', 'Hear 下课 (finish class) and 大家 (everyone).', ['下课', '大家']),
    wordStep('yard-campus', 'campus-read', 'Read books and talk', 'Tap the desk with a book for 读书 and the chairs for 说话.', ['读书', '说话']),
    wordStep('yard-campus', 'campus-ask', 'Ask a question', 'Tap the question lectern for 问 (ask) and 问题 (question).', ['问', '问题']),
    wordStep('yard-campus', 'campus-where', 'In a room and yes-no questions', 'Review 在 (at, in) and 吗 for asking about a school room.', ['在', '吗']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Describe your school day aloud', 'Ask whether the school room has desks and chairs, then describe morning, noon and after-class routines aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What does everyone do when class ends?', 'talk', { clip: '04' }),
    question('quiz-read', 'What happens when class ends?', 'read', { board: '早上　说话\n中午　问问题\n下课　读书' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What does everyone do when class ends?', 'read', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What happens in the early morning?', 'ask', { board: '早上　问问题\n中午　读书\n下课　说话' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What does everyone do in the early morning?', 'talk', { clip: '06' }),
    question('review-read', 'What happens at noon?', 'ask', { board: '早上　读书\n中午　问问题\n下课　说话' }),
  ],
};
