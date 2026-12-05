import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-office-3-1';
const hear = 'objective:hsk3-office:hear-office-action';
const read = 'objective:hsk3-office:read-office-board';
export const hsk3OfficeReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听办公会议安排', label: 'Match a manager, workday, or urgent cue to the right office action by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读办公会议牌', label: 'Find the office action paired with a cue on a citadel tower board' },
] as const;

const actions = {
  meeting: 'Hold meeting (开会)',
  roster: 'Check roster (名单)',
  decision: 'Send decision (决定)',
} as const;
type OfficeAction = keyof typeof actions;
const choices = Object.entries(actions).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, action: OfficeAction, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-office-action' : 'read-office-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-office:' + source.clip } : { notice: { heading: 'Citadel office board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: action,
  };
}

const lines = [
  { id: 'ask', text: '工作日经理开会！参加会议迟到？检查名单、回答清楚，明白认真努力！', pinyin: 'Gōngzuòrì jīnglǐ kāihuì! Cānjiā huìyì chídào? Jiǎnchá míngdān, huídá qīngchu, míngbai rènzhēn nǔlì!', translation: 'On workdays the manager holds a meeting! Late to attend the meeting? Check the roster, answer clearly, understand, and work earnestly!', audioId: 'dialogue:hsk3-office:01' },
  { id: 'reply', text: '马上发、收到决定！解决结束满意！', pinyin: 'Mǎshàng fā, shōudào juédìng! Jiějué jiéshù mǎnyì!', translation: 'Send and receive the decision right away! Once resolved and finished, everyone is satisfied!', audioId: 'dialogue:hsk3-office:02' },
];
const exchange = contextStep('ask-hsk3-office', 'Run meetings, check plans and make decisions', 'Listen for 经理 (manager), 工作日 (workday), and 马上 (right away) paired with 开会 (meeting), 名单 (roster), and 决定 (decision).', { lines });
const example = contextStep('office-board-example', 'Read the citadel office board', 'Tap the ivory tower schedule. Each row pairs a cue (经理, 工作日, 马上) with its office action.', {
  notice: { heading: 'Citadel office board', detail: '经理　开会\n工作日　名单\n马上　决定' },
});
const listen = contextStep('listen', 'Hear which action matches each office cue', 'Play the voice and select the office action paired with the cue asked for.', {
  practice: question('practice-hear', 'What is scheduled for the workday?', 'roster', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel office board', 'Open the office board and choose the action listed for the cue asked for.', {
  practice: question('practice-read', 'What happens right away?', 'decision', { board: '经理　开会\n工作日　名单\n马上　决定' }),
});

export const hsk3Office: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-office', chapterTitle: 'Citadel Office & Career Tower', chapterNumber: 25,
  title: 'Run meetings, check plans and make decisions', objective: 'Handle workday meetings and team outcomes using 经理, 会议, 开会, 工作日, 参加, 迟到, 结束, 检查, 解决, 决定, 名单, 回答, 明白, 清楚, 认真, 努力, 满意, 马上, 收到, and 发.',
  prerequisiteLessonIds: ['hsk3-errands-3-1'],
  resultText: 'You matched Citadel Tower cues to meetings, rosters, and decisions by ear and on the office board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-office', 'of-manager', 'Manager and meeting', 'Hear 经理 (manager) and 会议 (conference, meeting).', ['经理', '会议']),
    wordStep('hsk3-office', 'of-workday', 'Hold meeting and workday', 'Tap the jade bell for 开会 (hold a meeting) and hear 工作日 (workday).', ['开会', '工作日']),
    wordStep('hsk3-office', 'of-attend', 'Attend and arrive late', 'Contrast 参加 (to participate) with 迟到 (to be late).', ['参加', '迟到']),
    wordStep('hsk3-office', 'of-check', 'Conclude and inspect', 'Hear 结束 (to finish, end) and 检查 (to inspect, check).', ['结束', '检查']),
    wordStep('hsk3-office', 'of-decide', 'Resolve and decide', 'Hear 解决 (to solve) and tap the brass seal for 决定 (decision).', ['解决', '决定']),
    wordStep('hsk3-office', 'of-roster', 'Roster and answer', 'Tap the porcelain clip for 名单 (roster) and hear 回答 (to answer).', ['名单', '回答']),
    wordStep('hsk3-office', 'of-clear', 'Understand and clear', 'Pair 明白 (to understand) with 清楚 (clear, distinct).', ['明白', '清楚']),
    wordStep('hsk3-office', 'of-effort', 'Earnest and hardworking', 'Pair 认真 (conscientious) with 努力 (hardworking).', ['认真', '努力']),
    wordStep('hsk3-office', 'of-prompt', 'Satisfied and right away', 'Hear 满意 (satisfied) and 马上 (immediately).', ['满意', '马上']),
    wordStep('hsk3-office', 'of-dispatch', 'Receive and send', 'Contrast 收到 (to receive) with 发 (to send, dispatch).', ['收到', '发']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Brief your team at Citadel Office Tower', 'Outline the workday meeting, roster check, clear replies, and immediate decision using 认真 and 满意 before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is for the manager?', 'decision', { clip: '04' }),
    question('quiz-read', 'What is for the manager?', 'roster', { board: '经理　名单\n工作日　开会\n马上　决定' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What happens right away?', 'meeting', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is scheduled for the workday?', 'roster', { board: '经理　决定\n工作日　名单\n马上　开会' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is scheduled for the workday?', 'decision', { clip: '06' }),
    question('review-read', 'What happens right away?', 'meeting', { board: '经理　名单\n工作日　决定\n马上　开会' }),
  ],
};
