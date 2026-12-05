import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-market-3-2';
const hear = 'objective:hsk3-wardrobe:hear-market-payment';
const read = 'objective:hsk3-wardrobe:read-market-board';
export const hsk3WardrobeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听购物银行卡支付', label: 'Match a payment card or total cue to produce, outerwear, or iced beer by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读购物银行卡牌', label: 'Find the market purchase paired with a payment cue on a citadel shop board' },
] as const;

const purchases = {
  fruit: 'Fresh fruit (西瓜香蕉)',
  coat: 'Coat & shirt (大衣衬衫)',
  drink: 'Iced beer (冰啤酒)',
} as const;
type MarketPurchase = keyof typeof purchases;
const choices = Object.entries(purchases).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, purchase: MarketPurchase, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-market-payment' : 'read-market-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-wardrobe:' + source.clip } : { notice: { heading: 'Citadel market ledger', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: purchase,
  };
}

const lines = [
  { id: 'ask', text: '一斤西瓜、二公斤香蕉！冰激凌、三瓶子冰啤酒、酒，上衣、衬衫、大衣、裙子！', pinyin: 'Yì jīn xīguā, èr gōngjīn xiāngjiāo! Bīngjīlíng, sān píngzi bīng píjiǔ, jiǔ, shàngyī, chènshān, dàyī, qúnzi!', translation: 'One catty of watermelon and two kilograms of bananas! Ice cream, three bottles of iced beer and wine, plus jackets, shirts, overcoats, and skirts!', audioId: 'dialogue:hsk3-wardrobe:01' },
  { id: 'reply', text: '银行收银行卡、信用卡！一共一毛、二角！', pinyin: 'Yínháng shōu yínhángkǎ, xìnyòngkǎ! Yígòng yì máo, èr jiǎo!', translation: 'The bank accepts bank cards and credit cards! Altogether one mao and two jiao!', audioId: 'dialogue:hsk3-wardrobe:02' },
];
const exchange = contextStep('ask-hsk3-wardrobe', 'Shop produce, clothes and banking cards', 'Listen for 银行卡 (bank card), 信用卡 (credit card), and 一共 (altogether) paired with 西瓜香蕉 (fresh fruit), 大衣衬衫 (coat and shirt), and 冰啤酒 (iced beer).', { lines });
const example = contextStep('wardrobe-board-example', 'Read the citadel market ledger', 'Tap the ivory market ledger. Each row pairs a payment cue (银行卡, 信用卡, 一共) with its market purchase.', {
  notice: { heading: 'Citadel market ledger', detail: '银行卡　西瓜香蕉\n信用卡　大衣衬衫\n一共　冰啤酒' },
});
const listen = contextStep('listen', 'Hear which purchase matches each payment cue', 'Play the voice and select the purchase paired with the payment cue asked for.', {
  practice: question('practice-hear', 'What is paid by credit card?', 'coat', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel market ledger', 'Open the market ledger and choose the purchase listed for the cue asked for.', {
  practice: question('practice-read', 'What is listed under altogether?', 'drink', { board: '银行卡　西瓜香蕉\n信用卡　大衣衬衫\n一共　冰啤酒' }),
});

export const hsk3Wardrobe: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-wardrobe', chapterTitle: 'Citadel Dining & Market Hall', chapterNumber: 26,
  title: 'Shop produce, clothes and banking cards', objective: 'Weigh fruit, pick drinks and garments, and pay by card using 西瓜, 香蕉, 冰激凌, 冰, 啤酒, 酒, 瓶子, 斤, 公斤, 银行, 银行卡, 信用卡, 一共, 收, 毛, 角, 上衣, 衬衫, 大衣, and 裙子.',
  prerequisiteLessonIds: ['hsk3-market-3-1'],
  resultText: 'You matched Citadel Market payment cues to fresh fruit, coats and shirts, and iced beer by ear and on the market ledger. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-wardrobe', 'wd-fruit', 'Watermelon and banana', 'Tap the jade melon basket for 西瓜 (watermelon) and 香蕉 (banana).', ['西瓜', '香蕉']),
    wordStep('hsk3-wardrobe', 'wd-ice', 'Ice cream and ice', 'Hear 冰激凌 (ice cream) and 冰 (ice, iced).', ['冰激凌', '冰']),
    wordStep('hsk3-wardrobe', 'wd-beer', 'Beer and wine', 'Tap the chilled glass bottle for 啤酒 (beer) and 酒 (wine, liquor).', ['啤酒', '酒']),
    wordStep('hsk3-wardrobe', 'wd-weight', 'Bottle and half-kilogram', 'Hear 瓶子 (bottle) and 斤 (half-kilogram, catty).', ['瓶子', '斤']),
    wordStep('hsk3-wardrobe', 'wd-bank', 'Kilogram and bank', 'Pair 公斤 (kilogram) with 银行 (bank).', ['公斤', '银行']),
    wordStep('hsk3-wardrobe', 'wd-cards', 'Bank card and credit card', 'Contrast 银行卡 (bank card) with 信用卡 (credit card).', ['银行卡', '信用卡']),
    wordStep('hsk3-wardrobe', 'wd-total', 'Altogether and collect', 'Hear 一共 (altogether, total) and 收 (to receive, collect).', ['一共', '收']),
    wordStep('hsk3-wardrobe', 'wd-dime', 'Spoken and formal dime', 'Pair 毛 (dime, colloquial) with 角 (dime, formal).', ['毛', '角']),
    wordStep('hsk3-wardrobe', 'wd-top', 'Jacket and shirt', 'Tap the folded 衬衫 (shirt) and 上衣 (jacket, top).', ['上衣', '衬衫']),
    wordStep('hsk3-wardrobe', 'wd-coat', 'Overcoat and skirt', 'Hear 大衣 (overcoat) and 裙子 (skirt, dress).', ['大衣', '裙子']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Check out produce and outerwear at the market counter', 'Weigh watermelon and bananas, add chilled beer and an overcoat, and settle the total with a bank or credit card before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is paid by bank card?', 'drink', { clip: '04' }),
    question('quiz-read', 'What is paid by bank card?', 'coat', { board: '银行卡　大衣衬衫\n信用卡　西瓜香蕉\n一共　冰啤酒' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is listed under altogether?', 'fruit', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is paid by credit card?', 'coat', { board: '银行卡　冰啤酒\n信用卡　大衣衬衫\n一共　西瓜香蕉' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is paid by credit card?', 'drink', { clip: '06' }),
    question('review-read', 'What is listed under altogether?', 'fruit', { board: '银行卡　大衣衬衫\n信用卡　冰啤酒\n一共　西瓜香蕉' }),
  ],
};
