import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-logic-3-4';
const hear = 'objective:hsk3-discourse:hear-discourse-view';
const read = 'objective:hsk3-discourse:read-discourse-board';
export const hsk3DiscourseReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听看法变化表达', label: 'Match it-appears, in-what-way, or a-great-many cues to impressions, hearsay facts, or transformations by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读看法变化牌', label: 'Find the discourse expression paired with a cue on a peaks discourse board' },
] as const;

const views = {
  seem: 'Seems & assumes (好像以为)',
  heard: 'Heard & actually (听说其实)',
  turn: 'Become & receive (变成受到)',
} as const;
type DiscourseView = keyof typeof views;
const choices = Object.entries(views).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, view: DiscourseView, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-discourse-view' : 'read-discourse-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-discourse:' + source.clip } : { notice: { heading: 'Peaks discourse board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: view,
  };
}

const lines = [
  { id: 'ask', text: '听说、看来、其实！好像、像、以为，向一、二、三，怎样干起！', pinyin: 'Tīngshuō, kànlái, qíshí! Hǎoxiàng, xiàng, yǐwéi, xiàng yī, èr, sān, zěnyàng gàn qǐ!', translation: 'Heard, it appears, and actually! Seeming, resembling, assuming, turning towards one, two, three, and how to set to work!', audioId: 'dialogue:hsk3-discourse:01' },
  { id: 'reply', text: '变成好多子！受、受到，不见好多！', pinyin: 'Biànchéng hǎoduō zi! Shòu, shòudào, bújiàn hǎoduō!', translation: 'Turning into so many forms! Receiving and experiencing, while plenty went missing!', audioId: 'dialogue:hsk3-discourse:02' },
];
const exchange = contextStep('ask-hsk3-discourse', 'Share impressions, hearsay and transformations', 'Listen for 看来 (it appears), 怎样 (in what way), and 好多 (a great many) paired with 好像以为 (seems and assumes), 听说其实 (heard and actually), and 变成受到 (become and receive).', { lines });
const example = contextStep('discourse-board-example', 'Read the peaks discourse board', 'Tap the ivory discourse board. Each row pairs a perspective cue (看来, 怎样, 好多) with its discourse phrase.', {
  notice: { heading: 'Peaks discourse board', detail: '看来　好像以为\n怎样　听说其实\n好多　变成受到' },
});
const listen = contextStep('listen', 'Hear which expression matches each cue', 'Play the voice and select the discourse expression paired with the cue asked for.', {
  practice: question('practice-hear', 'What answers in what way?', 'heard', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks discourse board', 'Open the discourse board and choose the expression listed for the cue asked for.', {
  practice: question('practice-read', 'What pairs with a great many?', 'turn', { board: '看来　好像以为\n怎样　听说其实\n好多　变成受到' }),
});

export const hsk3Discourse: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-discourse', chapterTitle: 'Peaks Logic & Time Pavilion', chapterNumber: 33,
  title: 'Share impressions, hearsay and transformations', objective: 'Express appearances, mistaken assumptions, hearsay, actual facts, and outcomes using 好像, 像, 向, 以为, 看来, 其实, 听说, 怎样, 变成, 干, 起, 受, 受到, 不见, 好多, and 子.',
  prerequisiteLessonIds: ['hsk3-logic-3-3'],
  resultText: 'You matched Peaks Discourse cues to impressions, hearsay facts, and transformations by ear and on the discourse board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-discourse', 'ds-seem', 'Seem and resemble', 'Tap the jade mirror for 好像 (seem, as if) and 像 (resemble, be like).', ['好像', '像']),
    wordStep('hsk3-discourse', 'ds-think', 'Towards and assume', 'Pair 向 (towards, in the direction of) with 以为 (mistakenly think, assume).', ['向', '以为']),
    wordStep('hsk3-discourse', 'ds-fact', 'It appears and actually', 'Tap the ivory scroll for 看来 (it appears, it seems) and 其实 (actually, in fact).', ['看来', '其实']),
    wordStep('hsk3-discourse', 'ds-hear', 'Hear of and how', 'Hear 听说 (hear of, be told) and 怎样 (how, in what way).', ['听说', '怎样']),
    wordStep('hsk3-discourse', 'ds-turn', 'Become and do', 'Tap the bronze vessel for 变成 (become, turn into) and 干 (do, handle).', ['变成', '干']),
    wordStep('hsk3-discourse', 'ds-bear', 'Rise and bear', 'Pair 起 (rise, start, get up) with 受 (receive, endure, suffer).', ['起', '受']),
    wordStep('hsk3-discourse', 'ds-miss', 'Receive and missing', 'Hear 受到 (receive, be subjected to) and 不见 (not see, vanish, missing).', ['受到', '不见']),
    wordStep('hsk3-discourse', 'ds-many', 'A great many and noun suffix', 'Pair 好多 (a great many, lots of) with 子 (noun suffix, child, seed).', ['好多', '子']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Contrast assumptions with facts and describe change', 'Distinguish what seemed true from what actually happened, and describe how things changed before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What fits an it appears clue?', 'turn', { clip: '04' }),
    question('quiz-read', 'What fits an it appears clue?', 'heard', { board: '看来　听说其实\n怎样　好像以为\n好多　变成受到' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What pairs with a great many?', 'seem', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What answers in what way?', 'heard', { board: '看来　变成受到\n怎样　听说其实\n好多　好像以为' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What answers in what way?', 'turn', { clip: '06' }),
    question('review-read', 'What pairs with a great many?', 'seem', { board: '看来　听说其实\n怎样　变成受到\n好多　好像以为' }),
  ],
};
