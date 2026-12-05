import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-nature-3-2';
const hear = 'objective:hsk3-zoo:hear-park-sight';
const read = 'objective:hsk3-zoo:read-park-board';
export const hsk3ZooReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听动物园公园介绍', label: 'Match zoo, city, or famous cues to giant panda, pasture herd, or garden park by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读动物园公园牌', label: 'Find the wildlife or park sight paired with a cue on a peaks reserve board' },
] as const;

const sights = {
  panda: 'Giant panda (大熊猫)',
  herd: 'Horse, cow & sheep (马牛羊)',
  park: 'Garden park (公园花园)',
} as const;
type ZooSight = keyof typeof sights;
const choices = Object.entries(sights).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, sight: ZooSight, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-park-sight' : 'read-park-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-zoo:' + source.clip } : { notice: { heading: 'Peaks reserve board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: sight,
  };
}

const lines = [
  { id: 'ask', text: '世界国家有名城市、市！动物园、公园、花园、园环境，到处地方！', pinyin: 'Shìjiè guójiā yǒumíng chéngshì, shì! Dòngwùyuán, gōngyuán, huāyuán, yuán huánjìng, dàochù dìfang!', translation: 'Famous cities around the country and world! Zoos, parks, and flower gardens keep a green environment everywhere!', audioId: 'dialogue:hsk3-zoo:01' },
  { id: 'reply', text: '一可爱大熊猫！二养动物：马、牛、羊、三鸡！', pinyin: 'Yì kě’ài dàxióngmāo! Èr yǎng dòngwù: mǎ, niú, yáng, sān jī!', translation: 'One adorable giant panda! Plus raised animals: horses, cows, sheep, and three chickens!', audioId: 'dialogue:hsk3-zoo:02' },
];
const exchange = contextStep('ask-hsk3-zoo', 'Meet pandas, animals and garden parks', 'Listen for 动物园 (zoo), 城市 (city), and 有名 (famous) paired with 大熊猫 (giant panda), 马牛羊 (pasture herd), and 公园花园 (garden park).', { lines });
const example = contextStep('zoo-board-example', 'Read the peaks reserve board', 'Tap the ivory reserve board. Each row pairs a place cue (动物园, 城市, 有名) with its sight.', {
  notice: { heading: 'Peaks reserve board', detail: '动物园　大熊猫\n城市　马牛羊\n有名　公园花园' },
});
const listen = contextStep('listen', 'Hear which sight matches each reserve cue', 'Play the voice and select the sight paired with the cue asked for.', {
  practice: question('practice-hear', 'What is featured in the city note?', 'herd', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks reserve board', 'Open the reserve board and choose the sight listed for the cue asked for.', {
  practice: question('practice-read', 'What is marked famous?', 'park', { board: '动物园　大熊猫\n城市　马牛羊\n有名　公园花园' }),
});

export const hsk3Zoo: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-zoo', chapterTitle: 'Peaks Nature & Seasons Reserve', chapterNumber: 29,
  title: 'Meet pandas, animals and garden parks', objective: 'Talk about wildlife, parks, cities, and the environment using 动物, 动物园, 大熊猫, 马, 牛, 羊, 鸡, 可爱, 养, 公园, 花园, 园, 环境, 城市, 市, 国家, 世界, 地方, 到处, and 有名.',
  prerequisiteLessonIds: ['hsk3-nature-3-1'],
  resultText: 'You matched Emerald Peaks reserve cues to giant pandas, pasture animals, and garden parks by ear and on the reserve board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-zoo', 'zo-animal', 'Animal and zoo', 'Hear 动物 (animal) and 动物园 (zoo).', ['动物', '动物园']),
    wordStep('hsk3-zoo', 'zo-panda', 'Giant panda and horse', 'Tap the bamboo 大熊猫 (giant panda) and hear 马 (horse).', ['大熊猫', '马']),
    wordStep('hsk3-zoo', 'zo-herd', 'Cow and sheep', 'Tap the pasture plinth for 牛 (cow, ox) and 羊 (sheep, goat).', ['牛', '羊']),
    wordStep('hsk3-zoo', 'zo-cute', 'Chicken and adorable', 'Hear 鸡 (chicken) and 可爱 (cute, adorable).', ['鸡', '可爱']),
    wordStep('hsk3-zoo', 'zo-park', 'Raise and public park', 'Hear 养 (to raise, keep) and tap the gazebo for 公园 (park).', ['养', '公园']),
    wordStep('hsk3-zoo', 'zo-garden', 'Flower garden and park suffix', 'Pair 花园 (flower garden) with 园 (garden, park).', ['花园', '园']),
    wordStep('hsk3-zoo', 'zo-env', 'Environment and city', 'Hear 环境 (environment) and 城市 (city).', ['环境', '城市']),
    wordStep('hsk3-zoo', 'zo-nation', 'Municipality and country', 'Pair 市 (city, market) with 国家 (country, nation).', ['市', '国家']),
    wordStep('hsk3-zoo', 'zo-world', 'World and place', 'Hear 世界 (world) and 地方 (place, area).', ['世界', '地方']),
    wordStep('hsk3-zoo', 'zo-fame', 'Everywhere and famous', 'Pair 到处 (everywhere) with 有名 (famous, well-known).', ['到处', '有名']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Introduce a famous city zoo and garden park', 'Describe famous cities and green parks, name the adorable giant panda and raised animals, and praise the environment before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is featured at the zoo?', 'park', { clip: '04' }),
    question('quiz-read', 'What is featured at the zoo?', 'herd', { board: '动物园　马牛羊\n城市　大熊猫\n有名　公园花园' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is marked famous?', 'panda', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is featured in the city note?', 'herd', { board: '动物园　公园花园\n城市　马牛羊\n有名　大熊猫' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is featured in the city note?', 'park', { clip: '06' }),
    question('review-read', 'What is marked famous?', 'panda', { board: '动物园　马牛羊\n城市　公园花园\n有名　大熊猫' }),
  ],
};
