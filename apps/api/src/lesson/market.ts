import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'market';
const id = 'market-1-1';
const hear = 'objective:market:hear-price';
const read = 'objective:market:read-label';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;

export const marketReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '多少钱 / 块', label: 'Hear the price of a named product' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '三元 / 五元 / 八元', label: 'Find a product by its written price' },
] as const;

const goods = { milk: '牛奶', bread: '面包', cup: '杯子' } as const;
const numbers = { 3: '三', 5: '五', 8: '八' } as const;
type Product = keyof typeof goods;
type Price = keyof typeof numbers;
const prices = Object.keys(numbers).map((n) => ({ id: 'yuan-' + n, label: n + ' yuan' }));
const products = [{ id: 'milk', label: 'Milk' }, { id: 'bread', label: 'Bread' }, { id: 'cup', label: 'Cup' }];

function quote(key: string, clip: string, product: Product, price: Price): ContextQuestion {
  return {
    id: `${id}@1/${key}`, objectiveId: 'hear-price', targetAtomId: hear, skill: 'hear', presentation: 'audio-choice',
    prompt: `How much does the ${product} cost?`, audioId: audio(clip),
    choices: prices, choiceIds: prices.map((p) => p.id), correctChoiceId: 'yuan-' + price,
  };
}

function shelf(key: string, product: Product, labels: Record<Product, Price>): ContextQuestion {
  const detail = (Object.keys(labels) as Product[]).map((p) => goods[p] + '　' + numbers[labels[p]] + '元').join('\n');
  return {
    id: `${id}@1/${key}`, objectiveId: 'read-label', targetAtomId: read, skill: 'recognize', presentation: 'reading-choice',
    prompt: `Which product costs ${labels[product]} yuan?`, notice: { heading: 'Shelf labels', detail },
    choices: products, choiceIds: products.map((p) => p.id), correctChoiceId: product,
  };
}

const groceries = wordStep(chapter, 'market-groceries', 'Explore the grocery counter',
  'Tap the milk carton and the loaf to hear their names.', ['牛奶', '面包']);
const cup = wordStep(chapter, 'market-cup', 'Find the cup and the three',
  'Tap the ceramic cup to hear its name. Tap the price key marked 3 to hear the number again.', ['杯子', '三']);
const amounts = wordStep(chapter, 'market-amounts', 'Try the other price keys',
  'Touch 5 and 8. Listen for the low tone in five and the steady high tone in eight.', ['五', '八']);
const ask = wordStep(chapter, 'market-ask', 'Ask how much',
  'Say “how much” and “money” together. Put the product name first to ask its price.', ['多少', '钱']);
const currency = wordStep(chapter, 'market-currency', 'From speech to shelf',
  'A seller often says kuài after the number. Look for yuán after the number on a price label. Both count the same currency.', ['块', '元']);
const model: LessonLearningStep = {
  id: 'market-model', kind: 'example', title: 'Ask the price of milk', references: [], showCharacters: false,
  text: 'Listen to the shopper ask a question. Then listen for the number in the seller’s answer.',
  lines: [
    { id: 'shopper', text: '牛奶多少钱？', pinyin: 'Niúnǎi duōshao qián?', translation: 'How much is the milk?', audioId: audio('01') },
    { id: 'seller', text: '五块。', pinyin: 'Wǔ kuài.', translation: 'Five yuan.', audioId: audio('02') },
  ],
};
const listen: LessonLearningStep = {
  id: 'market-listen', kind: 'practice', title: 'Listen to the seller', references: [], showCharacters: false,
  text: 'The seller quotes two prices. Listen for the product in the question and tap its price key.',
  practice: quote('practice-hear', '03', 'milk', 5),
};
const readLabels: LessonLearningStep = {
  id: 'market-labels', kind: 'practice', title: 'Shop by the shelf labels', references: [], showCharacters: false,
  text: 'Open the label card at the front of the counter. Find the requested price and tap the matching product.',
  practice: shelf('practice-read', 'bread', { milk: 8, bread: 3, cup: 5 }),
};

export const market: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 10, chapterTitle: 'Market', title: 'Shop by price',
  objective: 'Hear the price of one product and match a written price label to the goods on the counter.',
  prerequisiteLessonIds: ['village-station-1-1'],
  resultText: 'You picked out a spoken price and read a shelf label. Both skills will return in review.',
  learningSteps: [groceries, cup, amounts, ask, currency, model, listen, readLabels, {
    ...model, id: 'market-speak', title: 'Take the shopper’s turn',
    text: 'Ask the price of the cup aloud. Play the shopper’s line to compare the question ending. Then answer as the seller with your own price.',
  }],
  quiz: [quote('quiz-hear', '04', 'milk', 3), shelf('quiz-read', 'cup', { bread: 5, milk: 3, cup: 8 })],
  corrections: [
    { steps: [amounts, { ...listen, id: 'market-listen-again', practice: quote('retry-hear', '04', 'milk', 3) }],
      question: quote('correct-hear', '05', 'bread', 5) },
    { steps: [currency, { ...readLabels, id: 'market-read-again', practice: shelf('retry-read', 'cup', { bread: 5, milk: 3, cup: 8 }) }],
      question: shelf('correct-read', 'milk', { cup: 3, milk: 5, bread: 8 }) },
  ],
  reviews: [quote('review-hear', '06', 'milk', 8), shelf('review-read', 'bread', { cup: 8, bread: 5, milk: 3 })],
};
