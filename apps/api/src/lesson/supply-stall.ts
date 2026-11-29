import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'supply-stall';
const id = 'supply-stall-1-1';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;
const hear = 'objective:supply-stall:hear-order';
const read = 'objective:supply-stall:read-order';
export const supplyReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听订单', label: 'Hear an order for books or pens' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读订单', label: 'Read an order for books or pens' },
] as const;

const orders = {
  oneBook: ['一本书', 'One book'], twoBooks: ['两本书', 'Two books'], threeBooks: ['三本书', 'Three books'],
  onePen: ['一支笔', 'One pen'], twoPens: ['两支笔', 'Two pens'], threePens: ['三支笔', 'Three pens'],
} as const;
type Order = keyof typeof orders;

function question(key: string, target: Order, alternative: Order, clip?: string, secondAlternative?: Order): ContextQuestion {
  const options = secondAlternative ? [target, alternative, secondAlternative] : [target, alternative];
  const choices = options.map((order) => ({ id: order, label: orders[order][1] }));
  return {
    id: id + '@1/' + key, objectiveId: clip ? 'hear-order' : 'read-order', targetAtomId: clip ? hear : read,
    skill: clip ? 'hear' : 'recognize', presentation: clip ? 'audio-choice' : 'reading-choice',
    prompt: clip ? 'What did the customer ask for?' : 'What should go in the bag?',
    audioId: clip ? audio(clip) : undefined,
    notice: clip ? undefined : { heading: 'Order slip', detail: orders[target][0] },
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: target,
  };
}

function practice(key: string, title: string, task: ContextQuestion): LessonLearningStep {
  return { id: key, kind: 'practice', title, text: 'Choose the item and quantity.', references: [], showCharacters: false, practice: task };
}
const items = wordStep(chapter, 'items', 'Inspect the merchandise', 'Touch the book and the pen to hear their names.', ['书', '笔']);
const counters = wordStep(chapter, 'counters', 'Count the merchandise', 'Use 本 between a number and 书. Use 支 between a number and 笔.', ['本', '支']);
const request = wordStep(chapter, 'request', 'Place an order', 'Use 我要 to ask for an item. Use 两 before a counter for two items.', ['我要', '两']);
const listen = practice('hear', 'Fill a spoken order', question('practice-hear', 'twoBooks', 'twoPens', '03', 'oneBook'));
const pick = practice('read', 'Pack a written order', question('practice-read', 'onePen', 'threePens'));
export const supplyStall: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterTitle: 'Supply Stall', chapterNumber: 4,
  title: 'Fill a school supply order', objective: 'Hear and read how many books or pens a customer wants.',
  resultText: 'You filled a spoken order and packed a written order. Both skills will return in review.',
  prerequisiteLessonIds: ['notice-board-1-1'],
  learningSteps: [items, counters, request, {
    id: 'example', kind: 'example', title: 'Listen at the counter', text: 'Find the number, the counter, and the item in each order.',
    references: [], showCharacters: false, lines: [
      { id: 'book', text: '我要一本书。', translation: 'I would like one book.', pinyin: 'Wǒ yào yì běn shū.', audioId: audio('01') },
      { id: 'pen', text: '我要三支笔。', translation: 'I would like three pens.', pinyin: 'Wǒ yào sān zhī bǐ.', audioId: audio('02') },
    ],
  }, listen, pick],
  quiz: [question('quiz-hear', 'onePen', 'oneBook', '04', 'twoPens'), question('quiz-read', 'threeBooks', 'twoBooks', undefined, 'threePens')],
  corrections: [
    { question: question('correct-hear', 'threeBooks', 'threePens', '05', 'twoBooks'), steps: [items, listen] },
    { question: question('correct-read', 'twoPens', 'onePen', undefined, 'twoBooks'), steps: [counters, pick] },
  ],
  reviews: [question('review-hear', 'twoPens', 'threePens', '06', 'twoBooks'), question('review-read', 'oneBook', 'onePen', undefined, 'twoBooks')],
};
