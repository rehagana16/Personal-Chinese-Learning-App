import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  lessonPracticeResultSchema, lessonSessionViewSchema, repResultSchema, type Answer, type LessonSessionView, type SampledStrokes,
} from '@app/contracts';
import { apiGet, apiPost } from '../api.js';
import { ClassNotice, ClockFace, LessonQuestionInput, QuantityDots, SceneNotice, StudentCard, type NoticeObject } from '../drills/lesson-choice.js';
import { writingAvailable } from '../drills/writing-capability.js';
import { WritingDrill } from '../drills/writing.js';
import { SoundButton } from '../sound-button.js';
import { VillageWorld } from '../village-world.js';
import { villageStop } from '../village-stops.js';
import { WordCards } from '../drills/lesson-vocabulary.js';
import { lessonAdvanceInput, lessonPosition, readLessonReceipt, type LessonClientState } from '../session/lesson-machine.js';

type Feedback = { correct: boolean; expected?: string; recovered?: boolean };

const choiceMeshes: Record<string, Record<string, string> | undefined> = {
  stock: { largeBag: 'SizeLargeBag', smallBag: 'SizeSmallBag', largeCup: 'SizeLargeCup', smallCup: 'SizeSmallCup' },
  rain: { todayRain: 'RainTodayRain', todaySnow: 'RainTodaySnow', tomorrowRain: 'RainTomorrowRain', tomorrowSnow: 'RainTomorrowSnow' },
  places: { shop: 'GatePlaceShop', restaurant: 'GatePlaceRestaurant', cinema: 'GatePlaceCinema' },
  guest: { call: 'GuestPhone', happy: 'GuestHappy', busy: 'GuestBusy' },
  meals: { breakfast: 'MealBreakfast', lunch: 'MealLunch', dinner: 'MealDinner' },
  trips: { school: 'TripSchool', hospital: 'TripHospital', home: 'TripHome' },
  shopping: { clothes: 'ShopClothes', fruit: 'ShopFruit', phone: 'ShopPhone' },
  care: { doctor: 'CareDoctor', sleep: 'CareSleep', water: 'CareWater' },
  plans: { movie: 'PlanMovie', music: 'PlanMusic', play: 'PlanPlay' },
  studies: { elementary: 'StudyPrimary', middle: 'StudyMiddle', university: 'StudyUniversity' },
  campus: { read: 'CampusRead', talk: 'CampusTalk', ask: 'CampusAsk' },
  gate: { left: 'GateLeftArrow', right: 'GateRightArrow' },
  tea: { 'apple-tea': 'TrayAppleTea', 'apple-water': 'TrayAppleWater', 'bread-tea': 'TrayBreadTea', 'bread-water': 'TrayBreadWater' },
  garden: { book: 'GardenBook', song: 'GardenMic', tv: 'GardenTV' },
  classroom: { chinese: 'ClassPhrasebook', computer: 'ClassComputer', writing: 'ClassBrush' },
  yard: { book: 'YardBook', song: 'YardSong', slate: 'YardSlate' },
  workshop: { school: 'WorkSchool', hospital: 'WorkHospital', company: 'WorkCompany' },
  kitchen: { buns: 'KitchenBuns', dumplings: 'KitchenDumplings', noodles: 'KitchenNoodles' },
  clinic: { doctor: 'ClinicDoctor', rest: 'ClinicBed', water: 'ClinicWater' },
  market: { milk: 'MarketMilk', bread: 'MarketBread', cup: 'MarketCup',
    'yuan-3': 'MarketPrice3', 'yuan-5': 'MarketPrice5', 'yuan-8': 'MarketPrice8' },
  station: { train: 'StationTrain', plane: 'StationPlane', taxi: 'StationTaxi',
    'hour-1': 'StationClock1', 'hour-2': 'StationClock2', 'hour-3': 'StationClock3' },
};
const messageObjects: Record<string, NoticeObject | undefined> = {
  stock: { mesh: 'SizeShelfLabel', label: 'Read shelf label' },
  rain: { mesh: 'RainWeatherSlip', label: 'Read forecast slip' },
  places: { mesh: 'GatePlaceBoard', label: 'Read village guide' },
  guest: { mesh: 'GuestNote', label: 'Read guest note' },
  meals: { mesh: 'MealMenu', label: 'Read meal plan' },
  trips: { mesh: 'TripBoard', label: 'Read travel board' },
  shopping: { mesh: 'ShopTag', label: 'Read store board' },
  care: { mesh: 'CareCard', label: 'Read care note' },
  plans: { mesh: 'PlanInvite', label: 'Read Sunday plan' },
  studies: { mesh: 'StudyProfile', label: 'Read study board' },
  campus: { mesh: 'CampusSchedule', label: 'Read campus board' },
  welcome: { mesh: 'WelcomeLetter', label: 'Read visitor’s message' },
  tea: { mesh: 'TeaSlip', label: 'Read tray slip' },
  garden: { mesh: 'GardenProgram', label: 'Read the activity program' },
  classroom: { mesh: 'ClassTimetable', label: 'Read the class timetable' },
  yard: { cards: ['YardCard1', 'YardCard2', 'YardCard3'] },
  workshop: { mesh: 'WorkRoster', label: 'Read the shift board' },
  kitchen: { mesh: 'KitchenMenu', label: 'Open the festival menu' },
  clinic: { mesh: 'ClinicClipboard', label: 'Read the patient’s plan' },
  market: { mesh: 'MarketLabels', label: 'Read shelf labels' },
  station: { mesh: 'StationTicket', label: 'Read departure times' },
};

