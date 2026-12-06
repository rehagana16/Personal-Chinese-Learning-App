import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-logic-3-1';
const hear = 'objective:hsk3-time:hear-time-span';
const read = 'objective:hsk3-time:read-time-board';
export const hsk3TimeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听时间先后久暂', label: 'Match previous-years, recently, or soon-after cues to New Year holidays, a quarter ago, or a long span by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读时间先后牌', label: 'Find the time expression paired with a cue on a peaks time board' },
] as const;

const spans = {
  festival: 'New Year holiday (新年节日)',
  justnow: 'Just a quarter ago (刚才一刻)',
  longtime: 'Always a long time (一直好久)',
} as const;
type TimeSpan = keyof typeof spans;
const choices = Object.entries(spans).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, span: TimeSpan, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-time-span' : 'read-time-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-time:' + source.clip } : { notice: { heading: 'Peaks time board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: span,
  };
}

const lines = [
  { id: 'ask', text: '新年节日、一节！前年、以前、前天，后天、以后、后年，一直好久、久！', pinyin: 'Xīnnián jiérì, yī jié! Qiánnián, yǐqián, qiántiān, hòutiān, yǐhòu, hòunián, yìzhí hǎojiǔ, jiǔ!', translation: 'New Year holiday and festival! Two years ago, before, the day before yesterday, and years ahead, continuously for a long time!', audioId: 'dialogue:hsk3-time:01' },
  { id: 'reply', text: '最近、后来、不久！刚、刚才、刚刚半天、一刻、三刻！', pinyin: 'Zuìjìn, hòulái, bùjiǔ! Gāng, gāngcái, gānggāng bàntiān, yī kè, sān kè!', translation: 'Recently, afterwards, and soon! Just now, half a day, a quarter hour, and three quarters!', audioId: 'dialogue:hsk3-time:02' },
];
const exchange = contextStep('ask-hsk3-time', 'Track years, holidays, moments and duration', 'Listen for 以前前年 (previous years), 最近 (recently), and 不久以后 (soon after) paired with 新年节日 (New Year holiday), 刚才一刻 (just a quarter ago), and 一直好久 (always a long time).', { lines });
const example = contextStep('time-board-example', 'Read the peaks time board', 'Tap the ivory time board. Each row pairs a timeline cue (以前前年, 最近, 不久以后) with its time span.', {
  notice: { heading: 'Peaks time board', detail: '以前前年　新年节日\n最近　刚才一刻\n不久以后　一直好久' },
});
const listen = contextStep('listen', 'Hear which time span matches each cue', 'Play the voice and select the time span paired with the cue asked for.', {
  practice: question('practice-hear', 'What happened recently?', 'justnow', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks time board', 'Open the time board and choose the time span listed for the cue asked for.', {
  practice: question('practice-read', 'What comes soon after?', 'longtime', { board: '以前前年　新年节日\n最近　刚才一刻\n不久以后　一直好久' }),
});

export const hsk3Time: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-time', chapterTitle: 'Peaks Logic & Time Pavilion', chapterNumber: 33,
  title: 'Track years, holidays, moments and duration', objective: 'Place events across festivals, relative days and years, recent moments, and duration using 新年, 节日, 节, 前天, 后天, 前年, 后年, 以前, 以后, 最近, 后来, 刚, 刚才, 刚刚, 半天, 刻, 久, 好久, 不久, and 一直.',
  prerequisiteLessonIds: ['hsk3-feelings-3-1'],
  resultText: 'You matched Peaks Time cues to New Year holidays, a quarter hour ago, and continuous duration by ear and on the time board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-time', 'tm-fest', 'New Year and holiday', 'Tap the calendar tablet for 新年 (New Year) and 节日 (festival, holiday).', ['新年', '节日']),
    wordStep('hsk3-time', 'tm-days', 'Festival and day before yesterday', 'Hear 节 (festival, section) and 前天 (day before yesterday).', ['节', '前天']),
    wordStep('hsk3-time', 'tm-years', 'Day after tomorrow and two years ago', 'Pair 后天 (day after tomorrow) with 前年 (year before last).', ['后天', '前年']),
    wordStep('hsk3-time', 'tm-span', 'Two years ahead and before', 'Hear 后年 (year after next) and 以前 (before, previously).', ['后年', '以前']),
    wordStep('hsk3-time', 'tm-recent', 'Afterwards and recently', 'Pair 以后 (after, later) with 最近 (recently, lately).', ['以后', '最近']),
    wordStep('hsk3-time', 'tm-later', 'Later and just', 'Hear 后来 (later, afterwards) and 刚 (just, barely).', ['后来', '刚']),
    wordStep('hsk3-time', 'tm-just', 'Just now and a moment ago', 'Tap the hourglass for 刚才 (just now) and 刚刚 (only a moment ago).', ['刚才', '刚刚']),
    wordStep('hsk3-time', 'tm-clock', 'Half a day and quarter hour', 'Pair 半天 (half a day, a long while) with 刻 (quarter of an hour).', ['半天', '刻']),
    wordStep('hsk3-time', 'tm-long', 'Long time and quite a while', 'Tap the brass sundial for 久 (long time) and 好久 (a very long time).', ['久', '好久']),
    wordStep('hsk3-time', 'tm-always', 'Soon and continuously', 'Contrast 不久 (soon, not long after) with 一直 (continuously, all along).', ['不久', '一直']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Place past, recent, and upcoming holidays on a timeline', 'Connect previous years, recent moments, quarter hours, and upcoming New Year festivals before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What marks previous years?', 'longtime', { clip: '04' }),
    question('quiz-read', 'What marks previous years?', 'justnow', { board: '以前前年　刚才一刻\n最近　新年节日\n不久以后　一直好久' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What comes soon after?', 'festival', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What happened recently?', 'justnow', { board: '以前前年　一直好久\n最近　刚才一刻\n不久以后　新年节日' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What happened recently?', 'longtime', { clip: '06' }),
    question('review-read', 'What comes soon after?', 'festival', { board: '以前前年　刚才一刻\n最近　一直好久\n不久以后　新年节日' }),
  ],
};
