import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-school-2-1';
const hear = 'objective:hsk2-school:hear-school-task';
const read = 'objective:hsk2-school:read-school-board';
export const hsk2SchoolReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听高中教室指令', label: 'Match a directional cue to the right classroom item by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读高中教室牌', label: 'Find the study item paired with a directional cue on a high school board' },
] as const;

const tasks = {
  notebook: 'Notebook (本子)',
  vocab: 'Vocabulary (词)',
  exam: 'Exam (考试)',
} as const;
type SchoolTask = keyof typeof tasks;
const choices = Object.entries(tasks).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, task: SchoolTask, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-school-task' : 'read-school-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-school:' + source.clip } : { notice: { heading: 'Harbor school board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: task,
  };
}

const lines = [
  { id: 'ask', text: '高中开学！一班教室进来、进去，教本子、词、题，考考试懂！', pinyin: 'Gāozhōng kāixué! Yī bān jiàoshì jìnlái, jìnqù, jiāo běnzi, cí, tí, kǎo kǎoshì dǒng!', translation: 'High school starts! Class 1 comes in and goes into the classroom to teach notebooks, words, and questions so everyone understands the exam!', audioId: 'dialogue:hsk2-school:01' },
  { id: 'reply', text: '进教室过来！出教室出来、出去，二班考试懂题！', pinyin: 'Jìn jiàoshì guòlái! Chū jiàoshì chūlái, chūqù, èr bān kǎoshì dǒng tí!', translation: 'Enter the classroom and come over! Step out, come out, and go out; Class 2 understands the exam questions!', audioId: 'dialogue:hsk2-school:02' },
];
const exchange = contextStep('ask-hsk2-school', 'Join high school, classes and directional moves', 'Listen for 进来 (coming in), 出去 (going out), and 过来 (coming over) paired with 本子 (notebook), 词 (vocabulary), and 考试 (exam).', { lines });
const example = contextStep('school-board-example', 'Read the harbor school board', 'Tap the ivory classroom board. Each row pairs a movement cue (进来, 出去, 过来) with a study item.', {
  notice: { heading: 'Harbor school board', detail: '进来　本子\n出去　词\n过来　考试' },
});
const listen = contextStep('listen', 'Hear which study item fits each movement cue', 'Play the voice and select the study item paired with the movement asked for.', {
  practice: question('practice-hear', 'What goes with going out?', 'vocab', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor school board', 'Open the school board and choose the item paired with the movement asked for.', {
  practice: question('practice-read', 'What goes with coming over?', 'exam', { board: '进来　本子\n出去　词\n过来　考试' }),
});

export const hsk2School: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-school', chapterTitle: 'Harbor High School & Hall', chapterNumber: 22,
  title: 'Join high school, classes and directional moves', objective: 'Talk about high school classes and tests (高中, 班, 教室, 开学, 教, 本子, 词, 题, 考, 考试, 懂) with directional complements (出, 出来, 出去, 进, 进来, 进去, 过来).',
  prerequisiteLessonIds: ['hsk2-home-2-1'],
  resultText: 'You paired harbor high school directional cues with notebooks, vocabulary, and exams by ear and on the school board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-school', 'sc-high', 'High school and class', 'Hear 高中 (high school) and 班 (class, squad).', ['高中', '班']),
    wordStep('hsk2-school', 'sc-room', 'Classroom and start term', 'Hear 教室 (classroom) and 开学 (start of school term).', ['教室', '开学']),
    wordStep('hsk2-school', 'sc-teach', 'Teach and notebook', 'Hear 教 (to teach) and tap the bound 本子 (notebook).', ['教', '本子']),
    wordStep('hsk2-school', 'sc-vocab', 'Word and exam question', 'Tap the lexicon cards for 词 (word) and hear 题 (exam question).', ['词', '题']),
    wordStep('hsk2-school', 'sc-exam', 'Test and exam', 'Hear 考 (to test) and tap the sealed scroll for 考试 (exam).', ['考', '考试']),
    wordStep('hsk2-school', 'sc-know', 'Understand and go out', 'Hear 懂 (to understand) and 出 (to go out, exit).', ['懂', '出']),
    wordStep('hsk2-school', 'sc-out', 'Come out and go out', 'Contrast 出来 (come out toward speaker) with 出去 (go out away).', ['出来', '出去']),
    wordStep('hsk2-school', 'sc-enter', 'Enter and come in', 'Pair 进 (to enter) with 进来 (come in toward speaker).', ['进', '进来']),
    wordStep('hsk2-school', 'sc-over', 'Go in and come over', 'Compare 进去 (go in away) with 过来 (come over here).', ['进去', '过来']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Give classroom directions on the first day of high school', 'Welcome Class 1 into the classroom with 进来, review notebooks and words, and prepare for exams before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What goes with coming in?', 'exam', { clip: '04' }),
    question('quiz-read', 'What goes with going out?', 'notebook', { board: '进来　词\n出去　本子\n过来　考试' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What goes with coming over?', 'notebook', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What goes with coming in?', 'exam', { board: '进来　考试\n出去　词\n过来　本子' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What goes with going out?', 'exam', { clip: '06' }),
    question('review-read', 'What goes with coming over?', 'notebook', { board: '进来　词\n出去　考试\n过来　本子' }),
  ],
};
