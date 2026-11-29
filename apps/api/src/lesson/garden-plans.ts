import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'garden-1-2';
const hear = 'objective:garden-plans:hear-plan';
const read = 'objective:garden-plans:read-invitation';
export const gardenPlansReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听周末安排', label: 'Identify a Sunday leisure plan from a spoken invitation' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读周末邀请', label: 'Read a friend’s written Sunday leisure invitation' },
] as const;

const activities = {
  movie: 'Watch a movie',
  music: 'Listen to songs',
  play: 'Go play',
} as const;
type Activity = keyof typeof activities;
const choices = Object.entries(activities).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, activity: Activity, source: { clip: string } | { invite: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-plan' : 'read-invitation',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: listening ? 'What do they plan to do on Sunday?' : 'What does the Sunday plan invite you to do?',
    ...(listening ? { audioId: 'dialogue:garden-plans:' + source.clip } : { notice: { heading: 'Sunday plan', detail: source.invite } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: activity,
  };
}

const lines = [
  { id: 'invite', text: '星期天我们去看电影吧！', pinyin: 'Xīngqītiān wǒmen qù kàn diànyǐng ba!', translation: 'Let us go watch a movie on Sunday!', audioId: 'dialogue:garden-plans:01' },
  { id: 'agree', text: '电影很好看，我们也听歌吧，歌很好听。', pinyin: 'Diànyǐng hěn hǎokàn, wǒmen yě tīng gē ba, gē hěn hǎotīng.', translation: 'The movie is great to watch; let us listen to songs too, the songs sound great.', audioId: 'dialogue:garden-plans:02' },
];
const exchange = contextStep('make-plan', 'Make a Sunday plan', 'Listen to 星期天我们…吧 for an invitation and 好看 / 好听 for why each activity appeals.', { lines });
const example = contextStep('plans-invite-example', 'Read a Sunday plan', 'Tap the ivory invitation card. Look for what follows 我们…吧.', {
  notice: { heading: 'Sunday plan', detail: '星期天我们去看电影吧！电影很好看。' },
});
const listen = contextStep('listen', 'Hear the Sunday plan', 'The speaker mentions two hobbies. Pick the one invited for Sunday after 星期天我们.', {
  practice: question('practice-hear', 'movie', { clip: '03' }),
});
const inviteStep = contextStep('read', 'Read the Sunday invitation', 'Open the Sunday plan and pick the activity your friend invites you to join.', {
  practice: question('practice-read', 'music', { invite: '星期天我们听歌吧！歌很好听，我们也唱歌吧。' }),
});

export const gardenPlans: LessonDefinition = {
  id, version: 1, chapterId: 'garden', chapterTitle: 'Garden', chapterNumber: 12,
  title: 'Make weekend plans', objective: 'Understand leisure invitations, evaluations and Sunday plans in speech and short written invitations.',
  prerequisiteLessonIds: ['garden-1-1'],
  resultText: 'You followed spoken Sunday plans and read written leisure invitations. Both skills will return in review.',
  learningSteps: [
    wordStep('garden-plans', 'plans-movie', 'Movies and good to watch', 'Tap the film reel for 电影 (movie) and hear 好看 (great to watch).', ['电影', '好看']),
    wordStep('garden-plans', 'plans-music', 'Songs and pleasant to hear', 'Tap the music stand for 歌 (song) and hear 好听 (pleasant to listen to).', ['歌', '好听']),
    wordStep('garden-plans', 'plans-play', 'Play and fun', 'Tap the garden kite for 玩 (play, hang out) and hear 好玩儿 (fun).', ['玩', '好玩儿']),
    wordStep('garden-plans', 'plans-verbs', 'Listen and sing', 'Combine 听 with 歌 to listen to songs, and 唱 with 歌 to sing.', ['听', '唱']),
    wordStep('garden-plans', 'plans-day', 'Sunday and we', 'Hear 星期天 (Sunday) and 我们 (we, us) for making plans together.', ['星期天', '我们']),
    wordStep('garden-plans', 'plans-both', 'Also and both', 'Use 也 for “also” and 都 before a verb for “both” or “all.”', ['也', '都']),
    wordStep('garden-plans', 'plans-go', 'Go and watch', 'Review 去 (to go) and 看 (to watch) in 去看电影.', ['去', '看']),
    wordStep('garden-plans', 'plans-suggest', 'Very and let’s', 'Review 很 before 好看 / 好听 / 好玩儿 and 吧 to make a friendly invitation.', ['很', '吧']),
    exchange, example, listen, inviteStep,
    contextStep('speak', 'Invite a friend for Sunday', 'Invite a friend to a Sunday movie aloud, then agree and add a second activity before comparing with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'play', { clip: '04' }),
    question('quiz-read', 'movie', { invite: '我们都去看电影吧！星期天电影很好看。' }),
  ],
  corrections: [
    { question: question('correct-hear', 'music', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'play', { invite: '星期天我们都去玩吧！很好玩儿。' }), steps: [example, inviteStep] },
  ],
  reviews: [
    question('review-hear', 'movie', { clip: '06' }),
    question('review-read', 'music', { invite: '我们都听歌、唱歌吧！星期天歌很好听。' }),
  ],
};
