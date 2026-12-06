import { Link } from 'react-router';
import type { JourneyData } from './use-journey-data.js';

export type DrawerKind = 'progress' | null;

type Props = {
  open: DrawerKind;
  onClose: () => void;
  data: JourneyData | null;
  busy: boolean;
  onStartReview: () => void;
};

export function JourneyDrawers({
  open, onClose, data, busy, onStartReview,
}: Props): React.JSX.Element | null {
  if (!open) return null;
  const passedCount = data ? data.catalog.lessons.filter((l) => l.status === 'passed').length : 0;
  const totalCount = data ? data.catalog.lessons.length : 0;
  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true"
      aria-label="Journey progress"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="journey-drawer">
        <div className="drawer-top">
          <h2>Journey Progress</h2>
          <button type="button" className="hud-pill" onClick={onClose}>Close</button>
        </div>
        <div className="drawer-body">
          {data ? (
            <>
              <section className="today-goal" aria-label="Daily practice goal">
                <div
                  className="goal-ring"
                  role="img"
                  aria-label={`${data.stats.repsToday} of ${data.stats.goalReps} reps`}
                  style={{ '--goal-progress': `${Math.min(100, (100 * data.stats.repsToday) / data.stats.goalReps)}%` } as React.CSSProperties}
                >
                  <span>{data.stats.repsToday}<small> / {data.stats.goalReps}</small></span>
                </div>
                <div>
                  <h3>Daily practice · {data.stats.dayKey}</h3>
                  <p>{data.stats.repsToday} of {data.stats.goalReps} reps · {data.stats.streakDays} {data.stats.streakDays === 1 ? 'day' : 'days'} streak</p>
                  <p>{passedCount} of {totalCount} HSK 1-3 milestones passed · {data.stats.overdueCount} due reviews</p>
                </div>
              </section>
              <div className="drawer-actions">
                {data.stats.overdueCount > 0 && (
                  <button type="button" className="study-button primary" disabled={busy} onClick={onStartReview}>
                    Review due items ({data.stats.overdueCount})
                  </button>
                )}
                <Link className="study-button" to="/health" onClick={onClose}>Content health</Link>
              </div>
              <footer className="drawer-credits">
                Number recordings by Wei Gao and Nicolas Vion, <a href="https://commons.wikimedia.org/wiki/Commons:Shtooka">Shtooka Project</a> (CC BY 2.0 France).
              </footer>
            </>
          ) : (
            <p className="study-note">Loading progress…</p>
          )}
        </div>
      </aside>
    </div>
  );
}
