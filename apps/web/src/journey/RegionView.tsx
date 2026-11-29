import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { computeUnlockedBounds } from '../world/camera-rig.js';
import {
  activityByLessonId, landmarkById, regionById, regionLandmarks, worldRegions,
  type LandmarkSpec, type RegionId,
} from '../world/world-registry.js';
import { useWorldScene } from '../world/WorldViewport.js';
import { JourneyDrawers, type DrawerKind } from './JourneyDrawers.js';
import { getLandmarkProgress, useJourneyData } from './use-journey-data.js';

const statusLabel = { locked: 'Locked', available: 'Ready', 'in-progress': 'In progress', passed: 'Passed' } as const;

export function RegionView(): React.JSX.Element {
  const { regionId } = useParams();
  const [search, setSearch] = useSearchParams();
  const navigate = useNavigate();
  const region = regionById.get(regionId as RegionId) ?? worldRegions[0]!;
  const { load, busy, actionError, reload, startLesson, startPracticeSession } = useJourneyData();
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(search.get('stop'));
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  useEffect(() => {
    const paramStop = search.get('stop');
    if (paramStop) setSelectedStopId(paramStop);
  }, [search]);

  const ready = load.kind === 'ready' ? load.data : null;
  const landmarks = useMemo(() => regionLandmarks(region.id), [region.id]);

  const landmarkStates = useMemo(() => {
    if (!ready) return null;
    return landmarks.map((landmark) => ({
      landmark,
      progress: getLandmarkProgress(landmark, ready.catalog),
    }));
  }, [landmarks, ready]);

  const focusedLandmarkState = useMemo(() => {
    if (!landmarkStates || !selectedStopId) return null;
    return landmarkStates.find((item) => item.landmark.id === selectedStopId) ?? null;
  }, [landmarkStates, selectedStopId]);

  const activeLesson = useMemo(() => {
    if (!focusedLandmarkState) return null;
    const { lessons, primary } = focusedLandmarkState.progress;
    return lessons.find((l) => l.id === selectedLessonId) ?? primary ?? lessons[0] ?? null;
  }, [focusedLandmarkState, selectedLessonId]);

  const { lockedBarriers, panBounds } = useMemo(() => {
    const locked = new Set<string>();
    const unlockedPts = [];
    if (landmarkStates) {
      for (const { landmark, progress } of landmarkStates) {
        if (progress.status === 'locked') {
          if (landmark.barrier) locked.add(landmark.barrier);
        } else {
          unlockedPts.push(landmark.position);
        }
      }
    }
    return {
      lockedBarriers: locked,
      panBounds: computeUnlockedBounds(unlockedPts, 4.2),
    };
  }, [landmarkStates]);

  const cameraPose = useMemo(() => {
    if (focusedLandmarkState) {
      if (focusedLandmarkState.progress.status !== 'locked' && activeLesson) {
        const activity = activityByLessonId.get(activeLesson.id);
        if (activity) return activity.camera;
      }
      return focusedLandmarkState.landmark.plazaCamera;
    }
    return region.overview;
  }, [focusedLandmarkState, activeLesson, region.overview]);

  useWorldScene({
    glbUrl: region.glbUrl,
    mode: 'map',
    camera: cameraPose,
    panBounds,
    lockedBarriers,
    flightMs: 650,
  }, [
    region.glbUrl,
    cameraPose.target[0], cameraPose.target[1], cameraPose.target[2], cameraPose.span,
    panBounds?.minX, panBounds?.maxX, panBounds?.minZ, panBounds?.maxZ,
    lockedBarriers.size,
  ]);

  function selectLandmark(landmark: LandmarkSpec): void {
    setSelectedStopId(landmark.id);
    setSelectedLessonId(null);
    setSearch({ stop: landmark.id }, { replace: true });
  }

  function zoomOutToRegion(): void {
    setSelectedStopId(null);
    setSelectedLessonId(null);
    setSearch({}, { replace: true });
  }

  async function handleStartLesson(lessonId: string): Promise<void> {
    const sessionId = await startLesson(lessonId);
    if (sessionId) navigate('/lesson-session/' + encodeURIComponent(sessionId));
  }

  async function handleDueReview(): Promise<void> {
    if (ready?.summary && !ready.summary.lessonId) { navigate('/session'); return; }
    const ok = await startPracticeSession(true);
    if (ok) navigate('/session');
  }

  const summary = ready?.summary ?? null;
  const activeSessionId = activeLesson && summary?.lessonId === activeLesson.id ? summary.id : null;
  const resumeId = activeSessionId ?? (!summary && activeLesson?.status === 'in-progress' ? activeLesson.sessionId : null);
  const resultId = activeLesson?.status === 'passed' ? activeLesson.sessionId : null;
  const unmetPrereq = activeLesson && ready
    ? ready.catalog.lessons.find((l) => activeLesson.prerequisiteLessonIds?.includes(l.id) && l.status !== 'passed')
    : null;

  return (
    <main className="journey-hud-shell" aria-label={`${region.title} region map`}>
      <header className="hud-top">
        <nav className="hud-breadcrumb" aria-label="Journey location">
          <button type="button" className="hud-crumb" onClick={() => navigate('/world')}>World Map</button>
          <span aria-hidden="true">/</span>
          {focusedLandmarkState ? (
            <>
              <button type="button" className="hud-crumb" onClick={zoomOutToRegion}>{region.title}</button>
              <span aria-hidden="true">/</span>
              <span className="hud-crumb current">{focusedLandmarkState.landmark.name}</span>
            </>
          ) : (
            <span className="hud-crumb current">{region.title}</span>
          )}
        </nav>
        <div className="hud-actions">
          {focusedLandmarkState && (
            <button type="button" className="hud-pill" onClick={zoomOutToRegion}>Region overview</button>
          )}
          {ready && (ready.stats.overdueCount > 0 || (summary && !summary.lessonId)) && (
            <button type="button" className="hud-pill amber" disabled={busy} onClick={() => void handleDueReview()}>
              {summary && !summary.lessonId ? 'Resume review' : `Reviews (${ready.stats.overdueCount})`}
            </button>
          )}
          <button type="button" className="hud-pill" onClick={() => setDrawer('notebook')}>Notebook</button>
          <button type="button" className="hud-pill" onClick={() => setDrawer('progress')}>Progress</button>
        </div>
      </header>

      {load.kind === 'error' && (
        <div className="hud-floating-card" role="alert">
          <p>Could not load this region.</p>
          <button type="button" className="study-button" onClick={reload}>Retry</button>
        </div>
      )}

      {landmarkStates && (
        <ol className="world-markers" role="list" aria-label="Region landmarks">
          {landmarkStates.map(({ landmark, progress }) => {
            const isSelected = focusedLandmarkState?.landmark.id === landmark.id;
            return (
              <li
                key={landmark.id}
                data-world-anchor={landmark.anchor}
                data-world-object={landmark.mesh}
              >
                <button
                  type="button"
                  className="map-beacon"
                  data-status={progress.status}
                  aria-pressed={isSelected}
                  aria-label={`${landmark.name}, ${statusLabel[progress.status]}${progress.dueReviewCount > 0 ? `, ${progress.dueReviewCount} reviews due` : ''}`}
                  onClick={() => selectLandmark(landmark)}
                >
                  <span className="map-beacon-badge" aria-hidden="true">
                    {progress.status === 'passed' ? '✓' : progress.status === 'locked' ? '🔒' : landmark.order}
                  </span>
                  <span className="map-beacon-name">{landmark.label}</span>
                  {progress.dueReviewCount > 0 && (
                    <span className="review-dot" aria-hidden="true">{progress.dueReviewCount}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {focusedLandmarkState && activeLesson ? (
        <section className="hud-bottom-sheet" aria-labelledby="plaza-heading">
          {landmarkStates && (
            <nav className="plaza-trail" aria-label="Region trail">
              {landmarkStates.map(({ landmark, progress }) => (
                <button
                  key={landmark.id}
                  type="button"
                  className={`hud-pill trail-chip${landmark.id === focusedLandmarkState.landmark.id ? ' active' : ''}`}
                  data-status={progress.status}
                  aria-current={landmark.id === focusedLandmarkState.landmark.id ? 'step' : undefined}
                  onClick={() => selectLandmark(landmark)}
                >
                  {progress.status === 'passed' ? '✓ ' : progress.status === 'locked' ? '🔒 ' : `${landmark.order}. `}
                  {landmark.label}
                </button>
              ))}
            </nav>
          )}
          <div className="sheet-header">
            <div>
              <p className="eyebrow">{focusedLandmarkState.landmark.name}</p>
              <h2 id="plaza-heading">{activeLesson.title}</h2>
            </div>
            <span className="adventure-status" data-status={activeLesson.status}>
              {statusLabel[activeLesson.status]}
            </span>
          </div>
          {focusedLandmarkState.progress.lessons.length > 1 && (
            <div className="plaza-tabs" role="group" aria-label="Activities at this landmark">
              {focusedLandmarkState.progress.lessons.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  className={`plaza-tab${lesson.id === activeLesson.id ? ' active' : ''}`}
                  aria-pressed={lesson.id === activeLesson.id}
                  data-status={lesson.status}
                  onClick={() => setSelectedLessonId(lesson.id)}
                >
                  {lesson.title}
                  <small>{statusLabel[lesson.status]}</small>
                </button>
              ))}
            </div>
          )}
          <p className="sheet-desc">{activeLesson.objective}</p>
          <div className="sheet-footer">
            <span className="study-note">
              {activeLesson.status === 'locked'
                ? (unmetPrereq ? `Pass ${unmetPrereq.title} to open the road ahead.` : 'Pass the previous stop to unlock.')
                : activeLesson.status === 'available' && summary
                  ? 'Finish or resume your active session before starting a new stop.'
                  : `Learn · Practice · ${activeLesson.quizSize}-question quiz`}
            </span>
            <div className="sheet-cta-group">
              {resumeId && (
                <button type="button" className="study-button primary" disabled={busy}
                  onClick={() => navigate('/lesson-session/' + encodeURIComponent(resumeId))}>
                  Resume lesson
                </button>
              )}
              {activeLesson.status === 'available' && !summary && (
                <button type="button" className="study-button primary" disabled={busy}
                  onClick={() => void handleStartLesson(activeLesson.id)}>
                  {busy ? 'Opening…' : 'Enter lesson'}
                </button>
              )}
              {resultId && (
                <button type="button" className="study-button" disabled={busy}
                  onClick={() => navigate('/lesson-session/' + encodeURIComponent(resultId) + '?view=result')}>
                  View result
                </button>
              )}
            </div>
          </div>
          {actionError && <p role="alert" className="study-note">{actionError}</p>}
        </section>
      ) : (
        <section className="hud-bottom-sheet compact" aria-label="Region guidance">
          <div className="sheet-header">
            <div>
              <p className="eyebrow">{region.hskBand}</p>
              <h2>{region.title}</h2>
            </div>
            <button type="button" className="study-button" onClick={() => navigate('/world')}>Back to World Map</button>
          </div>
          <p className="sheet-desc">
            Select any open landmark to walk its road and practice, or revisit completed stops freely. Locked gates ahead open as you pass each milestone.
          </p>
          {landmarkStates && (
            <div className="plaza-tabs" role="list" aria-label="Landmarks in this region">
              {landmarkStates.map(({ landmark, progress }) => (
                <button
                  key={landmark.id}
                  type="button"
                  className="plaza-tab"
                  data-status={progress.status}
                  onClick={() => selectLandmark(landmark)}
                >
                  {landmark.name}
                  <small>{statusLabel[progress.status]}</small>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <JourneyDrawers
        open={drawer}
        onClose={() => setDrawer(null)}
        data={ready}
        busy={busy}
        onStartReview={() => void handleDueReview()}
        onStartLegacy={async () => { const ok = await startPracticeSession(false); if (ok) navigate('/session'); }}
        onJumpToLandmark={(id) => {
          const target = landmarkById.get(id);
          if (!target) return;
          setDrawer(null);
          if (target.regionId === region.id) selectLandmark(target);
          else navigate('/region/' + encodeURIComponent(target.regionId) + '?stop=' + encodeURIComponent(target.id));
        }}
      />
    </main>
  );
}
