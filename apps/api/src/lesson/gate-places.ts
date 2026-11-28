import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'village-gate-1-2';
const hear = 'objective:gate-places:hear-preference';
const read = 'objective:gate-places:read-description';
export const gatePlacesReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听地点评价', label: 'Hear which familiar place a speaker likes' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读地点介绍', label: 'Match a described quality to the right place on a guide card' },
] as const;

const places = { shop: ['商店', 'Shop'], restaurant: ['饭店', 'Restaurant'], cinema: ['电影院', 'Cinema'] } as const;
const qualities = { pretty: ['很漂亮', 'pretty'], new: ['很新', 'new'], good: ['很好', 'good'] } as const;
type Place = keyof typeof places;
type Quality = keyof typeof qualities;
const choices = Object.entries(places).map(([choiceId, [, label]]) => ({ id: choiceId, label }));

function guideBoard(rows: readonly [Place, Quality][]) {
  return { heading: 'Village guide', detail: rows.map(([place, quality]) => `${places[place][0]}　${qualities[quality][0]}`).join('\n') };
}
function hearQuestion(key: string, liked: Place, clip: string): ContextQuestion {
  return {
    id: id + '@1/' + key, objectiveId: 'hear-preference', targetAtomId: hear, skill: 'hear',
    presentation: 'audio-choice', prompt: 'Which place does the speaker like?',
    audioId: 'dialogue:gate-places:' + clip,
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: liked,
  };
}
function readQuestion(key: string, quality: Quality, rows: readonly [Place, Quality][]): ContextQuestion {
  const target = rows.find(([, item]) => item === quality)![0];
  return {
    id: id + '@1/' + key, objectiveId: 'read-description', targetAtomId: read, skill: 'recognize',
    presentation: 'reading-choice', prompt: `Which place is described as ${qualities[quality][1]}?`,
    notice: guideBoard(rows),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: target,
  };
}

const lines = [
  { id: 'ask', text: '你喜欢商店吗？', pinyin: 'Nǐ xǐhuan shāngdiàn ma?', translation: 'Do you like the shop?', audioId: 'dialogue:gate-places:01' },
  { id: 'reply', text: '我喜欢，商店很新，很漂亮。', pinyin: 'Wǒ xǐhuan, shāngdiàn hěn xīn, hěn piàoliang.', translation: 'I do, the shop is very new and very pretty.', audioId: 'dialogue:gate-places:02' },
];
const exchange = contextStep('ask-place', 'Ask about a village place', 'Listen to the question, then hear why the speaker likes the shop.', { lines });
const example = contextStep('guide-card', 'Inspect the village guide', 'Tap the ivory guide board. Each line names a place and describes it.', {
  notice: guideBoard([['shop', 'new'], ['restaurant', 'good'], ['cinema', 'pretty']]),
});
const listen = contextStep('listen', 'Hear which place is liked', 'Play the comment, then choose the place the speaker likes rather than the one they dislike.', {
  practice: hearQuestion('practice-hear', 'shop', '03'),
});
const board = contextStep('read', 'Find the matching place', 'Open the village guide and choose the place with the requested description.', {
  practice: readQuestion('practice-read', 'pretty', [['shop', 'good'], ['restaurant', 'pretty'], ['cinema', 'new']]),
});

export const gatePlaces: LessonDefinition = {
  id, version: 1, chapterId: 'village-gate', chapterTitle: 'Village Gate', chapterNumber: 6,
  title: 'Describe village places', objective: 'Say whether you like a familiar place and match descriptions to the shop, restaurant, or cinema.',
  prerequisiteLessonIds: ['village-gate-1-1'],
  resultText: 'You identified which place a speaker liked and matched descriptions on a village guide. Both skills will return in review.',
  learningSteps: [
    wordStep('gate-places', 'place-shops', 'Visit the shop and restaurant', 'Tap the shop or the restaurant model to hear its name.', ['商店', '饭店']),
    wordStep('gate-places', 'place-cinema', 'See the cinema', 'Hear the cinema and the word for pretty or nice-looking.', ['电影院', '漂亮']),
    wordStep('gate-places', 'place-qualities', 'Describe a place', 'Compare new and good when talking about places around town.', ['新', '好']),
    wordStep('gate-places', 'place-very', 'Say what you like', 'Use 很 before a describing word and 喜欢 to say you like a place.', ['很', '喜欢']),
    wordStep('gate-places', 'place-negate', 'Say what you do not like', 'Put 不 before 喜欢 when a speaker does not like a place.', ['不', '你']),
    wordStep('gate-places', 'place-self', 'Ask and answer', 'Add 吗 at the end to turn a statement into a question.', ['我', '吗']),
    exchange, example, listen, board,
    contextStep('speak', 'Share your own opinion', 'Ask whether someone likes the shop, restaurant, or cinema, then describe one place aloud and compare with the model.', { lines }),
  ],
  quiz: [
    hearQuestion('quiz-hear', 'cinema', '04'),
    readQuestion('quiz-read', 'new', [['shop', 'pretty'], ['restaurant', 'good'], ['cinema', 'new']]),
  ],
  corrections: [
    { question: hearQuestion('correct-hear', 'restaurant', '05'), steps: [exchange, listen] },
    { question: readQuestion('correct-read', 'good', [['shop', 'good'], ['restaurant', 'new'], ['cinema', 'pretty']]), steps: [example, board] },
  ],
  reviews: [
    hearQuestion('review-hear', 'shop', '06'),
    readQuestion('review-read', 'pretty', [['shop', 'new'], ['restaurant', 'good'], ['cinema', 'pretty']]),
  ],
};
