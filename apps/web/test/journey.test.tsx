import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router';
import { WorldStage } from '../src/world/WorldViewport.js';
import { CoverView } from '../src/journey/CoverView.js';
import { OverworldView } from '../src/journey/OverworldView.js';
import { RegionView } from '../src/journey/RegionView.js';
import { activityByLessonId, overworldGlbUrl, worldLandmarks, worldRegions } from '../src/world/world-registry.js';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const baseStats = {
  dayKey: '2026-11-29', timezone: 'UTC', goalReps: 40, repsToday: 12,
  goalMet: false, streakDays: 3, overdueCount: 2, newBudget: 8, newPaused: false,
};

const sampleCatalog = {
  id: 'first-numbers',
  title: 'First Numbers',
  lessons: [
    { id: 'first-numbers-1-1', title: 'Hear 1, 2, 3', objective: 'Hear numbers 1-3', quizSize: 6, chapter: 'First Numbers', chapterNumber: 1, prerequisiteLessonIds: [], status: 'passed', sessionId: 's1', dueReviewCount: 2 },
    { id: 'first-numbers-1-2', title: 'Recognize 一, 二, 三', objective: 'Match characters', quizSize: 4, chapter: 'First Numbers', chapterNumber: 1, prerequisiteLessonIds: ['first-numbers-1-1'], status: 'available', sessionId: null, dueReviewCount: 0 },
    { id: 'first-numbers-1-3', title: 'Write 一, 二, 三', objective: 'Write characters', quizSize: 5, chapter: 'First Numbers', chapterNumber: 1, prerequisiteLessonIds: ['first-numbers-1-2'], status: 'locked', sessionId: null, dueReviewCount: 0 },
    { id: 'introductions-1-1', title: 'Introduce yourself', objective: 'Greet and give your name', quizSize: 2, chapter: 'Village School', chapterNumber: 2, prerequisiteLessonIds: ['first-numbers-1-3'], status: 'locked', sessionId: null, dueReviewCount: 0 },
    { id: 'weather-pavilion-1-1', title: 'Talk about weather', objective: 'Hear weather forecasts', quizSize: 2, chapter: 'Weather Pavilion', chapterNumber: 5, prerequisiteLessonIds: ['supply-stall-1-1'], status: 'locked', sessionId: null, dueReviewCount: 0 },
  ],
};

