import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-market-3-1';
const hear = 'objective:hsk3-dining:hear-dining-order';
const read = 'objective:hsk3-dining:read-dining-board';
export const hsk3DiningReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听餐厅菜单点餐', label: 'Match hunger, thirst, or guest cues to cake, noodles, or fresh drinks by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读餐厅菜单牌', label: 'Find the dish or drink paired with a cue on a citadel dining board' },
] as const;

const orders = {
  cake: 'Sweet cake (蛋糕)',
  noodles: 'Instant noodles (方便面)',
  drinks: 'Fresh drinks (饮料矿泉水)',
} as const;
type DiningOrder = keyof typeof orders;
const choices = Object.entries(orders).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, order: DiningOrder, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-dining-order' : 'read-dining-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-dining:' + source.clip } : { notice: { heading: 'Citadel dining board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: order,
  };
}

const lines = [
  { id: 'ask', text: '请客！客人做客！菜单、外卖：尝新鲜甜蛋糕、糖、方便面，一碗、二盘子、三筷子、勺子！', pinyin: 'Qǐngkè! Kèrén zuòkè! Càidān, wàimài: cháng xīnxiān tián dàngāo, táng, fāngbiànmiàn, yì wǎn, èr pánzi, sān kuàizi, sháozi!', translation: 'My treat! Guests are visiting! Menu and delivery: taste fresh sweet cake, candy, and instant noodles with bowls, plates, chopsticks, and spoons!', audioId: 'dialogue:hsk3-dining:01' },
  { id: 'reply', text: '饿、渴、饱！新鲜饮料、矿泉水，甜蛋糕，客人饱！', pinyin: 'È, kě, bǎo! Xīnxiān yǐnliào, kuàngquánshuǐ, tián dàngāo, kèrén bǎo!', translation: 'Hungry, thirsty, full! Fresh drinks, mineral water, and sweet cake leave every guest full!', audioId: 'dialogue:hsk3-dining:02' },
];
const exchange = contextStep('ask-hsk3-dining', 'Order menus, tableware and fresh dishes', 'Listen for 饿 (hungry), 渴 (thirsty), and 客人 (guest) paired with 蛋糕 (cake), 方便面 (instant noodles), and 饮料矿泉水 (fresh drinks).', { lines });
const example = contextStep('dining-board-example', 'Read the citadel dining board', 'Tap the ivory menu board. Each row pairs a cue (饿, 渴, 客人) with its order.', {
  notice: { heading: 'Citadel dining board', detail: '饿　方便面\n渴　饮料矿泉水\n客人　蛋糕' },
});
const listen = contextStep('listen', 'Hear which order matches each dining cue', 'Play the voice and select the order paired with the cue asked for.', {
  practice: question('practice-hear', 'What is ordered when thirsty?', 'drinks', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel dining board', 'Open the dining board and choose the order listed for the cue asked for.', {
  practice: question('practice-read', 'What is ordered for the guest?', 'cake', { board: '饿　方便面\n渴　饮料矿泉水\n客人　蛋糕' }),
});

export const hsk3Dining: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-dining', chapterTitle: 'Citadel Dining & Market Hall', chapterNumber: 26,
  title: 'Order menus, tableware and fresh dishes', objective: 'Host guests, read menus, and order dishes using 菜单, 外卖, 请客, 客人, 做客, 饿, 渴, 饱, 尝, 甜, 新鲜, 糖, 蛋糕, 方便面, 饮料, 矿泉水, 筷子, 碗, 盘子, and 勺子.',
  prerequisiteLessonIds: ['hsk3-office-3-1'],
  resultText: 'You matched Citadel Dining Hall cues to sweet cake, instant noodles, and fresh drinks by ear and on the menu board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-dining', 'dn-menu', 'Menu and delivery', 'Hear 菜单 (menu) and 外卖 (food delivery, takeout).', ['菜单', '外卖']),
    wordStep('hsk3-dining', 'dn-host', 'Treat and guest', 'Pair 请客 (to treat someone) with 客人 (guest, customer).', ['请客', '客人']),
    wordStep('hsk3-dining', 'dn-hungry', 'Be a guest and hungry', 'Hear 做客 (visit as a guest) and 饿 (hungry).', ['做客', '饿']),
    wordStep('hsk3-dining', 'dn-full', 'Thirsty and full', 'Contrast 渴 (thirsty) with 饱 (full after eating).', ['渴', '饱']),
    wordStep('hsk3-dining', 'dn-taste', 'Taste and sweet', 'Hear 尝 (to taste, sample) and 甜 (sweet).', ['尝', '甜']),
    wordStep('hsk3-dining', 'dn-fresh', 'Fresh and candy', 'Pair 新鲜 (fresh) with 糖 (sugar, candy).', ['新鲜', '糖']),
    wordStep('hsk3-dining', 'dn-food', 'Cake and instant noodles', 'Tap the tiered 蛋糕 (cake) and steaming 方便面 (instant noodles).', ['蛋糕', '方便面']),
    wordStep('hsk3-dining', 'dn-drink', 'Beverage and mineral water', 'Tap the chilled 饮料 (beverage) and 矿泉水 (mineral water).', ['饮料', '矿泉水']),
    wordStep('hsk3-dining', 'dn-bowl', 'Chopsticks and bowl', 'Pair 筷子 (chopsticks) with 碗 (bowl).', ['筷子', '碗']),
    wordStep('hsk3-dining', 'dn-plate', 'Plate and spoon', 'Hear 盘子 (plate, dish) and 勺子 (spoon).', ['盘子', '勺子']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Host a meal at Citadel Dining Hall', 'Welcome a visiting guest, offer sweet cake, noodles, and chilled mineral water, and set bowls, plates, chopsticks, and spoons before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is ordered when hungry?', 'cake', { clip: '04' }),
    question('quiz-read', 'What is ordered when hungry?', 'drinks', { board: '饿　饮料矿泉水\n渴　方便面\n客人　蛋糕' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is ordered for the guest?', 'noodles', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is ordered when thirsty?', 'drinks', { board: '饿　蛋糕\n渴　饮料矿泉水\n客人　方便面' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is ordered when thirsty?', 'cake', { clip: '06' }),
    question('review-read', 'What is ordered for the guest?', 'noodles', { board: '饿　饮料矿泉水\n渴　蛋糕\n客人　方便面' }),
  ],
};
