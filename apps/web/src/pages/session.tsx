import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import {
  guidedSummarySchema, repReceiptSchema, repResultSchema, sessionViewSchema,
  type Answer, type Effort, type RepView, type SubmitRep,
} from '@app/contracts';
import { apiGet, apiPost, ApiError } from '../api.js';
import { initialSessionState, reduceSession } from '../session/session-machine.js';
import { DrillInput, supportsDrill } from '../drills/drill.js';
import type { NoticeObject } from '../drills/lesson-choice.js';
import { writingAvailable } from '../drills/writing-capability.js';
import { SoundButton } from '../sound-button.js';

const completionSchema = z.object({ status: z.literal('completed'), summary: guidedSummarySchema.optional() });
const guidedResultSchema = z.object({ phase: z.enum(['example', 'practice', 'quiz']) });
const practiceResultSchema = z.object({ correct: z.boolean(), expected: z.string() });

export type SessionSyncSnapshot = {
  rep: RepView | null;
  answer: Answer | null;
  questionDisabled: boolean;
  feedback: { correct: boolean; token: number; choiceId?: string } | null;
};

export type SessionPageProps = {
  worldObjects?: Readonly<Record<string, string>>;
  messageObject?: NoticeObject;
  hoveredMesh?: string | null;
  onHoverMesh?: (mesh: string | null) => void;
  externalChoice?: { choiceId: string; token: number } | null;
  onSyncChange?: (snapshot: SessionSyncSnapshot) => void;
};

