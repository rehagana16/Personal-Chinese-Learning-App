import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LessonQuestionView, LessonStepView } from '@app/contracts';
import { JourneySessionView } from '../src/journey/JourneySessionView.js';
import { computeLessonFraming } from '../src/world/camera-rig.js';
import { buildLessonPropPins, buildQuestionPropPins, resolveSceneChoiceMesh } from '../src/world/lesson-props.js';
import { activityByLessonId } from '../src/world/world-registry.js';
import { WorldStage } from '../src/world/WorldViewport.js';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('computeLessonFraming', () => {
  it('centers the 3D landmark in the open left pane on desktop viewports', () => {
    const framing = computeLessonFraming(1280, 720);
    expect(framing.offsetX).toBeGreaterThan(0.14);
    expect(framing.offsetY).toBe(0);
    expect(framing.openWidthFrac).toBeGreaterThan(0.55);
    expect(framing.openWidthFrac).toBeLessThan(0.7);
    expect(framing.stageBounds.right).toBeLessThan(820);
  });

  it('centers the 3D landmark in the open upper half on 360px mobile viewports', () => {
    const framing = computeLessonFraming(360, 740);
    expect(framing.offsetX).toBe(0);
    expect(framing.offsetY).toBeGreaterThan(0.12);
    expect(framing.stageBounds.bottom).toBeLessThan(430);
    expect(framing.stageBounds.top).toBeGreaterThan(50);
  });
});

describe('lesson-props pin derivation', () => {
  it('builds Learn pins with Hanzi + pinyin and deduplicates shared meshes cleanly', () => {
    const activity = activityByLessonId.get('hsk3-errands-3-1');
    const step: LessonStepView = {
      id: 'er-office',
      kind: 'teach',
      title: 'Office words',
      text: 'Meet the office vocabulary.',
      references: [],
      vocabulary: [
        { id: 'w1', text: '办公室', pinyin: 'bàngōngshì', meaning: 'office', audioUrl: '/media/word%3Abgs' },
        { id: 'w2', text: '办', pinyin: 'bàn', meaning: 'handle', audioUrl: '/media/word%3Aban' },
      ],
      demonstration: null,
      practice: null,
      practicePassed: false,
    };
    const pins = buildLessonPropPins({
      step,
      question: null,
      activity,
      messageObject: activity?.noticeObject,
      schoolDesk: false,
      answer: null,
      questionDisabled: false,
    });
    expect(pins).toHaveLength(2);
    expect(pins[0]).toMatchObject({ kind: 'word', anchorMesh: 'CitadelErrandsBoard', label: '办公室', sublabel: 'bàngōngshì' });
    expect(pins[1]).toMatchObject({ kind: 'word', anchorMesh: 'CitadelLedger', label: '办', sublabel: 'bàn' });
  });

  it('builds non-leaking Quiz choice pins plus notice board pin and tracks selected state', () => {
    const activity = activityByLessonId.get('tea-house-1-1');
    const question: LessonQuestionView = {
      id: 'tea-q1',
      repId: 'r1',
      presentation: 'reading-choice',
      prompt: 'Which tray matches the slip?',
      notice: { heading: 'Tray slip', detail: '苹果 茶' },
      choices: [
        { id: 'apple-tea', label: 'Apple & tea' },
        { id: 'bread-water', label: 'Bread & water' },
      ],
      audioUrl: null,
      writing: null,
    };
    const pins = buildQuestionPropPins({
      question,
      activity,
      messageObject: activity?.noticeObject,
      answer: { kind: 'choice', choiceId: 'apple-tea' },
      disabled: false,
    });
    expect(pins.map((p) => p.anchorMesh)).toEqual(['TrayAppleTea', 'TrayBreadWater', 'TeaSlip']);
    expect(pins[0]).toMatchObject({ kind: 'choice', label: 'Apple & tea', selected: true });
    expect(pins[1]).toMatchObject({ kind: 'choice', label: 'Bread & water', selected: false });
    expect(pins[2]).toMatchObject({ kind: 'notice', label: 'Read tray slip' });
  });

  it('resolves implicit listen lantern and notice calendar meshes', () => {
    expect(resolveSceneChoiceMesh('listen', 'n2', [{ id: 'n1' }, { id: 'n2' }])).toBe('Lantern_02');
    expect(resolveSceneChoiceMesh('notice', 'today-3', [{ id: 'today-3' }, { id: 'tomorrow-3' }])).toBe('CalendarLeft');
    expect(resolveSceneChoiceMesh('notice', 'today-3', [{ id: 'today-3' }, { id: 'today-4' }])).toBeUndefined();
  });
});

describe('JourneySessionView landmark sync', () => {
  it('shows the reviewed rep origin region and landmark in the HUD breadcrumb when lessonId is present', async () => {
    const sessionPayload = {
      id: 's-review',
      goalReps: 40,
      completedAt: null,
      counts: { total: 1, answered: 0, skipped: 0, pending: 1, unavailable: 0 },
      reps: [{
        id: 'r1',
        position: 0,
        atom: { id: 'course:hsk2-cafe-1', kind: 'course-objective', track: 'hanzi', form: '咖啡', label: 'coffee' },
        audioUrl: null,
        skill: 'recognize',
        drill: 'recognize-choice',
        isNew: false,
        lessonId: 'hsk2-cafe-2-1',
        lessonQuestion: {
          id: 'cafe-q1',
          repId: 'r1',
          presentation: 'reading-choice',
          prompt: 'Which drink is on the menu?',
          notice: { heading: 'Cafe', detail: '咖啡' },
          choices: [
            { id: 'coffee', label: 'Coffee' },
            { id: 'greentea', label: 'Green tea' },
          ],
          audioUrl: null,
          writing: null,
        },
        choices: [],
        slots: [],
        candidates: [],
        writing: null,
      }],
    };
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(sessionPayload))));
    render(
      <MemoryRouter initialEntries={['/session']}>
        <WorldStage>
          <Routes>
            <Route path="/session" element={<JourneySessionView />} />
          </Routes>
        </WorldStage>
      </MemoryRouter>,
    );
    expect(await screen.findByText('HSK 2 · Cloud Harbor')).toBeVisible();
    expect(screen.getByText('Harbor Teahouse & Cafe')).toBeVisible();
  });
});
