import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  lessonPracticeResultSchema, lessonSessionViewSchema, repResultSchema,
  type Answer, type LessonSessionView, type SampledStrokes,
} from '@app/contracts';
import { apiGet, apiPost } from '../api.js';
import {
  ClassNotice, ClockFace, LessonQuestionInput, QuantityDots, SceneNotice, StudentCard,
} from '../drills/lesson-choice.js';
import { WordCards } from '../drills/lesson-vocabulary.js';
import { writingAvailable } from '../drills/writing-capability.js';
import { WritingDrill } from '../drills/writing.js';
import {
  lessonAdvanceInput, lessonPosition, readLessonReceipt, type LessonClientState,
} from '../session/lesson-machine.js';
import { SoundButton } from '../sound-button.js';
import {
  buildLessonPropPins, collectPinMeshes, matchesMesh, resolveSceneChoiceMesh, splitMeshes,
  type PropPin,
} from '../world/lesson-props.js';
import type { PropFeedback } from '../world/world-engine.js';
import {
  activityByLessonId, landmarkById, regionById, worldRegions,
} from '../world/world-registry.js';
import { WorldPropPins } from '../world/WorldPropPins.js';
import { useWorldProps, useWorldScene, useWorldStage } from '../world/WorldViewport.js';

type Feedback = { correct: boolean; expected?: string; recovered?: boolean };

const optionalNextActivity: Record<string, { lessonId: string; label: string }> = {
  'introductions-1-1': { lessonId: 'introductions-1-2', label: 'Practice ages at Village School' },
  'notice-board-1-1': { lessonId: 'notice-board-1-2', label: 'Practice class time and place' },
  'notice-board-1-2': { lessonId: 'notice-board-1-3', label: 'Read dates, minutes and big numbers' },
  'supply-stall-1-1': { lessonId: 'supply-stall-1-2', label: 'Practice item sizes' },
  'weather-pavilion-1-1': { lessonId: 'weather-pavilion-1-2', label: 'Practice rain and snow' },
  'village-gate-1-1': { lessonId: 'village-gate-1-2', label: 'Describe village places' },
  'village-gate-1-2': { lessonId: 'village-gate-1-3', label: 'Locate devices and give directions' },
  'welcome-pavilion-1-1': { lessonId: 'welcome-pavilion-1-2', label: 'Practice requests and feelings' },
  'welcome-pavilion-1-2': { lessonId: 'welcome-pavilion-1-3', label: 'Take calls and introduce circles' },
  'tea-house-1-1': { lessonId: 'tea-house-1-2', label: 'Plan daily meals' },
  'village-station-1-1': { lessonId: 'village-station-1-2', label: 'Practice routes and companions' },
  'market-1-1': { lessonId: 'market-1-2', label: 'Ask about stock and value' },
  'market-1-2': { lessonId: 'market-1-3', label: 'Pick clothes, pets and point things out' },
  'clinic-1-1': { lessonId: 'clinic-1-2', label: 'Give advice and comfort a friend' },
  'garden-1-1': { lessonId: 'garden-1-2', label: 'Make weekend plans' },
  'classroom-1-1': { lessonId: 'classroom-1-2', label: 'Describe school and study skills' },
  'classroom-1-2': { lessonId: 'classroom-1-3', label: 'Check Chinese lessons, senses and rest' },
  'school-yard-1-1': { lessonId: 'school-yard-1-2', label: 'Describe campus rooms and routines' },
  'workshop-1-1': { lessonId: 'workshop-1-2', label: 'Describe jobs and work schedules' },
  'festival-kitchen-1-1': { lessonId: 'festival-kitchen-1-2', label: 'Share festival dining habits' },
  'hsk2-transit-2-1': { lessonId: 'hsk2-transit-2-2', label: 'Plan flights, hotels and meeting spots' },
  'hsk2-cafe-2-1': { lessonId: 'hsk2-cafe-2-2', label: 'Pick colors, clothes and watches' },
  'hsk2-sports-2-1': { lessonId: 'hsk2-sports-2-2', label: 'Share hobbies, dancing, painting and fun' },
  'hsk2-home-2-1': { lessonId: 'hsk2-home-2-2', label: 'Celebrate birthdays, New Year and family visits' },
  'hsk2-school-2-1': { lessonId: 'hsk2-school-2-2', label: 'Explain reasons, contrasts and online study' },
  'hsk3-errands-3-1': { lessonId: 'hsk3-errands-3-2', label: 'Share profiles, passports and everyday favors' },
  'hsk3-office-3-1': { lessonId: 'hsk3-office-3-2', label: 'Coordinate colleagues, email and work methods' },
  'hsk3-office-3-2': { lessonId: 'hsk3-office-3-3', label: 'Plan career growth, changes and holiday leave' },
  'hsk3-market-3-1': { lessonId: 'hsk3-market-3-2', label: 'Shop produce, clothes and banking cards' },
  'hsk3-market-3-2': { lessonId: 'hsk3-market-3-3', label: 'Compare sizes, try on clothes and choose gifts' },
  'hsk3-rail-3-1': { lessonId: 'hsk3-rail-3-2', label: 'Navigate compass directions, maps and stays' },
  'hsk3-clinic-3-1': { lessonId: 'hsk3-clinic-3-2', label: 'Keep a cozy home, appliances and daily chores' },
  'hsk3-nature-3-1': { lessonId: 'hsk3-nature-3-2', label: 'Meet pandas, animals and garden parks' },
  'hsk3-arena-3-1': { lessonId: 'hsk3-arena-3-2', label: 'Enjoy concerts, photography and cultural shows' },
  'hsk3-academy-3-1': { lessonId: 'hsk3-academy-3-2', label: 'Master foreign languages, dictionaries and math problems' },
  'hsk3-academy-3-2': { lessonId: 'hsk3-academy-3-3', label: 'Compare common usage, choices and advice' },
  'hsk3-feelings-3-1': { lessonId: 'hsk3-feelings-3-2', label: 'Chat with friends, welcome guests and celebrate holidays' },
  'hsk3-logic-3-1': { lessonId: 'hsk3-logic-3-2', label: 'Order steps, frequency and boundaries' },
  'hsk3-logic-3-2': { lessonId: 'hsk3-logic-3-3', label: 'Build conditions, contrasts and purpose' },
  'hsk3-logic-3-3': { lessonId: 'hsk3-logic-3-4', label: 'Share impressions, hearsay and transformations' },
};

