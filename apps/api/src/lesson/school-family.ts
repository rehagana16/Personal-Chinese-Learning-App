import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'introductions-1-4';
const hear = 'objective:school-family:hear-relative';
const read = 'objective:school-family:read-relative';
export const familyReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听家人', label: 'Hear who a classmate is introducing' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读家人', label: 'Identify a relative in a family note' },
] as const;

const relatives = { 爸爸: 'Dad', 妈妈: 'Mom', 哥哥: 'Older brother', 姐姐: 'Older sister', 弟弟: 'Younger brother', 妹妹: 'Younger sister' };
type Relative = keyof typeof relatives;
const choices = Object.entries(relatives).map(([id, label]) => ({ id, label }));
function familyNote(detail: string) {
  return { heading: 'Family note', detail };
}
function question(key: string, distance: 'nearby' | 'farther away', answer: Relative, stimulus: { clip: string } | { note: string }): ContextQuestion {
  const listening = 'clip' in stimulus;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-relative' : 'read-relative',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: 'Which relative is ' + distance + '?',
    ...(listening ? { audioId: 'dialogue:school-family:' + stimulus.clip } : { notice: familyNote(stimulus.note) }),
    choices, choiceIds: choices.map(choice => choice.id), correctChoiceId: answer,
  };
}

const lines = [
  { id: 'ask', text: '这是谁？', pinyin: 'Zhè shì shuí?', translation: 'Who is this?', audioId: 'dialogue:school-family:01' },
  { id: 'reply', text: '这是我的姐姐。', pinyin: 'Zhè shì wǒ de jiějie.', translation: 'This is my older sister.', audioId: 'dialogue:school-family:02' },
];
const exchange = contextStep('exchange', 'Meet the family', 'Play the question and reply. Listen for the family word after 我的.', { lines });
const example = contextStep('note', 'Open the family note', 'Your classmate uses 这 for the person nearby and 那 for the one farther away. Read both sentences.', {
  notice: familyNote('这是我的姐姐。那是我的弟弟。'),
});
const listenPractice = contextStep('listen', 'Listen for this person', 'Listen for 这 and the family word that follows it.', {
  practice: question('practice-hear', 'nearby', '弟弟', { clip: '03' }),
});
const readPractice = contextStep('read', 'Find that person in the note', 'Open the note. The sentence starting with 那 points to the person farther away.', {
  practice: question('practice-read', 'farther away', '爸爸', { note: '这是我的哥哥。那是我的爸爸。' }),
});

export const schoolFamily: LessonDefinition = {
  id, version: 1, chapterId: 'introductions', chapterNumber: 2, chapterTitle: 'Introductions',
  title: 'Introduce your family', objective: 'Ask who someone is and identify a family member in a spoken introduction or a short note.',
  resultText: 'You identified family members by ear and in writing. Both skills will return in review.',
  prerequisiteLessonIds: ['introductions-1-3'],
  learningSteps: [
    wordStep('school-family', 'point', 'Point to this or that', 'Use the first word for someone nearby and the second for someone farther away.', ['这', '那']),
    wordStep('school-family', 'who', 'Ask who it is', 'Hear the word for “is,” then the question word for “who.”', ['是', '谁']),
    wordStep('school-family', 'mine', 'Say “my”', 'Put these two words together to say “my.”', ['我', '的']),
    wordStep('school-family', 'parents', 'Meet the parents', 'Listen to each family word and repeat it.', ['爸爸', '妈妈']),
    wordStep('school-family', 'older', 'Meet the older siblings', 'Compare older brother and older sister.', ['哥哥', '姐姐']),
    wordStep('school-family', 'younger', 'Meet the younger siblings', 'Compare younger brother and younger sister.', ['弟弟', '妹妹']),
    exchange, example, listenPractice, readPractice,
    contextStep('speak', 'Take both parts', 'Ask who the nearby person is. Then introduce a real or imagined relative. Replay the model and try another family word.', { lines }),
  ],
  quiz: [question('quiz-hear', 'farther away', '妹妹', { clip: '04' }), question('quiz-read', 'nearby', '姐姐', { note: '那是我的妹妹。这是我的姐姐。' })],
  corrections: [
    { question: question('correct-hear', 'nearby', '姐姐', { clip: '05' }), steps: [exchange, listenPractice] },
    { question: question('correct-read', 'farther away', '哥哥', { note: '那是我的哥哥。这是我的弟弟。' }), steps: [example, readPractice] },
  ],
  reviews: [question('review-hear', 'farther away', '哥哥', { clip: '06' }), question('review-read', 'nearby', '妈妈', { note: '这是我的妈妈。那是我的爸爸。' })],
};
