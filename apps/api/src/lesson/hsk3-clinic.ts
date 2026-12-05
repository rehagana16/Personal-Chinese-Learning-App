import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-clinic-3-1';
const hear = 'objective:hsk3-clinic:hear-wellness-plan';
const read = 'objective:hsk3-clinic:read-wellness-board';
export const hsk3ClinicReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听健康护理安排', label: 'Match fever, cold, or discharge cues to hospital stay, workout, or daily hygiene by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读健康护理牌', label: 'Find the care routine paired with a symptom cue on a citadel clinic board' },
] as const;

const routines = {
  rest: 'Hospital stay (住院)',
  exercise: 'Daily workout (锻炼)',
  care: 'Wash & brush (洗澡刷牙)',
} as const;
type ClinicRoutine = keyof typeof routines;
const choices = Object.entries(routines).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, routine: ClinicRoutine, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-wellness-plan' : 'read-wellness-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-clinic:' + source.clip } : { notice: { heading: 'Citadel clinic board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: routine,
  };
}

const lines = [
  { id: 'ask', text: '关心照顾病人！感冒发烧住院，出院健康锻炼！', pinyin: 'Guānxīn zhàogù bìngrén! Gǎnmào fāshāo zhùyuàn, chūyuàn jiànkāng duànliàn!', translation: 'Care for and look after the patient! Admit for a cold and fever, then exercise for health after discharge!', audioId: 'dialogue:hsk3-clinic:01' },
  { id: 'reply', text: '瘦脸、嘴、耳朵、头发、腿、脚！一牙刷刷牙，洗澡健康！', pinyin: 'Shòu liǎn, zuǐ, ěrduo, tóufa, tuǐ, jiǎo! Yì yáshuā shuā yá, xǐzǎo jiànkāng!', translation: 'Thin face, mouth, ears, hair, legs, and feet! Brush teeth with a toothbrush and bathe to stay healthy!', audioId: 'dialogue:hsk3-clinic:02' },
];
const exchange = contextStep('ask-hsk3-clinic', 'Care for fevers, checkups and daily health', 'Listen for 发烧 (fever), 感冒 (cold), and 出院 (discharge) paired with 住院 (hospital stay), 锻炼 (workout), and 洗澡刷牙 (wash and brush).', { lines });
const example = contextStep('clinic-board-example', 'Read the citadel clinic board', 'Tap the ivory wellness chart. Each row pairs a status cue (发烧, 感冒, 出院) with its care routine.', {
  notice: { heading: 'Citadel clinic board', detail: '发烧　住院\n感冒　洗澡刷牙\n出院　锻炼' },
});
const listen = contextStep('listen', 'Hear which routine matches each wellness cue', 'Play the voice and select the care routine paired with the cue asked for.', {
  practice: question('practice-hear', 'What is advised for a cold?', 'care', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the citadel clinic board', 'Open the clinic board and choose the routine listed for the cue asked for.', {
  practice: question('practice-read', 'What is advised after discharge?', 'exercise', { board: '发烧　住院\n感冒　洗澡刷牙\n出院　锻炼' }),
});

export const hsk3Clinic: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-clinic', chapterTitle: 'Citadel Wellness & Home Clinic', chapterNumber: 28,
  title: 'Care for fevers, checkups and daily health', objective: 'Describe illness, recovery, body parts, and hygiene using 病人, 感冒, 发烧, 住院, 出院, 健康, 锻炼, 照顾, 关心, 瘦, 脸, 嘴, 牙, 耳朵, 头发, 腿, 脚, 洗澡, 牙刷, and 刷.',
  prerequisiteLessonIds: ['hsk3-rail-3-1'],
  resultText: 'You matched Citadel Clinic wellness cues to hospital care, workouts, and daily hygiene by ear and on the clinic board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-clinic', 'cl-cold', 'Patient and cold', 'Hear 病人 (patient) and 感冒 (catch a cold).', ['病人', '感冒']),
    wordStep('hsk3-clinic', 'cl-admit', 'Fever and hospital stay', 'Hear 发烧 (have a fever) and tap the recovery cot for 住院 (be hospitalized).', ['发烧', '住院']),
    wordStep('hsk3-clinic', 'cl-fit', 'Discharge and health', 'Pair 出院 (be discharged) with 健康 (health, healthy).', ['出院', '健康']),
    wordStep('hsk3-clinic', 'cl-care', 'Exercise and look after', 'Tap the jade dumbbells for 锻炼 (exercise) and hear 照顾 (look after).', ['锻炼', '照顾']),
    wordStep('hsk3-clinic', 'cl-slim', 'Care about and slim', 'Pair 关心 (care about) with 瘦 (thin, slim).', ['关心', '瘦']),
    wordStep('hsk3-clinic', 'cl-face', 'Face and mouth', 'Hear 脸 (face) and 嘴 (mouth).', ['脸', '嘴']),
    wordStep('hsk3-clinic', 'cl-ear', 'Tooth and ear', 'Hear 牙 (tooth) and 耳朵 (ear).', ['牙', '耳朵']),
    wordStep('hsk3-clinic', 'cl-hair', 'Hair and leg', 'Pair 头发 (hair) with 腿 (leg).', ['头发', '腿']),
    wordStep('hsk3-clinic', 'cl-bath', 'Foot and bathe', 'Hear 脚 (foot) and tap the porcelain basin for 洗澡 (take a bath/shower).', ['脚', '洗澡']),
    wordStep('hsk3-clinic', 'cl-brush', 'Toothbrush and brush', 'Pair 牙刷 (toothbrush) with 刷 (to brush, scrub).', ['牙刷', '刷']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Review a patient care and wellness routine', 'Check on a patient with a cold or fever, note hospital care and discharge workouts, and list body and brushing hygiene before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is advised for a fever?', 'exercise', { clip: '04' }),
    question('quiz-read', 'What is advised for a fever?', 'care', { board: '发烧　洗澡刷牙\n感冒　住院\n出院　锻炼' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is advised after discharge?', 'rest', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is advised for a cold?', 'care', { board: '发烧　锻炼\n感冒　洗澡刷牙\n出院　住院' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is advised for a cold?', 'exercise', { clip: '06' }),
    question('review-read', 'What is advised after discharge?', 'rest', { board: '发烧　洗澡刷牙\n感冒　锻炼\n出院　住院' }),
  ],
};
