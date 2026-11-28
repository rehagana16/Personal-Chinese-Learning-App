import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  currentSessionSummarySchema, lessonCatalogViewSchema, lessonSessionViewSchema, nextUnlocksSchema, sessionViewSchema, statsSchema,
  type CurrentSessionSummary, type LessonCatalogView, type NextUnlocks, type Stats,
} from '@app/contracts';
import { apiGet, apiPost, ApiError } from '../api.js';
import { AdventureMap } from '../adventure-map.js';
import { AtomName } from '../atom-name.js';
import { writingAvailable } from '../drills/writing-capability.js';

type TodayData = { stats: Stats; summary: CurrentSessionSummary | null; unlocks: NextUnlocks; chapter: LessonCatalogView };
type LoadState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; data: TodayData };

export function TodayPage(): React.JSX.Element {
  const [load, setLoad] = useState<LoadState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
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
      apiGet('/lessons', lessonCatalogViewSchema, controller.signal),
    ]).then(([stats, current, unlocks, chapter]) => {
      if (active) setLoad({ kind: 'ready', data: { stats, summary: current, unlocks, chapter } });
    }).catch(() => { if (active) setLoad({ kind: 'error' }); });
    return () => { active = false; mounted.current = false; controller.abort(); };
  }, [attempt]);

  async function start(kind: 'lesson' | 'review' | 'legacy', lessonId?: string): Promise<void> {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setStartError(null);
    setEmpty(false);
    try {
      const writing = writingAvailable();
      if (kind === 'lesson' && lessonId) {
        const session = await apiPost('/lessons/' + encodeURIComponent(lessonId) + '/start',
          { capabilities: { writing } }, lessonSessionViewSchema);
        if (mounted.current) navigate('/lesson-session/' + encodeURIComponent(session.id));
        return;
      }
      const session = await apiPost('/sessions', {
        capabilities: { writing, guided: true }, ...(kind === 'review' ? { reviewOnly: true } : {}),
      }, sessionViewSchema);
      if (!mounted.current) return;
      if (session.counts.pending === 0) {
        setEmpty(true);
      } else {
        navigate('/session');
      }
    } catch (error) {
      if (!mounted.current) return;
      const code = error instanceof ApiError ? error.code : '';
      if (code === 'active_session') {
        setAttempt((value) => value + 1);
      } else if (code === 'no_due_reviews') {
        setStartError('No due reviews are available on this device.');
      } else if (code === 'writing_unavailable') {
        setStartError('Writing input or its reference is unavailable. Try a compatible device.');
      } else if (code === 'audio_unavailable') {
        setStartError('A required sound is unavailable. Try again when it has been restored.');
      } else {
        setStartError(kind === 'lesson' ? 'Could not start the subchapter. Try again.' : 'Could not start session. Try again.');
      }
    } finally {
      startingRef.current = false;
      if (mounted.current) setStarting(false);
    }
  }

  return (
    <div className="study-page today-page">
      <div className="today-heading">
        <h1>Jade Village</h1>
        {load.kind === 'ready' && <time dateTime={load.data.stats.dayKey}>{load.data.stats.dayKey}</time>}
      </div>
      {load.kind === 'loading' && <p role="status">Loading today…</p>}
      {load.kind === 'error' && <div role="alert"><p>Today could not load. Check your connection and try again.</p><button className="study-button" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>}
      {load.kind === 'ready' && (
        <>
          <AdventureMap chapter={load.data.chapter} summary={load.data.summary} starting={starting}
            courtyardActions={<>
              {load.data.summary && !load.data.summary.lessonId && <button onClick={() => navigate('/session')}>Resume session</button>}
              {!load.data.summary && load.data.stats.overdueCount > 0 && <button disabled={starting} onClick={() => void start('review')}>Review due items</button>}
              {!load.data.summary && <button disabled={starting || empty} onClick={() => void start('legacy')}>{starting ? 'Starting…' : 'Start session'}</button>}
            </>}
            onStart={(id) => void start('lesson', id)}
            onOpen={(id, mode) => navigate('/lesson-session/' + encodeURIComponent(id) + (mode === 'result' ? '?view=result' : ''))} />
          <div className="today-action">
            {startError && <p role="alert">{startError}</p>}
            {empty && <p role="status">No practice is available right now.</p>}
          </div>
          <section className="today-goal" aria-label="Daily practice goal">
            <div className="goal-ring" role="img" aria-label={`${load.data.stats.repsToday} of ${load.data.stats.goalReps} reps`} style={{ '--goal-progress': `${Math.min(100, 100 * load.data.stats.repsToday / load.data.stats.goalReps)}%` } as React.CSSProperties}>
              <span>{load.data.stats.repsToday}<small> / {load.data.stats.goalReps}</small></span>
            </div>
            <div><h2>Daily practice</h2><p>{load.data.stats.repsToday} of {load.data.stats.goalReps} reps</p><p>{load.data.stats.goalMet ? 'Goal met today' : 'Keep your own pace today'}</p></div>
          </section>
          <dl className="today-facts">
            <div><dt>Practice</dt><dd>{load.data.stats.newBudget} new pairs available</dd></div>
            <div><dt>Streak</dt><dd>{load.data.stats.streakDays} {load.data.stats.streakDays === 1 ? 'day' : 'days'}</dd></div>
            <div><dt>Due</dt><dd>{load.data.stats.overdueCount} due reviews</dd></div>

          </dl>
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
