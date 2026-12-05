import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-clinic-3-2';
const hear = 'objective:hsk3-home:hear-home-appliance';
const read = 'objective:hsk3-home:read-home-board';
export const hsk3HomeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听家居家电安排', label: 'Match room, bathroom, or weekend cues to air conditioner, fridge, or washer by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读家居家电牌', label: 'Find the appliance paired with a home cue on a citadel residence board' },
] as const;

const appliances = {
  ac: 'Air conditioner (空调)',
  fridge: 'Refrigerator (冰箱)',
  washer: 'Washing machine (洗衣机)',
} as const;
type HomeAppliance = keyof typeof appliances;
const choices = Object.entries(appliances).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, appliance: HomeAppliance, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-home-appliance' : 'read-home-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-home:' + source.clip } : { notice: { heading: 'Citadel home board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: appliance,
  };
}

const lines = [
  { id: 'ask', text: '小区房子、楼梯、屋子、卫生间！放沙发、空调、冰箱、洗衣机，关电、灯！', pinyin: 'Xiǎoqū fángzi, lóutī, wūzi, wèishēngjiān! Fàng shāfā, kōngtiáo, bīngxiāng, xǐyījī, guān diàn, dēng!', translation: 'The neighborhood house, stairs, room, and bathroom! Place the sofa, air conditioner, fridge, and washing machine, and switch off power and lights!', audioId: 'dialogue:hsk3-home:01' },
  { id: 'reply', text: '平时生活习惯小心，周末扫脏屋子！', pinyin: 'Píngshí shēnghuó xíguàn xiǎoxīn, zhōumò sǎo zāng wūzi!', translation: 'Keep careful daily living habits on weekdays, and sweep dirty rooms on weekends!', audioId: 'dialogue:hsk3-home:02' },
];
const exchange = contextStep('ask-hsk3-home', 'Keep a cozy home, appliances and daily chores', 'Listen for 屋子 (room), 卫生间 (bathroom), and 周末 (weekend) paired with 空调 (air conditioner), 冰箱 (refrigerator), and 洗衣机 (washing machine).', { lines });
const example = contextStep('home-board-example', 'Read the citadel home board', 'Tap the ivory residence board. Each row pairs a home cue (屋子, 卫生间, 周末) with its appliance.', {
  notice: { heading: 'Citadel home board', detail: '屋子　空调\n卫生间　洗衣机\n周末　冰箱' },
});
const listen = contextStep('listen', 'Hear which appliance matches each home cue', 'Play the voice and select the appliance paired with the cue asked for.', {
  practice: question('practice-hear', 'What is in the bathroom?', 'washer', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel home board', 'Open the home board and choose the appliance listed for the cue asked for.', {
  practice: question('practice-read', 'What is checked on the weekend?', 'fridge', { board: '屋子　空调\n卫生间　洗衣机\n周末　冰箱' }),
});

export const hsk3Home: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-home', chapterTitle: 'Citadel Wellness & Home Clinic', chapterNumber: 28,
  title: 'Keep a cozy home, appliances and daily chores', objective: 'Describe rooms, appliances, power, and weekend chores using 房子, 屋子, 卫生间, 小区, 楼梯, 灯, 电, 空调, 冰箱, 洗衣机, 沙发, 扫, 脏, 关, 放, 小心, 生活, 习惯, 平时, and 周末.',
  prerequisiteLessonIds: ['hsk3-clinic-3-1'],
  resultText: 'You matched Citadel Home cues to air conditioners, refrigerators, and washing machines by ear and on the home board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-home', 'hm-house', 'House and room', 'Hear 房子 (house, apartment) and 屋子 (room).', ['房子', '屋子']),
    wordStep('hsk3-home', 'hm-bath', 'Bathroom and residential complex', 'Pair 卫生间 (bathroom) with 小区 (residential complex).', ['卫生间', '小区']),
    wordStep('hsk3-home', 'hm-light', 'Stairs and lamp', 'Hear 楼梯 (stairs, staircase) and 灯 (lamp, light).', ['楼梯', '灯']),
    wordStep('hsk3-home', 'hm-ac', 'Electricity and air conditioner', 'Hear 电 (electricity) and tap the sleek 空调 (air conditioner).', ['电', '空调']),
    wordStep('hsk3-home', 'hm-fridge', 'Refrigerator and washing machine', 'Tap the tall 冰箱 (refrigerator) and front-load 洗衣机 (washing machine).', ['冰箱', '洗衣机']),
    wordStep('hsk3-home', 'hm-sofa', 'Sofa and sweep', 'Hear 沙发 (sofa, couch) and 扫 (to sweep).', ['沙发', '扫']),
    wordStep('hsk3-home', 'hm-close', 'Dirty and turn off', 'Pair 脏 (dirty) with 关 (to close, switch off).', ['脏', '关']),
    wordStep('hsk3-home', 'hm-place', 'Place and be careful', 'Hear 放 (to put, place) and 小心 (be careful).', ['放', '小心']),
    wordStep('hsk3-home', 'hm-life', 'Life and habit', 'Pair 生活 (life, daily living) with 习惯 (habit, accustomed to).', ['生活', '习惯']),
    wordStep('hsk3-home', 'hm-week', 'Usually and weekend', 'Contrast 平时 (ordinarily, weekdays) with 周末 (weekend).', ['平时', '周末']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Walk through your home appliances and weekend routine', 'Tour the neighborhood home, name the sofa, AC, fridge, and washer, switch off lights, and describe careful weekday habits and weekend sweeping before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is in the room?', 'fridge', { clip: '04' }),
    question('quiz-read', 'What is in the room?', 'washer', { board: '屋子　洗衣机\n卫生间　空调\n周末　冰箱' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is checked on the weekend?', 'ac', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is in the bathroom?', 'washer', { board: '屋子　冰箱\n卫生间　洗衣机\n周末　空调' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is in the bathroom?', 'fridge', { clip: '06' }),
    question('review-read', 'What is checked on the weekend?', 'ac', { board: '屋子　洗衣机\n卫生间　冰箱\n周末　空调' }),
  ],
};
