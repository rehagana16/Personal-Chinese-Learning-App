import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-academy-3-3';
const hear = 'objective:hsk3-usage:hear-usage-advice';
const read = 'objective:hsk3-usage:read-usage-board';
export const hsk3UsageReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听常用程度建议', label: 'Match ordinary, of-course, or had-better cues to common usage, near-equality, or firm advice by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读常用程度牌', label: 'Find the usage phrase paired with a cue on a peaks usage board' },
] as const;

const advice = {
  common: 'Commonly used (常见常用)',
  almost: 'Almost the same (几乎差不多)',
  must: 'Definitely ought to (一定应该)',
} as const;
type UsageAdvice = keyof typeof advice;
const choices = Object.entries(advice).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, item: UsageAdvice, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-usage-advice' : 'read-usage-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-usage:' + source.clip } : { notice: { heading: 'Peaks usage board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: item,
  };
}

const lines = [
  { id: 'ask', text: '一般常、常常常见常用！大概差、差不多，几乎挺、更、极！', pinyin: 'Yìbān cháng, chángcháng chángjiàn chángyòng! Dàgài chà, chàbuduō, jīhū tǐng, gèng, jí!', translation: 'Generally often seen and commonly used! Roughly close, almost the same, quite, even more, and extremely!', audioId: 'dialogue:hsk3-usage:01' },
  { id: 'reply', text: '当然应该、该、一定行！不用不行，最好一定应该！', pinyin: 'Dāngrán yīnggāi, gāi, yídìng xíng! Búyòng bùxíng, zuìhǎo yídìng yīnggāi!', translation: 'Of course you should, it will definitely work! No need to say it will not do, best to make sure you ought to!', audioId: 'dialogue:hsk3-usage:02' },
];
const exchange = contextStep('ask-hsk3-usage', 'Compare common usage, choices and advice', 'Listen for 一般 (ordinary), 当然 (of course), and 最好 (had better) paired with 常见常用 (commonly used), 几乎差不多 (almost the same), and 一定应该 (definitely ought to).', { lines });
const example = contextStep('usage-board-example', 'Read the peaks usage board', 'Tap the ivory usage board. Each row pairs a study cue (一般, 当然, 最好) with its phrase.', {
  notice: { heading: 'Peaks usage board', detail: '一般　常见常用\n当然　几乎差不多\n最好　一定应该' },
});
const listen = contextStep('listen', 'Hear which phrase matches each usage cue', 'Play the voice and select the phrase paired with the cue asked for.', {
  practice: question('practice-hear', 'What fits an of course reply?', 'almost', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks usage board', 'Open the usage board and choose the phrase listed for the cue asked for.', {
  practice: question('practice-read', 'What fits a had better tip?', 'must', { board: '一般　常见常用\n当然　几乎差不多\n最好　一定应该' }),
});

export const hsk3Usage: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-usage', chapterTitle: 'Peaks Academy & Library', chapterNumber: 31,
  title: 'Compare common usage, choices and advice', objective: 'Express frequency, degree, approximation, and firm advice using 常, 常常, 常见, 常用, 一般, 大概, 差, 差不多, 几乎, 挺, 更, 极, 当然, 应该, 该, 一定, 行, 不行, 不用, and 最好.',
  prerequisiteLessonIds: ['hsk3-academy-3-2'],
  resultText: 'You matched Peaks Usage cues to commonly used, almost the same, and definitely ought to by ear and on the usage board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-usage', 'us-often', 'Often and regularly', 'Hear 常 (often) and 常常 (frequently, regularly).', ['常', '常常']),
    wordStep('hsk3-usage', 'us-common', 'Common and commonly used', 'Tap the jade stamp for 常见 (common, often seen) and 常用 (commonly used).', ['常见', '常用']),
    wordStep('hsk3-usage', 'us-general', 'Generally and roughly', 'Pair 一般 (ordinary, usually) with 大概 (roughly, probably).', ['一般', '大概']),
    wordStep('hsk3-usage', 'us-close', 'Differ and almost the same', 'Tap the balance scale for 差 (fall short, differ) and 差不多 (almost, about the same).', ['差', '差不多']),
    wordStep('hsk3-usage', 'us-degree', 'Nearly and quite', 'Hear 几乎 (almost, nearly) and 挺 (quite, rather).', ['几乎', '挺']),
    wordStep('hsk3-usage', 'us-extreme', 'Even more and extremely', 'Pair 更 (even more) with 极 (extremely, to the utmost).', ['更', '极']),
    wordStep('hsk3-usage', 'us-should', 'Of course and ought to', 'Hear 当然 (of course) and 应该 (should, ought to).', ['当然', '应该']),
    wordStep('hsk3-usage', 'us-must', 'Should and definitely', 'Tap the brass seal for 该 (should, be due to) and 一定 (definitely, surely).', ['该', '一定']),
    wordStep('hsk3-usage', 'us-ok', 'All right and not allowed', 'Contrast 行 (okay, all right) with 不行 (not okay, won’t do).', ['行', '不行']),
    wordStep('hsk3-usage', 'us-best', 'No need and had better', 'Hear 不用 (no need, need not) and 最好 (had better, best).', ['不用', '最好']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Give clear study advice on common expressions', 'Compare commonly used forms, near matches, and what learners definitely ought to practice before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What fits an ordinary case?', 'must', { clip: '04' }),
    question('quiz-read', 'What fits an ordinary case?', 'almost', { board: '一般　几乎差不多\n当然　常见常用\n最好　一定应该' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What fits a had better tip?', 'common', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What fits an of course reply?', 'almost', { board: '一般　一定应该\n当然　几乎差不多\n最好　常见常用' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What fits an of course reply?', 'must', { clip: '06' }),
    question('review-read', 'What fits a had better tip?', 'common', { board: '一般　几乎差不多\n当然　一定应该\n最好　常见常用' }),
  ],
};
