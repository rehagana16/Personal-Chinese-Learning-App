import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-home-2-1';
const hear = 'objective:hsk2-health:hear-care-remedy';
const read = 'objective:hsk2-health:read-pharmacy-board';
export const hsk2HealthReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听药店照护建议', label: 'Match a body ache to the right remedy at Harbor Pharmacy by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读药店照护牌', label: 'Find the remedy paired with a body ache on a harbor pharmacy board' },
] as const;

const remedies = {
  medicine: 'Medicine (药)',
  wash: 'Washroom (洗手间)',
  bed: 'Bed rest (床)',
} as const;
type CareRemedy = keyof typeof remedies;
const choices = Object.entries(remedies).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, remedy: CareRemedy, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-care-remedy' : 'read-pharmacy-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-health:' + source.clip } : { notice: { heading: 'Harbor pharmacy board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: remedy,
  };
}

const lines = [
  { id: 'ask', text: '不好意思帮忙！身体头疼、眼睛疼、手疼，药店打开，快要舒服！', pinyin: 'Bù hǎoyìsi bāngmáng! Shēntǐ tóu téng, yǎnjing téng, shǒu téng, yàodiàn dǎkāi, kuàiyào shūfu!', translation: 'Excuse me, could you help? My body has a headache, sore eyes, and a sore hand; the pharmacy is open so I will feel comfortable soon!', audioId: 'dialogue:hsk2-health:01' },
  { id: 'reply', text: '别起来！一间床让帮药，洗手间洗手舒服！', pinyin: 'Bié qǐlái! Yì jiān chuáng ràng bāng yào, xǐshǒujiān xǐ shǒu shūfu!', translation: 'Do not get up! Let us help with medicine in the bedroom, and washing hands in the washroom feels good!', audioId: 'dialogue:hsk2-health:02' },
];
const exchange = contextStep('ask-hsk2-health', 'Ask for pharmacy help and comfort', 'Listen for 头疼 (headache), 眼睛疼 (sore eyes), and 手疼 (sore hand) paired with 药 (medicine), 洗手间 (washroom), and 床 (bed rest).', { lines });
const example = contextStep('health-board-example', 'Read the harbor pharmacy board', 'Tap the ivory care plaque. Each row pairs a symptom (头疼, 眼睛疼, 手疼) with its remedy.', {
  notice: { heading: 'Harbor pharmacy board', detail: '头疼　药\n眼睛疼　床\n手疼　洗手间' },
});
const listen = contextStep('listen', 'Hear which remedy fits each ache', 'Play the voice and select the remedy paired with the symptom asked for.', {
  practice: question('practice-hear', 'What helps a sore hand?', 'wash', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor pharmacy board', 'Open the pharmacy plaque and choose the remedy paired with the symptom asked for.', {
  practice: question('practice-read', 'What helps sore eyes?', 'bed', { board: '头疼　药\n眼睛疼　床\n手疼　洗手间' }),
});

export const hsk2Health: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-health', chapterTitle: 'Harbor Pharmacy & Home', chapterNumber: 21,
  title: 'Care for health, medicine and comfort', objective: 'Describe body parts and aches (身体, 头, 眼睛, 手, 疼), medicine and home care (药, 药店, 洗, 洗手间, 床, 间, 舒服), polite help (帮, 帮忙, 不好意思, 别, 让), and actions (打开, 起来, 快要).',
  prerequisiteLessonIds: ['hsk2-sports-2-1'],
  resultText: 'You matched harbor pharmacy remedies to body aches by ear and on the care board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-health', 'hl-body', 'Body and head', 'Hear 身体 (body, health) and 头 (head).', ['身体', '头']),
    wordStep('hsk2-health', 'hl-eyehand', 'Eyes and hand', 'Hear 眼睛 (eyes) and 手 (hand).', ['眼睛', '手']),
    wordStep('hsk2-health', 'hl-ache', 'Ache and comfortable', 'Contrast 疼 (to ache, hurt) with 舒服 (comfortable).', ['疼', '舒服']),
    wordStep('hsk2-health', 'hl-pharmacy', 'Medicine and pharmacy', 'Tap the jade jar for 药 (medicine) and hear 药店 (pharmacy).', ['药', '药店']),
    wordStep('hsk2-health', 'hl-washroom', 'Wash and washroom', 'Tap the porcelain basin for 洗 (to wash) and 洗手间 (washroom).', ['洗', '洗手间']),
    wordStep('hsk2-health', 'hl-bedroom', 'Bed and room counter', 'Tap the canopy cot for 床 (bed) and hear counter 间 (room).', ['床', '间']),
    wordStep('hsk2-health', 'hl-help', 'Help and lend a hand', 'Pair 帮 (to help) with 帮忙 (to lend a hand).', ['帮', '帮忙']),
    wordStep('hsk2-health', 'hl-polite', 'Do not and excuse me', 'Hear 别 (do not) and 不好意思 (excuse me, sorry).', ['别', '不好意思']),
    wordStep('hsk2-health', 'hl-open', 'About to and open', 'Hear 快要 (about to, soon) and 打开 (to open, turn on).', ['快要', '打开']),
    wordStep('hsk2-health', 'hl-rise', 'Get up and let', 'Pair 起来 (to get up, rise) with 让 (to let, allow).', ['起来', '让']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Ask for pharmacy care and comfort a friend', 'Explain a headache or sore eyes politely with 不好意思 and 帮忙, then advise resting in bed with 别起来 before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What helps a headache?', 'bed', { clip: '04' }),
    question('quiz-read', 'What helps a headache?', 'wash', { board: '头疼　洗手间\n眼睛疼　药\n手疼　床' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What helps sore eyes?', 'medicine', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What helps a sore hand?', 'medicine', { board: '头疼　床\n眼睛疼　洗手间\n手疼　药' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What helps a sore hand?', 'bed', { clip: '06' }),
    question('review-read', 'What helps sore eyes?', 'medicine', { board: '头疼　床\n眼睛疼　药\n手疼　洗手间' }),
  ],
};
