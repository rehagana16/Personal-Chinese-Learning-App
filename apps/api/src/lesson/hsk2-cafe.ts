import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-cafe-2-1';
const hear = 'objective:hsk2-cafe:hear-drink-pairing';
const read = 'objective:hsk2-cafe:read-cafe-board';
export const hsk2CafeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听茶馆点单', label: 'Match a cafe dish or delivery cue to the right drink by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读茶馆饮品单', label: 'Find the drink paired with a dish or delivery on a harbor cafe board' },
] as const;

const drinks = {
  coffee: 'Coffee (咖啡)',
  greentea: 'Green tea (绿茶)',
  milktea: 'Milk tea (奶茶)',
} as const;
type CafeDrink = keyof typeof drinks;
const choices = Object.entries(drinks).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, drink: CafeDrink, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-drink-pairing' : 'read-cafe-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-cafe:' + source.clip } : { notice: { heading: 'Harbor cafe board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: drink,
  };
}

const lines = [
  { id: 'ask', text: '三位一起饭馆，咖啡、红茶、绿茶、奶茶，最不错！', pinyin: 'Sān wèi yìqǐ fànguǎn, kāfēi, hóngchá, lǜchá, nǎichá, zuì búcuò!', translation: 'Three guests together at the restaurant; coffee, black tea, green tea, and milk tea are all great!', audioId: 'dialogue:hsk2-cafe:01' },
  { id: 'reply', text: '每次肉跟鱼，已经拿红茶，一会儿送花，绿茶比咖啡不错！', pinyin: 'Měi cì ròu gēn yú, yǐjīng ná hóngchá, yíhuìr sòng huā, lǜchá bǐ kāfēi búcuò!', translation: 'Every time we have meat and fish, we already took black tea, flowers arrive shortly, and green tea is even nicer than coffee!', audioId: 'dialogue:hsk2-cafe:02' },
];
const exchange = contextStep('ask-hsk2-cafe', 'Order cafe drinks and compare dishes', 'Listen for 肉 (meat), 鱼 (fish), and 送花 (flower delivery) paired with 咖啡, 绿茶, and 奶茶.', { lines });
const example = contextStep('cafe-board-example', 'Read the harbor cafe board', 'Tap the ivory menu board. Each row pairs a dish or service (肉, 鱼, 送花) with its drink.', {
  notice: { heading: 'Harbor cafe board', detail: '肉　咖啡\n鱼　绿茶\n送花　奶茶' },
});
const listen = contextStep('listen', 'Hear which drink goes with each order', 'Play the voice and select the drink paired with the cue asked for.', {
  practice: question('practice-hear', 'Which drink is paired with fish?', 'greentea', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor cafe board', 'Open the cafe menu and choose the drink paired with the cue asked for.', {
  practice: question('practice-read', 'Which drink comes with the flower delivery?', 'milktea', { board: '肉　咖啡\n鱼　绿茶\n送花　奶茶' }),
});

export const hsk2Cafe: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-cafe', chapterTitle: 'Harbor Teahouse & Cafe', chapterNumber: 19,
  title: 'Order coffee, tea and compare dishes', objective: 'Order coffee, black tea, green tea, milk tea, meat, and fish using comparisons (比, 最), politeness (位), and timing (一会儿, 已经).',
  prerequisiteLessonIds: ['hsk2-transit-2-1'],
  resultText: 'You paired harbor cafe drinks with dishes and deliveries by ear and on the cafe board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-cafe', 'cf-coffee', 'Restaurant and coffee', 'Hear 饭馆 (restaurant) and tap the dark 咖啡 (coffee) cup.', ['饭馆', '咖啡']),
    wordStep('hsk2-cafe', 'cf-teas', 'Black tea and green tea', 'Compare 红茶 (black tea) with jade 绿茶 (green tea).', ['红茶', '绿茶']),
    wordStep('hsk2-cafe', 'cf-milkmeat', 'Milk tea and meat', 'Tap 奶茶 (milk tea) and hear 肉 (meat).', ['奶茶', '肉']),
    wordStep('hsk2-cafe', 'cf-fish', 'Fish and polite guest counter', 'Pair 鱼 (fish) with polite counter 位 (三位, three guests).', ['鱼', '位']),
    wordStep('hsk2-cafe', 'cf-serve', 'Take and deliver', 'Hear 拿 (to take, hold) and 送 (to deliver, gift).', ['拿', '送']),
    wordStep('hsk2-cafe', 'cf-flower', 'Flower and pretty good', 'Hear 花 (flower / to spend) and 不错 (pretty good, not bad).', ['花', '不错']),
    wordStep('hsk2-cafe', 'cf-freq', 'Every and time', 'Combine 每 (every) with 次 (time, occurrence) to say 每次.', ['每', '次']),
    wordStep('hsk2-cafe', 'cf-compare', 'Most and compare', 'Use 最 (most) and 比 (compared with, as in 绿茶比咖啡不错).', ['最', '比']),
    wordStep('hsk2-cafe', 'cf-together', 'With and together', 'Pair 跟 (with, and) with 一起 (together).', ['跟', '一起']),
    wordStep('hsk2-cafe', 'cf-timing', 'A little while and already', 'Contrast 一会儿 (in a moment) with 已经 (already).', ['一会儿', '已经']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Order for a table at the harbor cafe', 'Welcome three guests, recommend meat, fish, and drinks, and compare green tea with coffee using 比 and 最 before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which drink is paired with meat?', 'milktea', { clip: '04' }),
    question('quiz-read', 'Which drink is paired with fish?', 'coffee', { board: '肉　奶茶\n鱼　咖啡\n送花　绿茶' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which drink comes with the flower delivery?', 'coffee', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which drink is paired with meat?', 'greentea', { board: '肉　绿茶\n鱼　奶茶\n送花　咖啡' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which drink is paired with fish?', 'milktea', { clip: '06' }),
    question('review-read', 'Which drink comes with the flower delivery?', 'greentea', { board: '肉　咖啡\n鱼　奶茶\n送花　绿茶' }),
  ],
};
