import { contextStep, type ContextQuestion, type LessonDefinition } from './pilot.js';
import { wordStep } from './vocabulary.js';

const id = 'village-station-1-2';
const hear = 'objective:station-trips:hear-destination';
const read = 'objective:station-trips:read-route-board';
export const stationTripsReviewAtoms = [
  { id: hear, kind: 'course-objective', track: 'hanzi', form: '听去向交通', label: 'Match a traveler’s mode of transport to their destination by ear' },
  { id: read, kind: 'course-objective', track: 'hanzi', form: '读行程路线', label: 'Find a destination by transport mode on a station travel board' },
] as const;

const destinations = {
  school: 'School',
  hospital: 'Hospital',
  home: 'Home',
} as const;
type Destination = keyof typeof destinations;
const choices = Object.entries(destinations).map(([choiceId, label]) => ({ id: choiceId, label }));

function question(key: string, modePrompt: string, destination: Destination, source: { clip: string } | { board: string }): ContextQuestion {
  const listening = 'clip' in source;
  return {
    id: id + '@1/' + key, objectiveId: listening ? 'hear-destination' : 'read-route-board',
    targetAtomId: listening ? hear : read, skill: listening ? 'hear' : 'recognize',
    presentation: listening ? 'audio-choice' : 'reading-choice',
    prompt: modePrompt,
    ...(listening ? { audioId: 'dialogue:station-trips:' + source.clip } : { notice: { heading: 'Travel board', detail: source.board } }),
    choices, choiceIds: choices.map((choice) => choice.id), correctChoiceId: destination,
  };
}

const lines = [
  { id: 'ask', text: '朋友怎么去医院？', pinyin: 'Péngyou zěnme qù yīyuàn?', translation: 'How does your friend go to the hospital?', audioId: 'dialogue:station-trips:01' },
  { id: 'reply', text: '他开车去医院，她坐出租车回家。', pinyin: 'Tā kāichē qù yīyuàn, tā zuò chūzūchē huí jiā.', translation: 'He drives to the hospital, and she takes a taxi home.', audioId: 'dialogue:station-trips:02' },
];
const exchange = contextStep('ask-trip', 'Ask how someone gets there', 'Listen to 怎么 before 去医院 to ask how someone travels, then hear two different routes.', { lines });
const example = contextStep('trip-board-example', 'Read a station travel board', 'Tap the ivory travel board. Each line links a way of traveling with a destination.', {
  notice: { heading: 'Travel board', detail: '开车　去医院\n坐出租车　回家\n坐火车　来学校' },
});
const listen = contextStep('listen', 'Follow each traveler’s route', 'Play the voice and pick the destination reached by the transport mode asked for.', {
  practice: question('practice-hear', 'Where does the driver go by car?', 'hospital', { clip: '03' }),
});
const boardStep = contextStep('read', 'Check the travel board', 'Open the travel board and pick the destination for the requested mode of transport.', {
  practice: question('practice-read', 'Where does the traveler go by train?', 'school', { board: '开车　去医院\n坐出租车　回家\n坐火车　来学校' }),
});

export const stationTrips: LessonDefinition = {
  id, version: 1, chapterId: 'village-station', chapterTitle: 'Village Station', chapterNumber: 9,
  title: 'Follow routes and companions', objective: 'Understand where a friend or family member is going and how they get there in speech and on a travel board.',
  prerequisiteLessonIds: ['village-station-1-1'],
  resultText: 'You matched travel modes to destinations by ear and on the station travel board. Both skills will return in review.',
  learningSteps: [
    wordStep('station-trips', 'trips-move', 'Go and return', 'Use 去 to go somewhere and 回 to return home.', ['去', '回']),
    wordStep('station-trips', 'trips-come', 'Come and ask how', 'Hear 来 for coming toward you and 怎么 to ask how someone travels.', ['来', '怎么']),
    wordStep('station-trips', 'trips-drive', 'Drive or ride', 'Compare 开车 (drive a car) with 坐 (ride a train or taxi).', ['开车', '坐']),
    wordStep('station-trips', 'trips-people', 'Friends and he', 'Hear 朋友 (friend) and 他 (he) before following who travels where.', ['朋友', '他']),
    wordStep('station-trips', 'trips-she', 'She and home', 'Notice 她 sounds like 他 in speech and pairs with 家 for home.', ['她', '家']),
    wordStep('station-trips', 'trips-places', 'School and hospital', 'Tap the model school and clinic to review 学校 and 医院.', ['学校', '医院']),
    wordStep('station-trips', 'trips-rides', 'Taxi and train', 'Review 出租车 and 火车 before hearing two-route travel plans.', ['出租车', '火车']),
    exchange, example, listen, boardStep,
    contextStep('speak', 'Ask and describe how to travel', 'Ask how a friend gets to the hospital, then answer aloud with two travelers’ routes and compare with the model.', { lines }),
  ],
  quiz: [
    question('quiz-hear', 'Where does the traveler go by taxi?', 'school', { clip: '04' }),
    question('quiz-read', 'Where does the driver go by car?', 'home', { board: '开车　回家\n坐出租车　去医院\n坐火车　来学校' }),
  ],
  corrections: [
    { question: question('correct-hear', 'Where does the traveler go by train?', 'home', { clip: '05' }), steps: [exchange, listen] },
    { question: question('correct-read', 'Where does the traveler go by taxi?', 'hospital', { board: '开车　来学校\n坐出租车　去医院\n坐火车　回家' }), steps: [example, boardStep] },
  ],
  reviews: [
    question('review-hear', 'Where does the driver go by car?', 'school', { clip: '06' }),
    question('review-read', 'Where does the traveler go by train?', 'hospital', { board: '开车　回家\n坐出租车　来学校\n坐火车　去医院' }),
  ],
};
