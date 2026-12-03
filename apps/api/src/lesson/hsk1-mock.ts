import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk1-mock-1-1';
const hear = 'objective:hsk1-mock:hear-integrated-plan';
const read = 'objective:hsk1-mock:read-integrated-board';
export const hsk1MockReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听一级综合模拟', label: 'Match a cross-region HSK 1 cue to its unseen spoken scenario' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读一级综合模拟', label: 'Find a cross-region HSK 1 scenario on an unseen four-row exam board' },
] as const;

const scenarios = {
  travel: 'Take train to hospital (坐火车医院)',
  market: 'Buy cheap fruit at shop (商店买便宜水果)',
  study: 'Study Chinese at university (大学学习汉语)',
  feast: 'Eat dumplings with family (家人吃饺子)',
} as const;
type MockScenario = keyof typeof scenarios;
const choices = Object.entries(scenarios).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, scenario: MockScenario, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-integrated-plan' : 'read-integrated-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk1-mock:' + source.clip } : { notice: { heading: 'HSK 1 Mastery Exam Board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: scenario,
  };
}

const lines = [
  { id: 'ask', text: '明天天气下雨，朋友坐火车医院？老师大学学习汉语？', pinyin: 'Míngtiān tiānqì xià yǔ, péngyou zuò huǒchē yīyuàn? Lǎoshī dàxué xuéxí Hànyǔ?', translation: 'Tomorrow it rains; does the friend take the train to the hospital? Does the teacher study Chinese at university?', audioId: 'dialogue:hsk1-mock:01' },
  { id: 'reply', text: '朋友商店买便宜水果，老师公司工作，明天家人吃饺子！', pinyin: 'Péngyou shāngdiàn mǎi piányi shuǐguǒ, lǎoshī gōngsī gōngzuò, míngtiān jiārén chī jiǎozi!', translation: 'The friend buys cheap fruit at the shop, the teacher works at the company, and tomorrow the family eats dumplings!', audioId: 'dialogue:hsk1-mock:02' },
];
const exchange = contextStep('ask-hsk1-mock', 'Hear a full cross-region briefing', 'Combine weather, travel, shopping, study, work, and family dining from all five HSK 1 regions in one unseen briefing.', { lines });
const example = contextStep('mock-board-example', 'Inspect the HSK 1 exam board', 'Tap the golden exam plaque. Each row pairs a cue (下雨, 明天, 老师, 朋友) with one of four cross-region scenarios.', {
  notice: { heading: 'HSK 1 Mastery Exam Board', detail: '下雨　坐火车医院\n明天　家人吃饺子\n老师　大学学习汉语\n朋友　商店买便宜水果' },
});
const listen = contextStep('listen', 'Unseen mock listening warm-up', 'Play the voice and match the teacher’s cue to the right cross-region scenario.', {
  practice: question('practice-hear', 'What is the teacher’s plan?', 'study', { clip: '03' }),
});
const boardStep = contextStep('read', 'Unseen mock reading warm-up', 'Open the exam board and match tomorrow’s cue to the right cross-region scenario.', {
  practice: question('practice-read', 'What is tomorrow’s plan?', 'feast', { board: '下雨　坐火车医院\n明天　家人吃饺子\n老师　大学学习汉语\n朋友　商店买便宜水果' }),
});

export const hsk1Mock: LessonDefinition = {
  id, version: 1, chapterId: 'hsk1-mock', chapterTitle: 'HSK 1 Mastery Hall', chapterNumber: 17,
  title: 'HSK 1 Integrated Mock Exam', objective: 'Prove HSK 1 readiness on unseen four-choice listening and reading scenarios spanning weather, transit, shopping, study, work, and family dining.',
  prerequisiteLessonIds: ['festival-kitchen-1-1'],
  resultText: 'You passed the unseen HSK 1 Integrated Mock Exam across all five regions. Both integrated skills will return in spaced review as you prepare for HSK 2.',
  learningSteps: [
    wordStep('hsk1-mock', 'mock-weather', 'Tomorrow and weather', 'Warm up with 明天 (tomorrow) and 天气 (weather) from Regions 1-2.', ['明天', '天气']),
    wordStep('hsk1-mock', 'mock-rain', 'Rain and friend', 'Pair 下雨 (to rain) with 朋友 (friend) for cross-region listening.', ['下雨', '朋友']),
    wordStep('hsk1-mock', 'mock-transit', 'Ride and train', 'Review 坐 (to ride/sit) and 火车 (train) from Region 3.', ['坐', '火车']),
    wordStep('hsk1-mock', 'mock-places', 'Hospital and shop', 'Contrast 医院 (hospital) with 商店 (shop) across Regions 2-3.', ['医院', '商店']),
    wordStep('hsk1-mock', 'mock-market', 'Buy and fruit', 'Review 买 (to buy) and 水果 (fruit) from the Market.', ['买', '水果']),
    wordStep('hsk1-mock', 'mock-uni', 'Cheap and university', 'Review 便宜 (inexpensive) and 大学 (university) across Regions 3-4.', ['便宜', '大学']),
    wordStep('hsk1-mock', 'mock-chinese', 'Study and Chinese', 'Pair 学习 (to study) with 汉语 (Chinese language) from the Academy.', ['学习', '汉语']),
    wordStep('hsk1-mock', 'mock-work', 'Teacher and company', 'Review 老师 (teacher) and 公司 (company) from Regions 4-5.', ['老师', '公司']),
    wordStep('hsk1-mock', 'mock-family', 'Work and family members', 'Review 工作 (work) and 家人 (family members) from Region 5.', ['工作', '家人']),
    wordStep('hsk1-mock', 'mock-feast', 'Eat and dumplings', 'Finish warm-up with 吃 (to eat) and 饺子 (dumplings).', ['吃', '饺子']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Give a full HSK 1 summary aloud', 'Describe tomorrow’s weather, a friend’s market errand, a teacher’s work, and a family dumpling meal aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is the friend’s plan?', 'market', { clip: '04' }),
    question('quiz-read', 'What is the plan for a rainy day?', 'study', { board: '下雨　大学学习汉语\n明天　商店买便宜水果\n老师　家人吃饺子\n朋友　坐火车医院' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is the plan for a rainy day?', 'feast', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is the friend’s plan?', 'feast', { board: '下雨　商店买便宜水果\n明天　坐火车医院\n老师　大学学习汉语\n朋友　家人吃饺子' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is tomorrow’s plan?', 'travel', { clip: '06' }),
    question('review-read', 'What is the teacher’s plan?', 'market', { board: '下雨　家人吃饺子\n明天　大学学习汉语\n老师　商店买便宜水果\n朋友　坐火车医院' }),
  ],
};
