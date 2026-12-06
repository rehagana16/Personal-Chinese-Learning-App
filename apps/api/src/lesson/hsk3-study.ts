import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-academy-3-2';
const hear = 'objective:hsk3-study:hear-study-tool';
const read = 'objective:hsk3-study:read-study-board';
export const hsk3StudyReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听外语词典数学', label: 'Match foreign-language, dialogue, or clever cues to dictionaries, text review, or math problems by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读外语词典牌', label: 'Find the study method paired with a cue on a peaks seminar board' },
] as const;

const methods = {
  dict: 'Dictionaries (词典字典)',
  review: 'Review texts (复习课文)',
  math: 'Math problem (数学难题)',
} as const;
type StudyMethod = keyof typeof methods;
const choices = Object.entries(methods).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, method: StudyMethod, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-study-tool' : 'read-study-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-study:' + source.clip } : { notice: { heading: 'Peaks seminar board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: method,
  };
}

const lines = [
  { id: 'ask', text: '语言外语课文、对话！讲一段三句子、一句，用有用词典、字典复习，记、忘记！', pinyin: 'Yǔyán wàiyǔ kèwén, duìhuà! Jiǎng yí duàn sān jùzi, yí jù, yòng yǒuyòng cídiǎn, zìdiǎn fùxí, jì, wàngjì!', translation: 'Language and foreign-language texts and dialogues! Explain a passage of sentences, review with useful dictionaries, and remember rather than forget!', audioId: 'dialogue:hsk3-study:01' },
  { id: 'reply', text: '聪明懂得难、数学难题！复习课文、词典字典有用！', pinyin: 'Cōngmíng dǒngde nán, shùxué nántí! Fùxí kèwén, cídiǎn zìdiǎn yǒuyòng!', translation: 'Clever learners grasp difficult math problems! Reviewing texts and using dictionaries is truly useful!', audioId: 'dialogue:hsk3-study:02' },
];
const exchange = contextStep('ask-hsk3-study', 'Master foreign languages, dictionaries and math problems', 'Listen for 外语 (foreign language), 对话 (dialogue), and 聪明 (clever) paired with 词典字典 (dictionaries), 复习课文 (review texts), and 数学难题 (math problem).', { lines });
const example = contextStep('study-board-example', 'Read the peaks seminar board', 'Tap the ivory seminar board. Each row pairs a study cue (外语, 对话, 聪明) with its method.', {
  notice: { heading: 'Peaks seminar board', detail: '外语　词典字典\n对话　复习课文\n聪明　数学难题' },
});
const listen = contextStep('listen', 'Hear which method matches each study cue', 'Play the voice and select the method paired with the cue asked for.', {
  practice: question('practice-hear', 'What pairs with dialogue practice?', 'review', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks seminar board', 'Open the seminar board and choose the method listed for the cue asked for.', {
  practice: question('practice-read', 'What fits a clever solver?', 'math', { board: '外语　词典字典\n对话　复习课文\n聪明　数学难题' }),
});

export const hsk3Study: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-study', chapterTitle: 'Peaks Academy & Library', chapterNumber: 31,
  title: 'Master foreign languages, dictionaries and math problems', objective: 'Study languages, texts, reference books, and math using 语言, 外语, 数学, 课文, 对话, 句子, 句, 段, 词典, 字典, 复习, 讲, 记, 忘记, 懂得, 聪明, 难题, 难, 有用, and 用.',
  prerequisiteLessonIds: ['hsk3-academy-3-1'],
  resultText: 'You matched Peaks Seminar cues to dictionaries, text review, and math problems by ear and on the seminar board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-study', 'st-lang', 'Language and foreign language', 'Hear 语言 (language) and 外语 (foreign language).', ['语言', '外语']),
    wordStep('hsk3-study', 'st-math', 'Mathematics and lesson text', 'Tap the brass abacus for 数学 (mathematics) and scroll for 课文 (lesson text).', ['数学', '课文']),
    wordStep('hsk3-study', 'st-sent', 'Dialogue and sentence', 'Pair 对话 (dialogue, conversation) with 句子 (sentence).', ['对话', '句子']),
    wordStep('hsk3-study', 'st-para', 'Sentence counter and paragraph', 'Hear 句 (sentence measure word) and 段 (paragraph, passage).', ['句', '段']),
    wordStep('hsk3-study', 'st-dict', 'Word and character dictionaries', 'Tap the twin bound volumes for 词典 (word dictionary) and 字典 (character dictionary).', ['词典', '字典']),
    wordStep('hsk3-study', 'st-rev', 'Review and explain', 'Pair 复习 (review, revise) with 讲 (explain, speak, lecture).', ['复习', '讲']),
    wordStep('hsk3-study', 'st-mem', 'Remember and forget', 'Contrast 记 (record, remember) with 忘记 (to forget).', ['记', '忘记']),
    wordStep('hsk3-study', 'st-wise', 'Understand and clever', 'Hear 懂得 (understand, know) and 聪明 (smart, clever).', ['懂得', '聪明']),
    wordStep('hsk3-study', 'st-hard', 'Difficult problem and hard', 'Pair 难题 (tough problem) with 难 (difficult, hard).', ['难题', '难']),
    wordStep('hsk3-study', 'st-use', 'Useful and use', 'Hear 有用 (useful, helpful) and 用 (to use).', ['有用', '用']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Share your language review and math study strategy', 'Explain how to study foreign-language texts and dialogues with dictionaries, remember passages, and solve tough math problems before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What pairs with foreign languages?', 'math', { clip: '04' }),
    question('quiz-read', 'What pairs with foreign languages?', 'review', { board: '外语　复习课文\n对话　词典字典\n聪明　数学难题' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What fits a clever solver?', 'dict', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What pairs with dialogue practice?', 'review', { board: '外语　数学难题\n对话　复习课文\n聪明　词典字典' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What pairs with dialogue practice?', 'math', { clip: '06' }),
    question('review-read', 'What fits a clever solver?', 'dict', { board: '外语　复习课文\n对话　数学难题\n聪明　词典字典' }),
  ],
};
