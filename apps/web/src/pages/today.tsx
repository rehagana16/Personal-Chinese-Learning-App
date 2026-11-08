import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  currentSessionSummarySchema, nextUnlocksSchema, sessionViewSchema, statsSchema,
  type CurrentSessionSummary, type NextUnlocks, type Stats,
} from '@app/contracts';
import { apiGet, apiPost, ApiError } from '../api.js';
import { AtomName } from '../atom-name.js';

type TodayData = { stats: Stats; summary: CurrentSessionSummary | null; unlocks: NextUnlocks };
type LoadState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; data: TodayData };

function writingAvailable(): boolean {
  return typeof PointerEvent !== 'undefined'
    && typeof SVGSVGElement !== 'undefined'
    && typeof SVGElement !== 'undefined'
    && typeof SVGGraphicsElement !== 'undefined'
    && typeof SVGSVGElement.prototype.createSVGPoint === 'function'
    && typeof SVGGraphicsElement.prototype.getScreenCTM === 'function'
    && typeof SVGElement.prototype.setPointerCapture === 'function';
}

export function TodayPage(): React.JSX.Element {
  const [load, setLoad] = useState<LoadState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(false);
  const [empty, setEmpty] = useState(false);
  const mounted = useRef(true);
  const startingRef = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    let active = true;
    setLoad({ kind: 'loading' });
    const summary = apiGet('/sessions/current/summary', currentSessionSummarySchema, controller.signal)
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404 && error.code === 'no_open_session') return null;
        throw error;
      });
    void Promise.all([
      apiGet('/stats', statsSchema, controller.signal),
      summary,
      apiGet('/study/next-unlocks', nextUnlocksSchema, controller.signal),
    ]).then(([stats, current, unlocks]) => {
      if (active) setLoad({ kind: 'ready', data: { stats, summary: current, unlocks } });
    }).catch(() => { if (active) setLoad({ kind: 'error' }); });
    return () => { active = false; mounted.current = false; controller.abort(); };
  }, [attempt]);

  async function start(): Promise<void> {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setStartError(false);
    setEmpty(false);
    try {
      const session = await apiPost('/sessions', { capabilities: { writing: writingAvailable(), guided: true } }, sessionViewSchema);
      if (!mounted.current) return;
      if (session.counts.pending === 0) {
        setEmpty(true);
      } else {
        navigate('/session');
      }
    } catch {
      if (mounted.current) setStartError(true);
    } finally {
      startingRef.current = false;
      if (mounted.current) setStarting(false);
    }
  }

  return (
    <div className="study-page today-page">
      <p className="eyebrow">Your study desk</p>
      <h1>Today</h1>
      {load.kind === 'loading' && <p role="status">Loading today…</p>}
      {load.kind === 'error' && <div role="alert"><p>Today could not load. Check your connection and try again.</p><button className="study-button" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>}
      {load.kind === 'ready' && (
        <>
          <p className="study-day">{load.data.stats.dayKey}</p>
          <section className="today-goal" aria-label="Daily practice goal">
            <div className="goal-ring" role="img" aria-label={`${load.data.stats.repsToday} of ${load.data.stats.goalReps} reps`} style={{ '--goal-progress': `${Math.min(100, 100 * load.data.stats.repsToday / load.data.stats.goalReps)}%` } as React.CSSProperties}>
              <span>{load.data.stats.repsToday}<small> / {load.data.stats.goalReps}</small></span>
            </div>
            <div><h2>Daily practice</h2><p>{load.data.stats.repsToday} of {load.data.stats.goalReps} reps</p><p>{load.data.stats.goalMet ? 'Goal met today' : 'Keep your own pace today'}</p></div>
          </section>
          <dl className="today-facts">
            <div><dt>Streak</dt><dd>{load.data.stats.streakDays} {load.data.stats.streakDays === 1 ? 'day' : 'days'}</dd></div>
            <div><dt>Due</dt><dd>{load.data.stats.overdueCount} due reviews</dd></div>
            <div><dt>New allowance</dt><dd>{load.data.stats.newBudget} new pairs available</dd></div>
          </dl>
          <div className="today-action">
            {load.data.summary === null
              ? <button className="study-button primary" disabled={starting || empty} onClick={() => void start()}>{starting ? 'Starting…' : 'Start session'}</button>
              : <button className="study-button primary" onClick={() => navigate('/session')}>Resume session</button>}
            {startError && <p role="alert">Could not start session. Try again.</p>}
            {empty && <p role="status">No practice is available right now.</p>}
            <p className="study-note">New allowance is a limit, not a promise of new material.</p>
          </div>
          <section className="next-unlocks" aria-labelledby="next-unlocks-heading">
            <h2 id="next-unlocks-heading">Approaching unlocks</h2>
            {load.data.unlocks.items.length === 0 ? <p>No approaching unlocks to show.</p> : (
              <ul>{load.data.unlocks.items.map(({ atom, unmet }) => <li key={atom.id}>
                <Link to={`/atom/${encodeURIComponent(atom.id)}`}><AtomName atom={atom} /></Link>
                <p>Still needed: {unmet.map(({ atom: child, skills }) => `${child.form} (${skills.join(', ')})`).join('; ')}</p>
              </li>)}</ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
