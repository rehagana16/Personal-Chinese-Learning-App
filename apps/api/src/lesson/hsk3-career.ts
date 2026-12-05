import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-office-3-2';
const hear = 'objective:hsk3-career:hear-office-channel';
const read = 'objective:hsk3-career:read-career-board';
export const hsk3CareerReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听邮件网站任务', label: 'Match a colleague, priority, or difficulty cue to email, letter, or website by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读邮件网站牌', label: 'Find the email, letter, or website task paired with a cue on a citadel work board' },
] as const;

const channels = {
  email: 'Send email (邮件)',
  letter: 'Seal letter (信)',
  website: 'Update website (网站)',
} as const;
type OfficeChannel = keyof typeof channels;
const choices = Object.entries(channels).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, channel: OfficeChannel, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-office-channel' : 'read-career-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-career:' + source.clip } : { notice: { heading: 'Citadel workflow board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: channel,
  };
}

const lines = [
  { id: 'ask', text: '同事开机！注意邮箱一封重要邮件，根据主要要求完成网站方法！', pinyin: 'Tóngshì kāijī! Zhùyì yóuxiāng yì fēng zhòngyào yóujiàn, gēnjù zhǔyào yāoqiú wánchéng wǎngzhàn fāngfǎ!', translation: 'Colleagues, power on! Watch the inbox for an important email and complete the website workflow according to the main requirements!', audioId: 'dialogue:hsk3-career:01' },
  { id: 'reply', text: '关于二封信，需要同意，简单容易完成，关机！', pinyin: 'Guānyú èr fēng xìn, xūyào tóngyì, jiǎndān róngyì wánchéng, guānjī!', translation: 'Regarding the two letters, we need approval; once simple and easy to finish, power off!', audioId: 'dialogue:hsk3-career:02' },
];
const exchange = contextStep('ask-hsk3-career', 'Coordinate colleagues, email and work methods', 'Listen for 同事 (colleague), 重要 (important), and 简单 (simple) paired with 邮件 (email), 信 (letter), and 网站 (website).', { lines });
const example = contextStep('career-board-example', 'Read the citadel workflow board', 'Tap the ivory workflow board. Each row pairs a cue (同事, 重要, 简单) with its communication channel.', {
  notice: { heading: 'Citadel workflow board', detail: '同事　邮件\n重要　信\n简单　网站' },
});
const listen = contextStep('listen', 'Hear which channel matches each office cue', 'Play the voice and select the channel paired with the cue asked for.', {
  practice: question('practice-hear', 'Which item is important?', 'letter', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel workflow board', 'Open the workflow board and choose the channel listed for the cue asked for.', {
  practice: question('practice-read', 'Which task is simple?', 'website', { board: '同事　邮件\n重要　信\n简单　网站' }),
});

export const hsk3Career: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-career', chapterTitle: 'Citadel Office & Career Tower', chapterNumber: 25,
  title: 'Coordinate colleagues, email and work methods', objective: 'Manage colleagues, messages, and methods using 同事, 邮件, 邮箱, 信, 封, 网站, 开机, 关机, 需要, 要求, 同意, 完成, 方法, 根据, 关于, 重要, 主要, 简单, 容易, and 注意.',
  prerequisiteLessonIds: ['hsk3-office-3-1'],
  resultText: 'You matched Citadel workflow cues to emails, sealed letters, and website updates by ear and on the work board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-career', 'cr-email', 'Colleague and email', 'Hear 同事 (colleague) and tap the jade inbox for 邮件 (email).', ['同事', '邮件']),
    wordStep('hsk3-career', 'cr-letter', 'Inbox and letter', 'Hear 邮箱 (mailbox, inbox) and tap the sealed 信 (letter).', ['邮箱', '信']),
    wordStep('hsk3-career', 'cr-web', 'Letter counter and website', 'Hear 封 (measure word for letters) and tap the terminal for 网站 (website).', ['封', '网站']),
    wordStep('hsk3-career', 'cr-power', 'Power on and power off', 'Contrast 开机 (boot up, power on) with 关机 (shut down, power off).', ['开机', '关机']),
    wordStep('hsk3-career', 'cr-need', 'Need and requirement', 'Pair 需要 (to need) with 要求 (requirement, request).', ['需要', '要求']),
    wordStep('hsk3-career', 'cr-done', 'Approve and complete', 'Hear 同意 (to agree, approve) and 完成 (to complete).', ['同意', '完成']),
    wordStep('hsk3-career', 'cr-method', 'Method and basis', 'Pair 方法 (method, approach) with 根据 (according to, based on).', ['方法', '根据']),
    wordStep('hsk3-career', 'cr-topic', 'Regarding and important', 'Hear 关于 (about, regarding) and 重要 (important).', ['关于', '重要']),
    wordStep('hsk3-career', 'cr-main', 'Primary and simple', 'Pair 主要 (main, primary) with 简单 (simple).', ['主要', '简单']),
    wordStep('hsk3-career', 'cr-note', 'Easy and pay attention', 'Hear 容易 (easy) and 注意 (to pay attention, note).', ['容易', '注意']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Brief your colleague on email and website steps', 'Remind a colleague to boot up, check an important email, get approval on two letters, and finish the simple website task before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What does the colleague handle?', 'website', { clip: '04' }),
    question('quiz-read', 'What does the colleague handle?', 'letter', { board: '同事　信\n重要　邮件\n简单　网站' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which task is simple?', 'email', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which item is important?', 'letter', { board: '同事　网站\n重要　信\n简单　邮件' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which item is important?', 'website', { clip: '06' }),
    question('review-read', 'Which task is simple?', 'email', { board: '同事　信\n重要　网站\n简单　邮件' }),
  ],
};
