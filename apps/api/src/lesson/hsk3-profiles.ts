import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-errands-3-2';
const hear = 'objective:hsk3-profiles:hear-person-item';
const read = 'objective:hsk3-profiles:read-profile-board';
export const hsk3ProfilesReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听证件请假需求', label: 'Match a citadel resident to their passport, card, or leave need by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读证件请假牌', label: 'Find the document or request listed for a resident on a citadel desk board' },
] as const;

const items = {
  passport: 'Passport (护照)',
  card: 'Service card (卡)',
  leave: 'Leave slip (请假)',
} as const;
type ProfileNeed = keyof typeof items;
const choices = Object.entries(items).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, item: ProfileNeed, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-person-item' : 'read-profile-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-profiles:' + source.clip } : { notice: { heading: 'Citadel registry board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: item,
  };
}

const lines = [
  { id: 'ask', text: '阿姨、邻居、老人、大人见面！年轻夫妻结婚，爱人矮、胖、身高，别人借、换！', pinyin: 'Āyí, línjū, lǎorén, dàren jiànmiàn! Niánqīng fūqī jiéhūn, àiren ǎi, pàng, shēngāo, biérén jiè, huàn!', translation: 'Auntie, the neighbor, seniors, and adults meet! The young couple is getting married, describing spouse height and build while others borrow and exchange items!', audioId: 'dialogue:hsk3-profiles:01' },
  { id: 'reply', text: '带护照、卡、号码，请假借换！', pinyin: 'Dài hùzhào, kǎ, hàomǎ, qǐngjià jiè huàn!', translation: 'Bring your passport, card, and number to request leave, borrow, or exchange!', audioId: 'dialogue:hsk3-profiles:02' },
];
const exchange = contextStep('ask-hsk3-profiles', 'Share profiles, passports and everyday favors', 'Listen for 阿姨 (auntie), 邻居 (neighbor), and 老人 (senior) paired with 护照 (passport), 卡 (card), and 请假 (leave slip).', { lines });
const example = contextStep('profiles-board-example', 'Read the citadel registry board', 'Tap the ivory registry board. Each row pairs a resident (阿姨, 邻居, 老人) with their document or request.', {
  notice: { heading: 'Citadel registry board', detail: '阿姨　护照\n邻居　卡\n老人　请假' },
});
const listen = contextStep('listen', 'Hear what each resident needs', 'Play the voice and select the document or request for the resident asked for.', {
  practice: question('practice-hear', 'What does the neighbor need?', 'card', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel registry board', 'Open the registry board and choose the item listed for the resident asked for.', {
  practice: question('practice-read', 'What does the senior need?', 'leave', { board: '阿姨　护照\n邻居　卡\n老人　请假' }),
});

export const hsk3Profiles: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-profiles', chapterTitle: 'Citadel Errands Office', chapterNumber: 24,
  title: 'Share profiles, passports and everyday favors', objective: 'Describe neighbors, couples, age, and build (阿姨, 邻居, 爱人, 夫妻, 结婚, 大人, 老人, 年轻, 矮, 胖, 身高) alongside documents and everyday favors (护照, 卡, 号码, 借, 换, 带, 请假, 见面, 别人).',
  prerequisiteLessonIds: ['hsk3-errands-3-1'],
  resultText: 'You matched Jade Citadel residents to passports, service cards, and leave slips by ear and on the registry board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-profiles', 'pr-aunt', 'Auntie and neighbor', 'Hear 阿姨 (auntie) and 邻居 (neighbor).', ['阿姨', '邻居']),
    wordStep('hsk3-profiles', 'pr-spouse', 'Spouse and married couple', 'Pair 爱人 (spouse) with 夫妻 (husband and wife).', ['爱人', '夫妻']),
    wordStep('hsk3-profiles', 'pr-marry', 'Marry and adult', 'Hear 结婚 (to get married) and 大人 (adult).', ['结婚', '大人']),
    wordStep('hsk3-profiles', 'pr-age', 'Senior and young', 'Contrast 老人 (elderly person) with 年轻 (young).', ['老人', '年轻']),
    wordStep('hsk3-profiles', 'pr-build', 'Short and plump', 'Hear 矮 (short in height) and 胖 (plump, chubby).', ['矮', '胖']),
    wordStep('hsk3-profiles', 'pr-passport', 'Height and passport', 'Hear 身高 (height, stature) and tap the stamped 护照 (passport).', ['身高', '护照']),
    wordStep('hsk3-profiles', 'pr-card', 'Card and number', 'Tap the ceramic 卡 (card) and hear 号码 (number, code).', ['卡', '号码']),
    wordStep('hsk3-profiles', 'pr-borrow', 'Borrow and exchange', 'Pair 借 (to borrow or lend) with 换 (to exchange).', ['借', '换']),
    wordStep('hsk3-profiles', 'pr-leave', 'Bring and ask for leave', 'Hear 带 (to bring along) and tap the stamp for 请假 (ask for leave).', ['带', '请假']),
    wordStep('hsk3-profiles', 'pr-meet', 'Meet and others', 'Hear 见面 (to meet in person) and 别人 (other people).', ['见面', '别人']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Introduce a neighbor and process a request', 'Describe a young couple or neighbor and list the passport, card, or leave slip to bring before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What does auntie need?', 'leave', { clip: '04' }),
    question('quiz-read', 'What does auntie need?', 'card', { board: '阿姨　卡\n邻居　护照\n老人　请假' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What does the senior need?', 'passport', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What does the neighbor need?', 'card', { board: '阿姨　请假\n邻居　卡\n老人　护照' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What does the neighbor need?', 'leave', { clip: '06' }),
    question('review-read', 'What does the senior need?', 'passport', { board: '阿姨　卡\n邻居　请假\n老人　护照' }),
  ],
};
