import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-school-2-2';
const hear = 'objective:hsk2-online:hear-study-move';
const read = 'objective:hsk2-online:read-online-board';
export const hsk2OnlineReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听网上学习安排', label: 'Match an up-or-down movement cue to the right study task by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读网上学习牌', label: 'Find the study task paired with an up-or-down cue on a lounge board' },
] as const;

const tasks = {
  online: 'Go online (上网)',
  remember: 'Remember (记得)',
  reason: 'Cause & contrast (因为所以)',
} as const;
type OnlineTask = keyof typeof tasks;
const choices = Object.entries(tasks).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, task: OnlineTask, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-study-move' : 'read-online-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-online:' + source.clip } : { notice: { heading: 'Harbor lounge board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: task,
  };
}

const lines = [
  { id: 'ask', text: '为什么上网？因为网上事情记得、忘，所以就上来、上去！', pinyin: 'Wèi shénme shàngwǎng? Yīnwèi wǎngshang shìqing jìde, wàng, suǒyǐ jiù shànglái, shàngqù!', translation: 'Why go online? Because we remember or forget things online, so we come up and go up right away!', audioId: 'dialogue:hsk2-online:01' },
  { id: 'reply', text: '虽然但是，但记得地、记得得，事情下来、下去就上网！', pinyin: 'Suīrán dànshì, dàn jìde de, jìde de, shìqing xiàlái, xiàqù jiù shàngwǎng!', translation: 'Although and however, remember structural particles 地 and 得, and once matters come down or go down we go online right away!', audioId: 'dialogue:hsk2-online:02' },
];
const exchange = contextStep('ask-hsk2-online', 'Explain reasons, contrasts and online study', 'Listen for 上来 (coming up), 下来 (coming down), and 下去 (going down) paired with 上网 (go online), 记得 (remember), and 因为所以 (cause and contrast).', { lines });
const example = contextStep('online-board-example', 'Read the harbor study lounge board', 'Tap the ivory lounge board. Each row pairs a direction (上来, 下来, 下去) with its study task.', {
  notice: { heading: 'Harbor lounge board', detail: '上来　上网\n下来　记得\n下去　因为所以' },
});
const listen = contextStep('listen', 'Hear which study task fits each direction', 'Play the voice and select the task paired with the direction asked for.', {
  practice: question('practice-hear', 'What goes with coming down?', 'remember', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor study lounge board', 'Open the lounge board and choose the task paired with the direction asked for.', {
  practice: question('practice-read', 'What goes with going down?', 'reason', { board: '上来　上网\n下来　记得\n下去　因为所以' }),
});

export const hsk2Online: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-online', chapterTitle: 'Harbor High School & Hall', chapterNumber: 22,
  title: 'Explain reasons, contrasts and online study', objective: 'Connect ideas with reasons and contrasts (为什么, 因为, 所以, 虽然, 但, 但是, 就), particles (地, 得), online tasks (上网, 网上, 事情, 记得, 忘), and vertical complements (上来, 上去, 下来, 下去).',
  prerequisiteLessonIds: ['hsk2-school-2-1'],
  resultText: 'You matched harbor lounge directions to online study, memory notes, and cause-contrast frames by ear and on the board, completing all 200 HSK 2 vocabulary entries.',
  learningSteps: [
    wordStep('hsk2-online', 'ol-web', 'Go online and on the web', 'Tap the study laptop for 上网 (to go online) and hear 网上 (online).', ['上网', '网上']),
    wordStep('hsk2-online', 'ol-memo', 'Matter and remember', 'Hear 事情 (matter, affair) and tap the memo plaque for 记得 (to remember).', ['事情', '记得']),
    wordStep('hsk2-online', 'ol-why', 'Forget and why', 'Contrast 忘 (to forget) with 为什么 (why).', ['忘', '为什么']),
    wordStep('hsk2-online', 'ol-cause', 'Because and therefore', 'Tap the logic scale to pair 因为 (because) with 所以 (so, therefore).', ['因为', '所以']),
    wordStep('hsk2-online', 'ol-but', 'Although and yet', 'Pair 虽然 (although) with 但 (but, yet).', ['虽然', '但']),
    wordStep('hsk2-online', 'ol-however', 'However and then', 'Hear 但是 (but, however) and 就 (then, right away).', ['但是', '就']),
    wordStep('hsk2-online', 'ol-particles', 'Adverbial and degree particles', 'Contrast 地 (adverbial -ly) with 得 (degree complement marker).', ['地', '得']),
    wordStep('hsk2-online', 'ol-up', 'Come up and go up', 'Contrast 上来 (come up toward speaker) with 上去 (go up away).', ['上来', '上去']),
    wordStep('hsk2-online', 'ol-down', 'Come down and go down', 'Contrast 下来 (come down toward speaker) with 下去 (go down away).', ['下来', '下去']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Explain an online study habit with reasons and contrasts', 'Ask 为什么上网, answer with 因为 and 所以, and contrast with 虽然 and 但是 before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What goes with coming up?', 'reason', { clip: '04' }),
    question('quiz-read', 'What goes with coming down?', 'online', { board: '上来　记得\n下来　上网\n下去　因为所以' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What goes with going down?', 'online', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What goes with coming up?', 'reason', { board: '上来　因为所以\n下来　记得\n下去　上网' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What goes with coming down?', 'reason', { clip: '06' }),
    question('review-read', 'What goes with going down?', 'online', { board: '上来　记得\n下来　因为所以\n下去　上网' }),
  ],
};
