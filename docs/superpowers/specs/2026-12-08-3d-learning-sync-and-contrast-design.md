# 3D Learning Integration and Dark Jade Contrast Design

## Problem

Two user-facing defects reduce usability and immersion across the Mandarin Journey web client:

1. **Text and button contrast clashes:** Legacy light-paper CSS rules (`.village-lesson-layout .session-drill`, `.visitor-note summary`, `.student-card-rack .visitor-note`, `.writing-self-check`, `.word-clock`) and dark-ink rules (`.dialogue-lines p[lang='zh']`, `.lesson-static-writing`, `.world-anchored-lanterns .study-button`, native `<select>` options) collide with the Dark Jade-Lacquer floating trays, making text, outlines, and buttons blend into their backgrounds.
2. **Passive 3D map and props:** Although all 78 curated lessons already bind words, notices, dialogue speakers, and quiz choices to named 3D meshes inside the 9 Draco GLB dioramas, learners see no visual cues on the 3D objects, no tray-to-scene highlighting, and no answer feedback in 3D space. Worse, the centered bottom tray covers the center of the diorama, and Spaced Review (`/session`) shows a static Courtyard overview instead of each reviewed item's origin landmark.

## Goals

- Unify all floating study trays, inner cards, notices, dropdowns, and 3D pins on a cohesive Dark Jade-Lacquer system meeting WCAG AA contrast across every interactive state, while locking intentional parchment pieces (writing canvas, class notices, student cards) strictly to high-contrast dark ink.
- Turn mapped 3D objects into live, bidirectional learning props across all 78 lessons, Spaced Review, and the Region Map without rebuilding any Blender `.glb` asset.
- Keep the 3D diorama unobstructed on both desktop and mobile by pairing a responsive side-panel / compact bottom-sheet layout with an orthographic camera frustum offset.

## Architecture

### 1. Contract and API (`packages/contracts`, `apps/api`)

- Add an optional `lessonId: z.string().min(1).optional()` field to `repViewSchema` in `packages/contracts/src/session.ts`.
- Add `getLessonIdForQuestion(id: string): string | undefined` in `apps/api/src/lesson/catalog.ts`, built alongside `scoredQuestions` across all authored lesson versions.
- Populate `lessonId` in `apps/api/src/session/session-service.ts` (`toView`) whenever `rep.lessonQuestionId` resolves to an authored lesson question.
- Legacy graph reps without `lessonQuestionId` omit `lessonId` and continue falling back to the Courtyard scene cleanly.

### 2. Responsive Layout and Camera Frustum Framing (`camera-rig.ts`, `styles.css`)

- Desktop (`>= 900px`): Dock `.lesson-floating-tray` (used by both `JourneyLessonView` and `JourneySessionView`) on the right side (`width: min(40vw, 29rem)`, full height below the top HUD).
- Mobile (`< 900px`): Dock `.lesson-floating-tray` at the bottom as a compact sheet (`max-height: min(48dvh, 24rem)`).
- In `CameraRig.applyFrustum()`, when `mode === 'lesson'`, compute an asymmetric orthographic frustum (`left/right/top/bottom`) that centers the landmark target inside the unobstructed 3D stage (left open pane on desktop; upper open pane on mobile) and scales the frustum span to fit the open area cleanly.
- Because both Three.js `Raycaster.setFromCamera()` and `Vector3.project(camera)` consume `camera.projectionMatrix`, clicking 3D props and projecting 3D pins stay pixel-aligned automatically.

### 3. Bidirectional 3D Prop Sync and Feedback (`world-engine.ts`, `WorldViewport.tsx`, `lesson-props.ts`)

- Extract the canonical word-step-to-mesh mapping from `lesson-vocabulary.tsx` into a shared pure module `apps/web/src/world/lesson-props.ts`.
- Derive phase-aware 3D prop pins (`PropPin[]`) for any active lesson step, quiz question, or Spaced Review rep:
  - **Learn phase:** Show Hanzi + pinyin/audio cue on mapped `WordCards` props, speaker badges on mapped dialogue characters, and inspect badges on mapped notice boards or card racks.
  - **Practice and Quiz phases (and Spaced Review):** Show clickable choice pins displaying only what the question choice itself reveals (never leaking answers), plus inspect badges on question notice boards.
  - Deduplicate shared meshes so each distinct prop renders one clean pin, and project each pin above its cached resting bounding-box top (`Box3`) clamped to the unobstructed 3D stage with lightweight overlap avoidance.
