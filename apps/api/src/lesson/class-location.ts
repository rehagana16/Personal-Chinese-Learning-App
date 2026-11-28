import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'notice-board-1-2';
const hear = 'objective:class-location:hear-time-place';
const read = 'objective:class-location:read-time-place';
export const classLocationReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听时间地点', label: 'Hear the time and place of a class' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读时间地点', label: 'Read a class time and place on a notice' },
] as const;

const venues = { 学校: 'School', 书店: 'Bookshop' } as const;
const hours = { 1: '一点', 2: '两点', 3: '三点' } as const;
type Hour = keyof typeof hours;
type Venue = keyof typeof venues;
function posting(hour: Hour, venue: Venue, placeFirst = false) {
  const time = '时间：下午' + hours[hour];
  const place = '地点：' + venue;
  return { heading: '上课', detail: (placeFirst ? [place, time] : [time, place]).join('\n') };
}
function question(key: string, hour: Hour, venue: Venue, otherHour: Hour, stimulus: { clip: string } | { placeFirst: boolean }): ContextQuestion {
  const listening = 'clip' in stimulus;
  const choices = [hour, otherHour].sort((a, b) => a - b).flatMap(h => Object.entries(venues).map(([place, label]) => ({
    id: h + '-' + place, label: h + ' PM · ' + label, hour: h,
  })));
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-time-place' : 'read-time-place',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: 'When and where is the class?',
    ...(listening ? { audioId: 'dialogue:class-location:' + stimulus.clip } : { notice: posting(hour, venue, stimulus.placeFirst) }),
    choices, choiceIds: choices.map(choice => choice.id), correctChoiceId: hour + '-' + venue,
  };
}

const lines = [
  { id: 'ask', text: '下午几点上课？在哪里上课？', pinyin: 'Xiàwǔ jǐ diǎn shàngkè? Zài nǎlǐ shàngkè?', translation: 'What time is class this afternoon? Where is it?', audioId: 'dialogue:class-location:01' },
  { id: 'reply', text: '下午三点在学校上课。', pinyin: 'Xiàwǔ sān diǎn zài xuéxiào shàngkè.', translation: 'Class is at school at three this afternoon.', audioId: 'dialogue:class-location:02' },
];
const exchange = contextStep('exchange', 'Ask when and where', 'Listen for the hour before 点 and the place after 在.', { lines });
const example = contextStep('posting', 'Inspect the posted schedule', 'Tap the board. Read the time beside 时间 and the venue beside 地点.', { notice: posting(3, '学校') });
const listenPractice = contextStep('listen', 'Follow the announcement', 'Listen for both the start time and the place, then choose where to go and when.', {
  practice: question('practice-hear', 1, '书店', 3, { clip: '03' }),
});
const readPractice = contextStep('read', 'Read both fields', 'Open the posting. Find the hour and the venue before you pick a class.', {
  practice: question('practice-read', 2, '书店', 1, { placeFirst: true }),
});

export const classLocation: LessonDefinition = {
  id, version: 1, chapterId: 'notice-board', chapterTitle: 'Notice Board', chapterNumber: 3,
  title: 'Find the class time and place', objective: 'Hear when and where to meet for class, then find both details on the board.',
  resultText: 'You found the class time and place by ear and on a posted schedule. Both skills will return in review.',
  prerequisiteLessonIds: ['notice-board-1-1'],
  learningSteps: [
    wordStep('class-location', 'afternoon-class', 'An afternoon class', 'Review the time of day and the action you are planning.', ['下午', '上课']),
    wordStep('class-location', 'first-hours', 'Hear two start times', 'Listen to one o’clock and two o’clock. Compare the sound before 点.', ['一点', '两点']),
    wordStep('class-location', 'ask-hour', 'Ask the hour', 'Compare three o’clock with the question “what time?”', ['三点', '几点']),
    wordStep('class-location', 'where', 'Ask where to meet', 'Put these together to ask “at what place?”', ['在', '哪里']),
    wordStep('class-location', 'venues', 'Meet at school or the bookshop', 'The community holds classes at these two places. Listen for each name.', ['学校', '书店']),
    wordStep('class-location', 'fields', 'Find the schedule labels', 'The board uses one label for time and one for place.', ['时间', '地点']),
    exchange, example, listenPractice, readPractice,
    contextStep('speak', 'Arrange a class', 'Ask when and where class meets. Switch parts and answer with a time and venue of your choice.', { lines }),
  ],
  quiz: [question('quiz-hear', 2, '学校', 3, { clip: '04' }), question('quiz-read', 1, '书店', 2, { placeFirst: false })],
  corrections: [
    { question: question('correct-hear', 3, '书店', 1, { clip: '05' }), steps: [exchange, listenPractice] },
    { question: question('correct-read', 1, '学校', 3, { placeFirst: true }), steps: [example, readPractice] },
  ],
  reviews: [question('review-hear', 1, '学校', 2, { clip: '06' }), question('review-read', 3, '书店', 2, { placeFirst: true })],
};
