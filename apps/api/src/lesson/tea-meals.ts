import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'tea-house-1-2';
const hear = 'objective:tea-meals:hear-meal';
const read = 'objective:tea-meals:read-meal-plan';
export const teaMealsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听三餐做饭', label: 'Identify which daily meal serves a dish in spoken cooking plans' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读三餐菜单', label: 'Find which meal features a food on a written meal plan' },
] as const;

const meals = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
} as const;
type Meal = keyof typeof meals;
const choices = Object.entries(meals).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, dish: string, meal: Meal, source: { clip: string } | { plan: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-meal' : 'read-meal-plan',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: 'Which meal has ' + dish + '?',
    ...(listening ? { audioId: 'dialogue:tea-meals:' + source.clip } : { notice: { heading: 'Meal plan', detail: source.plan } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: meal,
  };
}

const lines = [
  { id: 'ask', text: '谁做饭？晚饭吃什么？', pinyin: 'Shuí zuò fàn? Wǎnfàn chī shénme?', translation: 'Who is cooking? What are we eating for dinner?', audioId: 'dialogue:tea-meals:01' },
  { id: 'reply', text: '妈妈做饭。吃米饭，吃鸡蛋，很好吃。', pinyin: 'Māma zuò fàn. Chī mǐfàn, chī jīdàn, hěn hǎochī.', translation: 'Mom is cooking. We eat rice and eggs, very delicious.', audioId: 'dialogue:tea-meals:02' },
];
const exchange = contextStep('ask-meals', 'Ask who is cooking', 'Listen to how 谁做饭 asks who is cooking and 晚饭吃什么 asks what is for dinner.', { lines });
const example = contextStep('meal-plan-example', 'Read a daily meal plan', 'Tap the ivory card on the table. Each row pairs a meal with its dish.', {
  notice: { heading: 'Meal plan', detail: '早饭　鸡蛋\n午饭　米饭\n晚饭　菜' },
});
const listen = contextStep('listen', 'Follow the kitchen plan', 'Play the voice and select which meal serves the dish asked for.', {
  practice: question('practice-hear', 'eggs', 'breakfast', { clip: '03' }),
});
const planStep = contextStep('read', 'Read the meal plan', 'Open the card and pick the meal paired with the dish asked for.', {
  practice: question('practice-read', 'rice', 'lunch', { plan: '早饭　鸡蛋\n午饭　米饭\n晚饭　菜' }),
});

export const teaMeals: LessonDefinition = {
  id, version: 1, chapterId: 'tea-house', chapterTitle: 'Tea House', chapterNumber: 8,
  title: 'Plan daily meals', objective: 'Understand who is cooking and match breakfast, lunch and dinner to their dishes in speech and print.',
  prerequisiteLessonIds: ['tea-house-1-1'],
  resultText: 'You followed spoken cooking plans and read daily meal cards. Both skills will return in review.',
  learningSteps: [
    wordStep('tea-meals', 'meals-day', 'Morning and midday meals', 'Tap the breakfast tray for 早饭 and the rice bowl for 午饭.', ['早饭', '午饭']),
    wordStep('tea-meals', 'meals-cook', 'Dinner and cooking', 'Hear 晚饭 for the evening meal and 做饭 for cooking a meal.', ['晚饭', '做饭']),
    wordStep('tea-meals', 'meals-dishes', 'Rice and eggs', 'Compare 米饭 (cooked rice) and 鸡蛋 (eggs) on the meal table.', ['米饭', '鸡蛋']),
    wordStep('tea-meals', 'meals-taste', 'Dishes and taste', 'Use 菜 for cooked dishes and 好吃 to say a meal is delicious.', ['菜', '好吃']),
    wordStep('tea-meals', 'meals-eat', 'Eat and very', 'Review 吃 and 很 so you can follow 很好吃.', ['吃', '很']),
    wordStep('tea-meals', 'meals-family', 'Who is in the kitchen', 'Hear 妈妈 and 爸爸 before listening to who cooks.', ['妈妈', '爸爸']),
    wordStep('tea-meals', 'meals-questions', 'Ask who and what', 'Use 谁 to ask who cooks and 什么 to ask what is served.', ['谁', '什么']),
    exchange, example, listen, planStep,
    contextStep('speak', 'Ask and answer about dinner', 'Ask who is cooking and what is for dinner, then reply with a dish aloud and compare with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'cooked dishes', 'dinner', { clip: '04' }),
    question('quiz-read', 'eggs', 'dinner', { plan: '早饭　米饭\n午饭　菜\n晚饭　鸡蛋' }),
  ],
  corrections: [
    { question: question('correct-hear', 'rice', 'lunch', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'cooked dishes', 'breakfast', { plan: '早饭　菜\n午饭　鸡蛋\n晚饭　米饭' }), steps: [example, planStep] },
  ],
  reviews: [
    question('review-hear', 'cooked dishes', 'lunch', { clip: '06' }),
    question('review-read', 'rice', 'breakfast', { plan: '早饭　米饭\n午饭　鸡蛋\n晚饭　菜' }),
  ],
};