export function JourneyLessonView(): React.JSX.Element {
  const { id } = useParams();
  const [search] = useSearchParams();
  if (!id) {
    return (
      <main className="journey-hud-shell">
        <div className="hud-floating-card" role="alert"><p>This lesson address is incomplete.</p></div>
      </main>
    );
  }
  return <LessonOverlayRunner key={id} id={id} viewingResult={search.get('view') === 'result'} />;
}

function LessonOverlayRunner({ id, viewingResult }: { id: string; viewingResult: boolean }): React.JSX.Element {
  const navigate = useNavigate();
  const world = useWorldStage();
  const [state, setState] = useState<LessonClientState>({ kind: 'loading', view: null });
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [showWritingModel, setShowWritingModel] = useState(false);
  const [trace, setTrace] = useState<SampledStrokes>([]);
  const [audioReady, setAudioReady] = useState(false);
  const [pendingReferences, setPendingReferences] = useState<ReadonlySet<string | number>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [receiptNeeded, setReceiptNeeded] = useState(false);
  const [reload, setReload] = useState(0);
  const [hoveredMesh, setHoveredMesh] = useState<string | null>(null);
  const [playingMeshes, setPlayingMeshes] = useState<readonly string[]>([]);
  const [propFeedback, setPropFeedback] = useState<PropFeedback | null>(null);
  const busy = useRef(false);
  const lifetime = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const writingModel = useRef<HTMLHeadingElement>(null);
  const lanternButtons = useRef<HTMLUListElement>(null);
  const trayRef = useRef<HTMLElement>(null);
  const playTimerRef = useRef<number | null>(null);
  const feedbackTokenRef = useRef(0);

  const path = '/lesson-sessions/' + encodeURIComponent(id);
  const view = state.view;
  const position = view && lessonPosition(view);

  const activity = view ? activityByLessonId.get(view.lessonId) : undefined;
  const region = (activity ? regionById.get(activity.regionId) : undefined) ?? worldRegions[0]!;
  const landmark = activity ? landmarkById.get(activity.landmarkId) : undefined;
  const emptyBarriers = useMemo(() => new Set<string>(), []);

  const courtyard = Boolean(
    view && view.lessonId === 'first-numbers-1-1' && !(view.step?.practice ?? view.question)
    && view.step?.references.length
    && view.step.references.every(({ quantity, audioUrl }) => quantity >= 1 && quantity <= 3 && audioUrl !== null),
  );

  useWorldScene(view ? {
    glbUrl: region.glbUrl,
    mode: 'lesson',
    camera: activity?.camera ?? region.overview,
    panBounds: null,
    lockedBarriers: emptyBarriers,
    flightMs: 650,
    onHoverMesh: setHoveredMesh,
    onLantern: courtyard ? (quantity: number) => {
      lanternButtons.current?.querySelector<HTMLButtonElement>(`[data-quantity="${quantity}"] button`)?.click();
    } : undefined,
  } : null, [view?.lessonId, region.glbUrl, courtyard]);

  useEffect(() => () => {
    if (playTimerRef.current !== null) window.clearTimeout(playTimerRef.current);
  }, []);

  function flashPlayingMeshes(meshes: readonly string[]): void {
    if (!meshes.length) return;
    setPlayingMeshes(meshes);
    if (playTimerRef.current !== null) window.clearTimeout(playTimerRef.current);
    playTimerRef.current = window.setTimeout(() => {
      setPlayingMeshes([]);
      playTimerRef.current = null;
    }, 1100);
  }

  function triggerPropFeedback(submitted: Answer, correct: boolean): void {
    const q = view?.step?.practice ?? view?.question;
    let meshes: string[] = [];
    if (submitted.kind === 'choice' && q) {
      const spec = resolveSceneChoiceMesh(
        activity?.sceneKey ?? 'practice',
        submitted.choiceId,
        q.choices,
        activity?.choiceMeshes,
      );
      meshes = splitMeshes(spec);
    }
    if (!meshes.length && landmark?.mesh) meshes = [landmark.mesh];
    if (!meshes.length) return;
    feedbackTokenRef.current += 1;
    setPropFeedback({
      meshes,
      kind: correct ? 'correct' : 'wrong',
      token: feedbackTokenRef.current,
    });
  }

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
      setReceiptNeeded(false);
      setHoveredMesh(null);
      setPlayingMeshes([]);
      setPropFeedback(null);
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
    try { await work(signal); } finally {
      busy.current = false;
      if (!signal.aborted) setState((cur) => (cur.view ? { kind: 'ready', view: cur.view } : cur));
    }
  }

  async function refresh(signal: AbortSignal, fallback: LessonSessionView, message?: string) {
    try {
      const latest = await apiGet(path, lessonSessionViewSchema, signal);
      if (!signal.aborted) {
        present(latest, lessonPosition(latest) !== lessonPosition(fallback));
        if (message) setError(message);
      }
    } catch {
      if (!signal.aborted) setError(message ?? 'Could not refresh this lesson.');
    }
  }

  async function reconcile(signal: AbortSignal, current: LessonSessionView, repId: string) {
    try {
      const receipt = await readLessonReceipt(current.id, repId, signal);
      if (signal.aborted) return;
      if (!receipt) {
        setReceiptNeeded(false);
        setError('Could not confirm that answer. Check your choice and try again.');
        return;
      }
      setReceiptNeeded(false);
      setAnswer(null);
      setShowWritingModel(false);
      setFeedback({ correct: Boolean(receipt.correct), recovered: true });
    } catch {
      if (!signal.aborted) setError('Could not verify your answer status. Try again.');
    }
  }

  function checkAnswer(submitted: Answer) {
    if (!view) return;
    const { step, question } = view;
    void run('submitting', async (signal) => {
      if (step?.practice) {
        try {
          const result = await apiPost(path + '/practice', {
            expectedPhase: view.phase, stepId: step.id, answer: submitted,
          }, lessonPracticeResultSchema);
          if (signal.aborted) return;
          if (result.correct) {
            present({ ...view, step: { ...step, practicePassed: true } }, false);
            setShowWritingModel(false);
          }
          setFeedback({ correct: result.correct, expected: result.expected });
          triggerPropFeedback(submitted, result.correct);
        } catch {
          await refresh(signal, view, 'Could not check your practice answer.');
        }
        return;
      }
      if (!question?.repId) return;
      try {
        const result = await apiPost(
          '/sessions/' + encodeURIComponent(view.id) + '/reps/' + encodeURIComponent(question.repId),
          { answer: submitted }, repResultSchema,
        );
        if (signal.aborted) return;
        setShowWritingModel(false);
        setFeedback({ correct: result.correct, expected: result.expected });
        triggerPropFeedback(submitted, result.correct);
      } catch {
        if (!signal.aborted) {
          setReceiptNeeded(true);
          await reconcile(signal, view, question.repId);
        }
      }
    });
  }

  function advance() {
    const input = view && lessonAdvanceInput(view);
    if (!view || !input) return;
    void run('submitting', async (signal) => {
      try {
        const next = await apiPost(path + '/advance', input, lessonSessionViewSchema);
        if (!signal.aborted) present(next);
      } catch {
        await refresh(signal, view, 'Could not move to the next step.');
      }
    });
  }

  function continueToLesson(lessonId: string) {
    void run('submitting', async (signal) => {
      try {
        const next = await apiPost(
          '/lessons/' + encodeURIComponent(lessonId) + '/start',
          { capabilities: { writing: writingAvailable() } }, lessonSessionViewSchema,
        );
        if (!signal.aborted) navigate('/lesson-session/' + encodeURIComponent(next.id));
      } catch {
        if (!signal.aborted) setError('Could not open the next lesson. Return to the region map to check availability.');
      }
    });
  }

  function reportPlayback(key: string | number, ok: boolean) {
    setPendingReferences((prev) => {
      const next = new Set(prev);
      if (ok) next.delete(key); else next.add(key);
      return next;
    });
  }

  const backToRegionUrl = `/region/${encodeURIComponent(region.id)}${landmark ? '?stop=' + encodeURIComponent(landmark.id) : ''}`;

  const pending = state.kind !== 'ready';
  const phase = view?.phase ?? 'learn';
  const step = view?.step ?? null;
  const question = step?.practice ?? view?.question ?? null;
  const audioQuestion = question?.presentation.startsWith('audio-');
  const selfCheckWriting = question?.presentation === 'write-character';
  const inputUnavailable = question?.presentation === 'write-character' && !writingAvailable();
  const unavailable = inputUnavailable ? 'writing' : (view?.unavailable ?? null);
  const validAnswer = answer && (answer.kind !== 'strokes' || (answer.strokes.length > 0 && !drawing));
  const lockedAnswer = receiptNeeded || (!step && feedback !== null) || (selfCheckWriting && !!step?.practicePassed);
  const sceneKey = activity?.sceneKey ?? 'practice';
  const schoolDesk = sceneKey === 'school' && view?.lessonId !== 'introductions-1-1';
  const inspectNotice = Boolean(activity?.inspectNotice || schoolDesk);
  let messageObject = activity?.noticeObject;
  if (schoolDesk && (step?.notice || question?.notice)) {
    messageObject = { mesh: 'Student card|Student desk', label: 'Open family note' };
  }
  const speakers = activity?.speakers ?? {};

  const questionDisabled = pending || lockedAnswer || showWritingModel || (!!audioQuestion && !audioReady);

  const effectiveChoiceMeshes = useMemo(() => {
    if (!question) return activity?.choiceMeshes;
    const map: Record<string, string> = {};
    for (const choice of question.choices) {
      const mesh = resolveSceneChoiceMesh(sceneKey, choice.id, question.choices, activity?.choiceMeshes);
      if (mesh) map[choice.id] = mesh;
    }
    return Object.keys(map).length ? map : undefined;
  }, [question, sceneKey, activity?.choiceMeshes]);

  const propPins = useMemo(() => {
    if (!view || phase === 'passed' || unavailable) return [];
    return buildLessonPropPins({
      step,
      question,
      activity,
      messageObject,
      schoolDesk,
      answer,
      questionDisabled,
    });
  }, [view, phase, unavailable, step, question, activity, messageObject, schoolDesk, answer, questionDisabled]);

  const propVisualState = useMemo(() => {
    const activeMeshes = collectPinMeshes(
      propPins,
      courtyard ? ['Lantern_01', 'Lantern_02', 'Lantern_03'] : undefined,
    );
    const focusedMeshes = new Set<string>();
    if (hoveredMesh) focusedMeshes.add(hoveredMesh);
    for (const mesh of playingMeshes) focusedMeshes.add(mesh);
    if (answer?.kind === 'choice' && question) {
      const selectedSpec = resolveSceneChoiceMesh(sceneKey, answer.choiceId, question.choices, activity?.choiceMeshes);
      for (const mesh of splitMeshes(selectedSpec)) focusedMeshes.add(mesh);
    }
    return { activeMeshes, focusedMeshes, feedback: propFeedback };
  }, [propPins, courtyard, hoveredMesh, playingMeshes, answer, question, sceneKey, activity?.choiceMeshes, propFeedback]);

  useWorldProps(propVisualState, [propVisualState]);

  function handleActivatePin(pin: PropPin): void {
    if (pin.kind === 'choice' && pin.choiceId && !pin.disabled) {
      setAnswer({ kind: 'choice', choiceId: pin.choiceId });
      if (step) setFeedback(null);
      if (sceneKey === 'listen') {
        const idx = ['n1', 'n2', 'n3'].indexOf(pin.choiceId);
        if (idx !== -1) world.activateLantern(idx + 1);
      }
      flashPlayingMeshes(pin.meshes);
      return;
    }
    const root = trayRef.current;
    if (!root) return;
    if (pin.kind === 'word' && pin.wordId) {
      const item = root.querySelector<HTMLElement>(`[data-word-id="${CSS.escape(pin.wordId)}"]`);
      item?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      item?.querySelector<HTMLButtonElement>('button:enabled')?.click();
      flashPlayingMeshes(pin.meshes);
      return;
    }
    if (pin.kind === 'speaker' && pin.lineId) {
      const item = root.querySelector<HTMLElement>(`[data-line-id="${CSS.escape(pin.lineId)}"]`);
      item?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      item?.querySelector<HTMLButtonElement>('button:enabled')?.click();
      flashPlayingMeshes(pin.meshes);
      return;
    }
    if (pin.kind === 'notice') {
      const selector = pin.noticeIndex !== undefined
        ? `[data-scene-notice-card="${pin.noticeIndex}"]`
        : '[data-scene-notice="primary"]';
      const details = root.querySelector<HTMLDetailsElement>(selector);
      if (details) {
        details.open = true;
        details.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      flashPlayingMeshes(pin.meshes);
    }
  }

  if (!view) {
    return (
      <main className="journey-hud-shell">
        <div className="hud-floating-card">
          <h1>Lesson</h1>
          {state.kind === 'loading' ? (
            <p role="status">Entering landmark…</p>
          ) : (
            <div role="alert">
              <p>Could not load this lesson.</p>
              <button type="button" className="study-button" onClick={() => setReload((n) => n + 1)}>Retry</button>
            </div>
          )}
          <button type="button" className="study-button" onClick={() => navigate('/world')}>Back to World Map</button>
        </div>
      </main>
    );
  }

  const progress = step ? `Step ${view.stepIndex + 1} of ${view.learningTotal}`
    : view.question ? `Question ${view.answered + 1} of ${view.total}` : '';
  const activeStage = phase === 'correction-learn' || phase === 'correction-quiz' ? 'Correction'
    : phase === 'quiz' ? 'Quiz' : step?.kind === 'practice' ? 'Practice' : 'Learn';
  const stages = activeStage === 'Correction' ? ['Learn', 'Practice', 'Quiz', 'Correction'] : ['Learn', 'Practice', 'Quiz'];
  const chapterComplete = view.chapterComplete ?? !view.nextLessonId;
  const optionalExtra = optionalNextActivity[view.lessonId];

  const dialogue = step?.lines && (
    <ol className="dialogue-lines" aria-label="Dialogue">
      {step.lines.map((line, index) => {
        const speakerSpec = speakers[line.id];
        const speakerMeshes = splitMeshes(speakerSpec);
        const primarySpeaker = speakerMeshes[0] ?? null;
        const synced = matchesMesh(speakerSpec, hoveredMesh);
        return (
          <li
            key={line.id}
            data-line-id={line.id}
            className={synced ? 'scene-synced' : undefined}
            onMouseEnter={() => { if (primarySpeaker) setHoveredMesh(primarySpeaker); }}
            onMouseLeave={() => { if (primarySpeaker) setHoveredMesh(null); }}
          >
            <p lang="zh">{line.text}</p>
            {view.version >= 2 || line.pinyin ? (
              <details key={step.id}>
                <summary>Show reading and meaning</summary>
                {line.pinyin && <p lang="zh-Latn">{line.pinyin}</p>}
                <p>{line.translation}</p>
              </details>
            ) : <p>{line.translation}</p>}
            {line.audioUrl && (
              <div data-world-object={speakerSpec}>
                <SoundButton
                  key={step.id + line.id}
                  src={line.audioUrl}
                  slow
                  label={`Play line ${index + 1}`}
                  onPlayback={(ok) => {
                    reportPlayback(line.id, ok);
                    if (ok && speakerMeshes.length) flashPlayingMeshes(speakerMeshes);
                  }}
                />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );

  const references = !!step?.references.length && (
    <ul
      className={courtyard ? 'lesson-references world-anchored-lanterns' : 'lesson-references'}
      role="list"
      ref={courtyard ? lanternButtons : undefined}
      aria-label={courtyard ? 'Lantern sounds' : undefined}
    >
      {step.references.map((item) => (
        <li
          key={item.quantity}
          data-quantity={courtyard ? item.quantity : undefined}
          data-world-anchor={courtyard ? 'Sound_' + item.quantity : undefined}
        >
          {courtyard ? (
            <span className="lantern-tag" aria-hidden="true">
              {item.quantity}
              {item.character ? ` · ${item.character}` : ''}
              {item.pinyin ? ` · ${item.pinyin}` : ''}
            </span>
          ) : (
            <p><strong>{item.quantity} · {item.label}</strong> <QuantityDots quantity={item.quantity} /></p>
          )}
          {!courtyard && item.character && <p className="lesson-reference-glyph" lang="zh">{item.character}</p>}
          {!courtyard && item.pinyin && <p lang="zh-Latn">{item.pinyin}</p>}
          {item.audioUrl && (
            <SoundButton
              src={item.audioUrl}
              label={'Play ' + item.label}
              visibleLabel={courtyard ? '▶' : undefined}
              slow
              onPlayback={(ok) => {
                if (ok && courtyard) {
                  world.activateLantern(item.quantity);
                  flashPlayingMeshes([`Lantern_0${item.quantity}`]);
                }
                reportPlayback(item.quantity, ok);
              }}
            />
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <main className="journey-hud-shell lesson-hud-shell" aria-label={view.title}>
      <header className="hud-top">
        <nav className="hud-breadcrumb" aria-label="Lesson location">
          <button type="button" className="hud-crumb" onClick={() => navigate('/world')}>World</button>
          <span aria-hidden="true">/</span>
          <button type="button" className="hud-crumb" onClick={() => navigate(backToRegionUrl)}>{region.title}</button>
          <span aria-hidden="true">/</span>
          <span className="hud-crumb current">{landmark?.name ?? view.title}</span>
        </nav>
        <div className="hud-actions">
          {phase !== 'passed' && (
            <ol className="hud-stages" aria-label="Lesson stage">
              {stages.map((s) => <li key={s} aria-current={s === activeStage ? 'step' : undefined}>{s}</li>)}
            </ol>
          )}
        </div>
      </header>

      {/* World-anchored lantern sound buttons for First Numbers listening */}
      {courtyard && references}

      {/* Phase-aware 3D prop pins synced with active lesson words, notices, speakers, and choices */}
      <WorldPropPins
        pins={propPins}
        hoveredMesh={hoveredMesh}
        onHoverMesh={setHoveredMesh}
        onActivatePin={handleActivatePin}
      />

      {/* Docked side panel on desktop, compact bottom sheet on mobile */}
      <section ref={trayRef} className="lesson-floating-tray" aria-label={phase === 'passed' ? 'Lesson result' : 'Lesson activity'}>
        {error && <p role="alert" className="tray-error">{error}</p>}
        {phase === 'passed' ? (
          <div className="tray-passed">
            <p className="eyebrow">{landmark?.name ?? region.title}</p>
            <h2 tabIndex={-1} ref={heading}>{chapterComplete ? 'Chapter passed' : 'Subchapter passed'}</h2>
            <p>{view.resultText ?? (!chapterComplete
              ? 'You completed this subchapter. These skills will return in spaced reviews.'
              : 'You recognized the sounds and characters for one, two, and three and wrote all three from memory. They will return in spaced reviews.')}</p>
            <div className="tray-actions">
              {view.nextLessonId && !viewingResult && (
                <button type="button" className="study-button primary" disabled={pending} onClick={() => continueToLesson(view.nextLessonId!)}>
                  {chapterComplete ? 'Travel to the next chapter' : 'Start next subchapter'}
                </button>
              )}
              {optionalExtra && !viewingResult && (
                <button type="button" className="study-button" disabled={pending} onClick={() => continueToLesson(optionalExtra.lessonId)}>
                  {optionalExtra.label}
                </button>
              )}
              <button type="button" className="study-button" onClick={() => navigate(backToRegionUrl)}>
                Back to {region.title}
              </button>
            </div>
          </div>
        ) : (
          <div className="tray-active">
            <div className="tray-head">
              <div>
                <p className="eyebrow">{view.title} · {progress}</p>
                <h2 tabIndex={-1} ref={heading}>{step?.title ?? (phase === 'quiz' ? 'Group quiz' : 'Corrective quiz')}</h2>
              </div>
              {progress && (
                <progress
                  className="tray-progress"
                  aria-label={step ? 'Lesson step position' : 'Quiz question position'}
                  value={step ? view.stepIndex + 1 : view.answered + 1}
                  max={step ? view.learningTotal : view.total}
                />
              )}
            </div>

            {view.upgradeAvailable && (
              <button
                type="button"
                className="study-button primary"
                disabled={pending}
                onClick={() => void run('submitting', async (signal) => {
                  try {
                    const next = await apiPost(
                      '/lessons/' + encodeURIComponent(view.lessonId) + '/start',
                      { sessionId: view.id, upgradeFromVersion: view.version },
                      lessonSessionViewSchema,
                    );
                    if (!signal.aborted) present(next);
                  } catch {
                    if (!signal.aborted) await refresh(signal, view, 'Could not start the updated lesson.');
                  }
                })}
              >
                Start updated lesson
              </button>
            )}

            {phase === 'correction-learn' && <p className="study-note">Revisit the items you missed, then try them again.</p>}

            {step && (
              <>
                <p className="tray-copy">{step.text}</p>
                {step.vocabulary && (
                  <WordCards
                    stepId={step.id}
                    words={step.vocabulary}
                    inScene
                    hoveredMesh={hoveredMesh}
                    onHoverMesh={setHoveredMesh}
                    onPlayMesh={flashPlayingMeshes}
                  />
                )}
                {dialogue}
                {step.reading && (
                  schoolDesk ? (
                    <details
                      key={step.id}
                      className={`visitor-note scene-notice${matchesMesh('Student card|Student desk', hoveredMesh) ? ' scene-synced' : ''}`}
                      data-world-object="Student card|Student desk"
                      data-scene-notice="primary"
                      onMouseEnter={() => setHoveredMesh('Student card')}
                      onMouseLeave={() => setHoveredMesh(null)}
                    >
                      <summary>Open student card</summary>
                      <StudentCard {...step.reading} />
                    </details>
                  ) : <StudentCard {...step.reading} hoveredMesh={hoveredMesh} onHoverMesh={setHoveredMesh} />
                )}
                {step.notice && (
                  inspectNotice && messageObject ? (
                    <SceneNotice key={step.id} notice={step.notice} object={messageObject} hoveredMesh={hoveredMesh} onHoverMesh={setHoveredMesh} />
                  ) : sceneKey !== 'gate' ? <ClassNotice {...step.notice} /> : null
                )}
                {step.reviewVocabulary && (
                  <details key={step.id} className="tray-recap">
                    <summary>Review words</summary>
                    <WordCards stepId={step.id} words={step.reviewVocabulary} />
                  </details>
                )}
                {sceneKey === 'notice' && step.id === 'example' && (
                  <p><span className="clock-choice"><ClockFace hour={3} />3 PM</span></p>
                )}
                {!courtyard && references}
                {step.demonstration && !step.practice?.writing && (
                  writingAvailable() ? (
                    <WritingDrill
                      key={step.id}
                      rep={{ id: step.id, writing: { ...step.demonstration, mode: 'trace' } }}
                      disabled={pending}
                      value={trace}
                      onChange={setTrace}
                      onDrawingChange={setDrawing}
                      instruction="Trace from the starting dots, following the stroke order."
                    />
                  ) : (
                    <svg className="lesson-static-writing" role="img" aria-label="Stroke outlines" viewBox={step.demonstration.viewBox.join(' ')}>
                      <g transform="scale(1,-1)">{step.demonstration.paths.map((shape, i) => <path key={i} d={shape} />)}</g>
                    </svg>
                  )
                )}
              </>
            )}

            {unavailable && (
              <div role="alert" className="tray-error">
                <p>{unavailable === 'audio' ? 'A required sound is unavailable. Your position is saved.'
                  : unavailable === 'writing' ? 'Writing input or its reference is unavailable.'
                    : 'Required lesson content is unavailable. Your position is saved.'}</p>
                <button type="button" className="study-button" disabled={pending}
                  onClick={() => void run('reconciling', (signal) => refresh(signal, view))}>
                  Check availability
                </button>
              </div>
            )}

            {question && !unavailable && (
              <div className="tray-question">
                <LessonQuestionInput
                  key={question.repId ?? question.id}
                  question={question}
                  answer={answer}
                  disabled={pending || lockedAnswer || showWritingModel}
                  audioReady={audioReady}
                  onPlayback={setAudioReady}
                  selfCheck={selfCheckWriting}
                  worldObjects={effectiveChoiceMeshes}
                  messageObject={messageObject}
                  hoveredMesh={hoveredMesh}
                  onHoverMesh={setHoveredMesh}
                  onAnswer={(next) => {
                    setAnswer(next);
                    if (step) setFeedback(null);
                    if (sceneKey === 'listen' && next.kind === 'choice') {
                      const idx = ['n1', 'n2', 'n3'].indexOf(next.choiceId);
                      if (idx !== -1) world.activateLantern(idx + 1);
                    }
                  }}
                  onDrawingChange={setDrawing}
                />
              </div>
            )}

            {feedback && (
              <div role="status" className={`session-feedback${feedback.correct ? ' is-correct' : ' is-wrong'}`}>
                <strong>{feedback.correct ? 'Correct' : 'Not quite'}</strong>
                {feedback.recovered && <p>Result from the saved answer.</p>}
                {feedback.expected && (!feedback.correct || !step) && (
                  <p>Answer <span lang={question?.choices.some((c) => c.glyph) || question?.presentation === 'write-character' ? 'zh' : undefined}>{feedback.expected}</span></p>
                )}
              </div>
            )}

            {showWritingModel && question?.writing && answer?.kind === 'strokes' && (
              <section aria-label="Writing self-check" className="writing-self-check">
                <h3 ref={writingModel} tabIndex={-1}>Compare with the model</h3>
                <svg className="lesson-static-writing" role="img" aria-label="Model character" viewBox={question.writing.viewBox.join(' ')}>
                  <g transform="scale(1,-1)">{question.writing.paths.map((shape, i) => <path key={i} d={shape} />)}</g>
                </svg>
                {!lockedAnswer && (
                  <div className="writing-actions">
                    <button type="button" className="study-button primary" disabled={pending}
                      onClick={() => checkAnswer({ kind: 'writing-self-check', strokes: answer.strokes, correct: true })}>
                      I got it right
                    </button>
                    <button type="button" className="study-button" disabled={pending}
                      onClick={() => checkAnswer({ kind: 'writing-self-check', strokes: answer.strokes, correct: false })}>
                      I got it wrong
                    </button>
                  </div>
                )}
              </section>
            )}

            <div className="tray-actions">
              {question && !unavailable && !lockedAnswer && (
                <button
                  type="button"
                  className="study-button primary"
                  hidden={showWritingModel}
                  disabled={pending || !validAnswer || (!!audioQuestion && !audioReady)}
                  onClick={() => {
                    if (selfCheckWriting) setShowWritingModel(true);
                    else if (answer) checkAnswer(answer);
                  }}
                >
                  {selfCheckWriting ? 'Show model' : step ? 'Check practice' : 'Check answer'}
                </button>
              )}
              {receiptNeeded && view.question?.repId && (
                <button type="button" className="study-button" disabled={pending}
                  onClick={() => void run('reconciling', (signal) => reconcile(signal, view, view.question!.repId!))}>
                  Check answer status
                </button>
              )}
              {!step && feedback && (
                <button type="button" className="study-button primary" disabled={pending}
                  onClick={() => void run('reconciling', (signal) => refresh(signal, view))}>
                  Continue
                </button>
              )}
              {step ? (
                <button
                  type="button"
                  className={question && !lockedAnswer ? 'study-button' : 'study-button primary'}
                  disabled={pending || !!unavailable || pendingReferences.size > 0 || drawing || !lessonAdvanceInput(view)}
                  onClick={advance}
                >
                  {view.stepIndex + 1 < view.learningTotal ? 'Continue' : phase === 'learn' ? 'Start group quiz' : 'Start corrective quiz'}
                </button>
              ) : !question && (
                <button type="button" className="study-button primary" disabled={pending || !lessonAdvanceInput(view)} onClick={advance}>
                  See quiz result
                </button>
              )}
              <button type="button" className="hud-pill" disabled={pending} onClick={() => navigate(backToRegionUrl)}>
                Pause to Map
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