- Add `setPropState(state: PropVisualState)` and `onHoverMesh` support to `WorldEngine`:
  - Clone materials on first highlight per mesh so shared GLB materials never cause unrelated meshes to glow.
  - **Active step props:** Soft warm golden emissive pulse (`0xf2b44d`, static highlight under `prefers-reduced-motion`).
  - **Focused / hovered / playing / selected props:** Brighter golden glow (`0xffc864`) plus gentle vertical lift (`+0.09` world Y, skipped under reduced motion).
  - **Answer feedback flash (`950ms`):** Emerald-gold flash (`0x4de0a4`) + gentle celebratory bounce on correct answers; soft coral flash (`0xf06558`) + subtle X wobble on incorrect answers.
  - **Bidirectional hover:** Hovering a 3D prop highlights its synced card/choice in the panel, and hovering/focusing/playing/selecting in the panel highlights and lifts the 3D prop.
- Render floating `.world-prop-pins` only when WebGL2 is live (`world.ready === true`), keeping non-WebGL fallback and unit test DOM semantics clean and non-duplicative.

### 4. Spaced Review and Region Map Integration

- In `JourneySessionView.tsx`, observe the active `RepView` and its answer/feedback state from `SessionPage` via optional callbacks (preserving `SessionPage` standalone compatibility).
- When `rep.lessonId` matches an entry in `activityByLessonId`, fly the 3D stage to that landmark's region GLB and activity camera, bind `choiceMeshes` and `noticeObject` into `DrillInput` / `LessonQuestionInput`, render phase-aware 3D prop pins, and trigger answer feedback flashes on the chosen prop.
- In `RegionView.tsx`, pass the selected landmark's 3D mesh into `WorldEngine` `focusedMeshes` so selecting a landmark or trail chip physically lights up its building/roof on the 3D island.

### 5. Dark Jade-Lacquer Contrast Unification (`styles.css`)

- Remove conflicting legacy cream backgrounds inside `.lesson-floating-tray` and `.review-floating-tray` (`.village-lesson-layout .session-drill`, `.visitor-note summary`, `.student-card-rack .visitor-note`, `.writing-self-check`, `.word-clock`).
- Fix dark-on-dark specificity bugs (`.dialogue-lines p[lang='zh']`, `.lesson-static-writing`, `.recognition-target`, `.world-anchored-lanterns .study-button`, `.assembly-slot button`).
- Explicitly style `<select>` and `<option>` surfaces inside dark trays, raise contrast on secondary/muted labels and disabled buttons, and verify crisp dark `#182422` ink inside intentional parchment surfaces (`.writing-surface`, `.class-notice`, `.student-card`).

## Verification

1. Workspace typecheck (`pnpm typecheck`) across all 5 packages.
2. API unit/integration tests covering `RepView.lessonId` on lesson-backed review reps (`apps/api` Vitest against `TEST_DATABASE_URL`).
3. Web unit tests (`pnpm --filter @app/web test`) including new unit tests for `lesson-props.ts`, `CameraRig` asymmetric framing, and `JourneySessionView` landmark sync.
4. Production web build (`pnpm --filter @app/web build`).
5. Playwright Chromium E2E tests on desktop and 360px mobile capturing and visually inspecting screenshots of:
   - First Numbers listening lanterns (`first-numbers-1-1`)
   - Vocabulary Learn + Practice/Quiz lesson with 3D prop pins and side panel / mobile bottom sheet
   - Writing self-check and dialogue/notice contrast
   - Spaced Review (`/session`) flying to a lesson's origin landmark
   - Region Map selected landmark highlight
6. Open Code Review (`ocr`) pass over the full diff.
