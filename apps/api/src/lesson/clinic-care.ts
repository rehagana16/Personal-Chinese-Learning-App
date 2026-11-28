import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'clinic-1-2';
const hear = 'objective:clinic-care:hear-advice';
const read = 'objective:clinic-care:read-care-note';
export const clinicCareReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听叮嘱慰问', label: 'Understand medical advice, reassurance and a visit offer by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读叮嘱便条', label: 'Identify advised care in a short clinic or friend note' },
] as const;

const advice = {
  doctor: 'See a doctor',
  sleep: 'Get more sleep',
  water: 'Drink more water',
} as const;
type Advice = keyof typeof advice;
const choices = Object.entries(advice).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, action: Advice, source: { clip: string } | { note: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-advice' : 'read-care-note',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: listening ? 'What does the doctor or friend advise doing?' : 'What does the care note advise doing?',
    ...(listening ? { audioId: 'dialogue:clinic-care:' + source.clip } : { notice: { heading: 'Care note', detail: source.note } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: action,
  };
}

const lines = [
  { id: 'friend', text: '你生病了，晚上我去看你。', pinyin: 'Nǐ shēngbìng le, wǎnshang wǒ qù kàn nǐ.', translation: 'You are ill; I will come visit you this evening.', audioId: 'dialogue:clinic-care:01' },
  { id: 'advice', text: '没事，不要工作，多喝水，多睡觉吧。', pinyin: 'Méishì, búyào gōngzuò, duō hē shuǐ, duō shuìjiào ba.', translation: 'It is all right; do not work, drink more water and get more sleep.', audioId: 'dialogue:clinic-care:02' },
];
const exchange = contextStep('comfort-friend', 'Comfort a sick friend', 'Listen to 晚上我去看你 for an offer to visit and 没事，不要工作，多…吧 for reassurance and advice.', { lines });
const example = contextStep('care-note-example', 'Read a care note', 'Tap the ivory care note. Look for 不要 (do not) and 多…吧 or 去…吧 for the advised action.', {
  notice: { heading: 'Care note', detail: '没事，不要工作，多喝水吧。' },
});
const listen = contextStep('listen', 'Follow spoken care advice', 'Play the voice and select the care action recommended to the patient.', {
  practice: question('practice-hear', 'sleep', { clip: '03' }),
});
const noteStep = contextStep('read', 'Read the care note', 'Open the care note and select the action advised for recovery.', {
  practice: question('practice-read', 'doctor', { note: '你生病了，不要工作，去看病吧。' }),
});

export const clinicCare: LessonDefinition = {
  id, version: 1, chapterId: 'clinic', chapterTitle: 'Clinic', chapterNumber: 11,
  title: 'Give advice and comfort a friend', objective: 'Understand reassurance, simple medical advice and offers to visit a sick friend in speech and short care notes.',
  prerequisiteLessonIds: ['clinic-1-1'],
  resultText: 'You understood reassurance, medical advice and visit offers by ear and in short care notes. Both skills will return in review.',
  learningSteps: [
    wordStep('clinic-care', 'care-ill', 'Fall ill and see a doctor', 'Hear 生病 (to fall ill) and 看病 (to see a doctor for treatment).', ['生病', '看病']),
    wordStep('clinic-care', 'care-comfort', 'Reassure and say don’t', 'Use 没事 to reassure someone and 不要 to tell them not to overwork.', ['没事', '不要']),
    wordStep('clinic-care', 'care-advice', 'Suggest doing more', 'Pair 多 before a verb with 吧 at the end to give warm advice.', ['多', '吧']),
    wordStep('clinic-care', 'care-sleep', 'Sleep and visit', 'Tap the pillow for 睡觉 (sleep) and hear 看 (to visit someone).', ['睡觉', '看']),
    wordStep('clinic-care', 'care-evening', 'Evening and work', 'Hear 晚上 (evening) and review 工作 (work) after 不要.', ['晚上', '工作']),
    wordStep('clinic-care', 'care-drink', 'Drink water', 'Review 喝 and 水 together in 多喝水吧.', ['喝', '水']),
    wordStep('clinic-care', 'care-move', 'Go and change of state', 'Combine 去 with 看病 or 看你, and 了 after 生病.', ['去', '了']),
    wordStep('clinic-care', 'care-people', 'Offer to visit', 'Review 我 and 你 for 晚上我去看你.', ['我', '你']),
    exchange, example, listen, noteStep,
    contextStep('speak', 'Offer a visit and give advice', 'Offer to visit a sick friend this evening, then reassure them and give care advice aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'water', { clip: '04' }),
    question('quiz-read', 'sleep', { note: '没事，晚上不要工作，多睡觉吧。' }),
  ],
  corrections: [
    { question: question('correct-hear', 'doctor', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'water', { note: '没事，不要工作，多喝水吧。晚上我去看你。' }), steps: [example, noteStep] },
  ],
  reviews: [
    question('review-hear', 'sleep', { clip: '06' }),
    question('review-read', 'doctor', { note: '你生病了，去看病吧。晚上我去看你。' }),
  ],
};
