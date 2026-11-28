import { contextStep as step, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const lessonId = 'introductions-1-2';
const hear = 'objective:school-age:hear-age';
const read = 'objective:school-age:read-age';
export const ageReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听年龄', label: 'Hear a child’s age' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读年龄', label: 'Find an age on a student card' },
] as const;

const written = { 6: '六', 7: '七', 8: '八', 9: '九', 10: '十' } as const;
type Age = keyof typeof written;
const classmates: Record<Age, string> = { 6: '李宁', 7: '林可', 8: '陈山', 9: '王安', 10: '周文' };
function card(age: Age, number: Age) {
  return { name: classmates[age], number, age: written[age] + '岁' };
}

function question(key: string, age: Age, alternatives: [Age, Age], stimulus: string | ReturnType<typeof card>): ContextQuestion {
  const listening = typeof stimulus === 'string';
  const choices = [age, ...alternatives].sort((a, b) => a - b).map(n => ({ id: 'age-' + n, label: String(n) }));
  return {
    id: lessonId + '@1/' + key, objectiveId: listening ? 'hear-age' : 'read-age',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: listening ? 'How old is the speaker?' : 'How old is the student on this card?',
    ...(listening ? { audioId: 'dialogue:school-age:' + stimulus } : { reading: stimulus }),
    choices, choiceIds: choices.map(choice => choice.id), correctChoiceId: 'age-' + age,
  };
}

const lines = [
  { id: 'ask', text: '你几岁？', pinyin: 'Nǐ jǐ suì?', translation: 'How old are you?', audioId: 'dialogue:school-age:01' },
  { id: 'reply', text: '我七岁。', pinyin: 'Wǒ qī suì.', translation: 'I’m seven years old.', audioId: 'dialogue:school-age:02' },
];
const exchange = step('exchange', 'Ask a child’s age', 'Listen for 几岁 in the question. The number before 岁 in the reply is the child’s age.', { lines });
const example = step('card', 'Open the student card', 'Look for 年龄. 七岁 means seven years old. The student number identifies the card.', { reading: card(7, 9) });
const listenPractice = step('listen', 'Listen for an age', 'Which number comes just before 岁?', { practice: question('practice-hear', 8, [7, 9], '03') });
const readPractice = step('read', 'Find the age field', 'Open the card and read the number beside 年龄.', { practice: question('practice-read', 9, [6, 8], card(9, 8)) });

export const schoolAge: LessonDefinition = {
  id: lessonId, version: 1, chapterId: 'introductions', chapterNumber: 2, chapterTitle: 'Introductions',
  title: 'Ask a classmate’s age', objective: 'Ask a child’s age, hear the answer and find an age on a student card.',
  resultText: 'You understood a spoken age and found an age on a student card. Both skills will return in review.',
  prerequisiteLessonIds: ['introductions-1-1'],
  learningSteps: [
    wordStep('school-age', 'people', 'You and I', 'Use the first word when asking and the second when answering.', ['你', '我']),
    wordStep('school-age', 'years', 'Ask how many years', 'Put these words together to ask a young child’s age.', ['几', '岁']),
    wordStep('school-age', 'six-seven', 'Count six and seven', 'Listen to each number, then say it back.', ['六', '七']),
    wordStep('school-age', 'eight-nine', 'Count eight and nine', 'Compare the two sounds and their written forms.', ['八', '九']),
    wordStep('school-age', 'ten-age', 'Ten and the age label', 'Listen to ten. The second word labels the age field on a student card.', ['十', '年龄']),
    exchange, example, listenPractice, readPractice,
    step('speak', 'Take both parts', 'Ask a young classmate how old they are. Then pretend you are eight and answer. Replay the exchange to compare the pattern.', { lines }),
  ],
  quiz: [question('quiz-hear', 6, [7, 10], '04'), question('quiz-read', 10, [6, 8], card(10, 6))],
  corrections: [
    { question: question('correct-hear', 10, [6, 9], '05'), steps: [exchange, listenPractice] },
    { question: question('correct-read', 8, [7, 9], card(8, 9)), steps: [example, readPractice] },
  ],
  reviews: [question('review-hear', 9, [6, 8], '06'), question('review-read', 6, [7, 10], card(6, 10))],
};