export function SessionPage({
  worldObjects, messageObject, hoveredMesh = null, onHoverMesh, externalChoice = null, onSyncChange,
}: SessionPageProps = {}): React.JSX.Element {
  const [state, dispatch] = useReducer(reduceSession, initialSessionState);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [effort, setEffort] = useState<Effort | undefined>();
  const effortRef = useRef<Effort | undefined>(undefined);
  const [drawing, setDrawing] = useState(false);
  const [audioPlayed, setAudioPlayed] = useState(false);
  const [practiceResult, setPracticeResult] = useState<z.infer<typeof practiceResultSchema> | null>(null);
  const [guidedError, setGuidedError] = useState<string | null>(null);
  const [summary, setSummary] = useState<z.infer<typeof guidedSummarySchema> | null>(null);
  const [syncFeedback, setSyncFeedback] = useState<{ correct: boolean; token: number; choiceId?: string } | null>(null);
  const feedbackTokenRef = useRef(0);
  const lastExternalTokenRef = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);
  const lock = useRef(false);
  const generation = useRef(0);
  const read = useRef<AbortController | null>(null);
  const navigate = useNavigate();
  const token = () => generation.current;
  const active = (value: number) => value === generation.current;

  async function load(value: number): Promise<void> {
    read.current?.abort();
    const controller = new AbortController(); read.current = controller;
    try {
      const session = await apiGet('/sessions/current', sessionViewSchema, controller.signal);
      if (active(value) && !controller.signal.aborted) dispatch({ type: 'loaded', session });
    } catch (error) {
      if (active(value) && !controller.signal.aborted) dispatch({ type: 'load-failed', message: error instanceof ApiError && error.code === 'no_open_session' ? 'No open session remains. Return to Today.' : 'Could not refresh the session. Check your connection and reload.' });
    }
  }

  useEffect(() => {
    const value = ++generation.current;
    void load(value);
    return () => { generation.current++; read.current?.abort(); };
  }, []);

  useLayoutEffect(() => {
    effortRef.current = undefined;
    setEffort(undefined);
    setDrawing(false);
    setAudioPlayed(false);
    setPracticeResult(null);
    setGuidedError(null);
    setSyncFeedback(null);
  }, [state.rep?.id]);

  // A guided step or the summary replaces the button that had focus, so move focus to the new heading.
  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    heading.current?.focus();
  }, [state.rep?.guidedPhase, summary]);

  async function reconcile(value: number): Promise<void> {
    if (!state.session || !state.rep) return;
    read.current?.abort();
    const controller = new AbortController(); read.current = controller;
    try {
      const receipt = await apiGet(`/sessions/${encodeURIComponent(state.session.id)}/reps/${encodeURIComponent(state.rep.id)}`, repReceiptSchema, controller.signal);
      if (!active(value) || controller.signal.aborted) return;
      dispatch({ type: 'receipt', receipt });
      // Never let a foreign response authorize a retry or advance this queue.
      if (receipt.sessionId === state.session.id && receipt.repId === state.rep.id) await load(value);
    } catch (error) {
      if (active(value) && !controller.signal.aborted) dispatch({ type: 'receipt-failed', message: error instanceof ApiError && error.status === 404 ? 'This rep was not found in your session. Its outcome cannot be confirmed.' : 'The receipt could not be checked. Outcome unresolved. Check again before retrying.' });
    }
  }

  async function run(action: (value: number) => Promise<void>): Promise<void> {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    const value = token();
    try { await action(value); } finally { if (active(value)) { lock.current = false; setBusy(false); } }
  }

  async function submit(value: number): Promise<void> {
    if (!state.session || !state.rep || !state.submission || !lessonAudioReady || !['answering', 'retry'].includes(state.phase)) return;
    const submittedChoiceId = state.submission.answer.kind === 'choice' ? state.submission.answer.choiceId : undefined;
    dispatch({ type: state.phase === 'retry' ? 'retry' : 'submit' });
    try {
      const result = await apiPost(`/sessions/${encodeURIComponent(state.session.id)}/reps/${encodeURIComponent(state.rep.id)}`, state.submission, repResultSchema);
      if (!active(value)) return;
      feedbackTokenRef.current += 1;
      setSyncFeedback({ correct: result.correct, token: feedbackTokenRef.current, choiceId: submittedChoiceId });
      dispatch({ type: 'submitted', result });
      await load(value);
    } catch (error) {
      if (!active(value)) return;
      const code = error instanceof ApiError ? error.code : 'network_error';
      dispatch({ type: 'submit-failed', code });
      if (code === 'rep_locked' || code === 'rep_skipped') await load(value);
      else await reconcile(value);
    }
  }

  async function complete(value: number): Promise<void> {
    if (!state.session) return;
    dispatch({ type: 'complete' });
    try {
      const result = await apiPost(`/sessions/${encodeURIComponent(state.session.id)}/complete`, {}, completionSchema);
      if (active(value)) {
        dispatch({ type: 'completed' });
        if (result.summary) { focusHeading.current = true; setSummary(result.summary); setConfirmEnd(false); }
        else navigate('/');
      }
    } catch {
      if (active(value)) dispatch({ type: 'complete-failed', message: 'Could not confirm session completion. Your answer outcome is unchanged. Try ending again.' });
    }
  }

  async function advance(value: number): Promise<void> {
    if (!state.session || !state.rep || !state.rep.guidedPhase || state.rep.guidedPhase === 'quiz') return;
    const expected = state.rep.guidedPhase;
    try {
      const result = await apiPost(`/sessions/${encodeURIComponent(state.session.id)}/reps/${encodeURIComponent(state.rep.id)}/guided`, { expected }, guidedResultSchema);
      if (active(value)) { focusHeading.current = true; dispatch({ type: 'guided', phase: result.phase }); setPracticeResult(null); setGuidedError(null); }
    } catch { if (active(value)) setGuidedError('Could not continue. Try again.'); }
  }

  async function checkPractice(value: number): Promise<void> {
    if (!state.session || !state.rep || !state.submission) return;
    const submittedChoiceId = state.submission.answer.kind === 'choice' ? state.submission.answer.choiceId : undefined;
    try {
      const result = await apiPost(`/sessions/${encodeURIComponent(state.session.id)}/reps/${encodeURIComponent(state.rep.id)}/practice`, { answer: state.submission.answer }, practiceResultSchema);
      if (active(value)) {
        feedbackTokenRef.current += 1;
        setSyncFeedback({ correct: result.correct, token: feedbackTokenRef.current, choiceId: submittedChoiceId });
        setPracticeResult(result);
        setGuidedError(null);
      }
    } catch { if (active(value)) setGuidedError('Could not check practice. Try again.'); }
  }

  const writingRep = state.rep?.drill === 'write-strokes' && state.rep.skill === 'write';
  const unsupported = state.rep && (!supportsDrill(state.rep) || (writingRep && !writingAvailable()));
  const guidedPhase = state.rep?.guidedPhase ?? 'quiz';
  const canAnswer = state.phase === 'answering' && !unsupported && guidedPhase === 'quiz';
  const canPractice = state.phase === 'answering' && !unsupported && guidedPhase === 'practice';
  const feedback = state.result ?? (state.receipt?.status === 'answered' ? state.receipt : null);
  const answer = state.submission?.answer ?? null;
  const lessonAudioReady = !state.rep?.lessonQuestion?.presentation.startsWith('audio-') || audioPlayed;
  const validAnswer = lessonAudioReady && answer && (answer.kind === 'text' ? answer.text.trim().length > 0 : answer.kind === 'strokes' ? answer.strokes.length > 0 && !drawing : answer.kind === 'assembly' ? answer.slots.length === state.rep?.slots.length && answer.slots.every((slot) => state.rep?.slots.some((expected) => expected.slotIndex === slot.slotIndex)) : true);
  const pendingWork = busy || ['loading', 'submitting', 'reconciling', 'completing'].includes(state.phase);
  const safeReturn = !state.submission || feedback !== null || state.receipt?.status === 'skipped'
    || (state.session?.completedAt ?? null) !== null || (state.receipt?.sessionCompletedAt ?? null) !== null;
  const questionDisabled = pendingWork || confirmEnd || (!canAnswer && !canPractice) || !lessonAudioReady;

  function input(next: Answer): void {
    setPracticeResult(null);
    const selectedEffort = effortRef.current;
    const submission: SubmitRep = { answer: next, ...(selectedEffort ? { effort: selectedEffort } : {}) };
    dispatch({ type: 'input', submission });
  }

  useEffect(() => {
    if (!externalChoice || externalChoice.token === lastExternalTokenRef.current) return;
    lastExternalTokenRef.current = externalChoice.token;
    if (questionDisabled) return;
    input({ kind: 'choice', choiceId: externalChoice.choiceId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalChoice, questionDisabled]);

  useEffect(() => {
    onSyncChange?.({
      rep: summary ? null : state.rep,
      answer,
      questionDisabled,
      feedback: syncFeedback,
    });
  }, [onSyncChange, summary, state.rep, answer, questionDisabled, syncFeedback]);

  return <div className="study-page session-page village-practice">
    <p className="eyebrow">Practice Courtyard</p><h1>Session</h1>
    {state.session && <p className="study-note">{state.session.counts.answered} answered · {state.session.counts.skipped} skipped · {state.session.counts.pending} pending</p>}
    {state.phase === 'loading' && <p role="status">Loading session...</p>}
    {state.message && <p role={['blocked', 'error'].includes(state.phase) ? 'alert' : 'status'}>{state.message}</p>}
    {guidedError && <p role="alert">{guidedError}</p>}
    <div className="village-lesson-layout">
    <div className="village-practice-panel">
    {summary && <section className="session-drill" aria-label="Session summary">
      <h2 ref={heading} tabIndex={-1}>Session complete</h2>
      <h3>Introduced</h3>
      {summary.introduced.length ? <ul>{summary.introduced.map((item) => <li key={item.id}><span lang="zh">{item.form}</span> - {item.meaning ?? item.label}</li>)}</ul> : <p>No new items introduced.</p>}
      <h3>Practice again</h3>
      {summary.practiceAgain.length ? <ul>{summary.practiceAgain.map((item) => <li key={`${item.id}:${item.skill}`}><span lang="zh">{item.form}</span> - {item.meaning ?? item.label} ({item.skill})</li>)}</ul> : <p>No missed items remain from this session.</p>}
      <p>Future reviews remain on your schedule.</p>
      <Link className="page-back-link" to="/">Back to Today</Link> <Link className="page-back-link" to="/map">View progress map</Link>
    </section>}
    {state.rep && !summary && <section className="session-drill" aria-label="Current practice rep">
      <h2 ref={heading} tabIndex={-1}>{guidedPhase === 'learn' ? 'Learn' : guidedPhase === 'example' ? 'Example' : guidedPhase === 'practice' ? 'Practice with help' : state.rep.lessonQuestion && !feedback ? 'Review' : state.rep.skill === 'hear' && !feedback ? 'Listen and answer' : writingRep && state.rep.writing?.mode === 'recall' && !feedback ? 'Write from memory' : state.rep.atom.kind === 'stroke' && state.rep.skill === 'recognize' ? 'Identify the stroke' : state.rep.atom.form}</h2>
      {state.phase === 'answering' && guidedPhase === 'learn' && <>
        <p className="guided-caption">{state.rep.atom.kind === 'stroke' ? 'Stroke' : 'New item'}</p>
        <p className="guided-glyph" lang="zh">{state.rep.atom.form}</p>
        {state.rep.atom.label !== state.rep.atom.form && <p>{state.rep.atom.label}</p>}
        {state.rep.atom.meaning && <p>{state.rep.atom.meaning}</p>}
        {state.rep.atom.kind === 'stroke' && state.rep.writing && <>
          <p>Start at the dot and follow the arrow.</p>
          <svg role="img" aria-label="Stroke direction: from dot to arrow" viewBox={state.rep.writing.viewBox.join(' ')} width="120" height="120">
            <defs><marker id="guided-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 Z" fill="currentColor" /></marker></defs>
            <g transform="scale(1,-1)">{state.rep.writing.medians.map((points, index) => <g key={index}><polyline points={points.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="20" markerEnd="url(#guided-arrow)" /><circle cx={points[0]![0]} cy={points[0]![1]} r="35" fill="currentColor" /></g>)}</g>
          </svg>
        </>}
        {state.rep.atom.pinyin && <p>Reading: {state.rep.atom.pinyin}</p>}
        {state.rep.audioUrl && <SoundButton src={state.rep.audioUrl} />}
        {state.rep.strokeContext && <><p className="guided-caption">Character preview</p><p className="guided-character" lang="zh">{state.rep.strokeContext.character.form}</p><p><span lang="zh">{state.rep.strokeContext.character.form}</span> means {state.rep.strokeContext.character.meaning}{state.rep.strokeContext.character.pinyin ? ` (${state.rep.strokeContext.character.pinyin})` : ''}.</p><p>{state.rep.strokeContext.path.length === 2 ? 'This stroke is used in the character shown above.' : `This stroke is part of: ${state.rep.strokeContext.path.map((part) => part.form).join(' → ')}.`} The character is a preview.</p></>}
        {state.rep.atom.kind === 'stroke' && !state.rep.strokeContext && <p role="alert">A meaningful character example is not available for this stroke.</p>}
        <button className="study-button primary" disabled={pendingWork || confirmEnd || (state.rep.atom.kind === 'stroke' && !state.rep.strokeContext)} onClick={() => void run(advance)}>See example</button>
      </>}
      {state.phase === 'answering' && guidedPhase === 'example' && <>
        {state.rep.drill === 'recognize-choice' && <p>Question: identify {state.rep.atom.form}. Answer: {state.rep.choices.find((choice) => choice.id === state.rep?.atom.id)?.label ?? state.rep.atom.meaning ?? state.rep.atom.label}.</p>}
        {state.rep.drill === 'assemble' && <><p>Example: build {state.rep.atom.form} using these parts in order:</p><ol>{state.rep.exampleParts?.map((part, index) => <li key={`${part.id}:${index}`}>{part.form} - {part.meaning ?? part.label}</li>)}</ol></>}
        {state.rep.drill === 'write-strokes' && <><p>Example: draw {state.rep.atom.form}, starting at each numbered point.</p>{state.rep.writing && <svg role="img" aria-label="Stroke order example" viewBox={state.rep.writing.viewBox.join(' ')} width="180" height="180"><g transform="scale(1,-1)">{state.rep.writing.medians.map((points, index) => <polyline key={index} points={points.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="20" />)}</g>{state.rep.writing.medians.map((points, index) => <text key={index} x={points[0]![0]} y={-points[0]![1]} fontSize="90" fill="currentColor">{index + 1}</text>)}</svg>}</>}
        {state.rep.skill === 'hear' && <p>Example answer: {state.rep.atom.pinyin ?? state.rep.atom.form}.</p>}
        <p>Use this information to answer the next question.</p>
        <button className="study-button primary" disabled={pendingWork || confirmEnd} onClick={() => void run(advance)}>Try with help</button>
      </>}
      {canPractice && <>
        <p>Practice does not affect your score or review schedule.</p>
        <DrillInput rep={state.rep} disabled={pendingWork || confirmEnd} answer={answer} onAnswer={input} feedback={false} onDrawingChange={setDrawing}
          audioReady={lessonAudioReady} onPlayback={setAudioPlayed}
          worldObjects={worldObjects} messageObject={messageObject} hoveredMesh={hoveredMesh} onHoverMesh={onHoverMesh} />
        <button className="study-button" disabled={!validAnswer || pendingWork || confirmEnd} onClick={() => void run(checkPractice)}>Check practice</button>
        {practiceResult && <p role="status">{practiceResult.correct ? 'Correct. This practice is not scored.' : `Not quite. Expected: ${state.rep.choices.find((choice) => choice.id === practiceResult.expected)?.label ?? practiceResult.expected}. Try again.`}</p>}
        {practiceResult?.correct && <button className="study-button primary" disabled={pendingWork || confirmEnd} onClick={() => void run(advance)}>Start quiz</button>}
      </>}
      {unsupported && !feedback && <p>{state.rep.skill === 'write' && !writingAvailable() ? 'Writing input is unavailable. Continue on a compatible device, or end this session explicitly.' : 'This drill is not available in this client yet. Continue on a compatible device, or end this session explicitly.'}</p>}
      {canAnswer && <>
        <DrillInput rep={state.rep} disabled={pendingWork || confirmEnd} answer={answer} onAnswer={input} feedback={false} onDrawingChange={setDrawing}
          audioReady={lessonAudioReady} onPlayback={setAudioPlayed}
          worldObjects={worldObjects} messageObject={messageObject} hoveredMesh={hoveredMesh} onHoverMesh={onHoverMesh} />
        <label className="session-effort">Effort<select aria-label="Effort" disabled={pendingWork || confirmEnd} value={effort ?? 'default'} onChange={(event) => {
          const nextEffort = event.target.value === 'default' ? undefined : event.target.value as Effort;
          effortRef.current = nextEffort;
          setEffort(nextEffort);
          if (answer) dispatch({ type: 'input', submission: { answer, ...(nextEffort ? { effort: nextEffort } : {}) } });
        }}><option value="default">Default</option><option value="hard">Hard</option><option value="easy">Easy</option></select></label>
        <p className="study-note">Default gives Good for a correct answer. Incorrect answers receive Again.</p>
        <button className="study-button primary" disabled={!validAnswer || pendingWork || confirmEnd} onClick={() => void run(submit)}>Submit answer</button>
      </>}
      {feedback && <div className={`session-feedback${feedback.correct ? ' is-correct' : ' is-wrong'}`}><h3>{feedback.correct ? 'Correct' : 'Not quite'}</h3><p>Rating: {feedback.rating}</p><p>Evidence: {feedback.provenance}</p>{state.rep.skill === 'hear' && <p>Reference: {state.rep.atom.form}{state.rep.atom.pinyin ? ` (${state.rep.atom.pinyin})` : ''}</p>}{state.rep.skill === 'recognize' && state.rep.atom.kind === 'character' && state.rep.audioUrl && <p><SoundButton src={state.rep.audioUrl} slow={!!state.rep.lessonQuestion} /></p>}{state.result && <><p>Expected: {state.result.expected}</p>{state.result.newlyUnlocked.length > 0 && <p>Unlocked: {state.result.newlyUnlocked.map((atom) => atom.label).join(', ')}</p>}</>}
        {state.receipt?.status === 'answered' && !state.message?.includes('Detailed expected-answer') && <p>Detailed expected-answer and unlock feedback is unavailable for this recovered answer.</p>}
        <button className="study-button primary" disabled={pendingWork || confirmEnd} onClick={() => void run(async (value) => { dispatch({ type: 'next' }); await load(value); })}>Next</button>
      </div>}
    </section>}
    {state.phase === 'submitting' && <p role="status">Submitting answer...</p>}
    {state.phase === 'retry' && <button className="study-button primary" disabled={pendingWork || confirmEnd || !lessonAudioReady} onClick={() => void run(submit)}>Retry same answer</button>}
    {state.phase === 'blocked' && state.rep && <button className="study-button" disabled={pendingWork || confirmEnd} onClick={() => void run(reconcile)}>Check answer outcome</button>}
    {state.phase === 'blocked' && state.session?.completedAt == null && state.receipt?.sessionCompletedAt == null && (state.receipt?.status === 'skipped' || state.message?.includes('Availability changed')) && <button className="study-button" disabled={pendingWork || confirmEnd} onClick={() => void run(async (value) => { dispatch({ type: 'next' }); await load(value); })}>Continue available reps</button>}
    {state.phase === 'error' && <button className="study-button" disabled={busy} onClick={() => void run(load)}>Reload session</button>}
    {state.session && !summary && <button className="study-button session-end" disabled={pendingWork || confirmEnd} onClick={() => setConfirmEnd(true)}>{state.phase === 'empty' ? 'Finish session' : 'End session'}</button>}
    {confirmEnd && <section className="session-confirm" role="region" aria-label="End session confirmation"><p>Answered progress is saved. Unanswered new pairs still count toward today's allowance.</p><button className="study-button primary" disabled={pendingWork} onClick={() => void run(complete)}>Confirm end session</button><button className="study-button" disabled={pendingWork} onClick={() => setConfirmEnd(false)}>Keep practicing</button></section>}
    {['error', 'blocked'].includes(state.phase) && safeReturn && !pendingWork && <Link className="page-back-link" to="/">Back to Today</Link>}
    </div>
    </div>
  </div>;
}
