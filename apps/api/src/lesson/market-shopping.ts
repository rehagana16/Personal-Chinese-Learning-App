import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'market-1-2';
const hear = 'objective:market-shopping:hear-purchase-intent';
const read = 'objective:market-shopping:read-store-board';
export const marketShoppingReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听购物意愿', label: 'Identify which item a shopper wants to buy after hearing prices and stock' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读货架状态', label: 'Find an item’s stock and value on a written store board' },
] as const;

const items = {
  clothes: 'Clothes',
  fruit: 'Fruit',
  phone: 'Phone',
} as const;
type Item = keyof typeof items;
const choices = Object.entries(items).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, item: Item, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-purchase-intent' : 'read-store-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:market-shopping:' + source.clip } : { notice: { heading: 'Store board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: item,
  };
}

const lines = [
  { id: 'shopper', text: '有水果卖吗？我想买水果。', pinyin: 'Yǒu shuǐguǒ mài ma? Wǒ xiǎng mǎi shuǐguǒ.', translation: 'Do you sell fruit? I want to buy fruit.', audioId: 'dialogue:market-shopping:01' },
  { id: 'seller', text: '有。水果不贵，很便宜。', pinyin: 'Yǒu. Shuǐguǒ bú guì, hěn piányi.', translation: 'Yes. Fruit is not expensive, very cheap.', audioId: 'dialogue:market-shopping:02' },
];
const exchange = contextStep('ask-stock', 'Ask about stock and value', 'Listen to 有…卖吗 to ask whether an item is sold and 不贵，很便宜 for its value.', { lines });
const example = contextStep('shop-board-example', 'Read the store board', 'Tap the ivory store board. Each row shows whether an item is in stock and whether it is cheap or expensive.', {
  notice: { heading: 'Store board', detail: '衣服　有　很便宜\n水果　没有卖\n手机　有　太贵了' },
});
const listen = contextStep('listen', 'Hear what the shopper buys', 'Play the voice and pick the item the shopper decides to buy.', {
  practice: question('practice-hear', 'Which item does the shopper want to buy?', 'fruit', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the store board', 'Open the store board and choose the item matching the requested status.', {
  practice: question('practice-read', 'Which item is out of stock?', 'fruit', { board: '衣服　有　很便宜\n水果　没有卖\n手机　有　太贵了' }),
});

export const marketShopping: LessonDefinition = {
  id, version: 1, chapterId: 'market', chapterTitle: 'Market', chapterNumber: 10,
  title: 'Ask about stock and value', objective: 'Understand shopping intentions, stock inquiries and price evaluations in speech and on a store board.',
  prerequisiteLessonIds: ['market-1-1'],
  resultText: 'You followed shopping intentions by ear and checked stock and value on the store board. Both skills will return in review.',
  learningSteps: [
    wordStep('market-shopping', 'shop-goods', 'Clothes and fruit', 'Tap the folded clothes for 衣服 and the fruit basket for 水果.', ['衣服', '水果']),
    wordStep('market-shopping', 'shop-phone', 'Phone and buy', 'Hear 手机 (mobile phone) and 买 (to buy).', ['手机', '买']),
    wordStep('market-shopping', 'shop-stock', 'Sell and in stock', 'Notice the falling tone in 卖 (to sell) and 有 (to have, in stock).', ['卖', '有']),
    wordStep('market-shopping', 'shop-value', 'Expensive or cheap', 'Compare 贵 (expensive) with 便宜 (inexpensive, cheap).', ['贵', '便宜']),
    wordStep('market-shopping', 'shop-too', 'Say something is too expensive', 'Pair 太 and 了 around an adjective, as in 太贵了.', ['太', '了']),
    wordStep('market-shopping', 'shop-degree', 'Very and not', 'Listen for 不 before 贵 or 买 to tell what the shopper skips.', ['很', '不']),
    wordStep('market-shopping', 'shop-intent', 'Express a wish to buy', 'Combine 我 and 想 before 买 to state a purchase intention.', ['我', '想']),
    wordStep('market-shopping', 'shop-ask', 'Ask and rule out stock', 'Use 吗 to ask whether something is sold and 没有 when it is out of stock.', ['吗', '没有']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Ask and reply at the market stall', 'Ask if fruit is for sale and say you want to buy it, then reply as the seller aloud and compare with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which item does the shopper want to buy?', 'clothes', { clip: '04' }),
    question('quiz-read', 'Which item is in stock and very cheap?', 'phone', { board: '衣服　有　太贵了\n水果　没有卖\n手机　有　很便宜' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which item does the shopper want to buy?', 'phone', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which item is too expensive?', 'clothes', { board: '衣服　有　太贵了\n水果　有　很便宜\n手机　没有卖' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which item does the shopper want to buy?', 'fruit', { clip: '06' }),
    question('review-read', 'Which item is out of stock?', 'clothes', { board: '衣服　没有卖\n水果　有　太贵了\n手机　有　很便宜' }),
  ],
};
