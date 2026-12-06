import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-logic-3-2';
const hear = 'objective:hsk3-sequence:hear-sequence-rule';
const read = 'objective:hsk3-sequence:read-sequence-board';
export const hsk3SequenceReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听顺序范围变化', label: 'Match suddenly, always, or at-the-end cues to sequential steps, middle splits, or upper/lower ranges by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读顺序范围牌', label: 'Find the sequence or range phrase paired with a cue on a peaks sequence board' },
] as const;

const patterns = {
  first: 'First then finally (先然后终于)',
  middle: 'Middle & split (中间分开)',
  range: 'Above & below (以上以下)',
} as const;
type SequencePattern = keyof typeof patterns;
const choices = Object.entries(patterns).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, pattern: SequencePattern, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-sequence-rule' : 'read-sequence-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-sequence:' + source.clip } : { notice: { heading: 'Peaks sequence board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: pattern,
  };
}

const lines = [
  { id: 'ask', text: '先、然后、才、又一边三遍！突然、总是、总，直到最后终于！', pinyin: 'Xiān, ránhòu, cái, yòu yìbiān sān biàn! Tūrán, zǒngshì, zǒng, zhídào zuìhòu zhōngyú!', translation: 'First, then, only then, and again three times simultaneously! Suddenly, always, until finally at the very end!', audioId: 'dialogue:hsk3-sequence:01' },
  { id: 'reply', text: '以上、以下、以外！中、中间分开，一边一、二！', pinyin: 'Yǐshàng, yǐxià, yǐwài! Zhōng, zhōngjiān fēnkāi, yìbiān yī, èr!', translation: 'Above, below, and beyond! Split right down the middle, one and two on either side!', audioId: 'dialogue:hsk3-sequence:02' },
];
const exchange = contextStep('ask-hsk3-sequence', 'Order steps, frequency and boundaries', 'Listen for 突然 (suddenly), 总是 (always), and 直到最后 (at the end) paired with 先然后终于 (first then finally), 中间分开 (middle and split), and 以上以下 (above and below).', { lines });
const example = contextStep('sequence-board-example', 'Read the peaks sequence board', 'Tap the ivory sequence board. Each row pairs a timing cue (突然, 总是, 直到最后) with its sequence or range phrase.', {
  notice: { heading: 'Peaks sequence board', detail: '突然　先然后终于\n总是　中间分开\n直到最后　以上以下' },
});
const listen = contextStep('listen', 'Hear which pattern matches each timing cue', 'Play the voice and select the sequence or range phrase paired with the cue asked for.', {
  practice: question('practice-hear', 'What happens always?', 'middle', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks sequence board', 'Open the sequence board and choose the phrase listed for the cue asked for.', {
  practice: question('practice-read', 'What settles at the end?', 'range', { board: '突然　先然后终于\n总是　中间分开\n直到最后　以上以下' }),
});

export const hsk3Sequence: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-sequence', chapterTitle: 'Peaks Logic & Time Pavilion', chapterNumber: 33,
  title: 'Order steps, frequency and boundaries', objective: 'Connect steps, simultaneous actions, and boundaries using 先, 然后, 才, 又, 突然, 终于, 直到, 最后, 遍, 总, 总是, 一边, 以上, 以下, 以外, 中, 中间, and 分开.',
  prerequisiteLessonIds: ['hsk3-logic-3-1'],
  resultText: 'You matched Peaks Sequence cues to first-then-finally, middle splits, and upper/lower ranges by ear and on the sequence board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-sequence', 'sq-order', 'First and then', 'Tap the stepping blocks for 先 (first) and 然后 (then, afterwards).', ['先', '然后']),
    wordStep('hsk3-sequence', 'sq-again', 'Only then and again', 'Pair 才 (only then, not until) with 又 (again, also).', ['才', '又']),
    wordStep('hsk3-sequence', 'sq-final', 'Suddenly and finally', 'Hear 突然 (suddenly) and 终于 (finally, at last).', ['突然', '终于']),
    wordStep('hsk3-sequence', 'sq-end', 'Until and last', 'Pair 直到 (until, up to) with 最后 (finally, last).', ['直到', '最后']),
    wordStep('hsk3-sequence', 'sq-always', 'Time through and always', 'Hear 遍 (complete run/time) and 总 (always, total).', ['遍', '总']),
    wordStep('hsk3-sequence', 'sq-side', 'Always and simultaneously', 'Pair 总是 (always, invariably) with 一边 (at the same time, one side).', ['总是', '一边']),
    wordStep('hsk3-sequence', 'sq-range', 'Above and below', 'Tap the brass scale bar for 以上 (above, more than) and 以下 (below, less than).', ['以上', '以下']),
    wordStep('hsk3-sequence', 'sq-mid', 'Beyond and center', 'Hear 以外 (beyond, outside) and 中 (middle, in, during).', ['以外', '中']),
    wordStep('hsk3-sequence', 'sq-split', 'Middle and separate', 'Tap the twin divider blocks for 中间 (middle, between) and 分开 (separate, part).', ['中间', '分开']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Explain ordered steps and clear boundary splits', 'Walk through first, then, suddenly, until finally, and mark what falls above, below, or split down the middle before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What occurs suddenly?', 'range', { clip: '04' }),
    question('quiz-read', 'What occurs suddenly?', 'middle', { board: '突然　中间分开\n总是　先然后终于\n直到最后　以上以下' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What settles at the end?', 'first', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What happens always?', 'middle', { board: '突然　以上以下\n总是　中间分开\n直到最后　先然后终于' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What happens always?', 'range', { clip: '06' }),
    question('review-read', 'What settles at the end?', 'first', { board: '突然　中间分开\n总是　以上以下\n直到最后　先然后终于' }),
  ],
};
