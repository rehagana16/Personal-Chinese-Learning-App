import type { StudentCardReading } from '@app/contracts';
import { contextStep as schoolStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'introductions-1-3';
const hear = 'objective:school-country:hear-nationality';
const read = 'objective:school-country:read-nationality';
export const countryReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听国籍', label: 'Identify a classmate’s spoken nationality' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读国籍', label: 'Read nationality on a student card' },
] as const;

const countries = { 中国: 'China', 英国: 'United Kingdom', 美国: 'United States', 印度尼西亚: 'Indonesia' };
type Country = keyof typeof countries;
const choices = Object.entries(countries).map(([country, label]) => ({ id: country, label }));
function card(name: string, number: number, age: string, country: Country) {
  return { name, number, age, country };
}
function question(key: string, stimulus: { audio: string; country: Country } | (StudentCardReading & { country: Country })): ContextQuestion {
  const listening = 'audio' in stimulus;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-nationality' : 'read-nationality',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: listening ? 'Which country does the speaker say they are from?' : 'Which country is listed under nationality?',
    ...(listening ? { audioId: 'dialogue:school-country:' + stimulus.audio } : { reading: stimulus }),
    choices, choiceIds: choices.map(choice => choice.id), correctChoiceId: stimulus.country,
  };
}
const lines = [
  { id: 'ask', text: '你是哪国人？', pinyin: 'Nǐ shì nǎ guó rén?', translation: 'What nationality are you?', audioId: 'dialogue:school-country:01' },
  { id: 'reply', text: '我是印度尼西亚人。', pinyin: 'Wǒ shì Yìndùníxīyà rén.', translation: 'I’m Indonesian.', audioId: 'dialogue:school-country:02' },
];
const exchange = schoolStep('exchange', 'Meet an exchange student', 'Listen for 哪国人 in the question. In the reply, the country name comes before 人.', { lines });
const example = schoolStep('card', 'Find nationality on the card', 'Inspect the card on the desk. 国籍 labels the country. 年龄 gives the student’s age.', { reading: card('林可', 9, '七岁', '印度尼西亚') });
const listenPractice = schoolStep('listen', 'Listen for the country', '不是 rules out a country. Listen for the one the speaker gives after 我是.', { practice: question('practice-hear', { audio: '03', country: '中国' }) });
const readPractice = schoolStep('read', 'Read a classmate’s nationality', 'Find 国籍 and read the country beside it.', { practice: question('practice-read', card('王安', 8, '九岁', '中国')) });

export const schoolCountry: LessonDefinition = {
  id, version: 1, chapterId: 'introductions', chapterNumber: 2, chapterTitle: 'Introductions',
  title: 'Ask a classmate’s nationality', objective: 'Ask where a classmate is from and find their nationality on a student card.',
  resultText: 'You identified a classmate’s country by ear and on a student card. Both skills will return in review.',
  prerequisiteLessonIds: ['introductions-1-2'],
  learningSteps: [
    wordStep('school-country', 'pronouns', 'Switch speakers', 'Use the first word for the person you ask and the second for yourself.', ['你', '我']),
    wordStep('school-country', 'affirm', 'Confirm or rule out', 'Use 是 to say what someone is. Put 不 before 是 to rule something out. Together they sound like bú shì.', ['是', '不']),
    wordStep('school-country', 'which', 'Ask which country', 'Say the two words together to ask “which country?”', ['哪', '国']),
    wordStep('school-country', 'person', 'Name a nationality', 'A country name followed by 人 describes a person from that country.', ['人', '中国']),
    wordStep('school-country', 'countries', 'Hear two more countries', 'Both names end with 国. Listen for the part that changes.', ['英国', '美国']),
    wordStep('school-country', 'country-card', 'Inspect the nationality label', 'Listen to Indonesia, then the label you will find on a student card.', ['印度尼西亚', '国籍']),
    exchange, example, listenPractice, readPractice,
    schoolStep('speak', 'Introduce yourself to the class', 'Ask a partner their nationality. Then take their part and answer with one of the four countries. Replay the exchange to compare.', { lines }),
  ],
  quiz: [question('quiz-hear', { audio: '04', country: '英国' }), question('quiz-read', card('陈山', 9, '八岁', '美国'))],
  corrections: [
    { question: question('correct-hear', { audio: '05', country: '美国' }), steps: [exchange, listenPractice] },
    { question: question('correct-read', card('周文', 6, '十岁', '英国')), steps: [example, readPractice] },
  ],
  reviews: [question('review-hear', { audio: '06', country: '中国' }), question('review-read', card('李宁', 10, '六岁', '印度尼西亚'))],
};
