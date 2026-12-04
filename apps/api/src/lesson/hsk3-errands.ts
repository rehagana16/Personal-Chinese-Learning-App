import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-errands-3-1';
const hear = 'objective:hsk3-errands:hear-floor-service';
const read = 'objective:hsk3-errands:read-errands-board';
export const hsk3ErrandsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听事务楼层安排', label: 'Match a citadel building floor to its office service by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读事务楼层牌', label: 'Find the office service listed for a floor on a citadel service board' },
] as const;

const services = {
  move: 'Move house (搬家)',
  clean: 'Clean office (打扫)',
  check: 'Check lost item (查丢)',
} as const;
type CitadelService = keyof typeof services;
const choices = Object.entries(services).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, service: CitadelService, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-floor-service' : 'read-errands-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-errands:' + source.clip } : { notice: { heading: 'Citadel service board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: service,
  };
}

const lines = [
  { id: 'ask', text: '一、二、三层办公室电梯方便！把搬家搬安全，被查丢必须办、办法帮助！', pinyin: 'Yī, èr, sān céng bàngōngshì diàntī fāngbiàn! Bǎ bānjiā bān ānquán, bèi chá diū bìxū bàn, bànfǎ bāngzhù!', translation: 'The elevator to the first, second, and third floor offices is convenient! Move everything safely, and any lost item must be checked and handled with a helpful method!', audioId: 'dialogue:hsk3-errands:01' },
  { id: 'reply', text: '放心！服务把办公室打扫干净、安静！', pinyin: 'Fàngxīn! Fúwù bǎ bàngōngshì dǎsǎo gānjìng, ānjìng!', translation: 'Rest assured! The service cleans the office so it is tidy and quiet!', audioId: 'dialogue:hsk3-errands:02' },
];
const exchange = contextStep('ask-hsk3-errands', 'Handle office errands, moving and lost items', 'Listen for 一层 (1st floor), 二层 (2nd floor), and 三层 (3rd floor) paired with 搬家 (moving), 打扫 (cleaning), and 查丢 (lost-item check).', { lines });
const example = contextStep('errands-board-example', 'Read the citadel service board', 'Tap the ivory service board. Each row pairs a floor (一层, 二层, 三层) with its office service.', {
  notice: { heading: 'Citadel service board', detail: '一层　搬家\n二层　打扫\n三层　查丢' },
});
const listen = contextStep('listen', 'Hear which service is on each floor', 'Play the voice and select the service located on the floor asked for.', {
  practice: question('practice-hear', 'What service is on the second floor?', 'clean', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel service board', 'Open the service board and choose the service listed for the floor asked for.', {
  practice: question('practice-read', 'What service is on the third floor?', 'check', { board: '一层　搬家\n二层　打扫\n三层　查丢' }),
});

export const hsk3Errands: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-errands', chapterTitle: 'Citadel Errands Office', chapterNumber: 24,
  title: 'Handle office errands, moving and lost items', objective: 'Handle office services, moving, cleaning, and lost items using core HSK 3 structures 把, 被, and 必须 alongside building floors and reassurance.',
  prerequisiteLessonIds: ['hsk2-mock-2-1'],
  resultText: 'You matched Jade Citadel building floors to moving, cleaning, and lost-item services by ear and on the service board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-errands', 'er-office', 'Office and handle', 'Hear 办公室 (office) and 办 (to handle, process).', ['办公室', '办']),
    wordStep('hsk3-errands', 'er-method', 'Method and help', 'Pair 办法 (method, way) with 帮助 (to help, assistance).', ['办法', '帮助']),
    wordStep('hsk3-errands', 'er-move', 'Move and move house', 'Tap the cedar moving crates for 搬 (to move) and 搬家 (to move house).', ['搬', '搬家']),
    wordStep('hsk3-errands', 'er-clean', 'Clean and tidy', 'Tap the broom and pail for 打扫 (to clean, sweep) and 干净 (clean, tidy).', ['打扫', '干净']),
    wordStep('hsk3-errands', 'er-quiet', 'Quiet and safe', 'Compare 安静 (quiet, peaceful) with 安全 (safe, safety).', ['安静', '安全']),
    wordStep('hsk3-errands', 'er-lift', 'Elevator and floor', 'Hear 电梯 (elevator) and 层 (floor, story).', ['电梯', '层']),
    wordStep('hsk3-errands', 'er-lost', 'Lose and check', 'Tap the service ledger for 丢 (to lose) and 查 (to check, look up).', ['丢', '查']),
    wordStep('hsk3-errands', 'er-service', 'Service and convenient', 'Hear 服务 (service) and 方便 (convenient).', ['服务', '方便']),
    wordStep('hsk3-errands', 'er-must', 'Rest assured and must', 'Hear 放心 (rest assured) and 必须 (must, have to).', ['放心', '必须']),
    wordStep('hsk3-errands', 'er-babei', 'Disposal 把 and passive 被', 'Compare 把 (disposal marker before object) with 被 (passive marker).', ['把', '被']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Coordinate a citadel office errand', 'Explain how the elevator helps move items safely, check a lost item with 必须, and reassure a colleague using 把 and 放心 before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What service is on the first floor?', 'check', { clip: '04' }),
    question('quiz-read', 'What service is on the first floor?', 'clean', { board: '一层　打扫\n二层　搬家\n三层　查丢' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What service is on the third floor?', 'move', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What service is on the second floor?', 'clean', { board: '一层　查丢\n二层　打扫\n三层　搬家' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What service is on the second floor?', 'check', { clip: '06' }),
    question('review-read', 'What service is on the third floor?', 'move', { board: '一层　打扫\n二层　查丢\n三层　搬家' }),
  ],
};
