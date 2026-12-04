import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-transit-2-2';
const hear = 'objective:hsk2-travel:hear-travel-plan';
const read = 'objective:hsk2-travel:read-travel-board';
export const hsk2TravelReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听旅行与方位', label: 'Match an indoor/outdoor spatial cue to the right travel plan by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读酒店旅行牌', label: 'Find the travel plan paired with a spatial cue on a harbor board' },
] as const;

const plans = {
  flight: 'Flight abroad (出国飞外国)',
  hotel: 'Hotel tower (酒店楼)',
  tour: 'Sightseeing tour (旅游)',
} as const;
type TravelPlan = keyof typeof plans;
const choices = Object.entries(plans).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, plan: TravelPlan, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-travel-plan' : 'read-travel-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-travel:' + source.clip } : { notice: { heading: 'Harbor travel board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: plan,
  };
}

const lines = [
  { id: 'ask', text: '准备出国旅游，飞外国！酒店楼门口前面、后面等？', pinyin: 'Zhǔnbèi chūguó lǚyóu, fēi wàiguó! Jiǔdiàn lóu ménkǒu qiánmiàn, hòumiàn děng?', translation: 'Preparing to travel abroad and fly to a foreign country! Wait in front of or behind the hotel entrance?', audioId: 'dialogue:hsk2-travel:01' },
  { id: 'reply', text: '门口旁边等！里面快，外面慢，楼上面、下面准备！', pinyin: 'Ménkǒu pángbiān děng! Lǐmiàn kuài, wàimiàn màn, lóu shàngmiàn, xiàmiàn zhǔnbèi!', translation: 'Wait beside the doorway! Inside is fast, outside is slow; upstairs and downstairs are ready!', audioId: 'dialogue:hsk2-travel:02' },
];
const exchange = contextStep('ask-hsk2-travel', 'Plan trips abroad and hotel meetups', 'Listen for 里面 (inside), 外面 (outside), and 旁边 (beside) paired with 酒店楼, 出国飞外国, and 旅游.', { lines });
const example = contextStep('travel-board-example', 'Read the harbor travel board', 'Tap the ivory travel plaque. Each row pairs a location (里面, 外面, 旁边) with its travel desk.', {
  notice: { heading: 'Harbor travel board', detail: '里面　酒店楼\n外面　出国飞外国\n旁边　旅游' },
});
const listen = contextStep('listen', 'Hear where each travel desk is ready', 'Play the voice and select the travel plan paired with the position asked for.', {
  practice: question('practice-hear', 'What is prepared inside?', 'hotel', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor travel board', 'Open the travel board and choose the plan paired with the position asked for.', {
  practice: question('practice-read', 'What is prepared outside?', 'flight', { board: '里面　酒店楼\n外面　出国飞外国\n旁边　旅游' }),
});

export const hsk2Travel: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-transit', chapterTitle: 'Harbor Transit Hub', chapterNumber: 18,
  title: 'Plan flights, hotels and meeting spots', objective: 'Talk about traveling abroad, hotels, doorways, full spatial nouns (前面, 后面, 里面, 外面, 上面, 下面, 旁边), speed, and waiting.',
  prerequisiteLessonIds: ['hsk2-transit-2-1'],
  resultText: 'You matched travel plans to indoor, outdoor, and doorway positions by ear and on the travel board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-travel', 'tv-abroad', 'Go abroad and travel', 'Hear 出国 (to go abroad) and 旅游 (to travel, tour).', ['出国', '旅游']),
    wordStep('hsk2-travel', 'tv-fly', 'Foreign country and fly', 'Pair 外国 (foreign country) with 飞 (to fly).', ['外国', '飞']),
    wordStep('hsk2-travel', 'tv-hotel', 'Hotel and building', 'Tap the jade 酒店 (hotel) and hear 楼 (building, floor).', ['酒店', '楼']),
    wordStep('hsk2-travel', 'tv-door', 'Door and entrance', 'Combine 门 (door) with 门口 (doorway, entrance).', ['门', '门口']),
    wordStep('hsk2-travel', 'tv-frontback', 'In front and behind', 'Contrast 前面 (in front) with 后面 (behind).', ['前面', '后面']),
    wordStep('hsk2-travel', 'tv-inout', 'Inside and outside', 'Contrast 里面 (inside) with 外面 (outside).', ['里面', '外面']),
    wordStep('hsk2-travel', 'tv-updown', 'Above and below', 'Contrast 上面 (above, on top) with 下面 (below, underneath).', ['上面', '下面']),
    wordStep('hsk2-travel', 'tv-side', 'Beside and surface', 'Hear 旁边 (beside, next to) and 面 (side, surface).', ['旁边', '面']),
    wordStep('hsk2-travel', 'tv-speed', 'Wait and fast', 'Hear 等 (to wait) and 快 (fast, soon).', ['等', '快']),
    wordStep('hsk2-travel', 'tv-ready', 'Slow and prepare', 'Contrast 慢 (slow) with 快, and hear 准备 (to prepare, plan).', ['慢', '准备']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Arrange a hotel departure aloud', 'Say you are preparing to travel abroad and tell a companion where to wait around the hotel entrance before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is prepared beside the doorway?', 'flight', { clip: '04' }),
    question('quiz-read', 'What is prepared inside?', 'flight', { board: '里面　出国飞外国\n外面　旅游\n旁边　酒店楼' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is prepared outside?', 'tour', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is prepared beside the doorway?', 'tour', { board: '里面　出国飞外国\n外面　酒店楼\n旁边　旅游' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is prepared inside?', 'tour', { clip: '06' }),
    question('review-read', 'What is prepared outside?', 'hotel', { board: '里面　旅游\n外面　酒店楼\n旁边　出国飞外国' }),
  ],
};
