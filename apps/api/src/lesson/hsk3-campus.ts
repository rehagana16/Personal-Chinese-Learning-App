import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-academy-3-1';
const hear = 'objective:hsk3-campus:hear-campus-item';
const read = 'objective:hsk3-campus:read-campus-board';
export const hsk3CampusReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听校园图书馆学习', label: 'Match principal, class, or after-school cues to library e-book, notebook, or homework by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读校园图书馆牌', label: 'Find the study resource paired with a campus cue on a peaks academy board' },
] as const;

const resources = {
  library: 'Library e-book (图书馆电子书)',
  notes: 'Notebook & pencil (笔记本铅笔)',
  homework: 'Textbook & homework (课本作业)',
} as const;
type CampusResource = keyof typeof resources;
const choices = Object.entries(resources).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, resource: CampusResource, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-campus-item' : 'read-campus-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-campus:' + source.clip } : { notice: { heading: 'Peaks academy board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: resource,
  };
}

const lines = [
  { id: 'ask', text: '初中校园、校长、一班级、二年级、三学期！室黑板课本，留学留学生放学图书馆电子书！', pinyin: 'Chūzhōng xiàoyuán, xiàozhǎng, yī bānjí, èr niánjí, sān xuéqī! Shì hēibǎn kèběn, liúxué liúxuéshēng fàngxué túshūguǎn diànzǐshū!', translation: 'Middle-school campus, principal, class, grade, and term! Classroom blackboard and textbooks, while exchange students read library e-books after school!', audioId: 'dialogue:hsk3-campus:01' },
  { id: 'reply', text: '笔记本、笔记、铅笔、三页纸作业！', pinyin: 'Bǐjìběn, bǐjì, qiānbǐ, sān yè zhǐ zuòyè!', translation: 'Notebooks, study notes, pencils, and three pages of paper homework!', audioId: 'dialogue:hsk3-campus:02' },
];
const exchange = contextStep('ask-hsk3-campus', 'Study on campus, take notes and use the library', 'Listen for 校长 (principal), 班级 (class), and 放学 (after school) paired with 图书馆电子书 (library e-book), 笔记本铅笔 (notebook and pencil), and 课本作业 (textbook and homework).', { lines });
const example = contextStep('campus-board-example', 'Read the peaks academy board', 'Tap the ivory academy board. Each row pairs a campus cue (校长, 班级, 放学) with its study resource.', {
  notice: { heading: 'Peaks academy board', detail: '校长　图书馆电子书\n班级　笔记本铅笔\n放学　课本作业' },
});
const listen = contextStep('listen', 'Hear which resource matches each campus cue', 'Play the voice and select the resource paired with the cue asked for.', {
  practice: question('practice-hear', 'What does the class use?', 'notes', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks academy board', 'Open the academy board and choose the resource listed for the cue asked for.', {
  practice: question('practice-read', 'What is for after school?', 'homework', { board: '校长　图书馆电子书\n班级　笔记本铅笔\n放学　课本作业' }),
});

export const hsk3Campus: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-campus', chapterTitle: 'Peaks Academy & Library', chapterNumber: 31,
  title: 'Study on campus, take notes and use the library', objective: 'Navigate school life, libraries, and study tools using 校园, 校长, 班级, 年级, 初中, 学期, 放学, 留学, 留学生, 图书馆, 黑板, 室, 课本, 电子书, 笔记, 笔记本, 铅笔, 纸, 页, and 作业.',
  prerequisiteLessonIds: ['hsk3-arena-3-1'],
  resultText: 'You matched Peaks Academy cues to library e-books, notebooks and pencils, and textbooks and homework by ear and on the academy board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-campus', 'cm-yard', 'Campus and principal', 'Hear 校园 (campus) and 校长 (principal, headmaster).', ['校园', '校长']),
    wordStep('hsk3-campus', 'cm-grade', 'Class and grade level', 'Pair 班级 (class, homeroom) with 年级 (grade, year).', ['班级', '年级']),
    wordStep('hsk3-campus', 'cm-term', 'Middle school and semester', 'Hear 初中 (junior middle school) and 学期 (semester, term).', ['初中', '学期']),
    wordStep('hsk3-campus', 'cm-abroad', 'School dismissal and study abroad', 'Pair 放学 (finish school for the day) with 留学 (study abroad).', ['放学', '留学']),
    wordStep('hsk3-campus', 'cm-lib', 'Exchange student and library', 'Hear 留学生 (international student) and tap the slate reader for 图书馆 (library).', ['留学生', '图书馆']),
    wordStep('hsk3-campus', 'cm-board', 'Blackboard and room', 'Pair 黑板 (blackboard) with 室 (room, office suffix).', ['黑板', '室']),
    wordStep('hsk3-campus', 'cm-ebook', 'Textbook and e-book', 'Tap the bound 课本 (textbook) and 电子书 (e-book).', ['课本', '电子书']),
    wordStep('hsk3-campus', 'cm-notes', 'Notes and notebook', 'Tap the jade 笔记本 (notebook) and hear 笔记 (notes).', ['笔记', '笔记本']),
    wordStep('hsk3-campus', 'cm-paper', 'Pencil and paper', 'Pair 铅笔 (pencil) with 纸 (paper).', ['铅笔', '纸']),
    wordStep('hsk3-campus', 'cm-hw', 'Page and homework', 'Hear 页 (page) and 作业 (homework, assignment).', ['页', '作业']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Tour Peaks Academy and check after-school study gear', 'Introduce the campus, principal, classes, library e-books, notebooks, pencils, and three pages of homework before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What does the principal recommend?', 'homework', { clip: '04' }),
    question('quiz-read', 'What does the principal recommend?', 'notes', { board: '校长　笔记本铅笔\n班级　图书馆电子书\n放学　课本作业' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is for after school?', 'library', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What does the class use?', 'notes', { board: '校长　课本作业\n班级　笔记本铅笔\n放学　图书馆电子书' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What does the class use?', 'homework', { clip: '06' }),
    question('review-read', 'What is for after school?', 'library', { board: '校长　笔记本铅笔\n班级　课本作业\n放学　图书馆电子书' }),
  ],
};
