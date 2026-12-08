# 3D Learning Integration and Dark Jade Contrast Plan

## Task 1: Expose Optional `lessonId` on `RepView`

1. Update `packages/contracts/src/session.ts` to add `lessonId: z.string().min(1).optional()` to `repViewSchema`.
2. Update `apps/api/src/lesson/catalog.ts` to maintain a `questionLessonIds` map and export `getLessonIdForQuestion(id: string): string | undefined`.
3. Update `apps/api/src/session/session-service.ts` (`toView`) to look up `getLessonIdForQuestion(rep.lessonQuestionId)` and include `lessonId` on returned review reps when defined.
4. Add/extend an API test in `apps/api/test/lesson-session.test.ts` verifying that a spaced review session created after passing a lesson returns `lessonId` on the review rep.

## Task 2: Asymmetric Lesson Camera Framing and `WorldEngine` Prop State

1. Update `apps/web/src/world/camera-rig.ts`:
   - Track active `mode` (`cover | map | lesson`).
   - In `applyFrustum()`, apply a responsive viewport offset when `mode === 'lesson'` (shifting target into the open left pane on desktop `width >= 900`, or the upper open pane on mobile `width < 900`) and expand frustum width/height cleanly so the framed diorama stays inside the open stage.
2. Update `apps/web/src/world/world-engine.ts`:
   - Add `PropVisualState` (`activeMeshes`, `focusedMeshes`, `feedback`) and `onHoverMesh` callback support.
   - Clone materials lazily per highlighted mesh so shared materials never bleed across unrelated meshes.
   - Animate active-prop soft golden pulse, focused-prop golden glow + gentle Y lift, and `950ms` jade-gold/coral answer feedback flash (honoring `prefers-reduced-motion`).
   - Support `[data-world-prop-anchor]` projecting above cached resting `Box3` mesh tops, clamped within the unobstructed 3D stage with lightweight overlap avoidance.
3. Update `apps/web/src/world/WorldViewport.tsx` to expose `setPropState` and `onHoverMesh` cleanly via `WorldController` and `useWorldScene`.

## Task 3: Shared 3D Prop Pin Derivation (`lesson-props.ts`) and Interactive UI Wiring

1. Create `apps/web/src/world/lesson-props.ts`:
   - Move the canonical `wordStepProps` table out of `apps/web/src/drills/lesson-vocabulary.tsx`.
   - Export helpers `extractMeshNames()`, `resolveSceneChoiceMesh()`, `buildLessonPropPins()`, and `buildQuestionPropPins()` producing deduplicated phase-aware `PropPin` items.
2. Create `apps/web/src/world/WorldPropPins.tsx` rendering live 3D-anchored prop pins (`.world-prop-pins`) with hover/focus/click sync when `world.ready` is true.
3. Update `apps/web/src/drills/lesson-vocabulary.tsx` and `apps/web/src/drills/lesson-choice.tsx` to:
   - Use shared `wordStepProps`.
   - Accept optional `hoveredMesh`, `onHoverMesh`, and `onPlayMesh` callbacks so cards, choices, and notices highlight symmetrically with 3D props.
   - Support imperative/ref or attribute-based activation from 3D pins (play word audio, toggle notice `<details>`, select choice radio).
4. Update `apps/web/src/journey/JourneyLessonView.tsx`:
   - Wire `WorldPropPins`, `focusedMeshes`, `activeMeshes`, `feedback` flash tokens, and `onHoverMesh` across Learn, Practice, and Quiz.
   - Improve courtyard lantern labels and audio/activation feedback.
5. Update `apps/web/src/drills/drill.tsx`, `apps/web/src/pages/session.tsx`, and `apps/web/src/journey/JourneySessionView.tsx`:
   - Pass optional world sync props (`worldObjects`, `messageObject`, `hoveredMesh`, `onHoverMesh`, `onStateChange`) through `SessionPage` and `DrillInput` without breaking standalone `SessionPage` rendering.
   - Fly `JourneySessionView` to each review rep's origin region GLB and activity camera when `rep.lessonId` is present, showing synced 3D prop pins and answer feedback.
6. Update `apps/web/src/journey/RegionView.tsx` to highlight the selected landmark's 3D mesh via `focusedMeshes`.

## Task 4: Dark Jade-Lacquer Contrast Unification and Responsive Stage Layout

1. Audit and update `apps/web/src/styles.css`:
   - Dock `.lesson-floating-tray` as a right side panel on desktop (`>= 900px`) and compact bottom sheet on mobile (`< 900px`), adjusting `.journey-hud-shell.lesson-hud-shell` and `.world-stage` stacking cleanly.
   - Style `.world-prop-pins` and `.world-anchored-lanterns` with high-contrast Dark Jade-Lacquer badges, gilded amber borders, active/selected states, and clear focus rings.
   - Fix all audited contrast defects (`.session-drill`, `.visitor-note`, `.student-card-rack`, `.writing-self-check`, `.dialogue-lines p[lang='zh']`, `.lesson-static-writing`, `.recognition-target`, `.word-clock`, `.assembly-slot`, `<select>`/`<option>`, disabled buttons, muted notes).
   - Ensure intentional parchment pieces (`.writing-surface`, `.class-notice`, `.student-card`) strictly render dark `#182422` ink.

## Task 5: Tests, E2E Visual Verification, and OCR Code Review

1. Add unit tests for `lesson-props.ts`, `CameraRig` asymmetric framing, and `JourneySessionView` landmark flying in `apps/web/test/`.
2. Add/update Playwright E2E coverage in `apps/web/e2e/` verifying live 3D prop pins, clicking a 3D prop to select/play, Spaced Review landmark sync, zero horizontal overflow, and visual screenshot inspection on desktop and 360px mobile.
3. Run `pnpm typecheck`, `apps/api` Vitest suite, `pnpm --filter @app/web test`, `pnpm --filter @app/web build`, and Playwright Chromium E2E tests sequentially.
4. Run Open Code Review (`ocr`) over the full diff and address any findings before reporting final results.