function sceneChoiceObject(location: string, id: string, choices: readonly { id: string }[]) {
  function prop(choice: string) {
    if (location === 'notice') {
      if (choice.startsWith('today-')) return 'CalendarLeft';
      if (choice.startsWith('tomorrow-')) return 'CalendarRight';
    }
    if (location === 'stall') {
      if (/Books?$/.test(choice)) return 'BookStock';
      if (/Pens?$/.test(choice)) return 'PenStock';
    }
    return undefined;
  }
  const mesh = prop(id);
  return mesh && choices.filter((choice) => prop(choice.id) === mesh).length === 1 ? mesh : undefined;
}

export function LessonPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  if (!id) return <p role="alert">This lesson address is incomplete.</p>;
  return <LessonRunner key={id} id={id} viewingResult={search.get('view') === 'result'} />;
}

function LessonRunner({ id, viewingResult }: { id: string; viewingResult: boolean }) {
  const [state, setState] = useState<LessonClientState>({ kind: 'loading', view: null });
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [showWritingModel, setShowWritingModel] = useState(false);
  const [trace, setTrace] = useState<SampledStrokes>([]);
  const [audioReady, setAudioReady] = useState(false);
  const [pendingReferences, setPendingReferences] = useState<ReadonlySet<string | number>>(() => new Set());
  const [activeLantern, setActiveLantern] = useState<{ quantity: number }>();
  const [error, setError] = useState<string | null>(null);
  const [receiptNeeded, setReceiptNeeded] = useState(false);
  const [reload, setReload] = useState(0);
  const busy = useRef(false);
  const lifetime = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const writingModel = useRef<HTMLHeadingElement>(null);
  const lanternButtons = useRef<HTMLUListElement>(null);
  const navigate = useNavigate();
  const path = '/lesson-sessions/' + encodeURIComponent(id);
  const view = state.view;
  const position = view && lessonPosition(view);

  function present(next: LessonSessionView, reset = true) {
    setState({ kind: 'ready', view: next });
    if (reset) {
      setAnswer(null);
      setFeedback(null);
      setDrawing(false);
      setShowWritingModel(false);
      setTrace([]);
      setAudioReady(false);
      setPendingReferences(new Set());
      setActiveLantern(undefined);
      setReceiptNeeded(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    setState({ kind: 'loading', view: null });
    setError(null);
    void apiGet(path, lessonSessionViewSchema, controller.signal).then((next) => {
      if (!controller.signal.aborted) present(next);
    }).catch(() => {
      if (!controller.signal.aborted) setState({ kind: 'error', view: null });
    });
    return () => controller.abort();
  }, [path, reload]);

  useEffect(() => { if (position) heading.current?.focus(); }, [position]);
  useEffect(() => { if (showWritingModel) writingModel.current?.focus(); }, [showWritingModel]);

  async function run(kind: 'submitting' | 'reconciling', work: (signal: AbortSignal) => Promise<void>) {
    const signal = lifetime.current?.signal;
    if (!view || !signal || signal.aborted || busy.current) return;
    busy.current = true;
    setState({ kind, view });
    setError(null);
    try {
      await work(signal);
    } finally {
      busy.current = false;
      if (!signal.aborted) setState((current) => current.view ? { kind: 'ready', view: current.view } : current);
    }
  }

  async function refresh(signal: AbortSignal, previous: LessonSessionView, failure?: string) {
    try {
      const next = await apiGet(path, lessonSessionViewSchema, signal);
      if (signal.aborted) return;
      const moved = lessonPosition(next) !== lessonPosition(previous);
      present(next, moved || !failure);
      if (!moved && failure) setError(failure);
    } catch {
      if (!signal.aborted) setError('Could not refresh this lesson. Check your connection and try again.');
    }
  }

  async function reconcile(signal: AbortSignal, previous: LessonSessionView, repId: string) {
    try {
      const receipt = await readLessonReceipt(id, repId, signal);
      if (signal.aborted) return;
      if (receipt.status === 'answered' && receipt.correct !== null) {
        setAnswer(null);
        setFeedback({ correct: receipt.correct, recovered: true });
        setReceiptNeeded(false);
      } else {
        await refresh(signal, previous, 'Answer was not recorded. Check the question and try again.');
        if (!signal.aborted) setReceiptNeeded(false);
      }
    } catch {
      if (!signal.aborted) {
        setReceiptNeeded(true);
        setError('Answer status is unknown. Check its status before trying again.');
      }
    }
  }

  function checkAnswer(chosen: Answer) {
    if (!view) return;
    const { step, question, phase } = view;
    void run('submitting', async (signal) => {
      if (step?.practice && (phase === 'learn' || phase === 'correction-learn')) {
        try {
          const result = await apiPost(path + '/practice', { expectedPhase: phase, stepId: step.id, answer: chosen }, lessonPracticeResultSchema);
          if (signal.aborted) return;
          setFeedback(result);
          setShowWritingModel(false);
          present({ ...view, step: { ...step, practicePassed: result.correct } }, false);
        } catch {
          await refresh(signal, view, 'Could not check this practice answer. Try again.');
        }
      } else if (question?.repId) {
        try {
          const result = await apiPost('/sessions/' + encodeURIComponent(id) + '/reps/' + encodeURIComponent(question.repId),
            { answer: chosen }, repResultSchema);
          if (!signal.aborted) setFeedback(result);
        } catch {
          if (!signal.aborted) setState({ kind: 'reconciling', view });
          await reconcile(signal, view, question.repId);
        }
      }
    });
  }

  function advance() {
    if (!view) return;
    const input = lessonAdvanceInput(view);
    if (!input) return;
    void run('submitting', async (signal) => {
      try {
        const next = await apiPost(path + '/advance', input, lessonSessionViewSchema);
        if (!signal.aborted) present(next);
      } catch {
        if (!signal.aborted) setState({ kind: 'reconciling', view });
        await refresh(signal, view, 'Could not continue from this position. Try again.');
      }
    });
  }

  function continueChapter(lessonId: string) {
    void run('submitting', async (signal) => {
      try {
        const next = await apiPost('/lessons/' + encodeURIComponent(lessonId) + '/start',
          { capabilities: { writing: writingAvailable() } }, lessonSessionViewSchema);
        if (!signal.aborted) navigate('/lesson-session/' + encodeURIComponent(next.id));
      } catch {
        if (!signal.aborted) setError('Could not open the next lesson. Return to Today to check availability.');
      }
    });
  }

  if (!view) return <div className="study-page">
    <h1>Lesson</h1>
    {state.kind === 'loading' ? <p role="status">Loading lesson…</p> : <div role="alert">
      <p>Could not load this lesson.</p>
      <button className="study-button" onClick={() => setReload((attempt) => attempt + 1)}>Retry</button>
    </div>}
    <p><Link to="/">Back to Today</Link></p>
  </div>;

  const pending = state.kind !== 'ready';
  const { phase, step } = view;
  const question = step?.practice ?? view.question;
  const audioQuestion = question?.presentation.startsWith('audio-');
  const selfCheckWriting = question?.presentation === 'write-character';
  const inputUnavailable = question?.presentation === 'write-character' && !writingAvailable();
  const unavailable = inputUnavailable ? 'writing' : view.unavailable;
  const validAnswer = answer && (answer.kind !== 'strokes' || (answer.strokes.length > 0 && !drawing));
  const lockedAnswer = receiptNeeded || (!step && feedback !== null) || (selfCheckWriting && !!step?.practicePassed);
  const progress = step ? `Step ${view.stepIndex + 1} of ${view.learningTotal}`
    : view.question ? `Question ${view.answered + 1} of ${view.total}` : '';
  const activeStage = phase === 'correction-learn' || phase === 'correction-quiz' ? 'Correction'
    : phase === 'quiz' ? 'Quiz' : step?.kind === 'practice' ? 'Practice' : 'Learn';
  const stages = activeStage === 'Correction' ? ['Learn', 'Practice', 'Quiz', 'Correction'] : ['Learn', 'Practice', 'Quiz'];
  const courtyard = view.lessonId === 'first-numbers-1-1' && !question && !!step?.references.length
    && step.references.every(({ quantity, audioUrl }) => quantity >= 1 && quantity <= 3 && audioUrl !== null);
  const stop = villageStop(view.lessonId);
  const location = stop?.scene ?? 'practice';
  const locationName = stop?.name ?? view.title;
  const gateSign = location === 'gate' && !!question?.notice;
  const schoolDesk = location === 'school' && view.lessonId !== 'introductions-1-1';
  const scheduleBoard = view.lessonId === 'notice-board-1-2';
  const inspectNotice = schoolDesk || scheduleBoard || location === 'stock' || location === 'rain' || location === 'places' || location === 'guest' || location === 'meals' || location === 'trips' || location === 'shopping' || location === 'care' || location === 'plans' || location === 'studies' || location === 'campus';
  let messageObject = messageObjects[location];
  if (scheduleBoard) messageObject = { mesh: 'Notice board paper|Notice board walnut frame|Notice board awning', label: 'Open class posting' };
  if (schoolDesk && (step?.notice || question?.notice)) messageObject = { mesh: 'Student card|Student desk', label: 'Open family note' };
  const sceneActivity = !!messageObject || schoolDesk;
  const sceneQuestion = (gateSign || sceneActivity) ? question : null;
  const chapterComplete = view.chapterComplete ?? !view.nextLessonId;
  function reportPlayback(key: string | number, ok: boolean) {
    setPendingReferences((previous) => {
      const next = new Set(previous);
      if (ok) next.delete(key); else next.add(key);
      return next;
    });
  }
  const speakers: Record<string, string> = location === 'welcome' ? { visitor: 'WelcomeVisitor', host: 'WelcomeHost' } : {};
  const dialogue = step?.lines && <ol className="dialogue-lines" aria-label="Dialogue">
    {step.lines.map((line, index) => <li key={line.id}>
      <p lang="zh">{line.text}</p>{view.version >= 2 || line.pinyin ? <details key={step.id}><summary>Show reading and meaning</summary>
        {line.pinyin && <p lang="zh-Latn">{line.pinyin}</p>}<p>{line.translation}</p>
      </details> : <p>{line.translation}</p>}
      {line.audioUrl && <div data-world-object={speakers[line.id]}>
        <SoundButton key={step.id + line.id} src={line.audioUrl} slow label={`Play line ${index + 1}`}
          onPlayback={(ok) => reportPlayback(line.id, ok)} />
      </div>}
    </li>)}
  </ol>;
  const references = !!step?.references.length && <ul className="lesson-references" role="list" ref={courtyard ? lanternButtons : undefined}
    aria-label={courtyard ? 'Lantern sounds' : undefined}>
    {step.references.map((item) => <li key={item.quantity} data-quantity={courtyard ? item.quantity : undefined}
      data-world-anchor={courtyard ? 'Sound_' + item.quantity : undefined}>
      {!courtyard && <p><strong>{item.quantity} · {item.label}</strong> <QuantityDots quantity={item.quantity} /></p>}
      {item.character && <p className="lesson-reference-glyph" lang="zh">{item.character}</p>}
      {item.pinyin && <p lang="zh-Latn">{item.pinyin}</p>}
      {item.audioUrl && <SoundButton src={item.audioUrl} label={'Play ' + item.label} visibleLabel={courtyard ? '▶' : undefined} slow
        onPlayback={(ok) => {
          if (ok && courtyard) setActiveLantern({ quantity: item.quantity });
          reportPlayback(item.quantity, ok);
        }} />}
    </li>)}
  </ul>;

  return <div className="study-page session-page lesson-page">
    <p className="eyebrow">{locationName}</p>
    <h1>{view.title}</h1>
    <p>{view.objective}</p>
    {phase !== 'passed' && <ol className="lesson-stages" role="list" aria-label="Lesson stages">
      {stages.map((stage) => <li key={stage} aria-current={stage === activeStage ? 'step' : undefined}>{stage}</li>)}
    </ol>}
    {error && <p role="alert">{error}</p>}
    {pending && <p role="status">{state.kind === 'reconciling' ? 'Checking saved progress…' : 'Saving progress…'}</p>}

    <div className="village-lesson-layout" data-posted-notice={sceneActivity || undefined}>
    <VillageWorld scene={location} activeLantern={activeLantern} onLantern={(quantity) => {
      if (courtyard) lanternButtons.current?.querySelector<HTMLButtonElement>(`[data-quantity="${quantity}"] button`)?.click();
      else if (step?.practice?.presentation === 'audio-quantity' && audioReady && !pending && !lockedAnswer
        && step.practice.choices.some(({ id }) => id === 'n' + quantity)) {
        setAnswer({ kind: 'choice', choiceId: 'n' + quantity });
        setActiveLantern({ quantity });
        setFeedback(null);
      }
    }}>{courtyard && references}
      {sceneActivity && dialogue && <div className="scene-dialogue">{dialogue}</div>}
      {schoolDesk && step?.reading && <div className="scene-question"><StudentCard key={step.id} {...step.reading} /></div>}
      {inspectNotice && step?.notice && <div className="scene-question"><SceneNotice key={step.id} notice={step.notice} object={messageObject} /></div>}
      {step?.vocabulary && <WordCards words={step.vocabulary} stepId={step.id} inScene />}
      {location === 'gate' && step?.notice && <ClassNotice {...step.notice} />}
      {sceneQuestion && !unavailable && <div className="scene-question" data-presentation={sceneQuestion.presentation}>
        <LessonQuestionInput key={sceneQuestion.repId ?? sceneQuestion.id}
          question={gateSign ? { ...sceneQuestion, choices: [...sceneQuestion.choices].sort((a, b) => a.id.localeCompare(b.id)) } : sceneQuestion}
          answer={answer} disabled={pending || lockedAnswer} audioReady={audioReady} onPlayback={setAudioReady}
          worldObjects={choiceMeshes[location]}
          speakerObject={location === 'welcome' ? 'WelcomeVisitor' : undefined}
          messageObject={messageObject}
          onAnswer={(choice) => { setAnswer(choice); if (step) setFeedback(null); }} />
      </div>}
      {!sceneQuestion && (location === 'notice' || location === 'stall' || location === 'weather') && question && <div className="scene-clock-answers">
        {question.choices.map((choice) => <span key={choice.id}
          data-world-object={sceneChoiceObject(location, choice.id, question.choices)}>
          <button className="study-button" disabled={pending || lockedAnswer || !!unavailable || (!!audioQuestion && !audioReady)}
            aria-pressed={answer?.kind === 'choice' && answer.choiceId === choice.id}
            onClick={() => { setAnswer({ kind: 'choice', choiceId: choice.id }); setFeedback(null); }}>
            {choice.hour && <ClockFace hour={choice.hour} />}{choice.label}
          </button>
        </span>)}
      </div>}
    </VillageWorld>
    {phase === 'passed' ? <section className="session-drill" aria-label="Lesson result">
      <h2 tabIndex={-1} ref={heading}>{chapterComplete ? 'Chapter passed' : 'Subchapter passed'}</h2>
      <p>{view.resultText ?? (!chapterComplete
        ? 'You completed this subchapter. These skills will return in spaced reviews.'
        : 'You recognized the sounds and characters for one, two, and three and wrote all three from memory. They will return in spaced reviews.')}</p>
      {view.nextLessonId && !viewingResult && <button className="study-button primary" disabled={pending} onClick={() => continueChapter(view.nextLessonId!)}>{chapterComplete ? 'Travel to the next chapter' : 'Start next subchapter'}</button>}
      {view.lessonId === 'introductions-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('introductions-1-2')}>Practice ages at Village School</button>}
      {view.lessonId === 'notice-board-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('notice-board-1-2')}>Practice class time and place</button>}
      {view.lessonId === 'supply-stall-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('supply-stall-1-2')}>Practice item sizes</button>}
      {view.lessonId === 'weather-pavilion-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('weather-pavilion-1-2')}>Practice rain and snow</button>}
      {view.lessonId === 'village-gate-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('village-gate-1-2')}>Describe village places</button>}
      {view.lessonId === 'welcome-pavilion-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('welcome-pavilion-1-2')}>Practice requests and feelings</button>}
      {view.lessonId === 'tea-house-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('tea-house-1-2')}>Plan daily meals</button>}
      {view.lessonId === 'village-station-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('village-station-1-2')}>Practice routes and companions</button>}
      {view.lessonId === 'market-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('market-1-2')}>Ask about stock and value</button>}
      {view.lessonId === 'clinic-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('clinic-1-2')}>Give advice and comfort a friend</button>}
      {view.lessonId === 'garden-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('garden-1-2')}>Make weekend plans</button>}
      {view.lessonId === 'classroom-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('classroom-1-2')}>Describe school and study skills</button>}
      {view.lessonId === 'school-yard-1-1' && !viewingResult && <button className="study-button" disabled={pending}
        onClick={() => continueChapter('school-yard-1-2')}>Describe campus rooms and routines</button>}
    </section> : <section className="session-drill" aria-label="Lesson activity">
      {progress && <div className="lesson-position">
        <p className="study-note">{progress}</p>
        <progress aria-label={step ? 'Lesson step position' : 'Quiz question position'}
          value={step ? view.stepIndex + 1 : view.answered + 1} max={step ? view.learningTotal : view.total} />
      </div>}
      <h2 tabIndex={-1} ref={heading}>{step?.title ?? (phase === 'quiz' ? 'Group quiz' : 'Corrective quiz')}</h2>
      {view.upgradeAvailable && <button className="study-button primary" disabled={pending}
        onClick={() => void run('submitting', async (signal) => {
          try {
            const next = await apiPost('/lessons/' + encodeURIComponent(view.lessonId) + '/start',
              { sessionId: view.id, upgradeFromVersion: view.version }, lessonSessionViewSchema);
            if (!signal.aborted) present(next);
          } catch { if (!signal.aborted) await refresh(signal, view, 'Could not start the updated lesson. Try again.'); }
        })}>Start updated lesson</button>}
      {phase === 'correction-learn' && <p>Revisit the items you missed, then try them again.</p>}
      {step && <>
        <p>{step.text}</p>
        {!sceneActivity && dialogue}
        {!schoolDesk && step.reading && <StudentCard {...step.reading} />}
        {step.notice && location !== 'gate' && !inspectNotice && <ClassNotice {...step.notice} />}
        {step.reviewVocabulary && <details key={step.id}><summary>Review words</summary>
          <WordCards stepId={step.id} words={step.reviewVocabulary} />
        </details>}
        {location === 'notice' && step.id === 'example' && <p><span className="clock-choice"><ClockFace hour={3} />3 PM</span></p>}
        {!courtyard && references}
        {step.demonstration && !step.practice?.writing && (writingAvailable()
          ? <WritingDrill key={step.id} rep={{ id: step.id, writing: { ...step.demonstration, mode: 'trace' } }}
            disabled={pending} value={trace} onChange={setTrace} onDrawingChange={setDrawing}
            instruction="Trace from the starting dots, following the stroke order." />
          : <svg className="lesson-static-writing" role="img" aria-label="Stroke outlines" viewBox={step.demonstration.viewBox.join(' ')}>
            <g transform="scale(1,-1)">{step.demonstration.paths.map((shape, index) => <path key={index} d={shape} />)}</g>
          </svg>)}
      </>}
      {unavailable && <div role="alert">
        <p>{unavailable === 'audio' ? 'A required sound is unavailable. Your position is saved.'
          : unavailable === 'writing' ? 'Writing input or its reference is unavailable. Continue on a compatible device.'
            : 'Required lesson content is unavailable. Your position is saved.'}</p>
        <button className="study-button" disabled={pending} onClick={() => void run('reconciling', (signal) => refresh(signal, view))}>Check availability</button>
      </div>}
      {question && !sceneQuestion && !unavailable && <LessonQuestionInput key={question.repId ?? question.id} question={question}
        answer={answer} disabled={pending || lockedAnswer || showWritingModel} audioReady={audioReady} onPlayback={setAudioReady}
        selfCheck={selfCheckWriting}
        onAnswer={(next) => {
          setAnswer(next);
          if (step) setFeedback(null);
          if (location === 'listen' && next.kind === 'choice') {
            const lantern = ['n1', 'n2', 'n3'].indexOf(next.choiceId);
            if (lantern !== -1) setActiveLantern({ quantity: lantern + 1 });
          }
        }} onDrawingChange={setDrawing} />}
      {feedback && <div role="status" className="session-feedback">
        <strong>{feedback.correct ? 'Correct' : 'Not quite'}</strong>
        {feedback.recovered && <p>Result from the saved answer.</p>}
        {feedback.expected && (!feedback.correct || !step) && <p>Answer <span lang={question?.choices.some((choice) => choice.glyph) || question?.presentation === 'write-character' ? 'zh' : undefined}>{feedback.expected}</span></p>}
      </div>}
      {question && !unavailable && !lockedAnswer && <button className="study-button primary"
        hidden={showWritingModel}
        disabled={pending || !validAnswer || (!!audioQuestion && !audioReady)}
        onClick={() => {
          if (selfCheckWriting) setShowWritingModel(true);
          else if (answer) checkAnswer(answer);
        }}>{selfCheckWriting ? 'Show model' : step ? 'Check practice' : 'Check answer'}</button>}
      {showWritingModel && question?.writing && answer?.kind === 'strokes' && <section aria-label="Writing self-check" className="writing-self-check">
        <h3 ref={writingModel} tabIndex={-1}>Compare with the model</h3>
        <svg className="lesson-static-writing" role="img" aria-label="Model character" viewBox={question.writing.viewBox.join(' ')}>
          <g transform="scale(1,-1)">{question.writing.paths.map((shape, index) => <path key={index} d={shape} />)}</g>
        </svg>
        {!lockedAnswer && <div className="writing-actions">
          <button className="study-button primary" disabled={pending} onClick={() => checkAnswer({
            kind: 'writing-self-check', strokes: answer.strokes, correct: true,
          })}>I got it right</button>
          <button className="study-button" disabled={pending} onClick={() => checkAnswer({
            kind: 'writing-self-check', strokes: answer.strokes, correct: false,
          })}>I got it wrong</button>
        </div>}
      </section>}
      {receiptNeeded && view.question?.repId && <button className="study-button" disabled={pending}
        onClick={() => void run('reconciling', (signal) => reconcile(signal, view, view.question!.repId!))}>Check answer status</button>}
      {!step && feedback && <button className="study-button primary" disabled={pending}
        onClick={() => void run('reconciling', (signal) => refresh(signal, view))}>Continue</button>}
      {step ? <button className="study-button" disabled={pending || !!unavailable || pendingReferences.size > 0 || drawing || !lessonAdvanceInput(view)}
        onClick={advance}>{view.stepIndex + 1 < view.learningTotal ? 'Continue' : phase === 'learn' ? 'Start group quiz' : 'Start corrective quiz'}</button>
        : !question && <button className="study-button primary" disabled={pending || !lessonAdvanceInput(view)}
          onClick={advance}>See quiz result</button>}
    </section>}
    </div>
    {!pending && <p><Link className="page-back-link" to="/">{phase === 'passed' ? 'Back to Today' : 'Pause and return to Today'}</Link>
      {(step || phase === 'passed') && <Link className="page-back-link" to="/map" state={{ lessonSessionId: id }}>Open Notebook</Link>}
    </p>}
  </div>;
}
