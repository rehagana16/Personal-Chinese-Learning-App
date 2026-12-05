import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-arena-3-1';
const hear = 'objective:hsk3-arena:hear-arena-event';
const read = 'objective:hsk3-arena:read-arena-board';
export const hsk3ArenaReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听体育馆比赛安排', label: 'Match stadium, court, or sports-meet cues to tennis, badminton, or jump-and-game by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读体育馆比赛牌', label: 'Find the event paired with a venue cue on an emerald peaks arena board' },
] as const;

const events = {
  tennis: 'Tennis match (网球)',
  badminton: 'Badminton match (羽毛球)',
  jump: 'Jump & game (跳游戏)',
} as const;
type ArenaEvent = keyof typeof events;
const choices = Object.entries(events).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, event: ArenaEvent, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-arena-event' : 'read-arena-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-arena:' + source.clip } : { notice: { heading: 'Peaks arena board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: event,
  };
}

const lines = [
  { id: 'ask', text: '体育馆运动会比赛！一运动员、二员球场练习、练网球、羽毛球、跳、游戏！', pinyin: 'Tǐyùguǎn yùndònghuì bǐsài! Yī yùndòngyuán, èr yuán qiúchǎng liànxí, liàn wǎngqiú, yǔmáoqiú, tiào, yóuxì!', translation: 'A sports meet match at the gymnasium! Athletes and team members practice tennis, badminton, jumping, and games on the court!', audioId: 'dialogue:hsk3-arena:01' },
  { id: 'reply', text: '加机会！得到得分、成绩，越练越变！', pinyin: 'Jiā jīhuì! Dédào défēn, chéngjì, yuè liàn yuè biàn!', translation: 'More chances! Earn points and great results; the more you practice, the more you transform!', audioId: 'dialogue:hsk3-arena:02' },
];
const exchange = contextStep('ask-hsk3-arena', 'Compete in matches, stadium sports and games', 'Listen for 体育馆 (stadium), 球场 (court), and 运动会 (sports meet) paired with 网球 (tennis), 羽毛球 (badminton), and 跳游戏 (jump and game).', { lines });
const example = contextStep('arena-board-example', 'Read the peaks arena board', 'Tap the ivory arena board. Each row pairs a venue cue (体育馆, 球场, 运动会) with its event.', {
  notice: { heading: 'Peaks arena board', detail: '体育馆　网球\n球场　羽毛球\n运动会　跳游戏' },
});
const listen = contextStep('listen', 'Hear which event matches each arena cue', 'Play the voice and select the event paired with the cue asked for.', {
  practice: question('practice-hear', 'What is played on the court?', 'badminton', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks arena board', 'Open the arena board and choose the event listed for the cue asked for.', {
  practice: question('practice-read', 'What is held at the sports meet?', 'jump', { board: '体育馆　网球\n球场　羽毛球\n运动会　跳游戏' }),
});

export const hsk3Arena: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-arena', chapterTitle: 'Peaks Sports & Arts Arena', chapterNumber: 30,
  title: 'Compete in matches, stadium sports and games', objective: 'Follow sports meets, training, and scoring using 体育, 体育馆, 运动会, 运动员, 比赛, 球场, 网球, 羽毛球, 跳, 得分, 得到, 成绩, 机会, 游戏, 练, 练习, 员, 加, 越, and 变.',
  prerequisiteLessonIds: ['hsk3-nature-3-1'],
  resultText: 'You matched Peaks Arena cues to tennis, badminton, and jump-and-game events by ear and on the match board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-arena', 'ar-gym', 'Sports and gymnasium', 'Hear 体育 (sports, PE) and 体育馆 (gymnasium, stadium).', ['体育', '体育馆']),
    wordStep('hsk3-arena', 'ar-meet', 'Sports meet and athlete', 'Pair 运动会 (sports meet) with 运动员 (athlete).', ['运动会', '运动员']),
    wordStep('hsk3-arena', 'ar-court', 'Match and sports court', 'Hear 比赛 (competition, match) and 球场 (court, field).', ['比赛', '球场']),
    wordStep('hsk3-arena', 'ar-racket', 'Tennis and badminton', 'Tap the jade racket for 网球 (tennis) and shuttlecock for 羽毛球 (badminton).', ['网球', '羽毛球']),
    wordStep('hsk3-arena', 'ar-score', 'Jump and score points', 'Tap the trophy podium for 跳 (jump) and hear 得分 (score points).', ['跳', '得分']),
    wordStep('hsk3-arena', 'ar-grade', 'Obtain and result', 'Pair 得到 (obtain, get) with 成绩 (result, score, grade).', ['得到', '成绩']),
    wordStep('hsk3-arena', 'ar-game', 'Opportunity and game', 'Hear 机会 (opportunity, chance) and 游戏 (game).', ['机会', '游戏']),
    wordStep('hsk3-arena', 'ar-drill', 'Train and practice', 'Pair 练 (to practice, drill) with 练习 (practice, exercise).', ['练', '练习']),
    wordStep('hsk3-arena', 'ar-add', 'Member suffix and add', 'Hear 员 (person/member suffix) and 加 (to add, increase).', ['员', '加']),
    wordStep('hsk3-arena', 'ar-grow', 'More and change', 'Pair 越 (the more...) with 变 (to change, transform).', ['越', '变']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Announce the Peaks Arena match schedule', 'Introduce the stadium sports meet, athletes practicing tennis and badminton, and earning points and results before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is played at the stadium?', 'jump', { clip: '04' }),
    question('quiz-read', 'What is played at the stadium?', 'badminton', { board: '体育馆　羽毛球\n球场　网球\n运动会　跳游戏' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is held at the sports meet?', 'tennis', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is played on the court?', 'badminton', { board: '体育馆　跳游戏\n球场　羽毛球\n运动会　网球' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is played on the court?', 'jump', { clip: '06' }),
    question('review-read', 'What is held at the sports meet?', 'tennis', { board: '体育馆　羽毛球\n球场　跳游戏\n运动会　网球' }),
  ],
};
