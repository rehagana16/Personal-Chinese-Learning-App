import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-mock-2-1';
const hear = 'objective:hsk2-mock:hear-integrated-plan';
const read = 'objective:hsk2-mock:read-integrated-board';
export const hsk2MockReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听二级综合模拟', label: 'Match a cross-harbor HSK 2 cue to its unseen spoken scenario' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读二级综合模拟', label: 'Find a cross-harbor HSK 2 scenario on an unseen four-row exam board' },
] as const;

const scenarios = {
  travel: 'Take subway to airport abroad (地铁机场出国旅游)',
  cafe: 'Visit restaurant, coffee and mall watch (饭馆咖啡商场手表)',
  sports: 'Play basketball and dance (打篮球跳舞)',
  school: 'Prepare high school exam online (高中考试上网)',
} as const;
type Hsk2MockScenario = keyof typeof scenarios;
const choices = Object.entries(scenarios).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, scenario: Hsk2MockScenario, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-integrated-plan' : 'read-integrated-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-mock:' + source.clip } : { notice: { heading: 'HSK 2 Mastery Exam Board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: scenario,
  };
}

const lines = [
  { id: 'ask', text: '过年地铁机场出国旅游？晴打篮球跳舞？因为高中考试上网！', pinyin: 'Guònián dìtiě jīchǎng chūguó lǚyóu? Qíng dǎ lánqiú tiàowǔ? Yīnwèi gāozhōng kǎoshì shàngwǎng!', translation: 'Take the subway to the airport and travel abroad for New Year? Play basketball and dance when sunny? Because the high school exam is online!', audioId: 'dialogue:hsk2-mock:01' },
  { id: 'reply', text: '爷爷饭馆咖啡商场手表，药店舒服，因为过年！', pinyin: 'Yéye fànguǎn kāfēi shāngchǎng shǒubiǎo, yàodiàn shūfu, yīnwèi guònián!', translation: 'Grandpa visits the restaurant for coffee and the mall for a watch, feels comfortable after the pharmacy, because it is New Year!', audioId: 'dialogue:hsk2-mock:02' },
];
const exchange = contextStep('ask-hsk2-mock', 'Hear a full Cloud Harbor HSK 2 briefing', 'Combine transit, abroad travel, cafe and mall shopping, sports and dancing, pharmacy care, family New Year, and online high school exams in one unseen briefing.', { lines });
const example = contextStep('hsk2-mock-board-example', 'Inspect the HSK 2 exam board', 'Tap the golden mastery plaque. Each row pairs a cue (过年, 爷爷, 晴, 药店) with one of four cross-harbor HSK 2 scenarios.', {
  notice: { heading: 'HSK 2 Mastery Exam Board', detail: '过年　地铁机场出国旅游\n爷爷　饭馆咖啡商场手表\n晴　打篮球跳舞\n药店　高中考试上网' },
});
const listen = contextStep('listen', 'Unseen HSK 2 listening warm-up', 'Play the voice and match the sunny day cue to the right cross-harbor scenario.', {
  practice: question('practice-hear', 'What is the sunny day plan?', 'sports', { clip: '03' }),
});
const boardStep = contextStep('read', 'Unseen HSK 2 reading warm-up', 'Open the exam board and match grandpa’s cue to the right cross-harbor scenario.', {
  practice: question('practice-read', 'What is grandpa’s plan?', 'cafe', { board: '过年　地铁机场出国旅游\n爷爷　饭馆咖啡商场手表\n晴　打篮球跳舞\n药店　高中考试上网' }),
});

export const hsk2Mock: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-mock', chapterTitle: 'HSK 2 Mastery Hall', chapterNumber: 23,
  title: 'HSK 2 Integrated Mock Exam', objective: 'Prove HSK 2 readiness on unseen four-choice listening and reading scenarios spanning transit, abroad travel, cafe and shopping, sports and hobbies, pharmacy, family, and high school.',
  prerequisiteLessonIds: ['hsk2-school-2-1'],
  resultText: 'You passed the unseen HSK 2 Integrated Mock Exam across all five Cloud Harbor districts. Both integrated skills will return in spaced review as you prepare for HSK 3.',
  learningSteps: [
    wordStep('hsk2-mock', 'm2-transit', 'Subway and airport', 'Warm up with 地铁 (subway) and 机场 (airport) from Harbor Transit Hub.', ['地铁', '机场']),
    wordStep('hsk2-mock', 'm2-travel', 'Go abroad and travel', 'Pair 出国 (go abroad) with 旅游 (travel, tour) from Harbor Travel Desk.', ['出国', '旅游']),
    wordStep('hsk2-mock', 'm2-cafe', 'Coffee and restaurant', 'Review 咖啡 (coffee) and 饭馆 (restaurant) from Harbor Teahouse & Cafe.', ['咖啡', '饭馆']),
    wordStep('hsk2-mock', 'm2-shop', 'Mall and wristwatch', 'Review 商场 (shopping mall) and 手表 (wristwatch) from Harbor Boutique.', ['商场', '手表']),
    wordStep('hsk2-mock', 'm2-sport1', 'Sunny and play ball', 'Review 晴 (sunny) and 打 (to play ball) from Harbor Sports Park.', ['晴', '打']),
    wordStep('hsk2-mock', 'm2-sport2', 'Basketball and dancing', 'Pair 篮球 (basketball) with 跳舞 (to dance) from Sports & Arts.', ['篮球', '跳舞']),
    wordStep('hsk2-mock', 'm2-health', 'Pharmacy and comfortable', 'Review 药店 (pharmacy) and 舒服 (comfortable) from Harbor Pharmacy.', ['药店', '舒服']),
    wordStep('hsk2-mock', 'm2-family', 'Grandpa and New Year', 'Review 爷爷 (grandpa) and 过年 (celebrate New Year) from Family Courtyard.', ['爷爷', '过年']),
    wordStep('hsk2-mock', 'm2-school', 'High school and exam', 'Review 高中 (high school) and 考试 (exam) from Harbor High School.', ['高中', '考试']),
    wordStep('hsk2-mock', 'm2-online', 'Go online and because', 'Finish warm-up with 上网 (go online) and 因为 (because).', ['上网', '因为']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Give a full HSK 2 harbor summary aloud', 'Summarize New Year travel, grandpa’s cafe and mall outing, sunny sports, and online high school exam prep aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What is grandpa’s plan?', 'school', { clip: '04' }),
    question('quiz-read', 'What is the pharmacy stop plan?', 'travel', { board: '过年　高中考试上网\n爷爷　打篮球跳舞\n晴　饭馆咖啡商场手表\n药店　地铁机场出国旅游' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What is the pharmacy stop plan?', 'travel', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What is the sunny day plan?', 'school', { board: '过年　打篮球跳舞\n爷爷　地铁机场出国旅游\n晴　高中考试上网\n药店　饭馆咖啡商场手表' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What is New Year’s plan?', 'school', { clip: '06' }),
    question('review-read', 'What is New Year’s plan?', 'cafe', { board: '过年　饭馆咖啡商场手表\n爷爷　高中考试上网\n晴　地铁机场出国旅游\n药店　打篮球跳舞' }),
  ],
};