function stubJourneyApi() {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/stats') return new Response(JSON.stringify(baseStats));
    if (url === '/api/sessions/current/summary') return new Response(JSON.stringify({ error: 'no_open_session' }), { status: 404 });
    if (url === '/api/study/next-unlocks') return new Response(JSON.stringify({ items: [] }));
    if (url === '/api/lessons') return new Response(JSON.stringify(sampleCatalog));
    return new Response(JSON.stringify({}), { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

it('renders the Cover screen with Continue Journey, World Map, and Due Reviews pills', async () => {
  stubJourneyApi();
  render(
    <MemoryRouter initialEntries={['/']}>
      <WorldStage>
        <Routes>
          <Route path="/" element={<CoverView />} />
          <Route path="/world" element={<OverworldView />} />
          <Route path="/region/:regionId" element={<RegionView />} />
        </Routes>
      </WorldStage>
    </MemoryRouter>,
  );

  expect(await screen.findByRole('heading', { name: 'Jade Village' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Continue Journey' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Explore World Map' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Due reviews (2)' })).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: 'Explore World Map' }));
  expect(await screen.findByRole('heading', { name: 'Courtyard & School' })).toBeVisible();
});

it('shows unlocked Courtyard region and blocks entry into locked Gate region on Overworld', async () => {
  stubJourneyApi();
  render(
    <MemoryRouter initialEntries={['/world']}>
      <WorldStage>
        <Routes>
          <Route path="/world" element={<OverworldView />} />
          <Route path="/region/:regionId" element={<RegionView />} />
        </Routes>
      </WorldStage>
    </MemoryRouter>,
  );

  const courtyardBtn = await screen.findByRole('button', { name: /Courtyard & School, Open, 2 reviews due/ });
  expect(courtyardBtn).toBeVisible();
  expect(screen.getByRole('button', { name: 'Enter Region' })).toBeVisible();

  const gateBtn = screen.getByRole('button', { name: /Gate & Town Square, Locked/ });
  fireEvent.click(gateBtn);
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Gate & Town Square' })).toBeVisible());
  expect(screen.queryByRole('button', { name: 'Enter Region' })).toBeNull();
});

it('lets learner freely revisit passed stop and blocks locked forward stop in Region 1', async () => {
  stubJourneyApi();
  render(
    <MemoryRouter initialEntries={['/region/courtyard?stop=recognition-bridge']}>
      <WorldStage>
        <Routes>
          <Route path="/region/:regionId" element={<RegionView />} />
        </Routes>
      </WorldStage>
    </MemoryRouter>,
  );

  expect(await screen.findByRole('heading', { name: 'Recognize 一, 二, 三' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Enter lesson' })).toBeVisible();

  // Move backward freely to already passed Lantern Courtyard
  fireEvent.click(screen.getByRole('button', { name: /Lantern Courtyard, Passed, 2 reviews due/ }));
  expect(await screen.findByRole('heading', { name: 'Hear 1, 2, 3' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'View result' })).toBeVisible();

  // Clicking locked Writing Pavilion ahead shows prerequisite and hides Enter lesson
  fireEvent.click(screen.getByRole('button', { name: /Writing Pavilion, Locked/ }));
  expect(await screen.findByRole('heading', { name: 'Write 一, 二, 三' })).toBeVisible();
  expect(screen.getByText(/Pass Recognize 一, 二, 三 to open the road ahead/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Enter lesson' })).toBeNull();
});

it('maps all 7 thematic regions to dedicated GLBs covering all 30 landmarks and 64 lessons', () => {
  expect(worldRegions).toHaveLength(7);
  const glbUrls = new Set(worldRegions.map((r) => r.glbUrl));
  expect(glbUrls.size).toBe(7);
  expect(glbUrls.has(overworldGlbUrl)).toBe(false);
  expect(worldLandmarks).toHaveLength(30);
  expect(activityByLessonId.size).toBe(64);
  for (const landmark of worldLandmarks) {
    for (const lessonId of landmark.lessonIds) {
      expect(activityByLessonId.get(lessonId)?.regionId).toBe(landmark.regionId);
    }
  }
});

it('opens Traveler Notebook and Journey Progress drawers over the Overworld without losing world route', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === '/api/stats') return new Response(JSON.stringify(baseStats));
    if (url === '/api/sessions/current/summary') return new Response(JSON.stringify({ error: 'no_open_session' }), { status: 404 });
    if (url === '/api/study/next-unlocks') return new Response(JSON.stringify({ items: [] }));
    if (url === '/api/lessons') return new Response(JSON.stringify(sampleCatalog));
    if (url.startsWith('/api/progress')) {
      return new Response(JSON.stringify({
        counts: { total: 10, locked: 5, unlocked: 3, mastered: 2, frontier: 1 },
        filteredCounts: { total: 0 },
        items: [],
        nextCursor: null,
      }));
    }
    return new Response(JSON.stringify({}), { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <MemoryRouter initialEntries={['/world']}>
      <WorldStage>
        <Routes>
          <Route path="/world" element={<OverworldView />} />
        </Routes>
      </WorldStage>
    </MemoryRouter>,
  );

  fireEvent.click(await screen.findByRole('button', { name: 'Progress' }));
  expect(await screen.findByRole('dialog', { name: 'Journey progress' })).toBeVisible();
  expect(screen.getByText(/12 of 40 reps/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Review due items (2)' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Journey progress' })).toBeNull());

  fireEvent.click(screen.getByRole('button', { name: 'Notebook' }));
  expect(await screen.findByRole('dialog', { name: 'Traveler’s Notebook' })).toBeVisible();
  expect(await screen.findByRole('heading', { name: 'Notebook' })).toBeVisible();
});
