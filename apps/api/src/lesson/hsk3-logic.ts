import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-logic-3-3';
const hear = 'objective:hsk3-logic:hear-logic-link';
const read = 'objective:hsk3-logic:read-logic-board';
export const hsk3LogicReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听条件转折关联', label: 'Match for-the-sake-of, however, or for-example cues to conditional, additive, or exception links by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读条件转折牌', label: 'Find the logical connector paired with a cue on a peaks logic board' },
] as const;

const links = {
  condition: 'If & as long as (如果只要)',
  both: 'Not only & also (不但而且)',
  choice: 'Except or example (除了或者)',
} as const;
type LogicLink = keyof typeof links;
const choices = Object.entries(links).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, link: LogicLink, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-logic-link' : 'read-logic-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-logic:' + source.clip } : { notice: { heading: 'Peaks logic board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: link,
  };
}

const lines = [
  { id: 'ask', text: '如果的话，只要、只有、只能、只是！不但而且，可是、可！', pinyin: 'Rúguǒ dehuà, zhǐyào, zhǐyǒu, zhǐ néng, zhǐshì! Búdàn érqiě, kěshì, kě!', translation: 'If so, as long as, only if, can only, and merely! Not only but also, however, and yet!', audioId: 'dialogue:hsk3-logic:01' },
  { id: 'reply', text: '除了、或、或者、比如！为、为了，一或者二！', pinyin: 'Chúle, huò, huòzhě, bǐrú! Wèi, wèile, yī huòzhě èr!', translation: 'Besides, or, perhaps, and for example! For and in order to choose one or two!', audioId: 'dialogue:hsk3-logic:02' },
];
const exchange = contextStep('ask-hsk3-logic', 'Build conditions, contrasts and purpose', 'Listen for 为了 (for the sake of), 可是 (however), and 比如 (for example) paired with 如果只要 (if and as long as), 不但而且 (not only and also), and 除了或者 (except or example).', { lines });
const example = contextStep('logic-board-example', 'Read the peaks logic board', 'Tap the ivory logic board. Each row pairs a reasoning cue (为了, 可是, 比如) with its logical connector.', {
  notice: { heading: 'Peaks logic board', detail: '为了　如果只要\n可是　不但而且\n比如　除了或者' },
});
const listen = contextStep('listen', 'Hear which connector matches each cue', 'Play the voice and select the logical connector paired with the cue asked for.', {
  practice: question('practice-hear', 'Which connector pairs with however?', 'both', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks logic board', 'Open the logic board and choose the connector listed for the cue asked for.', {
  practice: question('practice-read', 'Which connector pairs with for example?', 'choice', { board: '为了　如果只要\n可是　不但而且\n比如　除了或者' }),
});

export const hsk3Logic: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-logic', chapterTitle: 'Peaks Logic & Time Pavilion', chapterNumber: 33,
  title: 'Build conditions, contrasts and purpose', objective: 'Link clauses with conditions, additions, contrasts, alternatives, and purpose using 如果, 的话, 只要, 只有, 只能, 只是, 不但, 而且, 可是, 可, 除了, 或, 或者, 比如, 为, and 为了.',
  prerequisiteLessonIds: ['hsk3-logic-3-2'],
  resultText: 'You matched Peaks Logic cues to conditional, additive, and alternative connectors by ear and on the logic board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-logic', 'lg-if', 'If and in case', 'Tap the jade arch bridge for 如果 (if) and 的话 (if, in the event that).', ['如果', '的话']),
    wordStep('hsk3-logic', 'lg-only', 'As long as and only if', 'Contrast 只要 (as long as) with 只有 (only, only if).', ['只要', '只有']),
    wordStep('hsk3-logic', 'lg-just', 'Can only and merely', 'Pair 只能 (can only) with 只是 (merely, only, just).', ['只能', '只是']),
    wordStep('hsk3-logic', 'lg-both', 'Not only and moreover', 'Tap the amber prism for 不但 (not only) and 而且 (but also, moreover).', ['不但', '而且']),
    wordStep('hsk3-logic', 'lg-but', 'However and yet', 'Hear 可是 (but, however) and 可 (but, yet, really).', ['可是', '可']),
    wordStep('hsk3-logic', 'lg-or', 'Besides and or', 'Tap the branching signpost for 除了 (besides, except) and 或 (or).', ['除了', '或']),
    wordStep('hsk3-logic', 'lg-ex', 'Or and for example', 'Pair 或者 (or, perhaps) with 比如 (for example, such as).', ['或者', '比如']),
    wordStep('hsk3-logic', 'lg-for', 'For and in order to', 'Hear 为 (for, on behalf of) and 为了 (in order to, for the sake of).', ['为', '为了']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Connect conditions, contrasts, and goals fluently', 'Combine if-clauses, only-if rules, not-only additions, exceptions, and clear purpose before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which connector pairs with for the sake of?', 'choice', { clip: '04' }),
    question('quiz-read', 'Which connector pairs with for the sake of?', 'both', { board: '为了　不但而且\n可是　如果只要\n比如　除了或者' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which connector pairs with for example?', 'condition', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which connector pairs with however?', 'both', { board: '为了　除了或者\n可是　不但而且\n比如　如果只要' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which connector pairs with however?', 'choice', { clip: '06' }),
    question('review-read', 'Which connector pairs with for example?', 'condition', { board: '为了　不但而且\n可是　除了或者\n比如　如果只要' }),
  ],
};
