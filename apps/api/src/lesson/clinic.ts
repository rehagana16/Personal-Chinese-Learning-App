import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'clinic';
const id = 'clinic-1-1';
const hear = 'objective:clinic:hear-wish';
const read = 'objective:clinic:read-plan';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;
const choices = [{ id: 'doctor', label: 'See a doctor' }, { id: 'rest', label: 'Rest' }, { id: 'water', label: 'Drink water' }];
const actions = { doctor: '看医生', rest: '休息', water: '喝水' } as const;
type Action = keyof typeof actions;
type Period = 'morning' | 'afternoon';

export const clinicReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '我想 / 你想', label: 'Hear what the speaker wants to do at the clinic' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '上午 / 下午', label: 'Read one activity on a patient’s daily plan' },
] as const;

function wish(key: string, clip: string, action: Action): ContextQuestion {
  return {
    id: `${id}@1/${key}`, objectiveId: 'hear-wish', targetAtomId: hear, skill: 'hear', presentation: 'audio-choice',
    prompt: 'What does the speaker want to do?', audioId: audio(clip),
    choices, choiceIds: choices.map((c) => c.id), correctChoiceId: action,
  };
}

function note(key: string, period: Period, plan: Record<Period, Action>): ContextQuestion {
  const detail = (Object.keys(plan) as Period[]).map((time) =>
    (time === 'morning' ? '上午' : '下午') + '　' + actions[plan[time]]).join('\n');
  return {
    id: `${id}@1/${key}`, objectiveId: 'read-plan', targetAtomId: read, skill: 'recognize', presentation: 'reading-choice',
    prompt: `What does the patient plan to do in the ${period}?`, notice: { heading: 'Patient’s plan', detail },
    choices, choiceIds: choices.map((c) => c.id), correctChoiceId: plan[period],
  };
}

const visit = wordStep(chapter, 'clinic-visit', 'Meet the doctor and find the bed',
  'Tap the doctor to hear “see a doctor.” Tap the bed to hear “rest.”', ['看医生', '休息']);
const illness = wordStep(chapter, 'clinic-illness', 'Say how you feel',
  'Tap the glass to hear “drink water.” Listen to the second phrase for telling someone you have fallen ill.', ['喝水', '生病了']);
const people = wordStep(chapter, 'clinic-people', 'Listen for who is speaking',
  'Say the word for yourself, then the word for the person you are talking to.', ['我', '你']);
const intent = wordStep(chapter, 'clinic-intent', 'Turn a wish into a question',
  'Put xiǎng before an action to say what you want to do. Add ma at the end to ask a yes-or-no question.', ['想', '吗']);
const times = wordStep(chapter, 'clinic-times', 'Read the two parts of a day',
  'Review the time words from Village Station. The first character tells you which part of the day to look for.', ['上午', '下午']);
const model: LessonLearningStep = {
  id: 'clinic-model', kind: 'example', title: 'Talk to a friend', references: [], showCharacters: false,
  text: 'The friend offers a rest. Listen for what the patient wants to do instead.',
  lines: [
    { id: 'friend', text: '你想休息吗？', pinyin: 'Nǐ xiǎng xiūxi ma?', translation: 'Would you like to rest?', audioId: audio('01') },
    { id: 'patient', text: '我生病了，想看医生。', pinyin: 'Wǒ shēngbìng le, xiǎng kàn yīshēng.', translation: 'I’m ill and would like to see a doctor.', audioId: audio('02') },
  ],
};
const listen: LessonLearningStep = {
  id: 'clinic-listen', kind: 'practice', title: 'Hear the patient’s wish', references: [], showCharacters: false,
  text: 'One person mentions two actions. Listen for the action after wǒ xiǎng and tap its model.',
  practice: wish('practice-hear', '03', 'rest'),
};
const clipboard: LessonLearningStep = {
  id: 'clinic-note', kind: 'practice', title: 'Open the patient’s plan', references: [], showCharacters: false,
  text: 'Tap the clipboard. Read the line for the part of the day in the question and choose the matching model.',
  practice: note('practice-read', 'morning', { afternoon: 'rest', morning: 'water' }),
};

export const clinic: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 11, chapterTitle: 'Clinic', title: 'Visit the clinic',
  objective: 'Hear what someone wants to do when ill and read an activity on their plan.',
  prerequisiteLessonIds: ['market-1-1'], resultText: 'You understood a patient’s wish and read their plan. Both skills will return in review.',
  learningSteps: [visit, illness, people, intent, times, model, listen, clipboard, {
    ...model, id: 'clinic-speak', title: 'Take the patient’s turn',
    text: 'Say that you are ill and would like to see a doctor. Compare your answer with the patient. Then ask a friend if they would like some water.',
  }],
  quiz: [wish('quiz-hear', '04', 'doctor'), note('quiz-read', 'afternoon', { morning: 'water', afternoon: 'rest' })],
  corrections: [
    { steps: [people, { ...listen, id: 'clinic-listen-again', practice: wish('retry-hear', '04', 'doctor') }],
      question: wish('correct-hear', '05', 'water') },
    { steps: [times, { ...clipboard, id: 'clinic-note-again', practice: note('retry-read', 'afternoon', { morning: 'water', afternoon: 'rest' }) }],
      question: note('correct-read', 'morning', { afternoon: 'water', morning: 'doctor' }) },
  ],
  reviews: [wish('review-hear', '06', 'rest'), note('review-read', 'afternoon', { morning: 'doctor', afternoon: 'water' })],
};
