import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'classroom-1-3';
const hear = 'objective:study-senses:hear-study-sense';
const read = 'objective:study-senses:read-sense-board';
export const studySensesReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听学习感知与休息', label: 'Match a qualifier to seeing characters, hearing class, or resting by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读学习感知牌', label: 'Find the action paired with a qualifier on a study note board' },
] as const;

const actions = {
  see: 'See characters (看见字)',
  hear: 'Hear class (听见课)',
  rest: 'Sleep & rest (睡一下休息)',
} as const;
type StudyAction = keyof typeof actions;
const choices = Object.entries(actions).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, action: StudyAction, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-study-sense' : 'read-sense-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:study-senses:' + source.clip } : { notice: { heading: 'Study & rest note board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: action,
  };
}

const lines = [
  { id: 'ask', text: '你学中文课，能看见字、听见课？知道对？', pinyin: 'Nǐ xué Zhōngwén kè, néng kànjiàn zì, tīngjiàn kè? Zhīdào duì?', translation: 'You study Chinese class; can you see the characters and hear the lesson? Do you know what is right?', audioId: 'dialogue:study-senses:01' },
  { id: 'reply', text: '对！我知道中文课，有的字我看一下，有些课我听一下。有点儿病，睡一下，休息一下！', pinyin: 'Duì! Wǒ zhīdào Zhōngwén kè, yǒude zì wǒ kàn yíxià, yǒuxiē kè wǒ tīng yíxià. Yǒudiǎnr bìng, shuì yíxià, xiūxi yíxià!', translation: 'Right! I know the Chinese lesson; I take a quick look at some characters and listen briefly to some classes. Feeling a little sick, I will sleep a bit and rest a bit!', audioId: 'dialogue:study-senses:02' },
];
const exchange = contextStep('ask-study-senses', 'Check comprehension and take a break', 'Listen for 有的 (some), 有些 (some/several), and 有点儿病 (a little sick), paired with 看见字, 听见课, and 睡一下休息.', { lines });
const example = contextStep('sense-board-example', 'Read the study and rest board', 'Tap the ivory study board. Each row pairs a qualifier (有的, 有些, 有点儿病) with its action.', {
  notice: { heading: 'Study & rest note board', detail: '有的　看见字\n有些　听见课\n有点儿病　睡一下休息' },
});
const listen = contextStep('listen', 'Hear what matches each qualifier', 'Play the voice and select the action paired with the qualifier asked for.', {
  practice: question('practice-hear', 'What matches 有的 (some)?', 'see', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the study and rest board', 'Open the study board and choose the action paired with the qualifier asked for.', {
  practice: question('practice-read', 'What matches 有些 (several)?', 'hear', { board: '有的　看见字\n有些　听见课\n有点儿病　睡一下休息' }),
});

export const studySenses: LessonDefinition = {
  id, version: 1, chapterId: 'classroom', chapterTitle: 'Classroom', chapterNumber: 13,
  title: 'Check Chinese lessons, senses and rest', objective: 'Talk about Chinese classes, seeing/hearing clearly, knowing what is right, partial qualifiers (有的, 有些, 有点儿), and resting when slightly ill.',
  prerequisiteLessonIds: ['classroom-1-2'],
  resultText: 'You matched study perception and rest notes by ear and on the classroom board. Both skills will return in review.',
  learningSteps: [
    wordStep('study-senses', 'sense-lang', 'Chinese and character', 'Hear 中文 (Chinese language) and 字 (written character).', ['中文', '字']),
    wordStep('study-senses', 'sense-class', 'Lesson and learn', 'Pair 课 (lesson, class) with 学 (to learn, study).', ['课', '学']),
    wordStep('study-senses', 'sense-know', 'Know and correct', 'Hear 知道 (to know) and 对 (correct, right).', ['知道', '对']),
    wordStep('study-senses', 'sense-see', 'Can and see clearly', 'Combine 能 (can, be able to) with 看见 (to see, catch sight of).', ['能', '看见']),
    wordStep('study-senses', 'sense-hear', 'Hear clearly and briefly', 'Pair 听见 (to hear) with 一下 (a bit, briefly).', ['听见', '一下']),
    wordStep('study-senses', 'sense-some1', 'Some and a little bit', 'Contrast 有的 (some) with 有点儿 (a little bit, slightly).', ['有的', '有点儿']),
    wordStep('study-senses', 'sense-some2', 'Several and illness', 'Hear 有些 (some, several) and 病 (illness, sick).', ['有些', '病']),
    wordStep('study-senses', 'sense-sleep', 'Sleep and I', 'Hear 睡 (to sleep) and review 我 (I, me).', ['睡', '我']),
    wordStep('study-senses', 'sense-listen', 'You and listen', 'Review 你 (you) and 听 (to listen).', ['你', '听']),
    wordStep('study-senses', 'sense-rest', 'Look and rest', 'Review 看 (to look, read) and 休息 (to rest).', ['看', '休息']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Report how your Chinese study is going', 'Ask if a classmate can see the characters and hear the lesson, then reply with 有的, 有些, and 有点儿病 before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What matches 有些 (several)?', 'rest', { clip: '04' }),
    question('quiz-read', 'What matches 有点儿病 (a little sick)?', 'rest', { board: '有的　听见课\n有些　看见字\n有点儿病　睡一下休息' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What matches 有点儿病 (a little sick)?', 'hear', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What matches 有的 (some)?', 'hear', { board: '有的　听见课\n有些　睡一下休息\n有点儿病　看见字' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What matches 有的 (some)?', 'rest', { clip: '06' }),
    question('review-read', 'What matches 有些 (several)?', 'see', { board: '有的　睡一下休息\n有些　看见字\n有点儿病　听见课' }),
  ],
};
