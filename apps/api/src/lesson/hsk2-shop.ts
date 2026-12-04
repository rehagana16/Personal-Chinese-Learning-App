import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-cafe-2-2';
const hear = 'objective:hsk2-shop:hear-color-item';
const read = 'objective:hsk2-shop:read-boutique-board';
export const hsk2ShopReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听商场颜色配货', label: 'Match a color cue to the right harbor shop item by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读商场颜色货单', label: 'Find the shop item paired with a color on a harbor boutique board' },
] as const;

const items = {
  pants: 'Pants (裤子)',
  bag: 'Bag (包)',
  watch: 'Watch (手表)',
} as const;
type ShopItem = keyof typeof items;
const choices = Object.entries(items).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, item: ShopItem, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-color-item' : 'read-boutique-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-shop:' + source.clip } : { notice: { heading: 'Harbor boutique board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: item,
  };
}

const lines = [
  { id: 'ask', text: '商场颜色：红色、白色、黑色、绿色！一条长裤子、包、手表，这么高个子！', pinyin: 'Shāngchǎng yánsè: hóngsè, báisè, hēisè, lǜsè! Yì tiáo cháng kùzi, bāo, shǒubiǎo, zhème gāo gèzi!', translation: 'Mall colors: red, white, black, and green! A pair of long pants, a bag, and a watch for someone so tall!', audioId: 'dialogue:hsk2-shop:01' },
  { id: 'reply', text: '一万这样那样？红色包坏、黑色手表错，白色、绿色裤子那么长！', pinyin: 'Yíwàn zhèyàng nàyàng? Hóngsè bāo huài, hēisè shǒubiǎo cuò, báisè, lǜsè kùzi nàme cháng!', translation: 'Ten thousand for items like this or that? The red bag is broken and the black watch is wrong, while the white and green pants are so long!', audioId: 'dialogue:hsk2-shop:02' },
];
const exchange = contextStep('ask-hsk2-shop', 'Compare colors, clothes and watches', 'Listen for 红色 (red), 白色 (white), and 绿色 (green) paired with 裤子 (pants), 包 (bag), and 手表 (watch).', { lines });
const example = contextStep('shop-board-example', 'Read the harbor boutique board', 'Tap the ivory shop plaque. Each row pairs a color (红色, 白色, 绿色) with an item (裤子, 包, 手表).', {
  notice: { heading: 'Harbor boutique board', detail: '红色　裤子\n白色　包\n绿色　手表' },
});
const listen = contextStep('listen', 'Hear which item matches each color', 'Play the voice and choose the item paired with the color asked for.', {
  practice: question('practice-hear', 'Which item is white?', 'bag', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor boutique board', 'Open the color board and pick the item paired with the color asked for.', {
  practice: question('practice-read', 'Which item is green?', 'watch', { board: '红色　裤子\n白色　包\n绿色　手表' }),
});

export const hsk2Shop: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-shop', chapterTitle: 'Harbor Teahouse & Cafe', chapterNumber: 19,
  title: 'Pick colors, clothes and watches', objective: 'Describe mall colors (红色, 白色, 黑色, 绿色), pants, bags, watches, height, quality (坏, 错), ten thousand (万), and manner pointers (这么, 那么, 这样, 那样).',
  prerequisiteLessonIds: ['hsk2-cafe-2-1'],
  resultText: 'You matched harbor boutique colors to pants, bags, and watches by ear and on the shop board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-shop', 'sh-mall', 'Mall and color', 'Hear 商场 (shopping mall) and 颜色 (color).', ['商场', '颜色']),
    wordStep('hsk2-shop', 'sh-redwhite', 'Red and white', 'Compare 红色 (red) with 白色 (white).', ['红色', '白色']),
    wordStep('hsk2-shop', 'sh-blackgreen', 'Black and green', 'Compare 黑色 (black) with 绿色 (green).', ['黑色', '绿色']),
    wordStep('hsk2-shop', 'sh-pants', 'Pants and strip counter', 'Tap 裤子 (pants) and hear counter 条 (一条裤子, one pair of pants).', ['裤子', '条']),
    wordStep('hsk2-shop', 'sh-bagwatch', 'Bag and wristwatch', 'Tap the harbor 包 (bag) and gold 手表 (wristwatch).', ['包', '手表']),
    wordStep('hsk2-shop', 'sh-longtall', 'Long and tall', 'Compare 长 (long) with 高 (tall, high).', ['长', '高']),
    wordStep('hsk2-shop', 'sh-heightbad', 'Height and broken', 'Hear 个子 (height, stature) and 坏 (broken, bad).', ['个子', '坏']),
    wordStep('hsk2-shop', 'sh-wrongtenk', 'Wrong and ten thousand', 'Hear 错 (wrong, mistaken) and 万 (ten thousand).', ['错', '万']),
    wordStep('hsk2-shop', 'sh-sodegree', 'So (this way and that way)', 'Compare 这么 (so, this way) with 那么 (so, that way).', ['这么', '那么']),
    wordStep('hsk2-shop', 'sh-likethis', 'Like this and like that', 'Compare 这样 (like this) with 那样 (like that).', ['这样', '那样']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Shop for colors, clothes and watches', 'Describe red, white, black, and green items at the mall, check length and quality, and compare with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which item is red?', 'watch', { clip: '04' }),
    question('quiz-read', 'Which item is white?', 'watch', { board: '红色　包\n白色　手表\n绿色　裤子' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which item is green?', 'pants', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which item is green?', 'bag', { board: '红色　手表\n白色　裤子\n绿色　包' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which item is white?', 'watch', { clip: '06' }),
    question('review-read', 'Which item is red?', 'bag', { board: '红色　包\n白色　裤子\n绿色　手表' }),
  ],
};
