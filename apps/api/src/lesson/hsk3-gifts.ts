import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-market-3-3';
const hear = 'objective:hsk3-gifts:hear-gift-pick';
const read = 'objective:hsk3-gifts:read-gift-board';
export const hsk3GiftsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听试穿比较礼物', label: 'Match a color or special tag to shoes, rain gear, or shorts by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读试穿比较牌', label: 'Find the clothing or gift item paired with a tag on a citadel boutique board' },
] as const;

const items = {
  shoes: 'Pair of shoes (一双鞋)',
  umbrella: 'Rain gear (雨衣伞)',
  shorts: 'Short pants (短裤)',
} as const;
type GiftPick = keyof typeof items;
const choices = Object.entries(items).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, pick: GiftPick, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-gift-pick' : 'read-gift-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-gifts:' + source.clip } : { notice: { heading: 'Citadel gift board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: pick,
  };
}

const lines = [
  { id: 'ask', text: '试三种礼物！蓝短裤短，黄色雨衣、伞，一双鞋大小合适！', pinyin: 'Shì sān zhǒng lǐwù! Lán duǎnkù duǎn, huángsè yǔyī, sǎn, yì shuāng xié dàxiǎo héshì!', translation: 'Try three kinds of gifts! Blue shorts are short, yellow raincoats and umbrellas match, and a pair of shoes fits the right size!', audioId: 'dialogue:hsk3-gifts:01' },
  { id: 'reply', text: '比较一样、不同！旧别的、其他，特别合适！', pinyin: 'Bǐjiào yíyàng, bù tóng! Jiù biéde, qítā, tèbié héshì!', translation: 'Compare what is alike and different! Compared with the old and other ones, this fits especially well!', audioId: 'dialogue:hsk3-gifts:02' },
];
const exchange = contextStep('ask-hsk3-gifts', 'Compare sizes, try on clothes and choose gifts', 'Listen for 蓝 (blue), 黄色 (yellow), and 特别 (special) paired with 一双鞋 (pair of shoes), 雨衣伞 (rain gear), and 短裤 (shorts).', { lines });
const example = contextStep('gifts-board-example', 'Read the citadel gift board', 'Tap the ivory gift board. Each row pairs a tag (蓝, 黄色, 特别) with its shop item.', {
  notice: { heading: 'Citadel gift board', detail: '蓝　一双鞋\n黄色　雨衣伞\n特别　短裤' },
});
const listen = contextStep('listen', 'Hear which item matches each gift tag', 'Play the voice and select the item paired with the tag asked for.', {
  practice: question('practice-hear', 'Which item is yellow?', 'umbrella', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel gift board', 'Open the gift board and choose the item listed for the tag asked for.', {
  practice: question('practice-read', 'Which item is marked special?', 'shorts', { board: '蓝　一双鞋\n黄色　雨衣伞\n特别　短裤' }),
});

export const hsk3Gifts: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-gifts', chapterTitle: 'Citadel Dining & Market Hall', chapterNumber: 26,
  title: 'Compare sizes, try on clothes and choose gifts', objective: 'Try on apparel, compare fit and color, and pick gifts using 短裤, 短, 鞋, 双, 雨衣, 伞, 蓝, 黄色, 旧, 合适, 试, 大小, 比较, 一样, 不同, 礼物, 特别, 种, 别的, and 其他.',
  prerequisiteLessonIds: ['hsk3-market-3-2'],
  resultText: 'You matched Citadel Gift Boutique tags to pairs of shoes, rain gear, and shorts by ear and on the gift board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-gifts', 'gf-shorts', 'Shorts and short', 'Tap the folded 短裤 (shorts) and hear 短 (short in length).', ['短裤', '短']),
    wordStep('hsk3-gifts', 'gf-shoes', 'Shoes and pair', 'Tap the jade-trim 鞋 (shoes) and hear 双 (pair).', ['鞋', '双']),
    wordStep('hsk3-gifts', 'gf-rain', 'Raincoat and umbrella', 'Tap the golden 雨衣 (raincoat) and 伞 (umbrella).', ['雨衣', '伞']),
    wordStep('hsk3-gifts', 'gf-color', 'Blue and yellow', 'Contrast 蓝 (blue) with 黄色 (yellow).', ['蓝', '黄色']),
    wordStep('hsk3-gifts', 'gf-fit', 'Old and suitable', 'Hear 旧 (old, worn) and 合适 (suitable, good fit).', ['旧', '合适']),
    wordStep('hsk3-gifts', 'gf-try', 'Try on and size', 'Pair 试 (to try, try on) with 大小 (size).', ['试', '大小']),
    wordStep('hsk3-gifts', 'gf-same', 'Compare and alike', 'Hear 比较 (relatively, compare) and 一样 (the same).', ['比较', '一样']),
    wordStep('hsk3-gifts', 'gf-diff', 'Different and gift', 'Pair 不同 (different) with 礼物 (gift, present).', ['不同', '礼物']),
    wordStep('hsk3-gifts', 'gf-kind', 'Special and kind', 'Hear 特别 (especially, special) and 种 (kind, type).', ['特别', '种']),
    wordStep('hsk3-gifts', 'gf-other', 'Other and the rest', 'Pair 别的 (other, else) with 其他 (other, the rest).', ['别的', '其他']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Compare gifts and check sizes at the boutique', 'Try on blue shorts, yellow rain gear, and a pair of shoes, compare sizes, and choose the special gift before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which item is blue?', 'shorts', { clip: '04' }),
    question('quiz-read', 'Which item is blue?', 'umbrella', { board: '蓝　雨衣伞\n黄色　一双鞋\n特别　短裤' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which item is marked special?', 'shoes', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which item is yellow?', 'umbrella', { board: '蓝　短裤\n黄色　雨衣伞\n特别　一双鞋' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which item is yellow?', 'shorts', { clip: '06' }),
    question('review-read', 'Which item is marked special?', 'shoes', { board: '蓝　雨衣伞\n黄色　短裤\n特别　一双鞋' }),
  ],
};
