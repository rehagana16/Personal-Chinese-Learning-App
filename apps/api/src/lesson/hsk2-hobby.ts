import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-sports-2-2';
const hear = 'objective:hsk2-hobby:hear-hobby-plan';
const read = 'objective:hsk2-hobby:read-hobby-board';
export const hsk2HobbyReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听爱好活动安排', label: 'Match a childhood, solo, or wish cue to the right harbor hobby by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读爱好活动板', label: 'Find the hobby paired with a cue on a harbor arts board' },
] as const;

const hobbies = {
  dance: 'Dancing (跳舞)',
  paint: 'Painting (画)',
  bird: 'Birdwatching (鸟)',
} as const;
type HarborHobby = keyof typeof hobbies;
const choices = Object.entries(hobbies).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, hobby: HarborHobby, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-hobby-plan' : 'read-hobby-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-hobby:' + source.clip } : { notice: { heading: 'Harbor arts board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: hobby,
  };
}

const lines = [
  { id: 'ask', text: '从小爱好跳舞、画鸟！小时候笑过，正笑着，快乐有意思啊！', pinyin: 'Cóngxiǎo àihào tiàowǔ, huà niǎo! Xiǎoshíhou xiào guo, zhèng xiào zhe, kuàilè yǒu yìsi a!', translation: 'Since childhood my hobbies have been dancing and painting birds! I laughed as a child and am smiling right now; it is joyful and fun!', audioId: 'dialogue:hsk2-hobby:01' },
  { id: 'reply', text: '从一时自己希望画鸟，可能意思没意思？', pinyin: 'Cóng yì shí zìjǐ xīwàng huà niǎo, kěnéng yìsi méi yìsi?', translation: 'From one moment I hoped to paint birds on my own; could the idea be boring?', audioId: 'dialogue:hsk2-hobby:02' },
];
const exchange = contextStep('ask-hsk2-hobby', 'Share hobbies, dancing and painting', 'Listen for 小时候 (childhood), 自己 (on your own), and 希望 (wish list) paired with 跳舞 (dancing), 画 (painting), and 鸟 (birdwatching).', { lines });
const example = contextStep('hobby-board-example', 'Read the harbor arts board', 'Tap the ivory arts plaque. Each row pairs a stage cue (小时候, 自己, 希望) with a hobby.', {
  notice: { heading: 'Harbor arts board', detail: '小时候　跳舞\n自己　画\n希望　鸟' },
});
const listen = contextStep('listen', 'Hear which hobby fits each cue', 'Play the voice and select the hobby paired with the cue asked for.', {
  practice: question('practice-hear', 'Which hobby is for doing on your own?', 'paint', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor arts board', 'Open the arts board and choose the hobby paired with the cue asked for.', {
  practice: question('practice-read', 'Which hobby is on the wish list?', 'bird', { board: '小时候　跳舞\n自己　画\n希望　鸟' }),
});

export const hsk2Hobby: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-hobby', chapterTitle: 'Harbor Sports Park', chapterNumber: 20,
  title: 'Share hobbies, dancing, painting and fun', objective: 'Describe hobbies (爱好, 跳舞, 画, 鸟), joy and fun (笑, 快乐, 有意思, 没意思), childhood timelines (从小, 小时候, 从, 时), aspect markers (过, 着, 正), and wishes (希望, 自己, 可能, 啊).',
  prerequisiteLessonIds: ['hsk2-sports-2-1'],
  resultText: 'You matched harbor arts cues to dancing, painting, and birdwatching by ear and on the arts board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-hobby', 'hb-dance', 'Hobby and dancing', 'Hear 爱好 (hobby) and tap the ribbon fan for 跳舞 (to dance).', ['爱好', '跳舞']),
    wordStep('hsk2-hobby', 'hb-paint', 'Paint and bird', 'Tap the scroll easel for 画 (to paint) and the songbird for 鸟 (bird).', ['画', '鸟']),
    wordStep('hsk2-hobby', 'hb-happy', 'Laugh and joyful', 'Hear 笑 (to laugh, smile) and 快乐 (happy, joyful).', ['笑', '快乐']),
    wordStep('hsk2-hobby', 'hb-meaning', 'Meaning and interesting', 'Hear 意思 (meaning, interest) and 有意思 (interesting, fun).', ['意思', '有意思']),
    wordStep('hsk2-hobby', 'hb-boring', 'Boring and hope', 'Contrast 没意思 (boring) with 希望 (to hope, wish).', ['没意思', '希望']),
    wordStep('hsk2-hobby', 'hb-childhood', 'Since childhood and when young', 'Pair 从小 (since childhood) with 小时候 (when young).', ['从小', '小时候']),
    wordStep('hsk2-hobby', 'hb-fromtime', 'From and time', 'Hear 从 (from) and 时 (time, when).', ['从', '时']),
    wordStep('hsk2-hobby', 'hb-aspect', 'Experiential and ongoing markers', 'Contrast 过 (have experienced) with 着 (ongoing state, as in 笑着).', ['过', '着']),
    wordStep('hsk2-hobby', 'hb-self', 'Right now and oneself', 'Hear 正 (right in the middle of) and 自己 (oneself, own).', ['正', '自己']),
    wordStep('hsk2-hobby', 'hb-maybe', 'Maybe and exclamation', 'Hear 可能 (maybe, possible) and 啊 (ah, warm particle).', ['可能', '啊']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Talk about childhood hobbies and wishes', 'Describe what you danced, painted, or laughed about since childhood using 过, 着, and 有意思 before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which hobby is from childhood?', 'bird', { clip: '04' }),
    question('quiz-read', 'Which hobby is from childhood?', 'paint', { board: '小时候　画\n自己　跳舞\n希望　鸟' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which hobby is on the wish list?', 'dance', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which hobby is for doing on your own?', 'paint', { board: '小时候　鸟\n自己　画\n希望　跳舞' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which hobby is for doing on your own?', 'bird', { clip: '06' }),
    question('review-read', 'Which hobby is on the wish list?', 'dance', { board: '小时候　画\n自己　鸟\n希望　跳舞' }),
  ],
};
