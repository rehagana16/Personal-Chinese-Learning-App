import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import type { LessonSessionView } from '@app/contracts';
import { JourneyLessonView } from '../src/journey/JourneyLessonView.js';
import { WorldStage } from '../src/world/WorldViewport.js';

function renderLesson(initialEntry = '/lesson-session/lesson-a') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <WorldStage>
        <Routes>
          <Route path="/lesson-session/:id" element={<JourneyLessonView />} />
          <Route path="/region/:regionId" element={<div>Region map</div>} />
        </Routes>
      </WorldStage>
    </MemoryRouter>,
  );
}

const lesson: LessonSessionView = {
  id: 'lesson-a', lessonId: 'first-numbers-1-2', version: 1, title: 'Recognize their characters',
  objective: 'Match form to meaning.', phase: 'quiz', round: 0, stepIndex: 0, learningTotal: 0,
  step: null, answered: 0, total: 1, unresolvedObjectiveIds: [], completedAt: null, nextLessonId: null, unavailable: null,
  question: {
    id: 'quiz-one', repId: 'rep-a', presentation: 'character-quantity', prompt: 'What number does this character mean?',
    glyph: '一', choices: [{ id: 'n1', label: '1' }, { id: 'n2', label: '2' }], audioUrl: null, writing: null,
  },
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('opens a historical result with a return button instead of a next-lesson action', async () => {
  const passed: LessonSessionView = { ...lesson, phase: 'passed', question: null, answered: 1,
    completedAt: '2026-11-18T01:00:00Z', nextLessonId: 'first-numbers-1-3' };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(passed))));
  renderLesson('/lesson-session/lesson-a?view=result');
  expect(await screen.findByRole('heading', { name: 'Subchapter passed' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Start next subchapter' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Back to Courtyard & School' })).toBeVisible();
});

it('keeps required recap audio at the current step after browser playback fails', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
    .mockRejectedValueOnce(new Error('unavailable'))
    .mockResolvedValueOnce(undefined);
  const view = { ...lesson, phase: 'learn', question: null, answered: 0, total: 0, learningTotal: 2, step: {
    id: 'recap', kind: 'teach', title: 'Recall the three sounds', text: 'Listen again.', practice: null,
    demonstration: null, practicePassed: false, references: [
      { label: 'one', quantity: 1, audioUrl: '/media/syllable%3Ayi1', pinyin: 'yī', character: null },
    ],
  } };
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(view)));
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  const resume = await screen.findByRole('button', { name: 'Continue' });
  const replay = screen.getByRole('button', { name: 'Play one' });
  fireEvent.click(replay);
  expect(await screen.findByText('Sound could not play.')).toBeVisible();
  expect(resume).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Pause to Map' })).toBeVisible();
  fireEvent.click(replay);
  await waitFor(() => expect(resume).toBeEnabled());
  expect(play).toHaveBeenCalledTimes(2);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('does not show a saved outcome as feedback for a different choice made in this tab', async () => {
  const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
  vi.stubGlobal('fetch', vi.fn(async (path: string, options?: RequestInit) => {
    if (options?.method === 'POST') return response({ error: 'rep_answered' }, 409);
    if (path.endsWith('/rep-a')) return response({
      sessionId: 'lesson-a', repId: 'rep-a', status: 'answered', correct: true, rating: 'good', provenance: 'verified',
      answeredAt: '2026-11-18T01:00:00Z', sessionCompletedAt: null,
    });
    return response(lesson);
  }));
  renderLesson();
  const localChoice = await screen.findByRole('radio', { name: '2' });
  fireEvent.click(localChoice);
  expect(localChoice).toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
  await waitFor(() => expect(localChoice).not.toBeChecked());
  expect(screen.getByText('Correct', { exact: true })).toBeVisible();
  expect(screen.getByText('Result from the saved answer.')).toBeVisible();
});

