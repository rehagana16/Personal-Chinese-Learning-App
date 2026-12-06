import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'hsk3-feelings-3-1';
const hear = 'objective:hsk3-feelings:hear-feeling-state';
const read = 'objective:hsk3-feelings:read-feelings-board';
export const hsk3FeelingsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听心情情绪表达', label: 'Match inward-heart, interest, or what-to-do cues to joy, worry, or upset feelings by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读心情情绪牌', label: 'Find the feeling paired with a cue on a peaks feelings board' },
] as const;

const feelings = {
  joy: 'Happy & fond (开心喜爱)',
  worry: 'Worried & anxious (担心着急)',
  upset: 'Angry & sad (生气难过)',
} as const;
type FeelingState = keyof typeof feelings;
const choices = Object.entries(feelings).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, prompt: string, state: FeelingState, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-feeling-state' : 'read-feelings-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt,
    ...(listening ? { audioId: 'dialogue:hsk3-feelings:' + source.clip } : { notice: { heading: 'Peaks feelings board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: state,
  };
}

const lines = [
  { id: 'ask', text: '心里感到开心、喜爱、热情！一兴趣、感兴趣、愿意，二奇怪！', pinyin: 'Xīnlǐ gǎndào kāixīn, xǐ’ài, rèqíng! Yī xìngqù, gǎn xìngqù, yuànyì, èr qíguài!', translation: 'Feeling happy, fond, and warm in one’s heart! Interest, being interested, and willing, yet strange too!', audioId: 'dialogue:hsk3-feelings:01' },
  { id: 'reply', text: '担心、着急、急，怕、害怕！生气、难过、哭，难看、难听，怎么办！', pinyin: 'Dānxīn, zháojí, jí, pà, hàipà! Shēngqì, nánguò, kū, nánkàn, nántīng, zěnme bàn!', translation: 'Worried, anxious, rushed, and afraid! Angry, sad, crying, unsightly, harsh-sounding, what shall we do!', audioId: 'dialogue:hsk3-feelings:02' },
];
const exchange = contextStep('ask-hsk3-feelings', 'Express feelings, worries and enthusiasm', 'Listen for 心里 (inward heart), 感兴趣 (interest), and 怎么办 (what to do) paired with 开心喜爱 (happy and fond), 担心着急 (worried and anxious), and 生气难过 (angry and sad).', { lines });
const example = contextStep('feelings-board-example', 'Read the peaks feelings board', 'Tap the ivory feelings board. Each row pairs a mood cue (心里, 感兴趣, 怎么办) with its feeling.', {
  notice: { heading: 'Peaks feelings board', detail: '心里　开心喜爱\n感兴趣　担心着急\n怎么办　生气难过' },
});
const listen = contextStep('listen', 'Hear which feeling matches each mood cue', 'Play the voice and select the feeling paired with the cue asked for.', {
  practice: question('practice-hear', 'Which feeling pairs with interest?', 'worry', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the peaks feelings board', 'Open the feelings board and choose the feeling listed for the cue asked for.', {
  practice: question('practice-read', 'Which feeling asks what to do?', 'upset', { board: '心里　开心喜爱\n感兴趣　担心着急\n怎么办　生气难过' }),
});

export const hsk3Feelings: LessonDefinition = {
  id, version: 1, chapterId: 'hsk3-feelings', chapterTitle: 'Peaks Feelings & Fellowship Hall', chapterNumber: 32,
  title: 'Express feelings, worries and enthusiasm', objective: 'Describe inner emotions, enthusiasm, anxiety, and reactions using 心里, 感到, 开心, 喜爱, 热情, 兴趣, 感兴趣, 愿意, 担心, 着急, 急, 怕, 害怕, 生气, 难过, 哭, 难看, 难听, 奇怪, and 怎么办.',
  prerequisiteLessonIds: ['hsk3-academy-3-1'],
  resultText: 'You matched Peaks Feelings cues to happy and fond, worried and anxious, and angry and sad by ear and on the feelings board. Both skills will return in review.',
  learningSteps: [
    wordStep('hsk3-feelings', 'fl-heart', 'In one’s heart and feel', 'Hear 心里 (in one’s heart) and 感到 (to feel, sense).', ['心里', '感到']),
    wordStep('hsk3-feelings', 'fl-joy', 'Happy and fond of', 'Tap the amber lantern for 开心 (happy, joyful) and 喜爱 (love, be fond of).', ['开心', '喜爱']),
    wordStep('hsk3-feelings', 'fl-warm', 'Warm and interest', 'Pair 热情 (warm, enthusiastic) with 兴趣 (interest).', ['热情', '兴趣']),
    wordStep('hsk3-feelings', 'fl-will', 'Interested and willing', 'Hear 感兴趣 (be interested in) and 愿意 (be willing to).', ['感兴趣', '愿意']),
    wordStep('hsk3-feelings', 'fl-worry', 'Worry and anxious', 'Tap the slate raincloud for 担心 (worry) and 着急 (anxious, in a hurry).', ['担心', '着急']),
    wordStep('hsk3-feelings', 'fl-fear', 'Urgent and fear', 'Pair 急 (urgent, hurried) with 怕 (fear, be afraid).', ['急', '怕']),
    wordStep('hsk3-feelings', 'fl-scared', 'Scared and angry', 'Hear 害怕 (be scared, afraid) and tap the theatre mask for 生气 (angry).', ['害怕', '生气']),
    wordStep('hsk3-feelings', 'fl-sad', 'Sad and cry', 'Pair 难过 (sad, upset) with 哭 (to cry, weep).', ['难过', '哭']),
    wordStep('hsk3-feelings', 'fl-harsh', 'Unsightly and harsh-sounding', 'Contrast 难看 (ugly, unsightly) with 难听 (unpleasant to hear).', ['难看', '难听']),
    wordStep('hsk3-feelings', 'fl-odd', 'Strange and what to do', 'Hear 奇怪 (strange, odd) and 怎么办 (what to do).', ['奇怪', '怎么办']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Share changing emotions and ask what to do', 'Express joy, enthusiasm, worry, fear, anger, and sadness in one’s heart before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Which feeling fills the inward heart?', 'upset', { clip: '04' }),
    question('quiz-read', 'Which feeling fills the inward heart?', 'worry', { board: '心里　担心着急\n感兴趣　开心喜爱\n怎么办　生气难过' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Which feeling asks what to do?', 'joy', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Which feeling pairs with interest?', 'worry', { board: '心里　生气难过\n感兴趣　担心着急\n怎么办　开心喜爱' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Which feeling pairs with interest?', 'upset', { clip: '06' }),
    question('review-read', 'Which feeling asks what to do?', 'joy', { board: '心里　担心着急\n感兴趣　生气难过\n怎么办　开心喜爱' }),
  ],
};
