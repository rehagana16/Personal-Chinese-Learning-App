import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-mock-3-1';
const hear = 'objective:hsk3-mock:hear-integrated-plan';
const read = 'objective:hsk3-mock:read-integrated-board';
export const hsk3MockReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听三级综合模拟', label: 'Match a cross-world HSK 3 cue to its unseen spoken scenario' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读三级综合模拟', label: 'Find a cross-world HSK 3 scenario on an unseen four-row exam board' },
] as const;

const scenarios = {
  citadel: 'Office meeting & high-speed rail map (办公室会议高铁地图)',
  nature: 'Spring panda reserve & healthy menu (春天大熊猫健康菜单)',
  arena: 'Stadium match & warm music festival (比赛音乐热情节日)',
  academy: 'Library dictionary & joyful triumph (图书馆词典开心终于)',
} as const;
type Hsk3MockScenario = keyof typeof scenarios;
const choices = Object.entries(scenarios).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, scenario: Hsk3MockScenario, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-integrated-plan' : 'read-integrated-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-mock:' + source.clip } : { notice: { heading: 'HSK 3 Mastery Exam Board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: scenario,
  };
}

const lines = [
  { id: 'ask', text: '最近办公室会议高铁地图？欢迎春天大熊猫健康菜单，而且比赛音乐热情节日！', pinyin: 'Zuìjìn bàngōngshì huìyì gāotiě dìtú? Huānyíng chūntiān dàxióngmāo jiànkāng càidān, érqiě bǐsài yīnyuè rèqíng jiérì!', translation: 'Recent office meetings and high-speed rail maps? Welcome spring giant pandas and healthy menus, plus stadium matches and warm music festivals!', audioId: 'dialogue:hsk3-mock:01' },
  { id: 'reply', text: '如果图书馆词典开心终于，而且办公室会议高铁地图！', pinyin: 'Rúguǒ túshūguǎn cídiǎn kāixīn zhōngyú, érqiě bàngōngshì huìyì gāotiě dìtú!', translation: 'If the library dictionary brings joyful triumph at last, plus office meetings and high-speed rail maps!', audioId: 'dialogue:hsk3-mock:02' },
];
const exchange = contextStep('ask-hsk3-mock', 'Hear a full Jade Citadel & Emerald Peaks HSK 3 briefing', 'Combine office meetings, dining, high-speed rail, wellness, spring wildlife, sports and music festivals, academy study, feelings, and logic connectors in one unseen briefing.', { lines });
const example = contextStep('hsk3-mock-board-example', 'Inspect the HSK 3 exam board', 'Tap the golden mastery plaque. Each row pairs a cue (最近, 欢迎, 如果, 而且) with one of four cross-world HSK 3 scenarios.', {
  notice: { heading: 'HSK 3 Mastery Exam Board', detail: '最近　办公室会议高铁地图\n欢迎　春天大熊猫健康菜单\n如果　比赛音乐热情节日\n而且　图书馆词典开心终于' },
});
const listen = contextStep('listen', 'Unseen HSK 3 listening warm-up', 'Play the voice and match the conditional cue to the right cross-world scenario.', {
  practice: question('practice-hear', 'What is the conditional plan?', 'arena', { clip: '03' }),
});
const boardStep = contextStep('read', 'Unseen HSK 3 reading warm-up', 'Open the exam board and match the welcome cue to the right cross-world scenario.', {
  practice: question('practice-read', 'What is the welcome plan?', 'nature', { board: '最近　办公室会议高铁地图\n欢迎　春天大熊猫健康菜单\n如果　比赛音乐热情节日\n而且　图书馆词典开心终于' }),
});

export const hsk3Mock: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-mock', chapterTitle: 'HSK 3 Mastery Hall', chapterNumber: 34,
  title: 'HSK 3 Integrated Mock Exam', objective: 'Prove HSK 3 readiness on unseen four-choice listening and reading scenarios spanning Jade Citadel offices, dining, high-speed rail, and wellness plus Emerald Peaks nature, arena, academy, feelings, and logic.',
  prerequisiteLessonIds: ['hsk3-logic-3-1'],
  resultText: 'You passed the unseen HSK 3 Integrated Mock Exam across both Jade Citadel and Emerald Peaks. Both integrated skills will return in spaced review as you look ahead to HSK 4 · Sky Summit.',
  learningSteps: [
    wordStep('hsk3-mock', 'm3-office', 'Office and meeting', 'Warm up with 办公室 (office) and 会议 (meeting) from Jade Citadel.', ['办公室', '会议']),
    wordStep('hsk3-mock', 'm3-rail', 'Menu and high-speed rail', 'Review 菜单 (menu) and 高铁 (high-speed rail) from Citadel Market & Rail.', ['菜单', '高铁']),
    wordStep('hsk3-mock', 'm3-health', 'Map and health', 'Pair 地图 (map) with 健康 (health, healthy) from Citadel Rail & Clinic.', ['地图', '健康']),
    wordStep('hsk3-mock', 'm3-nature', 'Spring and giant panda', 'Review 春天 (spring) and 大熊猫 (giant panda) from Peaks Nature Reserve.', ['春天', '大熊猫']),
    wordStep('hsk3-mock', 'm3-arena', 'Match and music', 'Review 比赛 (match, competition) and 音乐 (music) from Peaks Sports & Arts Arena.', ['比赛', '音乐']),
    wordStep('hsk3-mock', 'm3-study', 'Library and dictionary', 'Pair 图书馆 (library) with 词典 (dictionary) from Peaks Academy & Library.', ['图书馆', '词典']),
    wordStep('hsk3-mock', 'm3-feel', 'Happy and enthusiastic', 'Review 开心 (happy, joyful) and 热情 (warm, enthusiastic) from Peaks Feelings Hall.', ['开心', '热情']),
    wordStep('hsk3-mock', 'm3-fest', 'Welcome and festival', 'Review 欢迎 (welcome) and 节日 (festival, holiday) from Peaks Fellowship & Time.', ['欢迎', '节日']),
    wordStep('hsk3-mock', 'm3-logic1', 'Recently and if', 'Pair 最近 (recently) with 如果 (if) from Peaks Logic & Time Pavilion.', ['最近', '如果']),
    wordStep('hsk3-mock', 'm3-logic2', 'Moreover and finally', 'Finish warm-up with 而且 (moreover, and also) and 终于 (finally, at last).', ['而且', '终于']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Give a full HSK 3 Citadel & Peaks summary aloud', 'Summarize office meetings and rail maps, spring pandas and healthy menus, stadium music festivals, and library triumphs aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is the welcome plan?', 'academy', { clip: '04' }),
    question('quiz-read', 'What is the moreover plan?', 'citadel', { board: '最近　图书馆词典开心终于\n欢迎　比赛音乐热情节日\n如果　春天大熊猫健康菜单\n而且　办公室会议高铁地图' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is the moreover plan?', 'citadel', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is the conditional plan?', 'academy', { board: '最近　比赛音乐热情节日\n欢迎　办公室会议高铁地图\n如果　图书馆词典开心终于\n而且　春天大熊猫健康菜单' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is the recent plan?', 'academy', { clip: '06' }),
    question('review-read', 'What is the recent plan?', 'nature', { board: '最近　春天大熊猫健康菜单\n欢迎　图书馆词典开心终于\n如果　办公室会议高铁地图\n而且　比赛音乐热情节日' }),
  ],
};
