import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'weather-pavilion-1-2';
const hear = 'objective:weather-rain:hear-precipitation';
const read = 'objective:weather-rain:read-precipitation';
export const rainReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听雨雪', label: 'Hear whether today or tomorrow brings rain or snow' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读雨雪', label: 'Read whether today or tomorrow brings rain or snow' },
] as const;

const forecasts = {
  todayRain: ['今天：下雨，不下雪', 'Today · rain'],
  todaySnow: ['今天：下雪，不下雨', 'Today · snow'],
  tomorrowRain: ['明天：下雨，不下雪', 'Tomorrow · rain'],
  tomorrowSnow: ['明天：下雪，不下雨', 'Tomorrow · snow'],
} as const;
type Forecast = keyof typeof forecasts;
const choices = Object.entries(forecasts).map(([choiceId, [, label]]) => ({ id: choiceId, label }));
function forecastSlip(item: Forecast) {
  return { heading: 'Forecast', detail: forecasts[item][0] };
}
function question(key: string, item: Forecast, clip?: string): ContextQuestion {
  return {
    id: id + '@1/' + key, objectiveId: clip ? 'hear-precipitation' : 'read-precipitation',
    targetAtomId: clip ? hear : read, skill: clip ? 'hear' : 'recognize',
    presentation: clip ? 'audio-choice' : 'reading-choice',
    prompt: clip ? 'Which day and weather did the forecast report?' : 'Which day and weather match the forecast slip?',
    ...(clip ? { audioId: 'dialogue:weather-rain:' + clip } : { notice: forecastSlip(item) }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: item,
  };
}
const lines = [
  { id: 'ask', text: '明天天气怎么样？', pinyin: 'Míngtiān tiānqì zěnmeyàng?', translation: 'How is the weather tomorrow?', audioId: 'dialogue:weather-rain:01' },
  { id: 'reply', text: '明天下雨，不下雪。', pinyin: 'Míngtiān xià yǔ, bú xià xuě.', translation: 'It will rain tomorrow, not snow.', audioId: 'dialogue:weather-rain:02' },
];
const exchange = contextStep('ask-weather', 'Ask about rain and snow', 'Listen to the question, then hear which weather will fall and which is ruled out.', { lines });
const example = contextStep('forecast-slip', 'Inspect the forecast slip', 'Tap the ivory slip on the rain-and-snow stand. Read the day first, then which weather will fall.', { notice: forecastSlip('tomorrowRain') });
const listen = contextStep('listen', 'Follow the rain-and-snow report', 'Play the report, then choose the matching day and weather on the stand.', { practice: question('practice-hear', 'todayRain', '03') });
const slip = contextStep('read', 'Match the slip to the stand', 'Open the slip and select the day and weather it predicts.', { practice: question('practice-read', 'todaySnow') });

export const weatherRain: LessonDefinition = {
  id, version: 1, chapterId: 'weather-pavilion', chapterTitle: 'Weather Pavilion', chapterNumber: 5,
  title: 'Check for rain or snow', objective: 'Ask about the weather and identify whether today or tomorrow brings rain or snow.',
  prerequisiteLessonIds: ['weather-pavilion-1-1'],
  resultText: 'You asked about the weather and identified rain and snow forecasts by ear and on a slip. Both skills will return in review.',
  learningSteps: [
    wordStep('weather-rain', 'rain-question', 'Ask about the weather', 'Listen to how to ask what the weather is like.', ['天气', '怎么样']),
    wordStep('weather-rain', 'rain-fall', 'When rain falls', 'Use 下 when rain or snow falls from the sky.', ['下', '雨']),
    wordStep('weather-rain', 'rain-snow', 'Compare rain and snow', 'Tap a rain or snow plaque. Put 下 before 雨 for rain and before 雪 for snow.', ['下雨', '雪']),
    wordStep('weather-rain', 'rain-days', 'Today or tomorrow', 'Tap a one-dot plaque for today or a two-dot plaque for tomorrow.', ['今天', '明天']),
    wordStep('weather-rain', 'rain-not', 'Rule out what will not fall', 'Hear 不 before 下雨 or 下雪 to know which weather is ruled out.', ['不']),
    exchange, example, listen, slip,
    contextStep('speak', 'Ask and answer aloud', 'Ask what the weather is like today or tomorrow, then answer with rain or snow and compare with the model.', { lines }),
  ],
  quiz: [question('quiz-hear', 'tomorrowSnow', '04'), question('quiz-read', 'tomorrowRain')],
  corrections: [
    { question: question('correct-hear', 'todaySnow', '05'), steps: [exchange, listen] },
    { question: question('correct-read', 'tomorrowSnow'), steps: [example, slip] },
  ],
  reviews: [question('review-hear', 'tomorrowRain', '06'), question('review-read', 'todayRain')],
};
