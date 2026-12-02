import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'notice-board-1-3';
const hear = 'objective:calendar-time:hear-date-clock';
const read = 'objective:calendar-time:read-calendar-board';
export const calendarTimeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听日期与分钟', label: 'Match a calendar day to its spoken timing note' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读日历时刻表', label: 'Find a day’s timing note on a calendar board' },
] as const;

const notes = {
  early: 'Early (早)',
  half: 'Halfway (一半)',
  late: 'Late (晚)',
} as const;
type TimingNote = keyof typeof notes;
const choices = Object.entries(notes).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, note: TimingNote, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-date-clock' : 'read-calendar-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:calendar-time:' + source.clip } : { notice: { heading: 'Calendar timing board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: note,
  };
}

const lines = [
  { id: 'ask', text: '二千零二四年四月四日，星期日。第一天，三点四分！', pinyin: 'Èrqiān líng èrsì nián sìyuè sìrì, xīngqīrì. Dì yī tiān, sān diǎn sì fēn!', translation: 'April 4, 2024, Sunday. Day one, 3:04!', audioId: 'dialogue:calendar-time:01' },
  { id: 'reply', text: '昨天三号，早四分钟。明天星期一，晚三分钟。四百分钟，一半！', pinyin: 'Zuótiān sānhào, zǎo sì fēnzhōng. Míngtiān xīngqīyī, wǎn sān fēnzhōng. Sìbǎi fēnzhōng, yíbàn!', translation: 'Yesterday was the 3rd, four minutes early. Tomorrow is Monday, three minutes late. Four hundred minutes, halfway!', audioId: 'dialogue:calendar-time:02' },
];
const exchange = contextStep('ask-calendar-time', 'Read full dates and exact minutes', 'Listen for 昨天 (yesterday), 星期日 (Sunday), 明天 (tomorrow), and whether each schedule is 早 (early), 一半 (halfway), or 晚 (late).', { lines });
const example = contextStep('calendar-board-example', 'Read the calendar timing board', 'Tap the ivory calendar plaque. Each row pairs a day (昨天, 星期日, 明天) with its timing note.', {
  notice: { heading: 'Calendar timing board', detail: '昨天　早四分钟\n星期日　一半\n明天　晚三分钟' },
});
const listen = contextStep('listen', 'Hear the calendar schedule by day', 'Play the voice and select the timing note paired with the day asked for.', {
  practice: question('practice-hear', 'What is the schedule note for Sunday?', 'half', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the calendar timing board', 'Open the calendar plaque and choose the timing note paired with the day asked for.', {
  practice: question('practice-read', 'What is the schedule note for tomorrow?', 'late', { board: '昨天　早四分钟\n星期日　一半\n明天　晚三分钟' }),
});

export const calendarTime: LessonDefinition = {
  id, version: 1, chapterId: 'notice-board', chapterTitle: 'Notice Board', chapterNumber: 3,
  title: 'Read dates, minutes and big numbers', objective: 'Understand years, months, dates, Sundays, minutes, early/late notes, and larger numbers by ear and on a calendar board.',
  prerequisiteLessonIds: ['notice-board-1-2'],
  resultText: 'You matched dates and timing notes by ear and on the calendar board. Both skills will return in review.',
  learningSteps: [
    wordStep('calendar-time', 'cal-digits', 'Zero and four', 'Hear 零 (zero) and 四 (four) in years, dates, and times.', ['零', '四']),
    wordStep('calendar-time', 'cal-large', 'Hundred and thousand', 'Combine 百 (hundred) and 千 (thousand) to count larger spans.', ['百', '千']),
    wordStep('calendar-time', 'cal-order', 'Ordinal and half', 'Place 第 before a number for order (第一) and hear 一半 (half).', ['第', '一半']),
    wordStep('calendar-time', 'cal-yearmonth', 'Year and month', 'Hear 年 (year) and 月 (month) in full Chinese dates.', ['年', '月']),
    wordStep('calendar-time', 'cal-date', 'Formal and spoken date', 'Pair written 日 (day of the month) with spoken 号.', ['日', '号']),
    wordStep('calendar-time', 'cal-days', 'Day and yesterday', 'Hear 天 (day) and 昨天 (yesterday).', ['天', '昨天']),
    wordStep('calendar-time', 'cal-week', 'Week and Sunday', 'Combine 星期 (week) with 日 for 星期日 (Sunday).', ['星期', '星期日']),
    wordStep('calendar-time', 'cal-minutes', 'Clock minute and duration', 'Distinguish clock 分 (minute past the hour) from 分钟 (minutes of duration).', ['分', '分钟']),
    wordStep('calendar-time', 'cal-earlylate', 'Early and late', 'Tap the chime clock for 早 (early) and the dusk lantern for 晚 (late).', ['早', '晚']),
    wordStep('calendar-time', 'cal-anchors', 'O’clock and tomorrow', 'Review 点 (o’clock) and 明天 (tomorrow) to read complete schedules.', ['点', '明天']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Announce a date and schedule aloud', 'Read a full year-month-day date, then compare yesterday’s and tomorrow’s minutes early or late before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is the schedule note for yesterday?', 'late', { clip: '04' }),
    question('quiz-read', 'What is the schedule note for Sunday?', 'early', { board: '昨天　一半\n星期日　早三分钟\n明天　晚四分钟' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is the schedule note for tomorrow?', 'early', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is the schedule note for yesterday?', 'half', { board: '昨天　一半\n星期日　晚四分钟\n明天　早三分钟' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is the schedule note for Sunday?', 'late', { clip: '06' }),
    question('review-read', 'What is the schedule note for tomorrow?', 'half', { board: '昨天　晚三分钟\n星期日　早四分钟\n明天　一半' }),
  ],
};
