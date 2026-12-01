import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'festival-kitchen-1-2';
const hear = 'objective:kitchen-feast:hear-festival-habit';
const read = 'objective:kitchen-feast:read-festival-board';
export const kitchenFeastReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听节日饮食习惯', label: 'Match a year cue to its spoken family festival dish' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读节日食单', label: 'Find a family festival dish by year on a banquet board' },
] as const;

const dishes = {
  buns: 'Steamed buns',
  dumplings: 'Dumplings',
  noodles: 'Noodles',
} as const;
type Dish = keyof typeof dishes;
const choices = Object.entries(dishes).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, dish: Dish, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-festival-habit' : 'read-festival-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:kitchen-feast:' + source.clip } : { notice: { heading: 'Family festival dining', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: dish,
  };
}

const lines = [
  { id: 'ask', text: '今年家人吃饭，儿子吃一点儿饺子，女儿呢？', pinyin: 'Jīnnián jiārén chī fàn, érzi chī yìdiǎnr jiǎozi, nǚ’ér ne?', translation: 'For this year’s family meal, the son eats a little dumplings; what about the daughter?', audioId: 'dialogue:kitchen-feast:01' },
  { id: 'reply', text: '去年孩子吃一些包子，今年女儿还吃面条儿。菜真好吃，明年再吃！', pinyin: 'Qùnián háizi chī yìxiē bāozi, jīnnián nǚ’ér hái chī miàntiáor. Cài zhēn hǎochī, míngnián zài chī!', translation: 'Last year the children ate some steamed buns, and this year the daughter also eats noodles. The dishes are really delicious, let’s eat again next year!', audioId: 'dialogue:kitchen-feast:02' },
];
const exchange = contextStep('ask-kitchen-feast', 'Talk about family festival dining', 'Listen for 去年 (last year), 今年 (this year), 明年 (next year), and 菜真好吃 (the dishes are really delicious).', { lines });
const example = contextStep('feast-board-example', 'Read the family festival board', 'Tap the ivory banquet plaque. Each row pairs a year (去年, 今年, 明年) with the family’s dish.', {
  notice: { heading: 'Family festival dining', detail: '去年　包子\n今年　饺子\n明年　面条儿' },
});
const listen = contextStep('listen', 'Hear the family’s festival dishes by year', 'Play the voice and select the dish paired with the year asked for.', {
  practice: question('practice-hear', 'Which dish does the family eat this year?', 'dumplings', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the family festival board', 'Open the banquet board and choose the dish paired with the year asked for.', {
  practice: question('practice-read', 'Which dish will the family eat next year?', 'noodles', { board: '去年　包子\n今年　饺子\n明年　面条儿' }),
});

export const kitchenFeast: LessonDefinition = {
  id, version: 1, chapterId: 'festival-kitchen', chapterTitle: 'Festival Kitchen', chapterNumber: 16,
  title: 'Share festival dining habits', objective: 'Describe family festival meals across last year, this year and next year, portions and praise by ear and on a banquet board.',
  prerequisiteLessonIds: ['festival-kitchen-1-1'],
  resultText: 'You matched family festival dishes by year in speech and on the banquet board. Both skills will return in review.',
  learningSteps: [
    wordStep('kitchen-feast', 'feast-family', 'Family and children', 'Hear 家人 (family members) and 孩子 (child, children).', ['家人', '孩子']),
    wordStep('kitchen-feast', 'feast-kids', 'Son and daughter', 'Pair 儿子 (son) with 女儿 (daughter).', ['儿子', '女儿']),
    wordStep('kitchen-feast', 'feast-years', 'Last year and this year', 'Hear 去年 (last year) and 今年 (this year).', ['去年', '今年']),
    wordStep('kitchen-feast', 'feast-next', 'Next year and again', 'Combine 明年 (next year) with 再 (again) to say 明年再吃.', ['明年', '再']),
    wordStep('kitchen-feast', 'feast-portions', 'A little and some', 'Hear 一点儿 (a little bit) and 一些 (some) before a dish.', ['一点儿', '一些']),
    wordStep('kitchen-feast', 'feast-praise', 'Truly and also', 'Combine 真 (really, truly) with 好吃, and hear 还 (also, in addition).', ['真', '还']),
    wordStep('kitchen-feast', 'feast-meal', 'Meal and dishes', 'Hear 饭 (meal, cooked rice) and review 菜 (dish, cooked food).', ['饭', '菜']),
    wordStep('kitchen-feast', 'feast-follow', 'Eat and how about', 'Review 吃 (to eat) and use 呢 (how about…?) to ask 女儿呢？', ['吃', '呢']),
    wordStep('kitchen-feast', 'feast-buns', 'Steamed buns and dumplings', 'Tap the lacquer steamer for 包子 and the gold platter for 饺子.', ['包子', '饺子']),
    wordStep('kitchen-feast', 'feast-noodles', 'Noodles and delicious', 'Tap the festive noodle bowl for 面条儿 and review 好吃 (delicious).', ['面条儿', '好吃']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Share your family’s festival meal aloud', 'Ask what family members eat this year, then compare last year, this year and next year’s festival dishes aloud before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which dish will the family eat next year?', 'buns', { clip: '04' }),
    question('quiz-read', 'Which dish did the family eat last year?', 'dumplings', { board: '去年　饺子\n今年　面条儿\n明年　包子' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which dish did the family eat last year?', 'noodles', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which dish does the family eat this year?', 'buns', { board: '去年　面条儿\n今年　包子\n明年　饺子' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which dish does the family eat this year?', 'buns', { clip: '06' }),
    question('review-read', 'Which dish will the family eat next year?', 'dumplings', { board: '去年　包子\n今年　面条儿\n明年　饺子' }),
  ],
};
