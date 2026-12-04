import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-home-2-2';
const hear = 'objective:hsk2-family:hear-family-event';
const read = 'objective:hsk2-family:read-family-board';
export const hsk2FamilyReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听家庭节日安排', label: 'Match a family group to its celebration or visit by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读家庭节日单', label: 'Find the event paired with a family group on a harbor home board' },
] as const;

const events = {
  birthday: 'Birthday (生日)',
  newyear: 'New Year (过年)',
  intro: 'Family visit (介绍)',
} as const;
type FamilyEvent = keyof typeof events;
const choices = Object.entries(events).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, event: FamilyEvent, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-family-event' : 'read-family-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-family:' + source.clip } : { notice: { heading: 'Harbor family board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: event,
  };
}

const lines = [
  { id: 'ask', text: '爷爷奶奶过年回来！丈夫妻子介绍姓名、姓、名，告诉男孩儿、女孩儿、小孩儿生日！', pinyin: 'Yéye nǎinai guònián huílái! Zhàngfu qīzi jièshào xìngmíng, xìng, míng, gàosu nánháir, nǚháir, xiǎoháir shēngrì!', translation: 'Grandpa and grandma come back for New Year! The husband and wife introduce full names, surnames, and given names, and tell the boy, girl, and child about the birthday!', audioId: 'dialogue:hsk2-family:01' },
  { id: 'reply', text: '小孩儿出门过去，三小孩儿回去，爷爷奶奶生日过年！', pinyin: 'Xiǎoháir chūmén guòqù, sān xiǎoháir huíqù, yéye nǎinai shēngrì guònián!', translation: 'The child goes out and heads over, three kids head back, and grandpa and grandma celebrate birthdays and New Year!', audioId: 'dialogue:hsk2-family:02' },
];
const exchange = contextStep('ask-hsk2-family', 'Celebrate birthdays, New Year and family visits', 'Listen for 爷爷奶奶 (grandparents), 丈夫妻子 (husband and wife), and 男孩儿女孩儿 (boy and girl) paired with 生日, 过年, and 介绍.', { lines });
const example = contextStep('family-board-example', 'Read the harbor family board', 'Tap the ivory home plaque. Each row pairs a family group with its event (生日, 过年, 介绍).', {
  notice: { heading: 'Harbor family board', detail: '爷爷奶奶　生日\n丈夫妻子　过年\n男孩儿女孩儿　介绍' },
});
const listen = contextStep('listen', 'Hear which event matches each family group', 'Play the voice and select the event paired with the family group asked for.', {
  practice: question('practice-hear', 'Which event is for the husband and wife?', 'newyear', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor family board', 'Open the family board and choose the event paired with the group asked for.', {
  practice: question('practice-read', 'Which event is for the boy and girl?', 'intro', { board: '爷爷奶奶　生日\n丈夫妻子　过年\n男孩儿女孩儿　介绍' }),
});

export const hsk2Family: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-family', chapterTitle: 'Harbor Pharmacy & Home', chapterNumber: 21,
  title: 'Celebrate birthdays, New Year and family visits', objective: 'Name family members (爷爷, 奶奶, 丈夫, 妻子, 男孩儿, 女孩儿, 小孩儿), celebrations (生日, 过年), introductions (姓, 名, 姓名, 介绍, 告诉), and coming or going home (出门, 回来, 回去, 过去).',
  prerequisiteLessonIds: ['hsk2-home-2-1'],
  resultText: 'You matched harbor family groups to birthdays, New Year, and family introductions by ear and on the home board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-family', 'fm-grand', 'Grandpa and grandma', 'Hear 爷爷 (paternal grandfather) and 奶奶 (paternal grandmother).', ['爷爷', '奶奶']),
    wordStep('hsk2-family', 'fm-couple', 'Husband and wife', 'Pair 丈夫 (husband) with 妻子 (wife).', ['丈夫', '妻子']),
    wordStep('hsk2-family', 'fm-boygirl', 'Boy and girl', 'Compare 男孩儿 (boy) with 女孩儿 (girl).', ['男孩儿', '女孩儿']),
    wordStep('hsk2-family', 'fm-kidbday', 'Child and birthday', 'Hear 小孩儿 (child) and tap the celebration cake for 生日 (birthday).', ['小孩儿', '生日']),
    wordStep('hsk2-family', 'fm-nyname', 'New Year and surname', 'Tap the festive lantern for 过年 (New Year) and hear 姓 (surname).', ['过年', '姓']),
    wordStep('hsk2-family', 'fm-fullname', 'Given name and full name', 'Pair 名 (name) with 姓名 (full name).', ['名', '姓名']),
    wordStep('hsk2-family', 'fm-intro', 'Introduce and tell', 'Tap the guestbook for 介绍 (to introduce) and hear 告诉 (to tell).', ['介绍', '告诉']),
    wordStep('hsk2-family', 'fm-outback', 'Go out and come back', 'Contrast 出门 (to leave home) with 回来 (to come back).', ['出门', '回来']),
    wordStep('hsk2-family', 'fm-return', 'Go back and go over', 'Compare 回去 (to go back) with 过去 (to go over / in the past).', ['回去', '过去']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Host a family birthday and New Year gathering', 'Welcome grandparents returning for New Year, introduce full names with 姓名 and 介绍, and compare with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which event is for grandpa and grandma?', 'intro', { clip: '04' }),
    question('quiz-read', 'Which event is for the husband and wife?', 'birthday', { board: '爷爷奶奶　过年\n丈夫妻子　生日\n男孩儿女孩儿　介绍' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which event is for the boy and girl?', 'birthday', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which event is for grandpa and grandma?', 'intro', { board: '爷爷奶奶　介绍\n丈夫妻子　过年\n男孩儿女孩儿　生日' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which event is for the husband and wife?', 'intro', { clip: '06' }),
    question('review-read', 'Which event is for the boy and girl?', 'birthday', { board: '爷爷奶奶　过年\n丈夫妻子　介绍\n男孩儿女孩儿　生日' }),
  ],
};
