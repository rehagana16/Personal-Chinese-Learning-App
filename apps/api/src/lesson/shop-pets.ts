import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'market-1-3';
const hear = 'objective:shop-pets:hear-demonstrative-item';
const read = 'objective:shop-pets:read-shop-pick-board';
export const shopPetsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听指代与宠物衣物', label: 'Match a demonstrative phrase to the right item or pet by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读货架与宠物牌', label: 'Find the item or pet paired with a demonstrative cue on a shop board' },
] as const;

const picks = {
  clothes: 'Clothes (衣服)',
  cat: 'Cat (猫)',
  dog: 'Dog (狗)',
} as const;
type Pick = keyof typeof picks;
const choices = Object.entries(picks).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, pick: Pick, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-demonstrative-item' : 'read-shop-pick-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:shop-pets:' + source.clip } : { notice: { heading: 'Shop & pet board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: pick,
  };
}

const lines = [
  { id: 'ask', text: '这个店买哪个东西？这些衣服穿一件，那些东西少买！', pinyin: 'Zhège diàn mǎi nǎge dōngxi? Zhèxiē yīfu chuān yí jiàn, nàxiē dōngxi shǎo mǎi!', translation: 'Which thing do we buy at this shop? Try on one of these clothes, and buy fewer of those things!', audioId: 'dialogue:shop-pets:01' },
  { id: 'reply', text: '穿一件衣服！那个店一只猫、三只狗，它们买这些东西！', pinyin: 'Chuān yí jiàn yīfu! Nàge diàn yì zhī māo, sān zhī gǒu, tāmen mǎi zhèxiē dōngxi!', translation: 'Wear one piece of clothing! That shop has one cat and three dogs; buy these things for them!', audioId: 'dialogue:shop-pets:02' },
];
const exchange = contextStep('ask-shop-pets', 'Point out clothes, goods and pets', 'Listen for 这个店 (this shop), 那个店 (that shop), and 那些 (those), paired with 衣服, 猫, and 狗.', { lines });
const example = contextStep('pets-board-example', 'Read the shop and pet board', 'Tap the ivory shop placard. Each row pairs a demonstrative cue (这个店, 那个店, 那些) with clothes, a cat, or a dog.', {
  notice: { heading: 'Shop & pet board', detail: '这个店　衣服\n那个店　猫\n那些　狗' },
});
const listen = contextStep('listen', 'Hear which shop has each item', 'Play the voice and select the clothes or pet paired with the cue asked for.', {
  practice: question('practice-hear', 'What is at that shop?', 'cat', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the shop and pet board', 'Open the shop board and choose the clothes or pet paired with the cue asked for.', {
  practice: question('practice-read', 'What goes with those items?', 'dog', { board: '这个店　衣服\n那个店　猫\n那些　狗' }),
});

export const shopPets: LessonDefinition = {
  id, version: 1, chapterId: 'market', chapterTitle: 'Market', chapterNumber: 9,
  title: 'Pick clothes, pets and point things out', objective: 'Use demonstratives (这个, 那个, 哪个, 这些, 那些, 哪些), measure words (件, 个, 只), pets, and wearing clothes by ear and on a board.',
  prerequisiteLessonIds: ['market-1-2'],
  resultText: 'You matched demonstratives and counters to clothes, cats, and dogs by ear and on the shop board. Both skills will return in review.',
  learningSteps: [
    wordStep('shop-pets', 'pet-shop', 'Shop and things', 'Hear 店 (shop, store) and 东西 (thing, stuff).', ['店', '东西']),
    wordStep('shop-pets', 'pet-wear', 'Wear and piece of clothing', 'Pair 穿 (to wear) with 件 (counter for clothing).', ['穿', '件']),
    wordStep('shop-pets', 'pet-counters', 'General and animal counters', 'Contrast 个 (general counter) with 只 (counter for animals like cats and dogs).', ['个', '只']),
    wordStep('shop-pets', 'pet-animals', 'Cat and dog', 'Tap the porcelain 猫 (cat) and warm amber 狗 (dog) on the pet stand.', ['猫', '狗']),
    wordStep('shop-pets', 'pet-it', 'It and they (animals/things)', 'Use 它 (it) and 它们 (they) for animals and objects.', ['它', '它们']),
    wordStep('shop-pets', 'pet-thisthat', 'This one and that one', 'Combine 这/那 with 个 to say 这个 (this one) and 那个 (that one).', ['这个', '那个']),
    wordStep('shop-pets', 'pet-whichsome', 'Which one and some', 'Hear 哪个 (which one) and 些 (some, a few).', ['哪个', '些']),
    wordStep('shop-pets', 'pet-thesethose', 'These and those', 'Pair 这些 (these) with 那些 (those).', ['这些', '那些']),
    wordStep('shop-pets', 'pet-whichfew', 'Which ones and few', 'Hear 哪些 (which ones) and 少 (few, little).', ['哪些', '少']),
    wordStep('shop-pets', 'pet-anchors', 'Clothes and buy', 'Review 衣服 (clothes) and 买 (to buy) with 件 and 这个.', ['衣服', '买']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Point out goods and pets at the market', 'Ask which item to buy at this shop and describe clothes, a cat, and dogs at that shop before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is at this shop?', 'dog', { clip: '04' }),
    question('quiz-read', 'What is at this shop?', 'cat', { board: '这个店　猫\n那个店　狗\n那些　衣服' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What goes with those items?', 'clothes', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is at that shop?', 'clothes', { board: '这个店　狗\n那个店　衣服\n那些　猫' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is at that shop?', 'dog', { clip: '06' }),
    question('review-read', 'What goes with those items?', 'cat', { board: '这个店　衣服\n那个店　狗\n那些　猫' }),
  ],
};