it('offers the optional rain-and-snow lesson alongside next-chapter travel after Weather Pavilion', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'weather-pavilion-1-1', title: 'Read the village forecast', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T01:00:00Z',
    nextLessonId: 'village-gate-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/weather-pavilion-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'rain-session', lessonId: 'weather-pavilion-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const rainButton = screen.getByRole('button', { name: 'Practice rain and snow' });
  expect(rainButton).toBeVisible();
  fireEvent.click(rainButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/weather-pavilion-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional place-descriptions lesson alongside next-chapter travel after Village Gate', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'village-gate-1-1', title: 'Find your way through the gate', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T02:00:00Z',
    nextLessonId: 'welcome-pavilion-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/village-gate-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'places-session', lessonId: 'village-gate-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const placesButton = screen.getByRole('button', { name: 'Describe village places' });
  expect(placesButton).toBeVisible();
  fireEvent.click(placesButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/village-gate-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional requests-and-feelings lesson alongside next-chapter travel after Welcome Pavilion', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'welcome-pavilion-1-1', title: 'Welcome a visitor', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T03:00:00Z',
    nextLessonId: 'tea-house-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/welcome-pavilion-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'guest-session', lessonId: 'welcome-pavilion-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const requestsButton = screen.getByRole('button', { name: 'Practice requests and feelings' });
  expect(requestsButton).toBeVisible();
  fireEvent.click(requestsButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/welcome-pavilion-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional daily-meals lesson alongside next-chapter travel after Tea House', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'tea-house-1-1', title: 'Serve a tea tray', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T04:00:00Z',
    nextLessonId: 'village-station-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/tea-house-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'meals-session', lessonId: 'tea-house-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const mealsButton = screen.getByRole('button', { name: 'Plan daily meals' });
  expect(mealsButton).toBeVisible();
  fireEvent.click(mealsButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/tea-house-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional routes-and-companions lesson alongside next-chapter travel after Village Station', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'village-station-1-1', title: 'Find your departure', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T05:00:00Z',
    nextLessonId: 'market-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/village-station-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'trips-session', lessonId: 'village-station-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const tripsButton = screen.getByRole('button', { name: 'Practice routes and companions' });
  expect(tripsButton).toBeVisible();
  fireEvent.click(tripsButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/village-station-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional stock-and-value lesson alongside next-chapter travel after Market', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'market-1-1', title: 'Shop by price', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T06:00:00Z',
    nextLessonId: 'clinic-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/market-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'shopping-session', lessonId: 'market-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const shoppingButton = screen.getByRole('button', { name: 'Ask about stock and value' });
  expect(shoppingButton).toBeVisible();
  fireEvent.click(shoppingButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/market-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional medical-advice lesson alongside next-chapter travel after Clinic', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'clinic-1-1', title: 'Visit the clinic', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T07:00:00Z',
    nextLessonId: 'garden-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/clinic-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'care-session', lessonId: 'clinic-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const careButton = screen.getByRole('button', { name: 'Give advice and comfort a friend' });
  expect(careButton).toBeVisible();
  fireEvent.click(careButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/clinic-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional weekend-plans lesson alongside next-chapter travel after Garden', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'garden-1-1', title: 'Choose a garden activity', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T08:00:00Z',
    nextLessonId: 'classroom-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/garden-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'plans-session', lessonId: 'garden-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const plansButton = screen.getByRole('button', { name: 'Make weekend plans' });
  expect(plansButton).toBeVisible();
  fireEvent.click(plansButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/garden-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional study-skills lesson alongside next-chapter travel after Classroom', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'classroom-1-1', title: 'Find your next class', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-28T09:00:00Z',
    nextLessonId: 'school-yard-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/classroom-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'studies-session', lessonId: 'classroom-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const studiesButton = screen.getByRole('button', { name: 'Describe school and study skills' });
  expect(studiesButton).toBeVisible();
  fireEvent.click(studiesButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/classroom-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional campus-routines lesson alongside next-chapter travel after School Yard', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'school-yard-1-1', title: 'Meet after class', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-29T09:00:00Z',
    nextLessonId: 'workshop-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/school-yard-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'campus-session', lessonId: 'school-yard-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const campusButton = screen.getByRole('button', { name: 'Describe campus rooms and routines' });
  expect(campusButton).toBeVisible();
  fireEvent.click(campusButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/school-yard-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional work-jobs lesson alongside next-chapter travel after Workshop', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'workshop-1-1', title: 'Find the right workplace', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-29T10:00:00Z',
    nextLessonId: 'festival-kitchen-1-1', chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/workshop-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'jobs-session', lessonId: 'workshop-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  expect(await screen.findByRole('button', { name: 'Travel to the next chapter' })).toBeVisible();
  const jobsButton = screen.getByRole('button', { name: 'Describe jobs and work schedules' });
  expect(jobsButton).toBeVisible();
  fireEvent.click(jobsButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/workshop-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional kitchen-feast lesson after Festival Kitchen', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'festival-kitchen-1-1', title: 'Serve a festival meal', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-11-29T11:00:00Z',
    nextLessonId: null, chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/festival-kitchen-1-2/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'feast-session', lessonId: 'festival-kitchen-1-2' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  const feastButton = await screen.findByRole('button', { name: 'Share festival dining habits' });
  expect(feastButton).toBeVisible();
  fireEvent.click(feastButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/festival-kitchen-1-2/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});

it('offers the optional calendar-time lesson after Notice Board class-location', async () => {
  const passed: LessonSessionView = {
    ...lesson, lessonId: 'notice-board-1-2', title: 'Find the class time and place', phase: 'passed',
    question: null, answered: 2, total: 2, completedAt: '2026-12-02T11:00:00Z',
    nextLessonId: null, chapterComplete: true,
  };
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/lessons/notice-board-1-3/start') {
      return new Response(JSON.stringify({ ...lesson, id: 'cal-session', lessonId: 'notice-board-1-3' }), { status: 201 });
    }
    return new Response(JSON.stringify(passed));
  });
  vi.stubGlobal('fetch', fetchMock);
  renderLesson();
  const calButton = await screen.findByRole('button', { name: 'Read dates, minutes and big numbers' });
  expect(calButton).toBeVisible();
  fireEvent.click(calButton);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/lessons/notice-board-1-3/start',
    expect.objectContaining({ method: 'POST' }),
  ));
});
