import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-office-3-3';
const hear = 'objective:hsk3-reports:hear-report-plan';
const read = 'objective:hsk3-reports:read-report-board';
export const hsk3ReportsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听发展休假报告', label: 'Match a change, choice, or holiday cue to improvement, growth, or vacation by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读发展休假牌', label: 'Find the career plan paired with a cue on a citadel reports board' },
] as const;

const goals = {
  improve: 'Improve level (提高水平)',
  develop: 'Plan growth (打算发展)',
  vacation: 'Schedule vacation (休假假期)',
} as const;
type ReportGoal = keyof typeof goals;
const choices = Object.entries(goals).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, goal: ReportGoal, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-report-plan' : 'read-report-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-reports:' + source.clip } : { notice: { heading: 'Citadel reports board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: goal,
  };
}

const lines = [
  { id: 'ask', text: '关注了解有关关系！发生变化影响，发现选择、选，认为坚持提高水平！', pinyin: 'Guānzhù liǎojiě yǒuguān guānxì! Fāshēng biànhuà yǐngxiǎng, fāxiàn xuǎnzé, xuǎn, rènwéi jiānchí tígāo shuǐpíng!', translation: 'Follow and understand the related connections! When changes have an impact, discover choices and keep persisting to improve standards!', audioId: 'dialogue:hsk3-reports:01' },
  { id: 'reply', text: '相信打算发展！放假休假，一、二、三假期！', pinyin: 'Xiāngxìn dǎsuàn fāzhǎn! Fàngjià xiūjià, yī, èr, sān jiàqī!', translation: 'Trust our growth plan! Take holidays and leave across the first, second, and third vacation breaks!', audioId: 'dialogue:hsk3-reports:02' },
];
const exchange = contextStep('ask-hsk3-reports', 'Plan career growth, changes and holiday leave', 'Listen for 变化 (change), 选择 (choice), and 放假 (holiday) paired with 提高水平 (improve level), 打算发展 (plan growth), and 休假假期 (schedule vacation).', { lines });
const example = contextStep('reports-board-example', 'Read the citadel reports board', 'Tap the ivory reports board. Each row pairs a cue (变化, 选择, 放假) with its plan.', {
  notice: { heading: 'Citadel reports board', detail: '变化　提高水平\n选择　打算发展\n放假　休假假期' },
});
const listen = contextStep('listen', 'Hear which plan matches each report cue', 'Play the voice and select the plan paired with the cue asked for.', {
  practice: question('practice-hear', 'What matches the choice note?', 'develop', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel reports board', 'Open the reports board and choose the plan listed for the cue asked for.', {
  practice: question('practice-read', 'What matches the holiday note?', 'vacation', { board: '变化　提高水平\n选择　打算发展\n放假　休假假期' }),
});

export const hsk3Reports: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-reports', chapterTitle: 'Citadel Office & Career Tower', chapterNumber: 25,
  title: 'Plan career growth, changes and holiday leave', objective: 'Discuss plans, progress, impact, and vacations using 打算, 选择, 选, 坚持, 提高, 水平, 发展, 发现, 发生, 变化, 影响, 关系, 有关, 关注, 了解, 认为, 相信, 休假, 放假, and 假期.',
  prerequisiteLessonIds: ['hsk3-office-3-2'],
  resultText: 'You matched Citadel report cues to skill improvement, growth plans, and holiday leave by ear and on the reports board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-reports', 'rp-plan', 'Plan and choice', 'Hear 打算 (to plan, intend) and 选择 (choice, to choose).', ['打算', '选择']),
    wordStep('hsk3-reports', 'rp-keep', 'Pick and persist', 'Pair 选 (to pick, select) with 坚持 (to persist, keep going).', ['选', '坚持']),
    wordStep('hsk3-reports', 'rp-level', 'Improve and standard', 'Tap the jade stairs for 提高 (improve) and 水平 (level, standard).', ['提高', '水平']),
    wordStep('hsk3-reports', 'rp-grow', 'Develop and discover', 'Tap the brass compass for 发展 (develop) and hear 发现 (discover).', ['发展', '发现']),
    wordStep('hsk3-reports', 'rp-shift', 'Happen and change', 'Pair 发生 (to happen, occur) with 变化 (change, shift).', ['发生', '变化']),
    wordStep('hsk3-reports', 'rp-link', 'Impact and relationship', 'Hear 影响 (impact, influence) and 关系 (relationship).', ['影响', '关系']),
    wordStep('hsk3-reports', 'rp-watch', 'Related and follow closely', 'Pair 有关 (related, concerning) with 关注 (follow closely).', ['有关', '关注']),
    wordStep('hsk3-reports', 'rp-view', 'Understand and consider', 'Hear 了解 (understand, know well) and 认为 (think, consider).', ['了解', '认为']),
    wordStep('hsk3-reports', 'rp-leave', 'Trust and take vacation', 'Hear 相信 (believe, trust) and tap the calendar for 休假 (take leave).', ['相信', '休假']),
    wordStep('hsk3-reports', 'rp-holiday', 'Have a break and holiday', 'Pair 放假 (start a holiday) with 假期 (holiday period, vacation).', ['放假', '假期']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Present a career progress and holiday update', 'Summarize changes, choices, skill improvement, growth plans, and upcoming holiday leave before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What matches the change note?', 'vacation', { clip: '04' }),
    question('quiz-read', 'What matches the change note?', 'develop', { board: '变化　打算发展\n选择　提高水平\n放假　休假假期' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What matches the holiday note?', 'improve', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What matches the choice note?', 'develop', { board: '变化　休假假期\n选择　打算发展\n放假　提高水平' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What matches the choice note?', 'vacation', { clip: '06' }),
    question('review-read', 'What matches the holiday note?', 'improve', { board: '变化　打算发展\n选择　休假假期\n放假　提高水平' }),
  ],
};
