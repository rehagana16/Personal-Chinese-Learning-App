import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk2-sports-2-1';
const hear = 'objective:hsk2-sports:hear-sport-schedule';
const read = 'objective:hsk2-sports:read-park-board';
export const hsk2SportsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听运动公园安排', label: 'Match a weather or frequency cue to the right sport by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读运动公园日程', label: 'Find the sport paired with weather or frequency on a harbor park board' },
] as const;

const sports = {
  running: 'Running (跑步)',
  basketball: 'Basketball (篮球)',
  soccer: 'Soccer (足球)',
} as const;
type ParkSport = keyof typeof sports;
const choices = Object.entries(sports).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, sport: ParkSport, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-sport-schedule' : 'read-park-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk2-sports:' + source.clip } : { notice: { heading: 'Harbor sports board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: sport,
  };
}

const lines = [
  { id: 'ask', text: '三周运动开始！晴经常跑、跑步、游、游泳，阴打球、打篮球、踢足球！', pinyin: 'Sān zhōu yùndòng kāishǐ! Qíng jīngcháng pǎo, pǎobù, yóu, yóuyǒng, yīn dǎ qiú, dǎ lánqiú, tī zúqiú!', translation: 'Three weeks of sports begin! On sunny days we often run, jog, and swim; on overcast days we play ball, basketball, and soccer!', audioId: 'dialogue:hsk2-sports:01' },
  { id: 'reply', text: '有时动一动，站一周，运动完累！', pinyin: 'Yǒushí dòng yí dòng, zhàn yì zhōu, yùndòng wán lèi!', translation: 'Sometimes we move around and stand through the week, and after finishing exercise we are tired!', audioId: 'dialogue:hsk2-sports:02' },
];
const exchange = contextStep('ask-hsk2-sports', 'Plan weekly sports and weather', 'Listen for 晴 (sunny), 阴 (overcast), and 有时 (sometimes) paired with 跑步 (running), 打篮球 (basketball), and 踢足球 (soccer).', { lines });
const example = contextStep('sports-board-example', 'Read the harbor sports board', 'Tap the ivory park schedule. Each row pairs a weather or routine cue (晴, 阴, 有时) with a sport.', {
  notice: { heading: 'Harbor sports board', detail: '晴　跑步\n阴　打篮球\n有时　踢足球' },
});
const listen = contextStep('listen', 'Hear which sport fits each cue', 'Play the voice and select the sport paired with the weather or routine asked for.', {
  practice: question('practice-hear', 'Which sport is planned for overcast weather?', 'basketball', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the harbor sports board', 'Open the park board and choose the sport paired with the cue asked for.', {
  practice: question('practice-read', 'Which sport is played sometimes?', 'soccer', { board: '晴　跑步\n阴　打篮球\n有时　踢足球' }),
});

export const hsk2Sports: LessonDefinition = {
  id, version: 1, chapterId: 'hsk2-sports', chapterTitle: 'Harbor Sports Park', chapterNumber: 20,
  title: 'Plan running, swimming, ball games and weather', objective: 'Talk about running, swimming, basketball, soccer, ball verbs (打, 踢), sunny and overcast weather (晴, 阴), weekly routines (经常, 有时, 周), and starting or finishing exercise.',
  prerequisiteLessonIds: ['hsk2-cafe-2-1'],
  resultText: 'You matched harbor park weather and routines to running, basketball, and soccer by ear and on the park board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk2-sports', 'sp-sport', 'Sports and run', 'Hear 运动 (sports, exercise) and 跑 (to run).', ['运动', '跑']),
    wordStep('hsk2-sports', 'sp-jogswim', 'Jogging and swim', 'Tap 跑步 (running, jogging) and hear 游 (to swim).', ['跑步', '游']),
    wordStep('hsk2-sports', 'sp-swimball', 'Swimming and ball', 'Hear 游泳 (swimming) and 球 (ball).', ['游泳', '球']),
    wordStep('hsk2-sports', 'sp-bballsocc', 'Basketball and soccer', 'Tap the amber 篮球 (basketball) and striped 足球 (soccer).', ['篮球', '足球']),
    wordStep('hsk2-sports', 'sp-playverbs', 'Play ball and kick', 'Pair 打 (to play basketball, hit) with 踢 (to kick soccer).', ['打', '踢']),
    wordStep('hsk2-sports', 'sp-weather', 'Sunny and overcast', 'Contrast 晴 (sunny, clear) with 阴 (overcast, cloudy).', ['晴', '阴']),
    wordStep('hsk2-sports', 'sp-movetired', 'Move and tired', 'Hear 动 (to move) and 累 (tired).', ['动', '累']),
    wordStep('hsk2-sports', 'sp-startend', 'Begin and finish', 'Contrast 开始 (to start, begin) with 完 (to finish).', ['开始', '完']),
    wordStep('hsk2-sports', 'sp-freq', 'Often and sometimes', 'Compare 经常 (often) with 有时 (sometimes).', ['经常', '有时']),
    wordStep('hsk2-sports', 'sp-weekstand', 'Week and stand', 'Hear 周 (week) and 站 (to stand).', ['周', '站']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Plan a weekly harbor workout', 'Share what sports you run, swim, or play on sunny and overcast days and note how you feel after finishing, then compare with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which sport is planned for sunny weather?', 'soccer', { clip: '04' }),
    question('quiz-read', 'Which sport is planned for overcast weather?', 'running', { board: '晴　打篮球\n阴　跑步\n有时　踢足球' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which sport is played sometimes?', 'running', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which sport is planned for sunny weather?', 'soccer', { board: '晴　踢足球\n阴　打篮球\n有时　跑步' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which sport is planned for overcast weather?', 'soccer', { clip: '06' }),
    question('review-read', 'Which sport is played sometimes?', 'running', { board: '晴　打篮球\n阴　踢足球\n有时　跑步' }),
  ],
};
