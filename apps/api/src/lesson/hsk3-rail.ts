import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-rail-3-1';
const hear = 'objective:hsk3-rail:hear-rail-mode';
const read = 'objective:hsk3-rail:read-rail-board';
export const hsk3RailReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听高铁检票出行', label: 'Match ticket check, luggage, or intersection cues to rail, car, or bike-and-boat by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读高铁检票牌', label: 'Find the transport mode paired with a station cue on a citadel rail board' },
] as const;

const modes = {
  rail: 'High-speed rail (高铁)',
  car: 'Car & driver (汽车司机)',
  bike: 'Bicycle & boat (自行车船)',
} as const;
type RailMode = keyof typeof modes;
const choices = Object.entries(modes).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, mode: RailMode, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-rail-mode' : 'read-rail-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-rail:' + source.clip } : { notice: { heading: 'Citadel rail board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: mode,
  };
}

const lines = [
  { id: 'ask', text: '高铁检票出发！起飞晚点？离开行李、箱子，一辆汽车司机接，经过马路、路口、红绿灯方向！', pinyin: 'Gāotiě jiǎnpiào chūfā! Qǐfēi wǎndiǎn? Líkāi xíngli, xiāngzi, yí liàng qìchē sījī jiē, jīngguò mǎlù, lùkǒu, hóng-lǜdēng fāngxiàng!', translation: 'High-speed rail ticket check and departure! Flight delayed? Take your luggage and suitcase as a car driver picks you up past the road, intersection, and traffic light!', audioId: 'dialogue:hsk3-rail:01' },
  { id: 'reply', text: '二船、三骑自行车！方向路口红绿灯，高铁出发！', pinyin: 'Èr chuán, sān qí zìxíngchē! Fāngxiàng lùkǒu hóng-lǜdēng, gāotiě chūfā!', translation: 'Two boats and three riding bicycles! Follow the direction at the traffic light intersection as the high-speed rail departs!', audioId: 'dialogue:hsk3-rail:02' },
];
const exchange = contextStep('ask-hsk3-rail', 'Board high-speed rail, check tickets and luggage', 'Listen for 检票 (ticket check), 行李箱子 (luggage), and 路口 (intersection) paired with 高铁 (high-speed rail), 汽车司机 (car and driver), and 自行车船 (bicycle and boat).', { lines });
const example = contextStep('rail-board-example', 'Read the citadel rail board', 'Tap the ivory departures board. Each row pairs a station cue (检票, 行李箱子, 路口) with its transport mode.', {
  notice: { heading: 'Citadel rail board', detail: '检票　高铁\n行李箱子　汽车司机\n路口　自行车船' },
});
const listen = contextStep('listen', 'Hear which transport matches each station cue', 'Play the voice and select the transport paired with the cue asked for.', {
  practice: question('practice-hear', 'What handles luggage?', 'car', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel rail board', 'Open the departures board and choose the transport listed for the cue asked for.', {
  practice: question('practice-read', 'What is waiting at the intersection?', 'bike', { board: '检票　高铁\n行李箱子　汽车司机\n路口　自行车船' }),
});

export const hsk3Rail: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-rail', chapterTitle: 'Citadel High-Speed Rail Station', chapterNumber: 27,
  title: 'Board high-speed rail, check tickets and luggage', objective: 'Navigate trains, pickups, and road signals using 高铁, 检票, 出发, 起飞, 晚点, 离开, 经过, 接, 行李, 箱子, 汽车, 辆, 司机, 船, 自行车, 骑, 马路, 路口, 红绿灯, and 方向.',
  prerequisiteLessonIds: ['hsk3-market-3-1'],
  resultText: 'You matched Citadel Rail Station cues to high-speed trains, pickup cars, and bicycles or boats by ear and on the departures board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-rail', 'rl-train', 'High-speed rail and ticket check', 'Tap the streamlined 高铁 (high-speed rail) and hear 检票 (check tickets).', ['高铁', '检票']),
    wordStep('hsk3-rail', 'rl-depart', 'Depart and take off', 'Pair 出发 (set off, depart) with 起飞 (take off by plane).', ['出发', '起飞']),
    wordStep('hsk3-rail', 'rl-delay', 'Delayed and leave', 'Hear 晚点 (delayed, behind schedule) and 离开 (to leave).', ['晚点', '离开']),
    wordStep('hsk3-rail', 'rl-pickup', 'Pass through and pick up', 'Pair 经过 (pass through) with 接 (pick up, meet).', ['经过', '接']),
    wordStep('hsk3-rail', 'rl-bags', 'Luggage and suitcase', 'Hear 行李 (luggage) and 箱子 (suitcase, trunk).', ['行李', '箱子']),
    wordStep('hsk3-rail', 'rl-car', 'Car and vehicle counter', 'Tap the jade 汽车 (car) and hear 辆 (measure word for vehicles).', ['汽车', '辆']),
    wordStep('hsk3-rail', 'rl-driver', 'Driver and boat', 'Hear 司机 (driver) and 船 (boat, ship).', ['司机', '船']),
    wordStep('hsk3-rail', 'rl-bike', 'Bicycle and ride', 'Tap the brass 自行车 (bicycle) and hear 骑 (to ride).', ['自行车', '骑']),
    wordStep('hsk3-rail', 'rl-road', 'Road and intersection', 'Pair 马路 (paved road) with 路口 (intersection, crossing).', ['马路', '路口']),
    wordStep('hsk3-rail', 'rl-signal', 'Traffic light and direction', 'Hear 红绿灯 (traffic light) and 方向 (direction).', ['红绿灯', '方向']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Coordinate a high-speed rail arrival and pickup', 'Check tickets for the high-speed train, check for delays, grab luggage, and guide the driver past the traffic light intersection before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is at ticket check?', 'bike', { clip: '04' }),
    question('quiz-read', 'What is at ticket check?', 'car', { board: '检票　汽车司机\n行李箱子　高铁\n路口　自行车船' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is waiting at the intersection?', 'rail', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What handles luggage?', 'car', { board: '检票　自行车船\n行李箱子　汽车司机\n路口　高铁' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What handles luggage?', 'bike', { clip: '06' }),
    question('review-read', 'What is waiting at the intersection?', 'rail', { board: '检票　汽车司机\n行李箱子　自行车船\n路口　高铁' }),
  ],
};
