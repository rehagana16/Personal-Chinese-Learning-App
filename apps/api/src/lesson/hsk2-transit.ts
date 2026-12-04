import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-transit-2-1';
const hear = 'objective:hsk2-transit:hear-transit-direction';
const read = 'objective:hsk2-transit:read-transit-board';
export const hsk2TransitReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听换乘与方向', label: 'Match a direction or destination cue to the right city transit mode by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读交通换乘牌', label: 'Find the transit mode paired with a direction or destination on a harbor board' },
] as const;

const modes = {
  subway: 'Subway (地铁)',
  bus: 'City bus (公交车)',
  taxi: 'Taxi (打车)',
} as const;
type TransitMode = keyof typeof modes;
const choices = Object.entries(modes).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, mode: TransitMode, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-transit-direction' : 'read-transit-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-transit:' + source.clip } : { notice: { heading: 'Harbor transit board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: mode,
  };
}

const lines = [
  { id: 'ask', text: '机场离车站远，往左边走！地铁近，公交车打车路上！', pinyin: 'Jīchǎng lí chēzhàn yuǎn, wǎng zuǒbian zǒu! Dìtiě jìn, gōngjiāochē dǎchē lùshang!', translation: 'The airport is far from the station; walk toward the left side! The subway is close, and the bus and taxi are on the road!', audioId: 'dialogue:hsk2-transit:01' },
  { id: 'reply', text: '往右边走路，车站机票、门票、三票！地铁远，打车近！', pinyin: 'Wǎng yòubian zǒulù, chēzhàn jīpiào, ménpiào, sān piào! Dìtiě yuǎn, dǎchē jìn!', translation: 'Walk toward the right side; the station has flight tickets, entrance tickets, three tickets! The subway is far, and taking a taxi is closer!', audioId: 'dialogue:hsk2-transit:02' },
];
const exchange = contextStep('ask-hsk2-transit', 'Navigate city transit and directions', 'Listen for 左边 (left side), 右边 (right side), and 机场 (airport) paired with 地铁 (subway), 公交车 (bus), and 打车 (taxi).', { lines });
const example = contextStep('transit-board-example', 'Read the harbor transit board', 'Tap the ivory harbor sign. Each row pairs a direction or hub (左边, 右边, 机场) with its transit option.', {
  notice: { heading: 'Harbor transit board', detail: '左边　地铁\n右边　公交车\n机场　打车' },
});
const listen = contextStep('listen', 'Hear which transit serves each side', 'Play the voice and select the transit mode paired with the cue asked for.', {
  practice: question('practice-hear', 'Which transit option is on the left side?', 'subway', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor transit board', 'Open the transit board and choose the mode paired with the cue asked for.', {
  practice: question('practice-read', 'Which transit option is on the right side?', 'bus', { board: '左边　地铁\n右边　公交车\n机场　打车' }),
});

export const hsk2Transit: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-transit', chapterTitle: 'Harbor Transit Hub', chapterNumber: 18,
  title: 'Ride metro, bus and follow directions', objective: 'Use HSK 2 city transit, tickets, distances (离, 远, 近), and left/right walking directions by ear and on a harbor board.',
  prerequisiteLessonIds: ['hsk1-mock-1-1'],
  resultText: 'You matched city transit options to directions and the airport by ear and on the harbor board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-transit', 'tr-station', 'Station and subway', 'Hear 车站 (station, stop) and tap the jade 地铁 (subway) arch.', ['车站', '地铁']),
    wordStep('hsk2-transit', 'tr-bus', 'City bus and take a taxi', 'Tap 公交车 (city bus) and 打车 (take a taxi) on the harbor deck.', ['公交车', '打车']),
    wordStep('hsk2-transit', 'tr-airport', 'Airport and flight ticket', 'Pair 机场 (airport) with 机票 (flight ticket).', ['机场', '机票']),
    wordStep('hsk2-transit', 'tr-tickets', 'Ticket and entrance ticket', 'Contrast general 票 (ticket) with 门票 (entrance ticket).', ['票', '门票']),
    wordStep('hsk2-transit', 'tr-walk', 'Walk and walk on foot', 'Hear 走 (to walk, go) and 走路 (to walk on foot).', ['走', '走路']),
    wordStep('hsk2-transit', 'tr-road', 'Road and on the way', 'Combine 路 (road, route) with 路上 (on the way, on the road).', ['路', '路上']),
    wordStep('hsk2-transit', 'tr-distance', 'Far and near', 'Contrast 远 (far) with 近 (near, close).', ['远', '近']),
    wordStep('hsk2-transit', 'tr-preps', 'Distance from and toward', 'Use 离 (distance from, as in 机场离车站远) and 往 (toward).', ['离', '往']),
    wordStep('hsk2-transit', 'tr-left', 'Left and left side', 'Pair 左 (left) with 左边 (left side).', ['左', '左边']),
    wordStep('hsk2-transit', 'tr-right', 'Right and right side', 'Pair 右 (right) with 右边 (right side).', ['右', '右边']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Give harbor transit directions aloud', 'Tell a traveler how far the airport is from the station and direct them left or right to the subway, bus, or taxi before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which transit option goes to the airport?', 'bus', { clip: '04' }),
    question('quiz-read', 'Which transit option is on the left side?', 'taxi', { board: '左边　打车\n右边　地铁\n机场　公交车' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which transit option is on the right side?', 'taxi', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which transit option goes to the airport?', 'subway', { board: '左边　公交车\n右边　打车\n机场　地铁' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which transit option is on the left side?', 'bus', { clip: '06' }),
    question('review-read', 'Which transit option is on the right side?', 'taxi', { board: '左边　地铁\n右边　打车\n机场　公交车' }),
  ],
};
