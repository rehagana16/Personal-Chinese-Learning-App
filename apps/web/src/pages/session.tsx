import { useEffect, useReducer, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { repReceiptSchema, repResultSchema, sessionViewSchema, type Answer, type Effort, type RepView, type SampledStrokes, type SubmitRep } from '@app/contracts';
import { apiGet, apiPost, ApiError } from '../api.js';
import { initialSessionState, reduceSession } from '../session/session-machine.js';
import { WritingDrill } from '../drills/writing.js';

const completionSchema = z.object({ status: z.literal('completed') });

function writingAvailable(): boolean {
  return typeof PointerEvent !== 'undefined' && typeof SVGSVGElement !== 'undefined'
    && typeof SVGElement !== 'undefined' && typeof SVGGraphicsElement !== 'undefined'
    && typeof SVGSVGElement.prototype.createSVGPoint === 'function'
    && typeof SVGGraphicsElement.prototype.getScreenCTM === 'function'
    && typeof SVGElement.prototype.setPointerCapture === 'function';
}

// This answer-only boundary is shared by the upcoming drill components.
function AnswerInput({ rep, answer, disabled, onAnswer }: {
  rep: RepView; answer: Answer | undefined; disabled: boolean; onAnswer: (answer: Answer) => void;
}): React.JSX.Element {
  if (rep.drill === 'recognize-choice') return <fieldset disabled={disabled}><legend>Choose your answer</legend>{rep.choices.map((choice) => <label className="session-choice" key={choice.id}><input type="radio" name="answer" checked={answer?.kind === 'choice' && answer.choiceId === choice.id} onChange={() => onAnswer({ kind: 'choice', choiceId: choice.id })} />{choice.label}</label>)}</fieldset>;
  return <label className="session-text">Your answer<input maxLength={64} disabled={disabled} value={answer?.kind === 'text' ? answer.text : ''} onChange={(event) => onAnswer({ kind: 'text', text: event.target.value })} /></label>;
}

export function SessionPage(): React.JSX.Element {
  const [state, dispatch] = useReducer(reduceSession, initialSessionState);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [effort, setEffort] = useState<Effort | undefined>();
  const [drawing, setDrawing] = useState(false);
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

  useEffect(() => { setEffort(undefined); setDrawing(false); }, [state.rep?.id]);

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
    if (!state.session || !state.rep || !state.submission || !['answering', 'retry'].includes(state.phase)) return;
    dispatch({ type: state.phase === 'retry' ? 'retry' : 'submit' });
    try {
      const result = await apiPost(`/sessions/${encodeURIComponent(state.session.id)}/reps/${encodeURIComponent(state.rep.id)}`, state.submission, repResultSchema);
      if (!active(value)) return;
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
      await apiPost(`/sessions/${encodeURIComponent(state.session.id)}/complete`, {}, completionSchema);
      if (active(value)) { dispatch({ type: 'completed' }); navigate('/'); }
    } catch {
      if (active(value)) dispatch({ type: 'complete-failed', message: 'Could not confirm session completion. Your answer outcome is unchanged. Try ending again.' });
    }
  }

  const writingRep = state.rep?.drill === 'write-strokes' && state.rep.skill === 'write';
  const unsupported = state.rep && (writingRep ? !writingAvailable() || !state.rep.writing : !['recognize-choice', 'recall-text'].includes(state.rep.drill));
  const canAnswer = state.phase === 'answering' && !unsupported;
  const feedback = state.result ?? (state.receipt?.status === 'answered' ? state.receipt : null);
  const answer = state.submission?.answer;
  const validAnswer = answer && (answer.kind === 'text' ? answer.text.trim().length > 0 : answer.kind === 'strokes' ? answer.strokes.length > 0 && !drawing : true);
  const pendingWork = busy || ['loading', 'submitting', 'reconciling', 'completing'].includes(state.phase);
  function input(next: Answer): void {
    const submission: SubmitRep = { answer: next, ...(effort ? { effort } : {}) };
    dispatch({ type: 'input', submission });
  }

  return <div className="study-page session-page">
    <p className="eyebrow">Practice</p><h1>Session</h1>
    {state.session && <p className="study-note">{state.session.counts.answered} answered · {state.session.counts.skipped} skipped · {state.session.counts.pending} pending</p>}
    {state.phase === 'loading' && <p role="status">Loading session...</p>}
    {state.message && <p role={['blocked', 'error'].includes(state.phase) ? 'alert' : 'status'}>{state.message}</p>}
    {state.rep && <section className="session-drill" aria-label="Current practice rep">
      <h2>{state.rep.skill === 'hear' && !feedback ? 'Listen and answer' : writingRep && state.rep.writing?.mode === 'recall' && !feedback ? 'Write from memory' : state.rep.atom.form}</h2>
      {unsupported && !feedback && <p>{state.rep.skill === 'write' && !writingAvailable() ? 'Writing input is unavailable. Continue on a compatible device, or end this session explicitly.' : 'This drill is not available in this client yet. Continue on a compatible device, or end this session explicitly.'}</p>}
      {canAnswer && <>
        {writingRep ? <WritingDrill rep={state.rep} disabled={pendingWork || confirmEnd} value={answer?.kind === 'strokes' ? answer.strokes : []} onChange={(strokes: SampledStrokes) => input({ kind: 'strokes', strokes })} onDrawingChange={setDrawing} /> : <AnswerInput rep={state.rep} answer={answer} disabled={pendingWork || confirmEnd} onAnswer={(next) => input(next)} />}
        <label className="session-effort">Effort<select aria-label="Effort" disabled={pendingWork || confirmEnd} value={effort ?? 'default'} onChange={(event) => {
          const effort = event.target.value === 'default' ? undefined : event.target.value as Effort;
          setEffort(effort);
          if (answer) dispatch({ type: 'input', submission: { answer, ...(effort ? { effort } : {}) } });
        }}><option value="default">Default</option><option value="hard">Hard</option><option value="easy">Easy</option></select></label>
        <p className="study-note">Default gives Good for a correct answer. Incorrect answers receive Again.</p>
        <button className="study-button primary" disabled={!validAnswer || pendingWork || confirmEnd} onClick={() => void run(submit)}>Submit answer</button>
      </>}
      {feedback && <div className="session-feedback"><h3>{feedback.correct ? 'Correct' : 'Not quite'}</h3><p>Rating: {feedback.rating}</p><p>Evidence: {feedback.provenance}</p>{state.result && <><p>Expected: {state.result.expected}</p>{state.result.newlyUnlocked.length > 0 && <p>Unlocked: {state.result.newlyUnlocked.map((atom) => atom.label).join(', ')}</p>}</>}
        {state.receipt?.status === 'answered' && !state.message?.includes('Detailed expected-answer') && <p>Detailed expected-answer and unlock feedback is unavailable for this recovered answer.</p>}
        <button className="study-button primary" disabled={pendingWork || confirmEnd} onClick={() => void run(async (value) => { dispatch({ type: 'next' }); await load(value); })}>Next</button>
      </div>}
    </section>}
    {state.phase === 'submitting' && <p role="status">Submitting answer...</p>}
    {state.phase === 'retry' && <button className="study-button primary" disabled={pendingWork || confirmEnd} onClick={() => void run(submit)}>Retry same answer</button>}
    {state.phase === 'blocked' && state.rep && <button className="study-button" disabled={pendingWork || confirmEnd} onClick={() => void run(reconcile)}>Check answer outcome</button>}
    {state.phase === 'blocked' && state.session?.completedAt == null && state.receipt?.sessionCompletedAt == null && (state.receipt?.status === 'skipped' || state.message?.includes('Availability changed')) && <button className="study-button" disabled={pendingWork || confirmEnd} onClick={() => void run(async (value) => { dispatch({ type: 'next' }); await load(value); })}>Continue available reps</button>}
    {state.phase === 'error' && <button className="study-button" disabled={busy} onClick={() => void run(load)}>Reload session</button>}
    {state.session && <button className="study-button session-end" disabled={pendingWork || confirmEnd} onClick={() => setConfirmEnd(true)}>{state.phase === 'empty' ? 'Finish session' : 'End session'}</button>}
    {confirmEnd && <section className="session-confirm" role="region" aria-label="End session confirmation"><p>Answered progress is saved. Unanswered new pairs still count toward today's allowance.</p><button className="study-button primary" disabled={pendingWork} onClick={() => void run(complete)}>Confirm end session</button><button className="study-button" disabled={pendingWork} onClick={() => setConfirmEnd(false)}>Keep practicing</button></section>}
    {['error', 'blocked'].includes(state.phase) && <Link className="page-back-link" to="/">Back to Today</Link>}
  </div>;
}
