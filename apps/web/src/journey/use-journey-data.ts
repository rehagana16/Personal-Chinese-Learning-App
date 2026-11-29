import { useCallback, useEffect, useRef, useState } from 'react';
import {
  currentSessionSummarySchema, lessonCatalogViewSchema, lessonSessionViewSchema, nextUnlocksSchema,
  sessionViewSchema, statsSchema,
  type CurrentSessionSummary, type LessonCatalogView, type NextUnlocks, type Stats,
} from '@app/contracts';
import { apiGet, apiPost, ApiError } from '../api.js';
import { writingAvailable } from '../drills/writing-capability.js';
import {
  landmarkForLesson, regionForLesson, regionLandmarks, worldRegions,
  type LandmarkSpec, type RegionId, type RegionSpec,
} from '../world/world-registry.js';

export type JourneyData = {
  stats: Stats;
  summary: CurrentSessionSummary | null;
  unlocks: NextUnlocks;
  catalog: LessonCatalogView;
};

export type JourneyLoad =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; data: JourneyData };

export type LessonEntry = LessonCatalogView['lessons'][number];
export type NodeStatus = 'locked' | 'available' | 'in-progress' | 'passed';

export function useJourneyData() {
  const [load, setLoad] = useState<JourneyLoad>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoad((prev) => (prev.kind === 'ready' ? prev : { kind: 'loading' }));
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
    ]).then(([stats, current, unlocks, catalog]) => {
      if (active) setLoad({ kind: 'ready', data: { stats, summary: current, unlocks, catalog } });
    }).catch(() => {
      if (active) setLoad({ kind: 'error' });
    });
    return () => { active = false; controller.abort(); };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const startLesson = useCallback(async (lessonId: string): Promise<string | null> => {
    if (busyRef.current) return null;
    busyRef.current = true;
    setBusy(true);
    setActionError(null);
    try {
      const session = await apiPost(
        '/lessons/' + encodeURIComponent(lessonId) + '/start',
        { capabilities: { writing: writingAvailable() } },
        lessonSessionViewSchema,
      );
      return session.id;
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      if (code === 'active_session') {
        setAttempt((n) => n + 1);
      } else if (code === 'writing_unavailable') {
        setActionError('Writing input or its reference is unavailable on this device.');
      } else if (code === 'audio_unavailable') {
        setActionError('A required sound is unavailable right now.');
      } else {
        setActionError('Could not open this stop. Try again.');
      }
      return null;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const startPracticeSession = useCallback(async (reviewOnly: boolean): Promise<boolean> => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setActionError(null);
    try {
      const session = await apiPost('/sessions', {
        capabilities: { writing: writingAvailable(), guided: true },
        ...(reviewOnly ? { reviewOnly: true } : {}),
      }, sessionViewSchema);
      if (session.counts.pending === 0) {
        setActionError(reviewOnly ? 'No due reviews are ready right now.' : 'No graph practice is ready right now.');
        return false;
      }
      return true;
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      if (code === 'no_due_reviews') setActionError('No due reviews are available on this device.');
      else if (code === 'active_session') setAttempt((n) => n + 1);
      else setActionError('Could not start practice session.');
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  return { load, busy, actionError, setActionError, reload, startLesson, startPracticeSession };
}

export function findFrontierLesson(catalog: LessonCatalogView, summary: CurrentSessionSummary | null): LessonEntry | undefined {
  return catalog.lessons.find((l) => l.id === summary?.lessonId)
    ?? catalog.lessons.find((l) => l.status === 'in-progress')
    ?? catalog.lessons.find((l) => l.status === 'available')
    ?? catalog.lessons.at(-1);
}

export function getLandmarkProgress(landmark: LandmarkSpec, catalog: LessonCatalogView) {
  const byId = new Map(catalog.lessons.map((l) => [l.id, l]));
  const lessons = landmark.lessonIds.map((id) => byId.get(id)).filter((item): item is LessonEntry => Boolean(item));
  const passed = lessons.filter((l) => l.status === 'passed').length;
  const dueReviewCount = lessons.reduce((sum, l) => sum + (l.dueReviewCount ?? 0), 0);
  const status: NodeStatus = lessons.some((l) => l.status === 'in-progress') ? 'in-progress'
    : lessons.some((l) => l.status === 'available') ? 'available'
    : lessons.length > 0 && passed === lessons.length ? 'passed'
    : 'locked';
  const primary = lessons.find((l) => l.status === 'in-progress')
    ?? lessons.find((l) => l.status === 'available')
    ?? lessons[0];
  const unmet = primary?.prerequisiteLessonIds
    ?.map((id) => byId.get(id))
    .find((pre) => pre && pre.status !== 'passed');
  return { lessons, passed, total: lessons.length, status, dueReviewCount, primary, unmet };
}

export function getRegionProgress(region: RegionSpec, catalog: LessonCatalogView) {
  const landmarks = regionLandmarks(region.id);
  const progress = landmarks.map((l) => getLandmarkProgress(l, catalog));
  const passed = progress.reduce((sum, item) => sum + item.passed, 0);
  const total = progress.reduce((sum, item) => sum + item.total, 0);
  const dueReviewCount = progress.reduce((sum, item) => sum + item.dueReviewCount, 0);
  const status: NodeStatus = progress.some((p) => p.status === 'in-progress') ? 'in-progress'
    : progress.some((p) => p.status === 'available') ? 'available'
    : total > 0 && passed === total ? 'passed'
    : 'locked';
  const firstLocked = progress.find((p) => p.unmet)?.unmet;
  return { landmarks, passed, total, status, dueReviewCount, unmet: firstLocked };
}

export function frontierDestination(catalog: LessonCatalogView, summary: CurrentSessionSummary | null): {
  region: RegionSpec;
  landmark?: LandmarkSpec;
  lesson?: LessonEntry;
  activeSessionId: string | null;
} {
  const lesson = findFrontierLesson(catalog, summary);
  const region = (lesson && regionForLesson(lesson.id)) ?? worldRegions[0]!;
  const landmark = lesson ? landmarkForLesson(lesson.id) : regionLandmarks(region.id)[0];
  const activeSessionId = summary?.lessonId ? summary.id : null;
  return { region, landmark, lesson, activeSessionId };
}
