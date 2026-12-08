import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { SessionPage, type SessionSyncSnapshot } from '../pages/session.js';
import { AtomDetailPage } from '../pages/atom-detail.js';
import { ContentHealthPage } from '../pages/content-health.js';
import { MapPage } from '../pages/map.js';
import {
  buildQuestionPropPins, collectPinMeshes, resolveSceneChoiceMesh, splitMeshes, type PropPin,
} from '../world/lesson-props.js';
import {
  activityByLessonId, landmarkById, overworldCamera, overworldGlbUrl, regionById, worldRegions,
} from '../world/world-registry.js';
import { WorldPropPins } from '../world/WorldPropPins.js';
import { useWorldProps, useWorldScene } from '../world/WorldViewport.js';

export function JourneySessionView(): React.JSX.Element {
  const navigate = useNavigate();
  const courtyard = worldRegions[0]!;
  const emptyBarriers = useMemo(() => new Set<string>(), []);
  const trayRef = useRef<HTMLElement>(null);
  const externalTokenRef = useRef(0);
  const [sync, setSync] = useState<SessionSyncSnapshot | null>(null);
  const [hoveredMesh, setHoveredMesh] = useState<string | null>(null);
  const [externalChoice, setExternalChoice] = useState<{ choiceId: string; token: number } | null>(null);

  const activity = sync?.rep?.lessonId ? activityByLessonId.get(sync.rep.lessonId) : undefined;
  const region = (activity ? regionById.get(activity.regionId) : undefined) ?? courtyard;
  const landmark = activity ? landmarkById.get(activity.landmarkId) : undefined;
  const sceneKey = activity?.sceneKey ?? 'practice';
  const schoolDesk = sceneKey === 'school' && sync?.rep?.lessonId !== 'introductions-1-1';
  let messageObject = activity?.noticeObject;
  if (schoolDesk && sync?.rep?.lessonQuestion?.notice) {
    messageObject = { mesh: 'Student card|Student desk', label: 'Open family note' };
  }

  const cameraPose = activity?.camera ?? region.overview;

  useWorldScene({
    glbUrl: region.glbUrl,
    mode: 'lesson',
    camera: cameraPose,
    panBounds: null,
    lockedBarriers: emptyBarriers,
    flightMs: 650,
    onHoverMesh: setHoveredMesh,
  }, [
    region.glbUrl,
    cameraPose.target[0], cameraPose.target[1], cameraPose.target[2], cameraPose.span,
  ]);

  const effectiveChoiceMeshes = useMemo(() => {
    const question = sync?.rep?.lessonQuestion;
    if (!question) return activity?.choiceMeshes;
    const map: Record<string, string> = {};
    for (const choice of question.choices) {
      const mesh = resolveSceneChoiceMesh(sceneKey, choice.id, question.choices, activity?.choiceMeshes);
      if (mesh) map[choice.id] = mesh;
    }
    return Object.keys(map).length ? map : undefined;
  }, [sync?.rep?.lessonQuestion, sceneKey, activity?.choiceMeshes]);

  const propPins = useMemo(() => {
    const question = sync?.rep?.lessonQuestion;
    if (!question) return [];
    return buildQuestionPropPins({
      question,
      activity,
      messageObject,
      answer: sync?.answer ?? null,
      disabled: sync?.questionDisabled ?? true,
    });
  }, [sync, activity, messageObject]);

  const propVisualState = useMemo(() => {
    const activeMeshes = collectPinMeshes(propPins, landmark?.mesh && !propPins.length ? [landmark.mesh] : undefined);
    const focusedMeshes = new Set<string>();
    if (hoveredMesh) focusedMeshes.add(hoveredMesh);
    const question = sync?.rep?.lessonQuestion;
    if (sync?.answer?.kind === 'choice' && question) {
      const spec = resolveSceneChoiceMesh(sceneKey, sync.answer.choiceId, question.choices, activity?.choiceMeshes);
      for (const mesh of splitMeshes(spec)) focusedMeshes.add(mesh);
    }
    let feedback = null;
    if (sync?.feedback) {
      let meshes: string[] = [];
      if (sync.feedback.choiceId && question) {
        const spec = resolveSceneChoiceMesh(sceneKey, sync.feedback.choiceId, question.choices, activity?.choiceMeshes);
        meshes = splitMeshes(spec);
      }
      if (!meshes.length && landmark?.mesh) meshes = [landmark.mesh];
      if (meshes.length) {
        feedback = {
          meshes,
          kind: sync.feedback.correct ? 'correct' as const : 'wrong' as const,
          token: sync.feedback.token,
        };
      }
    }
    return { activeMeshes, focusedMeshes, feedback };
  }, [propPins, landmark?.mesh, hoveredMesh, sync, sceneKey, activity?.choiceMeshes]);

  useWorldProps(propVisualState, [propVisualState]);

  function handleActivatePin(pin: PropPin): void {
    if (pin.kind === 'choice' && pin.choiceId && !pin.disabled) {
      externalTokenRef.current += 1;
      setExternalChoice({ choiceId: pin.choiceId, token: externalTokenRef.current });
      return;
    }
    if (pin.kind === 'notice' && trayRef.current) {
      const selector = pin.noticeIndex !== undefined
        ? `[data-scene-notice-card="${pin.noticeIndex}"]`
        : '[data-scene-notice="primary"]';
      const details = trayRef.current.querySelector<HTMLDetailsElement>(selector);
      if (details) {
        details.open = true;
        details.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }

  return (
    <div className="journey-hud-shell lesson-hud-shell">
      <header className="hud-top">
        <nav className="hud-breadcrumb" aria-label="Review location">
          <button type="button" className="hud-crumb" onClick={() => navigate('/world')}>World</button>
          <span aria-hidden="true">/</span>
          {landmark ? (
            <>
              <span className="hud-crumb">{region.title}</span>
              <span aria-hidden="true">/</span>
              <span className="hud-crumb current">{landmark.name}</span>
            </>
          ) : (
            <span className="hud-crumb current">Practice Courtyard</span>
          )}
        </nav>
      </header>

      <WorldPropPins
        pins={propPins}
        hoveredMesh={hoveredMesh}
        onHoverMesh={setHoveredMesh}
        onActivatePin={handleActivatePin}
      />

      <main ref={trayRef} className="lesson-floating-tray review-floating-tray">
        <SessionPage
          worldObjects={effectiveChoiceMeshes}
          messageObject={messageObject}
          hoveredMesh={hoveredMesh}
          onHoverMesh={setHoveredMesh}
          externalChoice={externalChoice}
          onSyncChange={setSync}
        />
      </main>
    </div>
  );
}

export function WorldDrawerRoute({ kind }: { kind: 'notebook' | 'atom' | 'health' }): React.JSX.Element {
  const navigate = useNavigate();
  const emptyBarriers = useMemo(() => new Set<string>(), []);
  useWorldScene({
    glbUrl: overworldGlbUrl,
    mode: 'map',
    camera: overworldCamera,
    panBounds: null,
    lockedBarriers: emptyBarriers,
    flightMs: 0,
  }, []);

  return (
    <main className="journey-hud-shell">
      <div className="drawer-backdrop" role="dialog" aria-modal="true"
        aria-label={kind === 'health' ? 'Content health' : 'Traveler’s Notebook'}>
        <aside className="journey-drawer">
          <div className="drawer-top">
            <h2>{kind === 'health' ? 'Content Health' : 'Traveler’s Notebook'}</h2>
            <button type="button" className="hud-pill" onClick={() => navigate('/world')}>Back to Map</button>
          </div>
          <div className="drawer-body">
            {kind === 'notebook' && <MapPage />}
            {kind === 'atom' && <AtomDetailPage />}
            {kind === 'health' && <ContentHealthPage />}
          </div>
        </aside>
      </div>
    </main>
  );
}
