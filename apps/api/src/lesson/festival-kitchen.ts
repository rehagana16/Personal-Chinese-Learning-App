import type { ContextQuestion, LessonDefinition, LessonLearningStep } from './pilot.js';
import { wordStep } from './vocabulary.js';

const chapter = 'festival-kitchen';
const id = 'festival-kitchen-1-1';
const audio = (clip: string) => `dialogue:${chapter}:${clip}`;
const hear = 'objective:festival-kitchen:hear-preference';
const read = 'objective:festival-kitchen:read-menu';
const dishes = { buns: '包子', dumplings: '饺子', noodles: '面条儿' } as const;
const drinks = { tea: '茶', water: '水', milk: '牛奶' } as const;
type Dish = keyof typeof dishes;
type Drink = keyof typeof drinks;
type MenuRow = readonly [Dish, Drink];
type Menu = readonly [MenuRow, MenuRow, MenuRow];
const choices = [{ id: 'buns', label: 'Steamed buns' }, { id: 'dumplings', label: 'Dumplings' }, { id: 'noodles', label: 'Noodles' }];
const choiceIds = choices.map(({ id }) => id);

export const kitchenReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '喜欢吃 / 不喜欢吃', label: 'Hear a family food preference' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '包子 / 饺子 / 面条儿', label: 'Find the dish paired with a drink on a menu' },
] as const;

function preference(key: string, clip: string, person: 'mother' | 'father', dish: Dish): ContextQuestion {
  return { id: `${id}@1/${key}`, objectiveId: 'hear-preference', targetAtomId: hear, skill: 'hear', presentation: 'audio-choice',
    prompt: `Which dish does the speaker’s ${person} like?`, audioId: audio(clip), choices, choiceIds, correctChoiceId: dish };
}

function menu(key: string, entries: Menu, selected: 0 | 1 | 2): ContextQuestion {
  const [dish, drink] = entries[selected];
  const detail = entries.map(([food, beverage]) => dishes[food] + '　' + drinks[beverage]).join('\n');
  return { id: `${id}@1/${key}`, objectiveId: 'read-menu', targetAtomId: read, skill: 'recognize', presentation: 'reading-choice',
    prompt: `Which dish comes with ${drink} on this menu?`, notice: { heading: 'Festival set menu', detail },
    choices, choiceIds, correctChoiceId: dish };
}

const baskets = wordStep(chapter, 'kitchen-baskets', 'Explore the basket and plate',
  'Tap the round steamed buns in the bamboo basket. Then tap the folded dumplings on the blue plate.', ['包子', '饺子']);
const bowl = wordStep(chapter, 'kitchen-bowl', 'Find the noodle bowl',
  'Tap the bowl with chopsticks to hear the word for noodles. Listen to chá, a drink you will see on the menu.', ['面条儿', '茶']);
const beverages = wordStep(chapter, 'kitchen-drinks', 'Meet the other two drinks',
  'Each dish comes with one drink. Listen to the words for water and milk.', ['水', '牛奶']);
const verbs = wordStep(chapter, 'kitchen-verbs', 'Eat a dish or drink a cup',
  'Use chī with food and hē with a drink. Say each word after the recording.', ['吃', '喝']);
const likes = wordStep(chapter, 'kitchen-likes', 'Listen for a change of meaning',
  'Xǐhuan means “like.” Put bù before it to say “don’t like.” Listen for that short word before choosing a dish.', ['喜欢', '不']);
const people = wordStep(chapter, 'kitchen-people', 'Ask your guest',
  'Use nǐ when you ask the guest. Use wǒ when you give your own answer.', ['我', '你']);
const family = wordStep(chapter, 'kitchen-family', 'Hear about the family',
  'A guest can also tell you what their mother or father likes to eat.', ['妈妈', '爸爸']);
const what = wordStep(chapter, 'kitchen-ask', 'Ask what someone likes',
  'Shénme means “what.” Use it in place of the dish when you ask a question.', ['什么']);
const model: LessonLearningStep = {
  id: 'kitchen-model', title: 'Welcome a guest to the kitchen', kind: 'example', showCharacters: false, references: [],
  text: 'Listen to the question, then hear which food and drink the guest enjoys.',
  lines: [
    { id: 'question', text: '你喜欢吃什么？', pinyin: 'Nǐ xǐhuan chī shénme?', translation: 'What do you like to eat?', audioId: audio('01') },
    { id: 'reply', text: '我喜欢吃饺子，喜欢喝茶。', pinyin: 'Wǒ xǐhuan chī jiǎozi, xǐhuan hē chá.', translation: 'I like eating dumplings and drinking tea.', audioId: audio('02') },
  ],
};
const hearing: LessonLearningStep = {
  id: 'kitchen-listen', title: 'Serve the dish they like', kind: 'practice', showCharacters: false, references: [],
  text: 'The speaker names two dishes. Tap the one the family member likes.',
  practice: preference('practice-hear', '03', 'mother', 'buns'),
};
const reading: LessonLearningStep = {
  id: 'kitchen-read', title: 'Read the festival menu', kind: 'practice', showCharacters: false, references: [],
  text: 'Open the menu and find the drink in the question. Read across that row and tap the matching dish.',
  practice: menu('practice-read', [['noodles', 'water'], ['buns', 'milk'], ['dumplings', 'tea']], 2),
};
const quizMenu: Menu = [['dumplings', 'water'], ['buns', 'tea'], ['noodles', 'milk']];

export const festivalKitchen: LessonDefinition = {
  id, version: 1, chapterId: chapter, chapterNumber: 16, chapterTitle: 'Festival Kitchen', title: 'Serve a festival meal',
  prerequisiteLessonIds: ['workshop-1-1'], objective: 'Hear which traditional dish a guest likes and read food and drink pairings on a menu.',
  resultText: 'You served a family favorite and matched a dish to its drink. Both skills will return in review.',
  learningSteps: [baskets, bowl, beverages, verbs, likes, people, family, what, model, hearing, reading, {
    ...model, id: 'kitchen-speak', title: 'Share your festival favorites',
    text: 'Ask the guest what they like to eat. Answer aloud with a dish and drink of your choice, using the model exchange.',
  }],
  quiz: [preference('quiz-hear', '04', 'father', 'noodles'), menu('quiz-read', quizMenu, 1)],
  corrections: [
    { steps: [likes, { ...hearing, id: 'kitchen-rehear', practice: preference('retry-hear', '04', 'father', 'noodles') }],
      question: preference('correct-hear', '05', 'mother', 'dumplings') },
    { steps: [beverages, { ...reading, id: 'kitchen-reread', practice: menu('retry-read', quizMenu, 1) }],
      question: menu('correct-read', [['noodles', 'tea'], ['dumplings', 'milk'], ['buns', 'water']], 0) },
  ],
  reviews: [preference('review-hear', '06', 'father', 'buns'),
    menu('review-read', [['buns', 'tea'], ['noodles', 'water'], ['dumplings', 'milk']], 2)],
};
