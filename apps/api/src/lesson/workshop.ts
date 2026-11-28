import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'workshop';
const id = 'workshop-1-1';
const audio = (clip: string) => `dialogue:workshop:${clip}`;
const hear = 'objective:workshop:hear-workplace';
const read = 'objective:workshop:read-shift';
const workplaces = { school: '学校', hospital: '医院', company: '公司' } as const;
const parents = { mother: '妈妈', father: '爸爸' } as const;
const periods = { morning: '上午', afternoon: '下午' } as const;
type Place = keyof typeof workplaces;
type Parent = keyof typeof parents;
type Shift = readonly [Parent, keyof typeof periods, Place];
const choices = [{ id: 'school', label: 'School' }, { id: 'hospital', label: 'Hospital' }, { id: 'company', label: 'Company' }];
const choiceIds = choices.map(({ id }) => id);

export const workshopReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '在学校 / 在医院 / 在公司', label: 'Hear where a family member works' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '妈妈 / 爸爸 / 上午 / 下午', label: 'Read a workplace for a particular shift' },
] as const;

function listening(key: string, clip: string, parent: Parent, place: Place): ContextQuestion {
  return { id: `${id}@1/${key}`, objectiveId: 'hear-workplace', targetAtomId: hear, skill: 'hear', presentation: 'audio-choice',
    prompt: `Where does the speaker’s ${parent} work?`, audioId: audio(clip), choices, choiceIds, correctChoiceId: place };
}

function roster(key: string, shifts: [Shift, Shift, Shift], index: 0 | 1 | 2): ContextQuestion {
  const [parent, period, place] = shifts[index];
  const detail = shifts.map(([person, time, site]) => [parents[person], periods[time], workplaces[site]].join('　')).join('\n');
  return { id: `${id}@1/${key}`, objectiveId: 'read-shift', targetAtomId: read, skill: 'recognize', presentation: 'reading-choice',
    prompt: `Where does the ${parent} work in the ${period}?`, notice: { heading: 'Family work schedule', detail },
    choices, choiceIds, correctChoiceId: place };
}

const places = wordStep(chapter, 'work-places', 'Explore two workplaces',
  'Tap the school with the bell, then the hospital with the medical cross. Listen to the name of each workplace.', ['学校', '医院']);
const work = wordStep(chapter, 'work-office', 'Visit the company office',
  'Tap the office building to hear “company.” Listen to gōngzuò, the word for work.', ['公司', '工作']);
const where = wordStep(chapter, 'work-where', 'Ask where someone works',
  'Listen to zài and nǎr. Together they ask “at what place?”', ['在', '哪儿']);
const people = wordStep(chapter, 'work-people', 'Ask and answer',
  'Use nǐ to ask someone a question. Start with wǒ when you answer for yourself.', ['你', '我']);
const role = wordStep(chapter, 'work-role', 'Introduce a doctor',
  'Use shì before a job title. Wǒ shì yīshēng means “I am a doctor.”', ['是', '医生']);
const family = wordStep(chapter, 'work-family', 'Listen for the family member',
  'Each speaker mentions two people. Listen for māma or bàba before the workplace.', ['妈妈', '爸爸']);
const time = wordStep(chapter, 'work-shifts', 'Read morning and afternoon shifts',
  'A person can work at different places during the day. Match both the family member and the time.', ['上午', '下午']);
const model: LessonLearningStep = {
  id: 'work-model', kind: 'example', title: 'Ask where a visitor works', references: [], showCharacters: false,
  text: 'Listen to the short exchange. The visitor gives a job title, then a workplace.',
  lines: [
    { id: 'question', text: '你在哪儿工作？', pinyin: 'Nǐ zài nǎr gōngzuò?', translation: 'Where do you work?', audioId: audio('01') },
    { id: 'reply', text: '我是医生。我在医院工作。', pinyin: 'Wǒ shì yīshēng. Wǒ zài yīyuàn gōngzuò.', translation: 'I am a doctor. I work at a hospital.', audioId: audio('02') },
  ],
};
const hearPractice: LessonLearningStep = {
  id: 'work-listen', kind: 'practice', title: 'Find the workplace by ear', references: [], showCharacters: false,
  text: 'Listen to both people’s workplaces. Tap the building for the person in the question.',
  practice: listening('practice-hear', '03', 'father', 'hospital'),
};
const readPractice: LessonLearningStep = {
  id: 'work-read', kind: 'practice', title: 'Consult the shift board', references: [], showCharacters: false,
  text: 'Open the shift board. Read across the row for the requested person and time, then select their building.',
  practice: roster('practice-read', [['mother', 'afternoon', 'hospital'], ['father', 'morning', 'company'], ['mother', 'morning', 'school']], 2),
};
const quizShifts: [Shift, Shift, Shift] = [['mother', 'afternoon', 'school'], ['father', 'afternoon', 'hospital'], ['father', 'morning', 'company']];

export const workshop: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 15, chapterTitle: 'Workshop', title: 'Find the right workplace',
  prerequisiteLessonIds: ['school-yard-1-1'], objective: 'Hear where someone works and find the workplace for a particular shift.',
  resultText: 'You followed a family’s spoken work information and read a shift board. Both skills will return in review.',
  learningSteps: [places, work, where, people, role, family, time, model, hearPractice, readPractice, {
    ...model, id: 'work-speak', title: 'Introduce yourself at the workshop',
    text: 'Ask the model question aloud. Choose a building, then answer as someone who works there.',
  }],
  quiz: [listening('quiz-hear', '04', 'father', 'company'), roster('quiz-read', quizShifts, 1)],
  corrections: [
    { steps: [family, { ...hearPractice, id: 'work-rehear', practice: listening('retry-hear', '04', 'father', 'company') }],
      question: listening('correct-hear', '05', 'mother', 'hospital') },
    { steps: [time, { ...readPractice, id: 'work-reread', practice: roster('retry-read', quizShifts, 1) }],
      question: roster('correct-read', [['mother', 'morning', 'company'], ['mother', 'afternoon', 'school'], ['father', 'morning', 'hospital']], 0) },
  ],
  reviews: [listening('review-hear', '06', 'mother', 'company'),
    roster('review-read', [['father', 'morning', 'hospital'], ['mother', 'afternoon', 'company'], ['father', 'afternoon', 'school']], 2)],
};
