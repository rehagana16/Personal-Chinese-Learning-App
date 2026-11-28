import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'weather-pavilion';
const id = 'weather-pavilion-1-1';
const hear = 'objective:weather-pavilion:hear-forecast';
const read = 'objective:weather-pavilion:read-forecast';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;

export const weatherReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听天气', label: 'Hear the day and temperature in a weather report' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读天气', label: 'Read the day and temperature in a forecast' },
] as const;

function forecast(key: string, day: 'today' | 'tomorrow', condition: 'hot' | 'cold',
  stimulus: { clip: string } | { text: string }): ContextQuestion {
  const choice = (when: string, temperature: string) => ({
    id: when + '-' + temperature, label: `${when === 'today' ? 'Today' : 'Tomorrow'} · ${temperature}`,
  });
  const choices = [
    choice(day, condition), choice(day === 'today' ? 'tomorrow' : 'today', condition),
    choice(day, condition === 'hot' ? 'cold' : 'hot'),
  ].sort((a, b) => a.id.localeCompare(b.id));
  const listening = 'clip' in stimulus;
  return {
    id: `${id}@1/${key}`, objectiveId: listening ? 'hear-forecast' : 'read-forecast',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice', prompt: 'Which day and temperature match the forecast?',
    audioId: listening ? audio(stimulus.clip) : undefined,
    notice: listening ? undefined : { heading: 'Forecast', detail: stimulus.text },
    choices, choiceIds: choices.map((item) => item.id), correctChoiceId: day + '-' + condition,
  };
}

const weather = wordStep(chapter, 'weather-board', 'Open the weather board',
  'Listen to the word for weather. In a simple description, 很 often comes before the describing word.', ['天气', '很']);
const temperatures = wordStep(chapter, 'temperature', 'Compare the two thermometers',
  'Listen to both words. Which one would you use on a hot day?', ['冷', '热']);
const example: LessonLearningStep = {
  id: 'reports', kind: 'example', title: 'Listen to two forecasts', references: [], showCharacters: false,
  text: 'From the Notice Board: 今天 means today, 明天 means tomorrow, and 下午 means afternoon. Listen for the day first, then the temperature.',
  lines: [
    { id: 'today', text: '今天天气很冷。', translation: 'It is cold today.', pinyin: 'Jīntiān tiānqì hěn lěng.', audioId: audio('01') },
    { id: 'tomorrow', text: '明天天气很热。', translation: 'It will be hot tomorrow.', pinyin: 'Míngtiān tiānqì hěn rè.', audioId: audio('02') },
  ],
};
const listen: LessonLearningStep = {
  id: 'hear', kind: 'practice', title: 'Tune in to the report', text: 'Hear the report and select the matching forecast.',
  references: [], showCharacters: false, practice: forecast('practice-hear', 'today', 'hot', { clip: '03' }),
};
const notice: LessonLearningStep = {
  id: 'read', kind: 'practice', title: 'Check the forecast board', text: 'Read the day and the temperature on the board.',
  references: [], showCharacters: false, practice: forecast('practice-read', 'tomorrow', 'cold', { text: '明天下午很冷。' }),
};

export const weatherPavilion: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 5, chapterTitle: 'Weather Pavilion',
  title: 'Read the village forecast', objective: 'Hear and read whether today or tomorrow will be hot or cold.',
  resultText: 'You understood a spoken forecast and read a forecast board. Both skills will return in review.',
  prerequisiteLessonIds: ['supply-stall-1-1'],
  learningSteps: [weather, temperatures, example, listen, notice, {
    ...example, id: 'say', title: 'Give your own forecast',
    text: 'Pick a day and a temperature. Say your own forecast aloud, then replay a model to compare.',
  }],
  quiz: [forecast('quiz-hear', 'tomorrow', 'cold', { clip: '04' }), forecast('quiz-read', 'today', 'hot', { text: '今天很热。' })],
  corrections: [
    { question: forecast('correct-hear', 'today', 'cold', { clip: '05' }), steps: [temperatures, listen] },
    { question: forecast('correct-read', 'tomorrow', 'hot', { text: '明天很热。' }), steps: [example, notice] },
  ],
  reviews: [forecast('review-hear', 'tomorrow', 'hot', { clip: '06' }), forecast('review-read', 'today', 'cold', { text: '今天下午很冷。' })],
};
