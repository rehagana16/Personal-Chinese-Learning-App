import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-nature-3-1';
const hear = 'objective:hsk3-seasons:hear-season-scene';
const read = 'objective:hsk3-seasons:read-season-board';
export const hsk3SeasonsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听四季山水风景', label: 'Match sun, moon, or wind cues to spring blooms, autumn hills, or river-and-sea by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读四季山水牌', label: 'Find the seasonal scene paired with a sky cue on an emerald peaks board' },
] as const;

const scenes = {
  spring: 'Spring blooms (春天开花)',
  autumn: 'Cool autumn hills (秋天凉快爬山)',
  sea: 'River & sea (河海)',
} as const;
type SeasonScene = keyof typeof scenes;
const choices = Object.entries(scenes).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, scene: SeasonScene, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-season-scene' : 'read-season-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-seasons:' + source.clip } : { notice: { heading: 'Emerald Peaks seasons board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: scene,
  };
}

const lines = [
  { id: 'ask', text: '四季三季节一季！春天树、草、草地开花，夏天海、河，秋天凉快爬山，冬天刮风！', pinyin: 'Sìjì sān jìjié yí jì! Chūntiān shù, cǎo, cǎodì kāihuā, xiàtiān hǎi, hé, qiūtiān liángkuai páshān, dōngtiān guāfēng!', translation: 'Four seasons across the calendar! In spring trees, grass, and meadows bloom; in summer visit sea and river; in cool autumn climb mountains; in winter wind blows!', audioId: 'dialogue:hsk3-seasons:01' },
  { id: 'reply', text: '太阳、月亮！春天开花，秋天凉快爬山，四季河海！', pinyin: 'Tàiyáng, yuèliang! Chūntiān kāihuā, qiūtiān liángkuai páshān, sìjì hé hǎi!', translation: 'Sun and moon! Spring blooms, cool autumn mountain climbs, and rivers and seas across all four seasons!', audioId: 'dialogue:hsk3-seasons:02' },
];
const exchange = contextStep('ask-hsk3-seasons', 'Explore four seasons, sky and highland landscapes', 'Listen for 太阳 (sun), 月亮 (moon), and 刮风 (wind blowing) paired with 春天开花 (spring blooms), 秋天凉快爬山 (cool autumn hills), and 河海 (river and sea).', { lines });
const example = contextStep('seasons-board-example', 'Read the Emerald Peaks seasons board', 'Tap the ivory seasons board. Each row pairs a sky cue (太阳, 月亮, 刮风) with its landscape.', {
  notice: { heading: 'Emerald Peaks seasons board', detail: '太阳　春天开花\n月亮　秋天凉快爬山\n刮风　河海' },
});
const listen = contextStep('listen', 'Hear which landscape matches each sky cue', 'Play the voice and select the landscape paired with the sky cue asked for.', {
  practice: question('practice-hear', 'What appears under the moon?', 'autumn', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the Emerald Peaks seasons board', 'Open the seasons board and choose the landscape listed for the cue asked for.', {
  practice: question('practice-read', 'What matches the wind cue?', 'sea', { board: '太阳　春天开花\n月亮　秋天凉快爬山\n刮风　河海' }),
});

export const hsk3Seasons: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-seasons', chapterTitle: 'Peaks Nature & Seasons Reserve', chapterNumber: 29,
  title: 'Explore four seasons, sky and highland landscapes', objective: 'Describe seasons, weather, celestial sights, and nature using 四季, 季节, 季, 春天, 夏天, 秋天, 冬天, 凉快, 风, 刮, 太阳, 月亮, 山, 爬, 河, 海, 树, 草, 草地, and 开花.',
  prerequisiteLessonIds: ['hsk3-clinic-3-1'],
  resultText: 'You crossed into Region 8 Emerald Peaks and matched sky cues to spring blooms, cool autumn climbs, and rivers and seas. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-seasons', 'sn-four', 'Four seasons and season', 'Hear 四季 (the four seasons) and 季节 (season).', ['四季', '季节']),
    wordStep('hsk3-seasons', 'sn-spring', 'Season marker and spring', 'Hear 季 (season, quarter) and tap the blossom for 春天 (spring).', ['季', '春天']),
    wordStep('hsk3-seasons', 'sn-autumn', 'Summer and autumn', 'Contrast 夏天 (summer) with 秋天 (autumn, fall).', ['夏天', '秋天']),
    wordStep('hsk3-seasons', 'sn-cool', 'Winter and pleasantly cool', 'Hear 冬天 (winter) and 凉快 (pleasantly cool).', ['冬天', '凉快']),
    wordStep('hsk3-seasons', 'sn-wind', 'Wind and blow', 'Pair 风 (wind) with 刮 (to blow, scrape).', ['风', '刮']),
    wordStep('hsk3-seasons', 'sn-sky', 'Sun and moon', 'Contrast 太阳 (sun) with 月亮 (moon).', ['太阳', '月亮']),
    wordStep('hsk3-seasons', 'sn-climb', 'Mountain and climb', 'Tap the alpine peak for 山 (mountain) and 爬 (to climb).', ['山', '爬']),
    wordStep('hsk3-seasons', 'sn-water', 'River and sea', 'Tap the wave basin for 河 (river) and 海 (sea, ocean).', ['河', '海']),
    wordStep('hsk3-seasons', 'sn-flora', 'Tree and grass', 'Pair 树 (tree) with 草 (grass).', ['树', '草']),
    wordStep('hsk3-seasons', 'sn-bloom', 'Meadow and blossom', 'Hear 草地 (lawn, meadow) and 开花 (to bloom, flower).', ['草地', '开花']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Describe all four seasons across Emerald Peaks', 'Name spring blossoms, summer rivers and sea, cool autumn climbs, and winter winds under sun and moon before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'What appears under the sun?', 'sea', { clip: '04' }),
    question('quiz-read', 'What appears under the sun?', 'autumn', { board: '太阳　秋天凉快爬山\n月亮　春天开花\n刮风　河海' }),
  ],
  corrections: [
    { question: question('correct-hear', 'What matches the wind cue?', 'spring', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'What appears under the moon?', 'autumn', { board: '太阳　河海\n月亮　秋天凉快爬山\n刮风　春天开花' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'What appears under the moon?', 'sea', { clip: '06' }),
    question('review-read', 'What matches the wind cue?', 'spring', { board: '太阳　秋天凉快爬山\n月亮　河海\n刮风　春天开花' }),
  ],
};
