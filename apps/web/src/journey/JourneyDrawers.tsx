import { Link } from 'react-router';
import { AtomName } from '../atom-name.js';
import { MapPage } from '../pages/map.js';
import type { JourneyData } from './use-journey-data.js';

export type DrawerKind = 'notebook' | 'progress' | null;

type Props = {
  open: DrawerKind;
  onClose: () => void;
  data: JourneyData | null;
  busy: boolean;
  onStartReview: () => void;
  onStartLegacy: () => void;
  onJumpToLandmark?: (landmarkId: string) => void;
};

export function JourneyDrawers({
  open, onClose, data, busy, onStartReview, onStartLegacy,
}: Props): React.JSX.Element | null {
  if (!open) return null;
  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true"
      aria-label={open === 'notebook' ? 'Traveler’s Notebook' : 'Journey progress'}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="journey-drawer">
        <div className="drawer-top">
          <h2>{open === 'notebook' ? 'Traveler’s Notebook' : 'Journey Progress'}</h2>
          <button type="button" className="hud-pill" onClick={onClose}>Close</button>
        </div>
        <div className="drawer-body">
          {open === 'notebook' ? (
            <MapPage />
          ) : data ? (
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
                  <p>{data.stats.overdueCount} due reviews · {data.stats.newBudget} new graph pairs available</p>
                </div>
              </section>
              <div className="drawer-actions">
                {data.stats.overdueCount > 0 && (
                  <button type="button" className="study-button primary" disabled={busy} onClick={onStartReview}>
                    Review due items ({data.stats.overdueCount})
                  </button>
                )}
                {!data.summary && (
                  <button type="button" className="study-button" disabled={busy} onClick={onStartLegacy}>
                    Open Graph Practice
                  </button>
                )}
                <Link className="study-button" to="/health" onClick={onClose}>Content health</Link>
              </div>
              <section className="next-unlocks" aria-labelledby="drawer-unlocks-heading">
                <h3 id="drawer-unlocks-heading">Approaching graph unlocks</h3>
                {data.unlocks.items.length === 0 ? (
                  <p>No approaching unlocks yet.</p>
                ) : (
                  <ul>
                    {data.unlocks.items.map(({ atom, unmet }) => (
                      <li key={atom.id}>
                        <Link to={`/atom/${encodeURIComponent(atom.id)}`} onClick={onClose}><AtomName atom={atom} /></Link>
                        <p>Still needed: {unmet.map(({ atom: child, skills }) => `${child.form} (${skills.join(', ')})`).join('; ')}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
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
