import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'supply-stall-1-2';
const hear = 'objective:stall-sizes:hear-size';
const read = 'objective:stall-sizes:read-size';
export const sizeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听物品大小', label: 'Identify a requested item and its size' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读大小标签', label: 'Read an item and size on a shelf label' },
] as const;

const stock = {
  largeBag: ['大书包', 'Large schoolbag'], smallBag: ['小书包', 'Small schoolbag'],
  largeCup: ['大杯子', 'Large cup'], smallCup: ['小杯子', 'Small cup'],
} as const;
type Item = keyof typeof stock;
const choices = Object.entries(stock).map(([id, [, label]]) => ({ id, label }));
function shelfLabel(item: Item) {
  return { heading: 'Shelf label', detail: stock[item][0] };
}
function question(key: string, item: Item, clip?: string): ContextQuestion {
  return {
    id: id + '@1/' + key, objectiveId: clip ? 'hear-size' : 'read-size', targetAtomId: clip ? hear : read,
    skill: clip ? 'hear' : 'recognize', presentation: clip ? 'audio-choice' : 'reading-choice',
    prompt: clip ? 'Which item did the customer ask for?' : 'Which item matches the shelf label?',
    ...(clip ? { audioId: 'dialogue:stall-sizes:' + clip } : { notice: shelfLabel(item) }),
    choices, choiceIds: choices.map(c => c.id), correctChoiceId: item,
  };
}
const lines = [
  { id: 'offer', text: '你要大的还是小的？', pinyin: 'Nǐ yào dà de háishì xiǎo de?', translation: 'Would you like the large one or the small one?', audioId: 'dialogue:stall-sizes:01' },
  { id: 'reply', text: '我要小的。', pinyin: 'Wǒ yào xiǎo de.', translation: 'I would like the small one.', audioId: 'dialogue:stall-sizes:02' },
];
const exchange = contextStep('offer', 'Offer two sizes', 'The customer is looking at the cups. Listen as the shopkeeper offers a choice.', { lines });
const example = contextStep('label', 'Inspect the shelf label', 'Tap the ivory label on the front of the shelf. Read the size first, then the item name.', { notice: shelfLabel('largeCup') });
const listen = contextStep('listen', 'Fill the size request', 'Play the request, then choose the matching item on the shelf.', { practice: question('practice-hear', 'smallBag', '03') });
const label = contextStep('read', 'Match the label to the stock', 'Open the label and select the item in the size it names.', { practice: question('practice-read', 'largeBag') });

export const stallSizes: LessonDefinition = {
  id, version: 1, chapterId: 'supply-stall', chapterTitle: 'Supply Stall', chapterNumber: 4,
  title: 'Choose the right size', objective: 'Pick a schoolbag or cup in the size you hear or read on a shelf label.',
  prerequisiteLessonIds: ['supply-stall-1-1'],
  resultText: 'You matched both the item and its size in requests and on shelf labels. Both skills will return in review.',
  learningSteps: [
    wordStep('stall-sizes', 'size-stock', 'Meet the stock', 'Tap a schoolbag or a cup to hear its name.', ['书包', '杯子']),
    wordStep('stall-sizes', 'size-pair', 'Compare large and small', 'Tap the two schoolbags. Listen for the word that describes each size.', ['大', '小']),
    wordStep('stall-sizes', 'speakers', 'Take turns at the stall', 'The shopkeeper addresses you. Answer as the customer using I.', ['你', '我']),
    wordStep('stall-sizes', 'want', 'Ask for the one you want', 'Use 要 to say what you want. Add 的 after a size when the item is already clear.', ['要', '的']),
    wordStep('stall-sizes', 'either', 'Offer a choice', 'Put this word between the large one and the small one when asking which the customer wants.', ['还是']),
    exchange, example, listen, label,
    contextStep('speak', 'Trade places with the shopkeeper', 'Choose a pair on the shelf. Offer the two sizes aloud, then answer as the customer.', { lines }),
  ],
  quiz: [question('quiz-hear', 'largeCup', '04'), question('quiz-read', 'smallCup')],
  corrections: [
    { question: question('correct-hear', 'largeBag', '05'), steps: [exchange, listen] },
    { question: question('correct-read', 'smallBag'), steps: [example, label] },
  ],
  reviews: [question('review-hear', 'smallCup', '06'), question('review-read', 'largeCup')],
};
