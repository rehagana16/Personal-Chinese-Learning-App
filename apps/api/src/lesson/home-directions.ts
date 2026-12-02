import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'village-gate-1-3';
const hear = 'objective:home-directions:hear-location-item';
const read = 'objective:home-directions:read-errand-board';
export const homeDirectionsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听方位与物品', label: 'Match a spatial cue to the right item by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读方位物品牌', label: 'Find the item at a requested position on a location board' },
] as const;

const items = {
  car: 'Car (车)',
  computer: 'Computer (电脑)',
  tv: 'Television (电视)',
} as const;
type Item = keyof typeof items;
const choices = Object.entries(items).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, item: Item, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-location-item' : 'read-errand-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:home-directions:' + source.clip } : { notice: { heading: 'Location & item board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: item,
  };
}

const lines = [
  { id: 'ask', text: '车到外边！电脑在这边，电视在那边？', pinyin: 'Chē dào wàibian! Diànnǎo zài zhèbiān, diànshì zài nàbiān?', translation: 'The car arrived outside! Is the computer over here and the television over there?', audioId: 'dialogue:home-directions:01' },
  { id: 'reply', text: '车在前边，后边见，来这儿给电脑，去那儿开电视！', pinyin: 'Chē zài qiánbian, hòubian jiàn, lái zhèr gěi diànnǎo, qù nàr kāi diànshì!', translation: 'The car is in front, see you out back; come here to hand over the computer and go there to turn on the television!', audioId: 'dialogue:home-directions:02' },
];
const exchange = contextStep('ask-home-directions', 'Locate vehicles and home devices', 'Listen for 外边 (outside), 这边 (over here), and 那边 (over there) paired with 车, 电脑, and 电视.', { lines });
const example = contextStep('home-board-example', 'Read the location and item board', 'Tap the ivory board. Each row pairs a direction (外边, 这边, 那边) with its item.', {
  notice: { heading: 'Location & item board', detail: '外边　车\n这边　电脑\n那边　电视' },
});
const listen = contextStep('listen', 'Hear where each item is', 'Play the voice and select the item at the side asked for.', {
  practice: question('practice-hear', 'What is over here?', 'computer', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the location and item board', 'Open the board and choose the item at the side asked for.', {
  practice: question('practice-read', 'What is over there?', 'tv', { board: '外边　车\n这边　电脑\n那边　电视' }),
});

export const homeDirections: LessonDefinition = {
  id, version: 1, chapterId: 'village-gate', chapterTitle: 'Village Gate', chapterNumber: 5,
  title: 'Locate devices and give directions', objective: 'Describe sides, front/back/outside positions, arriving, opening, finding, giving, and vehicles or electronics by ear and on a board.',
  prerequisiteLessonIds: ['village-gate-1-2'],
  resultText: 'You located cars, computers, and televisions by spatial cue in speech and on the board. Both skills will return in review.',
  learningSteps: [
    wordStep('home-directions', 'dir-sides', 'Side and this side', 'Hear 边 (side) and 这边 (over here, this side).', ['边', '这边']),
    wordStep('home-directions', 'dir-far', 'That side and here', 'Pair 那边 (over there, that side) with 这儿 (here).', ['那边', '这儿']),
    wordStep('home-directions', 'dir-out', 'There and outside', 'Hear 那儿 (there) and 外 (outside).', ['那儿', '外']),
    wordStep('home-directions', 'dir-front', 'Outside and front', 'Combine 外边 (outside) with 前 (front, ahead).', ['外边', '前']),
    wordStep('home-directions', 'dir-car', 'Back and vehicle', 'Hear 后 (back, behind) and tap the miniature 车 (car, vehicle).', ['后', '车']),
    wordStep('home-directions', 'dir-arrive', 'Arrive and open or drive', 'Pair 到 (to arrive) with 开 (to open, turn on, drive).', ['到', '开']),
    wordStep('home-directions', 'dir-errand', 'Look for and give', 'Hear 找 (to look for) and 给 (to give, for).', ['找', '给']),
    wordStep('home-directions', 'dir-tech', 'Computer and television', 'Tap 电脑 (computer) and 电视 (television) on the errand stand.', ['电脑', '电视']),
    wordStep('home-directions', 'dir-meet', 'Meet and at', 'Hear 见 (to see, meet) and review 在 (at, in).', ['见', '在']),
    wordStep('home-directions', 'dir-move', 'Come and go', 'Review 来 (to come) and 去 (to go) with 这儿 and 那儿.', ['来', '去']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Give directions around home and gate', 'Say where the car arrived and direct a friend here or there to hand over the computer and turn on the television before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is outside?', 'tv', { clip: '04' }),
    question('quiz-read', 'What is outside?', 'computer', { board: '外边　电脑\n这边　电视\n那边　车' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is over there?', 'car', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is over here?', 'car', { board: '外边　电视\n这边　车\n那边　电脑' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is over here?', 'tv', { clip: '06' }),
    question('review-read', 'What is over there?', 'computer', { board: '外边　车\n这边　电视\n那边　电脑' }),
  ],
};
