import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'workshop-1-2';
const hear = 'objective:work-jobs:hear-work-schedule';
const read = 'objective:work-jobs:read-work-board';
export const workJobsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听职业与作息', label: 'Match a work schedule detail to its spoken occupation' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读职业日程', label: 'Find an occupation by work schedule on a workshop board' },
] as const;

const jobs = {
  teacher: 'Teacher',
  doctor: 'Doctor',
  office: 'Company staff',
} as const;
type Job = keyof typeof jobs;
const choices = Object.entries(jobs).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, job: Job, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-work-schedule' : 'read-work-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:work-jobs:' + source.clip } : { notice: { heading: 'Work schedule', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: job,
  };
}

const lines = [
  { id: 'ask', text: '女士，现在正在上班吗？觉得工作忙吗？', pinyin: 'Nǚshì, xiànzài zhèngzài shàngbān ma? Juéde gōngzuò máng ma?', translation: 'Ma’am, are you at work right now? Do you feel busy with work?', audioId: 'dialogue:work-jobs:01' },
  { id: 'reply', text: '先生，白天上班三小时，现在正在做老师，半小时下班。上班时候非常忙，非常爱做老师。', pinyin: 'Xiānsheng, báitiān shàngbān sān xiǎoshí, xiànzài zhèngzài zuò lǎoshī, bàn xiǎoshí xiàbān. Shàngbān shíhou fēicháng máng, fēicháng ài zuò lǎoshī.', translation: 'Sir, I work three hours in the daytime, am teaching right now, and finish in half an hour. Work time is very busy, and I love being a teacher very much.', audioId: 'dialogue:work-jobs:02' },
];
const exchange = contextStep('ask-work-jobs', 'Ask about work hours and feelings', 'Listen for 现在正在上班 (working right now), 白天上班三小时, 半小时下班, and 非常爱做老师.', { lines });
const example = contextStep('job-board-example', 'Read the occupation schedule board', 'Tap the ivory workshop board. Each row pairs a schedule detail with an occupation.', {
  notice: { heading: 'Work schedule', detail: '白天上班三小时　老师\n现在正在上班　医生\n半小时下班　公司工作' },
});
const listen = contextStep('listen', 'Hear each worker’s daily schedule', 'Play the voice and select the occupation paired with the schedule detail asked for.', {
  practice: question('practice-hear', 'Which job is working right now?', 'doctor', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the occupation schedule board', 'Open the workshop schedule board and choose the occupation paired with the schedule asked for.', {
  practice: question('practice-read', 'Which job finishes in half an hour?', 'office', { board: '白天上班三小时　老师\n现在正在上班　医生\n半小时下班　公司工作' }),
});

export const workJobs: LessonDefinition = {
  id, version: 1, chapterId: 'workshop', chapterTitle: 'Workshop', chapterNumber: 15,
  title: 'Describe jobs and work schedules', objective: 'Describe occupations, daily work hours, shift status and job preferences by ear and on a schedule board.',
  prerequisiteLessonIds: ['workshop-1-1'],
  resultText: 'You matched occupations and daily work schedules by ear and on the workshop schedule board. Both skills will return in review.',
  learningSteps: [
    wordStep('work-jobs', 'jobs-people', 'Address a colleague politely', 'Hear 先生 (sir, Mr.) and 女士 (ma’am, Ms.).', ['先生', '女士']),
    wordStep('work-jobs', 'jobs-shifts', 'Start and finish work', 'Pair 上班 (go to work) with 下班 (get off work).', ['上班', '下班']),
    wordStep('work-jobs', 'jobs-now', 'Right now and in progress', 'Combine 现在 (now) with 正在 (in the middle of doing) to say 现在正在上班.', ['现在', '正在']),
    wordStep('work-jobs', 'jobs-daytime', 'Daytime and when', 'Hear 白天 (daytime) and 时候 (time, when).', ['白天', '时候']),
    wordStep('work-jobs', 'jobs-hours', 'Hours and half an hour', 'Combine 小时 (hour) with 半 (half) to say 三小时 and 半小时.', ['小时', '半']),
    wordStep('work-jobs', 'jobs-feel', 'Share how work feels', 'Hear 觉得 (to feel, think) and 非常 (very, extremely).', ['觉得', '非常']),
    wordStep('work-jobs', 'jobs-love', 'Love doing a job', 'Pair 爱 (to love) with 做 (to do, be) to say 非常爱做老师.', ['爱', '做']),
    wordStep('work-jobs', 'jobs-roles', 'Teacher and doctor', 'Tap the teacher desk for 老师 and the medical chest for 医生.', ['老师', '医生']),
    wordStep('work-jobs', 'jobs-company', 'Company and work', 'Tap the office ledger for 公司 (company) and review 工作 (work).', ['公司', '工作']),
    wordStep('work-jobs', 'jobs-busy', 'Busy and yes-no questions', 'Review 忙 (busy) and 吗 to ask whether work feels busy.', ['忙', '吗']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Describe your workday aloud', 'Ask whether someone is working right now and feels busy, then describe daytime hours, shift status, finishing time and a favorite occupation aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which job finishes in half an hour?', 'office', { clip: '04' }),
    question('quiz-read', 'Which job works three hours in the daytime?', 'doctor', { board: '白天上班三小时　医生\n现在正在上班　公司工作\n半小时下班　老师' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which job works three hours in the daytime?', 'office', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which job is working right now?', 'teacher', { board: '白天上班三小时　公司工作\n现在正在上班　老师\n半小时下班　医生' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which job works three hours in the daytime?', 'teacher', { clip: '06' }),
    question('review-read', 'Which job finishes in half an hour?', 'teacher', { board: '白天上班三小时　公司工作\n现在正在上班　医生\n半小时下班　老师' }),
  ],
};
