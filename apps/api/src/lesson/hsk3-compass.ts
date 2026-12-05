import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-rail-3-2';
const hear = 'objective:hsk3-compass:hear-compass-guide';
const read = 'objective:hsk3-compass:read-compass-board';
export const hsk3CompassReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听方向地图宾馆', label: 'Match east, west, or north cues to hotel, nearby street, or city map by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读方向地图牌', label: 'Find the destination paired with a compass direction on a citadel guide board' },
] as const;

const stops = {
  hotel: 'Guest hotel (宾馆)',
  street: 'Nearby street (附近街)',
  map: 'City map (地图)',
} as const;
type CompassStop = keyof typeof stops;
const choices = Object.entries(stops).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, stop: CompassStop, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-compass-guide' : 'read-compass-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-compass:' + source.clip } : { notice: { heading: 'Citadel compass board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: stop,
  };
}

const lines = [
  { id: 'ask', text: '外地游客地图！东、西、南、北，东北、东南、西北、西南，东方、西方、南方、北方！', pinyin: 'Wàidì yóukè dìtú! Dōng, xī, nán, běi, dōngběi, dōngnán, xīběi, xīnán, dōngfāng, xīfāng, nánfāng, běifāng!', translation: 'A map for out-of-town tourists! East, west, south, north, northeast, southeast, northwest, southwest, and the eastern, western, southern, and northern regions!', audioId: 'dialogue:hsk3-compass:01' },
  { id: 'reply', text: '附近街、路边一、二、三米宾馆！', pinyin: 'Fùjìn jiē, lùbiān yī, èr, sān mǐ bīnguǎn!', translation: 'A hotel just one, two, or three meters along the nearby roadside street!', audioId: 'dialogue:hsk3-compass:02' },
];
const exchange = contextStep('ask-hsk3-compass', 'Navigate compass directions, maps and stays', 'Listen for 东方 (east), 西方 (west), and 北方 (north) paired with 宾馆 (hotel), 附近街 (nearby street), and 地图 (map).', { lines });
const example = contextStep('compass-board-example', 'Read the citadel compass board', 'Tap the ivory guide board. Each row pairs a direction (东方, 西方, 北方) with its stop.', {
  notice: { heading: 'Citadel compass board', detail: '东方　宾馆\n西方　附近街\n北方　地图' },
});
const listen = contextStep('listen', 'Hear what lies in each direction', 'Play the voice and select the stop paired with the direction asked for.', {
  practice: question('practice-hear', 'What is marked west?', 'street', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel compass board', 'Open the compass board and choose the stop listed for the direction asked for.', {
  practice: question('practice-read', 'What is marked north?', 'map', { board: '东方　宾馆\n西方　附近街\n北方　地图' }),
});

export const hsk3Compass: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-compass', chapterTitle: 'Citadel High-Speed Rail Station', chapterNumber: 27,
  title: 'Navigate compass directions, maps and stays', objective: 'Read compass points, regions, maps, and roadside stays using 东, 西, 南, 北, 东北, 东南, 西北, 西南, 东方, 西方, 南方, 北方, 地图, 宾馆, 游客, 外地, 附近, 街, 路边, and 米.',
  prerequisiteLessonIds: ['hsk3-rail-3-1'],
  resultText: 'You matched Citadel compass directions to guest hotels, nearby streets, and city maps by ear and on the guide board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-compass', 'cp-ew', 'East and west', 'Contrast 东 (east) with 西 (west).', ['东', '西']),
    wordStep('hsk3-compass', 'cp-sn', 'South and north', 'Contrast 南 (south) with 北 (north).', ['南', '北']),
    wordStep('hsk3-compass', 'cp-ne', 'Northeast and southeast', 'Pair 东北 (northeast) with 东南 (southeast).', ['东北', '东南']),
    wordStep('hsk3-compass', 'cp-nw', 'Northwest and southwest', 'Pair 西北 (northwest) with 西南 (southwest).', ['西北', '西南']),
    wordStep('hsk3-compass', 'cp-ewf', 'Eastern and western regions', 'Hear 东方 (east, the East) and 西方 (west, the West).', ['东方', '西方']),
    wordStep('hsk3-compass', 'cp-snf', 'Southern and northern regions', 'Hear 南方 (south, southern) and 北方 (north, northern).', ['南方', '北方']),
    wordStep('hsk3-compass', 'cp-map', 'City map and guest hotel', 'Tap the unfolded 地图 (map) and 宾馆 (guest hotel).', ['地图', '宾馆']),
    wordStep('hsk3-compass', 'cp-guest', 'Tourist and out-of-town', 'Pair 游客 (tourist, visitor) with 外地 (out of town, other regions).', ['游客', '外地']),
    wordStep('hsk3-compass', 'cp-street', 'Nearby and street', 'Tap the signpost for 附近 (nearby) and 街 (street).', ['附近', '街']),
    wordStep('hsk3-compass', 'cp-road', 'Roadside and meter', 'Hear 路边 (roadside) and 米 (meter).', ['路边', '米']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Guide an out-of-town tourist to the hotel', 'Point out all compass directions on the map and direct the tourist a few meters along the nearby roadside street to the hotel before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is marked east?', 'map', { clip: '04' }),
    question('quiz-read', 'What is marked east?', 'street', { board: '东方　附近街\n西方　宾馆\n北方　地图' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is marked north?', 'hotel', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is marked west?', 'street', { board: '东方　地图\n西方　附近街\n北方　宾馆' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is marked west?', 'map', { clip: '06' }),
    question('review-read', 'What is marked north?', 'hotel', { board: '东方　附近街\n西方　地图\n北方　宾馆' }),
  ],
};
