# Plan 2: Scheduling and Sessions - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. The step checkboxes below preserve the original task instructions and are not the authoritative completion ledger; many historical red-test steps remain unchecked because their exact red runs were not verified retrospectively.

**Execution status (2026-09-25):** Tasks 1-18 were implemented and independently reviewed on `codex/plan-2-scheduling-and-sessions`.
The branch at `e806f98` passed 184 tests and typecheck; the eligibility and study-guide fix passed 187 tests.
The subsequent repeated-child assembly tile fix passes 188 tests (contracts 15, domain 58, scheduler 9, API 106) with the API integration timeout set to 30 seconds for Docker/Postgres on Windows.
Plan 2 API integration was exercised with the component:ri day-10 journey and Docker API smoke; broader product integration with the future seeded curriculum and web client remains pending.
The committed branch history, this execution status, and current verification results supersede individual step checkboxes as status evidence.

**Goal:** Turn the atom graph into something studiable: FSRS scheduling, a session queue that cannot outrun the learner, server-authoritative grading, and unlock events emitted as reps are committed.

**Architecture:** Three new pure units and one new API surface. `packages/scheduler` wraps `ts-fsrs` and owns nothing but card state transitions. `packages/domain` gains the queue builder (which items, in which order) and the graders (is this answer right), both pure. `apps/api` gains `Session` and `Rep` tables, a rep-commit service that grades, reschedules and recomputes unlocks inside one transaction, and the endpoints that drive a session.

**Tech Stack:** Unchanged from Plan 1 (pnpm workspaces, TypeScript 5.9 ESM strict, zod, Vitest, Fastify 5, Prisma 5.22, Postgres 16, Docker Compose), plus `ts-fsrs` ^5.4.2.

**Source spec:** `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`

**Builds on:** Plan 1, merged to master. 38 tests passing. Pieces this plan uses directly:
- `packages/contracts`: `atomSchema`, `compositionSchema`, `skillSchema` (`recognize|write|assemble|hear|say`), `atomKindSchema`, `trackSchema`, `layoutSchema`.
- `packages/domain`: `buildGraph`, `isUnlocked`, `dependentsOf`, `computeNewlyUnlocked`, `meetsMasteryBar`, `MASTERY_MIN_SUCCESSES = 2`, `MASTERY_MIN_INTERVAL_DAYS = 1`.
- `apps/api`: `createPrismaClient`, type `Db`, `loadGraph`, `loadMasteryLookup`, `buildApp({db, userId})`, `registerGraphRoutes`, the 11-atom/7-edge fixture, `DEFAULT_USER_ID = 'user:default'`, and `test/db-helper.ts` exporting `testDb` (which refuses to run unless `TEST_DATABASE_URL` names a `_test` database).

---

## Decisions this plan locks in

These were open in the spec. They are settled here so no task has to improvise.

**1. The client never reports correctness.** A submitted answer is a payload; the server grades it. The FSRS rating is derived: incorrect gives `again`, correct gives `good`, and an optional client `effort` hint of `hard` or `easy` upgrades a correct answer. A client cannot claim it was right.

**2. Reps are rows, not JSON.** At session start the queue is written as `Rep` rows with a `position` and `status: 'pending'`. Resumability and ordering fall out of the schema, and a crash loses at most the rep in flight.

**3. Only three skills are scheduled in this plan:** `recognize`, `write`, `assemble`.
- `hear` and `say` need audio that the Plan 3 seeder produces. Scheduling them now would mean grading a listening drill with no sound, so the queue builder filters them out. `gradeAnswer` still handles speech because its `self_reported` provenance is the rail preventing tone-deaf ASR from unlocking anything.
- Consequence: the pinyin track does not progress in this plan (its edges gate on `hear`). The hanzi track progresses fully.
- `write` is graded here by recalling and typing the glyph. Plan 4 adds stroke-level grading for the same skill; it does not change the mastery semantics.

**4. Day boundaries come from `APP_TIMEZONE`,** defaulting to `UTC`. Each answered rep stores a `dayKey` (`YYYY-MM-DD` in that zone) so streak and daily-goal queries never re-derive time zones at read time.

**5. Unlock detection needs no `unlocked` column.** The commit service computes the mastery lookup before and after the update and diffs only the affected atom's dependents.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `packages/contracts/src/session.ts` | zod schemas for answers, rep views, session views, submit payloads |
| `packages/scheduler/src/state.ts` | `SchedulerState` and its conversion to and from a `ts-fsrs` `Card` |
| `packages/scheduler/src/schedule.ts` | `emptySchedulerState`, `applyRating` - the only code that knows FSRS exists |
| `packages/domain/src/rating.ts` | `deriveRating` - correctness plus effort to a rating, no FSRS types |
| `packages/domain/src/queue.ts` | `newAtomBudget` (backlog throttle), `buildQueue`, `interleave` |
| `packages/domain/src/grading.ts` | `gradeAnswer` - one branch per answer shape, pure |
| `packages/domain/src/drill.ts` | `drillFor(kind, skill)` - which drill a rep uses |
| `apps/api/prisma/schema.prisma` | adds `Session`, `Rep`; three columns on `ReviewState` |
| `apps/api/src/scheduler/review-state-repo.ts` | `ReviewState` rows to and from `SchedulerState` |
| `apps/api/src/graph/frontier-repo.ts` | unlocked but unstudied `(atom, skill)` pairs |
| `apps/api/src/graph/prompt-eligibility.ts` | shared target and assembly-child eligibility for queue and stats |
| `apps/api/src/session/session-service.ts` | create, resume and complete a session; persist the queue |
| `apps/api/src/session/rep-service.ts` | grade, reschedule, recompute unlocks in one transaction |
| `apps/api/src/session/prompt-builder.ts` | build the renderable prompt for a rep (choices, slots) |
| `apps/api/src/session/routes.ts` | the session endpoints |
| `apps/api/src/stats/stats-service.ts` | `dayKeyFor`, daily progress, streak |
| `apps/api/src/stats/routes.ts` | `GET /stats` |

---

### Task 1: Session and answer contracts

**Files:**
- Create: `packages/contracts/src/session.ts`
- Modify: `packages/contracts/src/index.ts`
- Test: `packages/contracts/test/session.test.ts`

- [ ] **Step 1: Write the failing test**

`packages/contracts/test/session.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { answerSchema, submitRepSchema } from '../src/index.js';

describe('answerSchema', () => {
  it('accepts a choice answer', () => {
    expect(answerSchema.parse({ kind: 'choice', choiceId: 'component:ri' })).toEqual({
      kind: 'choice',
      choiceId: 'component:ri',
    });
  });

  it('accepts a text answer', () => {
    expect(answerSchema.parse({ kind: 'text', text: '日' })).toEqual({ kind: 'text', text: '日' });
  });

  it('accepts an assembly answer with ordered slots', () => {
    const parsed = answerSchema.parse({
      kind: 'assembly',
      slots: [
        { slotIndex: 0, atomId: 'component:ri' },
        { slotIndex: 1, atomId: 'component:yue' },
      ],
    });

    expect(parsed.kind).toBe('assembly');
  });

  it('accepts a speech answer', () => {
    expect(answerSchema.parse({ kind: 'speech', transcript: 'ming' })).toMatchObject({
      kind: 'speech',
    });
  });

  it('rejects an unknown answer kind', () => {
    expect(() => answerSchema.parse({ kind: 'telepathy' })).toThrow();
  });

  it('rejects an empty text answer, which would otherwise grade as a wrong guess', () => {
    expect(() => answerSchema.parse({ kind: 'text', text: '' })).toThrow();
  });

  it('rejects an assembly answer with no slots', () => {
    expect(() => answerSchema.parse({ kind: 'assembly', slots: [] })).toThrow();
  });
});

describe('submitRepSchema', () => {
  it('accepts an optional effort hint', () => {
    expect(submitRepSchema.parse({ answer: { kind: 'text', text: '日' }, effort: 'hard' })).toEqual({
      answer: { kind: 'text', text: '日' },
      effort: 'hard',
    });
  });

  it('rejects an unknown effort value', () => {
    expect(() =>
      submitRepSchema.parse({ answer: { kind: 'text', text: '日' }, effort: 'trivial' }),
    ).toThrow();
  });

  it('strips a client-supplied correctness claim', () => {
    const parsed = submitRepSchema.parse({
      answer: { kind: 'text', text: '日' },
      correct: true,
    }) as Record<string, unknown>;

    expect(parsed.correct).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/contracts test`
Expected: FAIL - `answerSchema` is not exported.

- [ ] **Step 3: Write the implementation**

`packages/contracts/src/session.ts`:

```ts
import { z } from 'zod';
import { atomSchema, layoutSchema, skillSchema } from './atom.js';

/** Which drill a rep presents. Stroke-level writing arrives in a later plan. */
export const drillSchema = z.enum(['recognize-choice', 'recall-text', 'assemble', 'say-speech']);
export type Drill = z.infer<typeof drillSchema>;

export const ratingSchema = z.enum(['again', 'hard', 'good', 'easy']);
export type Rating = z.infer<typeof ratingSchema>;

export const effortSchema = z.enum(['hard', 'easy']);
export type Effort = z.infer<typeof effortSchema>;

export const provenanceSchema = z.enum(['verified', 'self_reported']);
export type Provenance = z.infer<typeof provenanceSchema>;

export const answerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('choice'), choiceId: z.string().min(1) }),
  z.object({ kind: z.literal('text'), text: z.string().min(1).max(64) }),
  z.object({
    kind: z.literal('assembly'),
    slots: z
      .array(z.object({ slotIndex: z.number().int().min(0), atomId: z.string().min(1) }))
      .min(1),
  }),
  z.object({ kind: z.literal('speech'), transcript: z.string().min(1).max(200) }),
]);
export type Answer = z.infer<typeof answerSchema>;

export const submitRepSchema = z.object({
  answer: answerSchema,
  effort: effortSchema.optional(),
});
export type SubmitRep = z.infer<typeof submitRepSchema>;

/** One option presented by a recognize drill. */
export const choiceSchema = z.object({ id: z.string().min(1), label: z.string().min(1) });

/** One empty position an assemble drill must fill. */
export const slotSchema = z.object({
  slotIndex: z.number().int().min(0),
  layout: layoutSchema,
});

export const repViewSchema = z.object({
  id: z.string().min(1),
  position: z.number().int().min(0),
  atom: atomSchema,
  skill: skillSchema,
  drill: drillSchema,
  isNew: z.boolean(),
  choices: z.array(choiceSchema),
  slots: z.array(slotSchema),
  /** Each array position is a draggable tile; repeated atoms are separate occurrences. */
  candidates: z.array(atomSchema),
});
export type RepView = z.infer<typeof repViewSchema>;

export const sessionViewSchema = z.object({
  id: z.string().min(1),
  goalReps: z.number().int().min(1),
  completedAt: z.string().nullable(),
  reps: z.array(repViewSchema),
});
export type SessionView = z.infer<typeof sessionViewSchema>;

export const repResultSchema = z.object({
  correct: z.boolean(),
  rating: ratingSchema,
  provenance: provenanceSchema,
  expected: z.string(),
  newlyUnlocked: z.array(atomSchema),
});
export type RepResult = z.infer<typeof repResultSchema>;

export const statsSchema = z.object({
  dayKey: z.string().min(1),
  repsToday: z.number().int().min(0),
  goalReps: z.number().int().min(1),
  goalMet: z.boolean(),
  streakDays: z.number().int().min(0),
  overdueCount: z.number().int().min(0),
  newBudget: z.number().int().min(0),
});
export type Stats = z.infer<typeof statsSchema>;
```

Modify `packages/contracts/src/index.ts` to:

```ts
export * from './atom.js';
export * from './api.js';
export * from './session.js';
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/contracts test`
Expected: PASS, 15 tests (5 from Plan 1 plus 10 here).

- [ ] **Step 5: Commit**

```bash
git add packages/contracts
git commit -m "feat(contracts): add session, answer and rep schemas"
```

---

### Task 2: Scheduler package - card state round-trip

**Files:**
- Create: `packages/scheduler/package.json`
- Create: `packages/scheduler/tsconfig.json`
- Create: `packages/scheduler/src/state.ts`
- Create: `packages/scheduler/src/index.ts`
- Test: `packages/scheduler/test/state.test.ts`

- [ ] **Step 1: Create the package manifest**

`packages/scheduler/package.json`:

```json
{
  "name": "@app/scheduler",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@app/contracts": "workspace:*",
    "ts-fsrs": "^5.4.2"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

`packages/scheduler/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "test"]
}
```

Run: `pnpm install`
Expected: installs `ts-fsrs`. If it stops with `ERR_PNPM_IGNORED_BUILDS`, run `pnpm approve-builds --all` (the `--yes` flag needs a TTY that agent sessions lack) and report which packages were approved.

- [ ] **Step 2: Write the failing test**

`packages/scheduler/test/state.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createEmptyCard } from 'ts-fsrs';
import { cardToState, stateToCard } from '../src/index.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

describe('cardToState', () => {
  it('projects a fresh card onto the persisted shape', () => {
    const state = cardToState(createEmptyCard(NOW));

    expect(state).toMatchObject({
      stability: 0,
      difficulty: 0,
      intervalDays: 0,
      reps: 0,
      lapses: 0,
      fsrsState: 0,
      learningSteps: 0,
      lastReviewAt: null,
    });
    expect(state.dueAt).toEqual(NOW);
  });
});

describe('stateToCard', () => {
  it('round-trips without losing any field FSRS needs', () => {
    const original = createEmptyCard(NOW);
    const restored = stateToCard(cardToState(original));

    expect(restored.due).toEqual(original.due);
    expect(restored.stability).toBe(original.stability);
    expect(restored.difficulty).toBe(original.difficulty);
    expect(restored.scheduled_days).toBe(original.scheduled_days);
    expect(restored.learning_steps).toBe(original.learning_steps);
    expect(restored.reps).toBe(original.reps);
    expect(restored.lapses).toBe(original.lapses);
    expect(restored.state).toBe(original.state);
    expect(restored.last_review).toBeUndefined();
  });

  it('round-trips a reviewed card, preserving last_review', () => {
    const reviewed = {
      ...createEmptyCard(NOW),
      stability: 4.5,
      difficulty: 6.1,
      scheduled_days: 3,
      learning_steps: 2,
      reps: 5,
      lapses: 1,
      last_review: new Date('2026-09-16T10:00:00.000Z'),
    };

    const restored = stateToCard(cardToState(reviewed));

    expect(restored.stability).toBe(4.5);
    expect(restored.difficulty).toBe(6.1);
    expect(restored.scheduled_days).toBe(3);
    expect(restored.learning_steps).toBe(2);
    expect(restored.last_review).toEqual(new Date('2026-09-16T10:00:00.000Z'));
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm --filter @app/scheduler test`
Expected: FAIL - `cardToState` is not exported.

- [ ] **Step 4: Write the implementation**

`packages/scheduler/src/state.ts`:

```ts
import { createEmptyCard, type Card, type State } from 'ts-fsrs';

/**
 * The persisted projection of an FSRS card. Every field FSRS needs to continue
 * scheduling must be here, or a reload would silently reset the card's history.
 * `intervalDays` mirrors the card's `scheduled_days`, and is the field the
 * mastery bar in @app/domain reads: a card still in sub-day learning steps has
 * an interval of 0 and therefore cannot count as mastered.
 */
export interface SchedulerState {
  stability: number;
  difficulty: number;
  intervalDays: number;
  dueAt: Date;
  reps: number;
  lapses: number;
  fsrsState: number;
  learningSteps: number;
  lastReviewAt: Date | null;
}

export function cardToState(card: Card): SchedulerState {
  return {
    stability: card.stability,
    difficulty: card.difficulty,
    intervalDays: card.scheduled_days,
    dueAt: card.due,
    reps: card.reps,
    lapses: card.lapses,
    fsrsState: card.state,
    learningSteps: card.learning_steps,
    lastReviewAt: card.last_review ?? null,
  };
}

export function stateToCard(state: SchedulerState): Card {
  const base = createEmptyCard(state.dueAt);

  return {
    ...base,
    due: state.dueAt,
    stability: state.stability,
    difficulty: state.difficulty,
    scheduled_days: state.intervalDays,
    learning_steps: state.learningSteps,
    reps: state.reps,
    lapses: state.lapses,
    state: state.fsrsState as State,
    ...(state.lastReviewAt === null ? {} : { last_review: state.lastReviewAt }),
  };
}
```

`packages/scheduler/src/index.ts`:

```ts
export * from './state.js';
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter @app/scheduler test`
Expected: PASS, 3 tests.

Note: `ts-fsrs` marks `elapsed_days` deprecated for removal in 6.0, so it is deliberately not persisted; `stateToCard` inherits whatever the empty card provides. If a test fails because `elapsed_days` turns out to be load-bearing in this version, report it rather than adding the column.

- [ ] **Step 6: Commit**

```bash
git add packages/scheduler pnpm-lock.yaml pnpm-workspace.yaml
git commit -m "feat(scheduler): add the persisted projection of an FSRS card"
```

---

### Task 3: Scheduler package - applying a rating

**Files:**
- Create: `packages/scheduler/src/schedule.ts`
- Modify: `packages/scheduler/src/index.ts`
- Test: `packages/scheduler/test/schedule.test.ts`

- [ ] **Step 1: Write the failing test**

`packages/scheduler/test/schedule.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { applyRating, emptySchedulerState } from '../src/index.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');
const LATER = new Date('2026-09-20T10:00:00.000Z');

describe('emptySchedulerState', () => {
  it('starts due immediately so a new atom is studiable at once', () => {
    const state = emptySchedulerState(NOW);

    expect(state.dueAt).toEqual(NOW);
    expect(state.reps).toBe(0);
    expect(state.intervalDays).toBe(0);
  });
});

describe('applyRating', () => {
  it('counts a rep and moves the due date forward on a good answer', () => {
    const after = applyRating(emptySchedulerState(NOW), 'good', NOW);

    expect(after.reps).toBe(1);
    expect(after.dueAt.getTime()).toBeGreaterThan(NOW.getTime());
    expect(after.lastReviewAt).toEqual(NOW);
  });

  it('gives a later due date for easy than for hard on the same card', () => {
    const base = applyRating(emptySchedulerState(NOW), 'good', NOW);

    const hard = applyRating(base, 'hard', LATER);
    const easy = applyRating(base, 'easy', LATER);

    expect(easy.dueAt.getTime()).toBeGreaterThan(hard.dueAt.getTime());
  });

  it('records a lapse when a reviewed card is failed', () => {
    let state = applyRating(emptySchedulerState(NOW), 'easy', NOW);
    state = applyRating(state, 'easy', LATER);
    const lapsesBefore = state.lapses;

    const failed = applyRating(state, 'again', new Date('2026-09-25T10:00:00.000Z'));

    expect(failed.lapses).toBe(lapsesBefore + 1);
  });

  it('eventually reaches an interval of at least a day, which the mastery bar requires', () => {
    let state = emptySchedulerState(NOW);
    let now = NOW;

    for (let i = 0; i < 4; i += 1) {
      state = applyRating(state, 'easy', now);
      now = new Date(state.dueAt.getTime());
    }

    expect(state.intervalDays).toBeGreaterThanOrEqual(1);
  });

  it('survives a round-trip through the persisted shape between reviews', () => {
    const first = applyRating(emptySchedulerState(NOW), 'good', NOW);
    const persisted = {
      ...first,
      dueAt: new Date(first.dueAt.toISOString()),
      lastReviewAt: first.lastReviewAt === null ? null : new Date(first.lastReviewAt.toISOString()),
    };

    const second = applyRating(persisted, 'good', new Date(persisted.dueAt.getTime()));

    expect(second.reps).toBe(2);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/scheduler test`
Expected: FAIL - `applyRating` is not exported.

- [ ] **Step 3: Write the implementation**

`packages/scheduler/src/schedule.ts`:

```ts
import { Rating, createEmptyCard, fsrs, generatorParameters, type Grade } from 'ts-fsrs';
import type { Rating as DomainRating } from '@app/contracts';
import { cardToState, stateToCard, type SchedulerState } from './state.js';

/**
 * Fuzz is disabled so a given card and rating always produce the same due date.
 * Scheduling that varies run to run cannot be asserted in tests, and this app
 * has one user whose review load does not need spreading across days.
 */
const scheduler = fsrs(generatorParameters({ enable_fuzz: false }));

const GRADE_BY_NAME: Record<DomainRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

export function emptySchedulerState(now: Date): SchedulerState {
  return cardToState(createEmptyCard(now));
}

export function applyRating(
  state: SchedulerState,
  rating: DomainRating,
  now: Date,
): SchedulerState {
  const { card } = scheduler.next(stateToCard(state), now, GRADE_BY_NAME[rating]);
  return cardToState(card);
}
```

Modify `packages/scheduler/src/index.ts` to:

```ts
export * from './state.js';
export * from './schedule.js';
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/scheduler test`
Expected: PASS, 9 tests in the package in the final verified suite.

If the "eventually reaches an interval of at least a day" test needs more than four easy reviews in this FSRS version, adjust the loop count and say so in your report. Do not change the mastery bar to accommodate it.

- [ ] **Step 5: Commit**

```bash
git add packages/scheduler
git commit -m "feat(scheduler): apply a rating to a card with fuzz disabled"
```

---

### Task 4: Domain - deriving a rating from a graded answer

**Files:**
- Create: `packages/domain/src/rating.ts`
- Modify: `packages/domain/src/index.ts`
- Test: `packages/domain/test/rating.test.ts`

- [ ] **Step 1: Write the failing test**

`packages/domain/test/rating.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { deriveRating } from '../src/index.js';

describe('deriveRating', () => {
  it('rates a wrong answer again, whatever the learner claims about effort', () => {
    expect(deriveRating(false)).toBe('again');
    expect(deriveRating(false, 'easy')).toBe('again');
    expect(deriveRating(false, 'hard')).toBe('again');
  });

  it('rates a correct answer good by default', () => {
    expect(deriveRating(true)).toBe('good');
  });

  it('lets a correct answer be reported as hard or easy', () => {
    expect(deriveRating(true, 'hard')).toBe('hard');
    expect(deriveRating(true, 'easy')).toBe('easy');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/domain test`
Expected: FAIL - `deriveRating` is not exported.

- [ ] **Step 3: Write the implementation**

`packages/domain/src/rating.ts`:

```ts
import type { Effort, Rating } from '@app/contracts';

/**
 * Correctness is decided by the server from the submitted answer. The learner
 * may only colour a correct answer as hard or easy; an incorrect answer is
 * always `again`, so self-reported effort can never rescue a failed rep.
 */
export function deriveRating(correct: boolean, effort?: Effort): Rating {
  if (!correct) return 'again';
  if (effort === 'hard') return 'hard';
  if (effort === 'easy') return 'easy';
  return 'good';
}
```

Modify `packages/domain/src/index.ts` to add, after the existing exports:

```ts
export * from './rating.js';
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/domain test`
Expected: PASS, 18 tests in the package (15 from Plan 1 plus 3 here).

- [ ] **Step 5: Commit**

```bash
git add packages/domain
git commit -m "feat(domain): derive an FSRS rating from correctness and effort"
```

---

### Task 5: Domain - the backlog throttle

**Files:**
- Create: `packages/domain/src/queue.ts`
- Modify: `packages/domain/src/index.ts`
- Test: `packages/domain/test/queue-budget.test.ts`

- [ ] **Step 1: Write the failing test**

`packages/domain/test/queue-budget.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  BACKLOG_THRESHOLD,
  DEFAULT_DAILY_GOAL,
  DEFAULT_NEW_BUDGET,
  DEFAULT_OVERDUE_CAP,
  newAtomBudget,
} from '../src/index.js';

describe('newAtomBudget', () => {
  it('allows the full budget when nothing is overdue', () => {
    expect(newAtomBudget(0)).toBe(DEFAULT_NEW_BUDGET);
  });

  it('still allows new atoms with a small backlog', () => {
    expect(newAtomBudget(BACKLOG_THRESHOLD - 1)).toBe(DEFAULT_NEW_BUDGET);
  });

  it('stops introducing new atoms once the backlog reaches the threshold', () => {
    expect(newAtomBudget(BACKLOG_THRESHOLD)).toBe(0);
    expect(newAtomBudget(BACKLOG_THRESHOLD * 3)).toBe(0);
  });

  it('exposes the documented defaults', () => {
    expect(DEFAULT_NEW_BUDGET).toBe(8);
    expect(DEFAULT_DAILY_GOAL).toBe(40);
    expect(DEFAULT_OVERDUE_CAP).toBe(60);
    expect(BACKLOG_THRESHOLD).toBe(60);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/domain test`
Expected: FAIL - `newAtomBudget` is not exported.

- [ ] **Step 3: Write the implementation**

`packages/domain/src/queue.ts`:

```ts
import type { AtomKind, Skill, Track } from '@app/contracts';

export const DEFAULT_NEW_BUDGET = 8;
export const DEFAULT_DAILY_GOAL = 40;
export const DEFAULT_OVERDUE_CAP = 60;
export const BACKLOG_THRESHOLD = 60;

/** Skills this plan can grade honestly. Hearing and speaking need seeded audio. */
export const SCHEDULABLE_SKILLS: readonly Skill[] = ['recognize', 'write', 'assemble'];

/**
 * An unchecked frontier is how spaced-repetition apps die: new material keeps
 * arriving while the review debt grows, every session becomes failure, and the
 * learner stops. Once the backlog reaches the threshold, no new atoms are
 * introduced until it clears. This is a rule, not a setting.
 */
export function newAtomBudget(overdueCount: number): number {
  return overdueCount >= BACKLOG_THRESHOLD ? 0 : DEFAULT_NEW_BUDGET;
}
```

Modify `packages/domain/src/index.ts` to add:

```ts
export * from './queue.js';
```

Note: `AtomKind` and `Track` are imported now because Tasks 6 and 7 add types that use them. If the compiler flags them as unused at this step, leave the import and continue - the next task consumes them.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/domain test`
Expected: PASS, 22 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add packages/domain
git commit -m "feat(domain): add the backlog throttle governing new atoms"
```

---

### Task 6: Domain - building the session queue

**Files:**
- Modify: `packages/domain/src/queue.ts`
- Test: `packages/domain/test/queue.test.ts`

- [ ] **Step 1: Write the failing test**

`packages/domain/test/queue.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildQueue, type DueItem, type FrontierItem } from '../src/index.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

function due(atomId: string, skill: 'recognize' | 'write', minutesAgo: number): DueItem {
  return { atomId, skill, dueAt: new Date(NOW.getTime() - minutesAgo * 60_000) };
}

function frontier(atomId: string, depth: number, track: 'hanzi' | 'pinyin'): FrontierItem {
  return { atomId, skill: 'recognize', depth, track, kind: 'component' };
}

describe('buildQueue', () => {
  it('returns nothing when there is nothing due and no budget', () => {
    expect(buildQueue({ now: NOW, due: [], frontier: [], newBudget: 0, overdueCap: 60 })).toEqual([]);
  });

  it('puts overdue reviews before new atoms', () => {
    const queue = buildQueue({
      now: NOW,
      due: [due('stroke:heng', 'write', 30)],
      frontier: [frontier('component:ri', 1, 'hanzi')],
      newBudget: 8,
      overdueCap: 60,
    });

    expect(queue).toHaveLength(2);
    expect(queue[0]).toMatchObject({ atomId: 'stroke:heng', isNew: false });
    expect(queue[1]).toMatchObject({ atomId: 'component:ri', isNew: true });
  });

  it('orders overdue reviews oldest first', () => {
    const queue = buildQueue({
      now: NOW,
      due: [due('b', 'write', 10), due('a', 'write', 90), due('c', 'write', 50)],
      frontier: [],
      newBudget: 0,
      overdueCap: 60,
    });

    expect(queue.map((item) => item.atomId)).toEqual(['a', 'c', 'b']);
  });

  it('caps the overdue block so a large backlog is not an unfinishable session', () => {
    const many = Array.from({ length: 100 }, (_, i) => due(`atom:${i}`, 'write', 100 - i));

    const queue = buildQueue({ now: NOW, due: many, frontier: [], newBudget: 0, overdueCap: 60 });

    expect(queue).toHaveLength(60);
    expect(queue[0]?.atomId).toBe('atom:0');
  });

  it('honours the new-atom budget', () => {
    const wide = Array.from({ length: 20 }, (_, i) => frontier(`atom:${i}`, 1, 'hanzi'));

    expect(buildQueue({ now: NOW, due: [], frontier: wide, newBudget: 3, overdueCap: 60 })).toHaveLength(3);
  });

  it('introduces shallower atoms first so parts precede wholes', () => {
    const queue = buildQueue({
      now: NOW,
      due: [],
      frontier: [
        frontier('character:ming', 3, 'hanzi'),
        frontier('stroke:heng', 1, 'hanzi'),
        frontier('component:ri', 2, 'hanzi'),
      ],
      newBudget: 2,
      overdueCap: 60,
    });

    expect(queue.map((item) => item.atomId)).toEqual(['stroke:heng', 'component:ri']);
  });

  it('excludes hear and say, which need audio this plan does not have', () => {
    const queue = buildQueue({
      now: NOW,
      due: [
        { atomId: 'initial:x', skill: 'hear', dueAt: new Date(NOW.getTime() - 60_000) },
        { atomId: 'final:iang', skill: 'say', dueAt: new Date(NOW.getTime() - 60_000) },
        due('stroke:heng', 'write', 30),
      ],
      frontier: [{ atomId: 'tone:2', skill: 'hear', depth: 1, track: 'pinyin', kind: 'tone' }],
      newBudget: 8,
      overdueCap: 60,
    });

    expect(queue.map((item) => item.atomId)).toEqual(['stroke:heng']);
  });

  it('leaves items that are not yet due out of the queue', () => {
    const queue = buildQueue({
      now: NOW,
      due: [{ atomId: 'stroke:heng', skill: 'write', dueAt: new Date(NOW.getTime() + 60_000) }],
      frontier: [],
      newBudget: 0,
      overdueCap: 60,
    });

    expect(queue).toEqual([]);
  });

  it('is deterministic: the same input yields the same order', () => {
    const input = {
      now: NOW,
      due: [due('a', 'write', 10), due('b', 'recognize', 20)],
      frontier: [frontier('c', 1, 'hanzi'), frontier('d', 1, 'pinyin')],
      newBudget: 8,
      overdueCap: 60,
    };

    expect(buildQueue(input)).toEqual(buildQueue(input));
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/domain test`
Expected: FAIL - `buildQueue` is not exported.

- [ ] **Step 3: Write the implementation**

Append to `packages/domain/src/queue.ts` (the `AtomKind`, `Skill` and `Track` imports are already at the top from Task 5):

```ts
export interface DueItem {
  atomId: string;
  skill: Skill;
  dueAt: Date;
}

export interface FrontierItem {
  atomId: string;
  skill: Skill;
  depth: number;
  track: Track;
  kind: AtomKind;
}

export interface QueueInput {
  now: Date;
  due: readonly DueItem[];
  frontier: readonly FrontierItem[];
  newBudget: number;
  overdueCap: number;
}

export interface QueueItem {
  atomId: string;
  skill: Skill;
  isNew: boolean;
}

function schedulable(skill: Skill): boolean {
  return SCHEDULABLE_SKILLS.includes(skill);
}

export function buildQueue(input: QueueInput): QueueItem[] {
  const overdue = input.due
    .filter((item) => schedulable(item.skill) && item.dueAt.getTime() <= input.now.getTime())
    .slice()
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime() || a.atomId.localeCompare(b.atomId))
    .slice(0, input.overdueCap)
    .map((item) => ({ atomId: item.atomId, skill: item.skill, isNew: false }));

  const fresh = input.frontier
    .filter((item) => schedulable(item.skill))
    .slice()
    .sort((a, b) => a.depth - b.depth || a.atomId.localeCompare(b.atomId))
    .slice(0, Math.max(0, input.newBudget))
    .map((item) => ({ atomId: item.atomId, skill: item.skill, isNew: true }));

  return [...overdue, ...fresh];
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/domain test`
Expected: PASS, 31 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add packages/domain
git commit -m "feat(domain): build a session queue from due reviews and the frontier"
```

---

### Task 7: Domain - interleaving the queue

The spec requires consecutive reps to differ in track and kind, because same-kind
blocks let the learner pattern-match the answer format instead of the content.
Separated from selection so each stays simple.

**Files:**
- Modify: `packages/domain/src/queue.ts`
- Test: `packages/domain/test/interleave.test.ts`

- [ ] **Step 1: Write the failing test**

`packages/domain/test/interleave.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { groupOf, interleave, type InterleaveItem } from '../src/index.js';

function item(id: string, group: string): InterleaveItem {
  return { id, group };
}

describe('interleave', () => {
  it('returns a single item unchanged', () => {
    expect(interleave([item('a', 'x')]).map((i) => i.id)).toEqual(['a']);
  });

  it('breaks up a run of one group when another group is available', () => {
    const out = interleave([
      item('a1', 'a'),
      item('a2', 'a'),
      item('a3', 'a'),
      item('b1', 'b'),
      item('b2', 'b'),
      item('b3', 'b'),
    ]);

    const groups = out.map((i) => i.group);
    for (let i = 1; i < groups.length; i += 1) {
      expect(groups[i]).not.toBe(groups[i - 1]);
    }
  });

  it('uses the largest eligible group to avoid an avoidable repeat', () => {
    const input = [item('a1', 'a'), item('b1', 'b'), item('c1', 'c'), item('c2', 'c'), item('c3', 'c')];

    expect(interleave(input).map((entry) => entry.id)).toEqual(['c1', 'a1', 'c2', 'b1', 'c3']);
  });

  it('keeps the unavoidable tail after every other group is exhausted', () => {
    const input = [item('a1', 'a'), item('b1', 'b'), item('b2', 'b'), item('b3', 'b'), item('b4', 'b'), item('b5', 'b')];

    expect(interleave(input).map((entry) => entry.id)).toEqual(['b1', 'a1', 'b2', 'b3', 'b4', 'b5']);
  });

  it('keeps every item exactly once', () => {
    const input = [item('a1', 'a'), item('a2', 'a'), item('b1', 'b'), item('c1', 'c')];

    expect(interleave(input).map((i) => i.id).sort()).toEqual(['a1', 'a2', 'b1', 'c1']);
  });

  it('tolerates a single group, leaving order intact rather than failing', () => {
    expect(interleave([item('a1', 'a'), item('a2', 'a'), item('a3', 'a')]).map((i) => i.id)).toEqual([
      'a1',
      'a2',
      'a3',
    ]);
  });

  it('is deterministic', () => {
    const input = [item('a1', 'a'), item('a2', 'a'), item('b1', 'b'), item('b2', 'b')];

    expect(interleave(input)).toEqual(interleave(input));
  });
});

describe('groupOf', () => {
  it('groups by track then kind', () => {
    expect(groupOf('hanzi', 'stroke')).toBe('hanzi:stroke');
    expect(groupOf('pinyin', 'tone')).toBe('pinyin:tone');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/domain test`
Expected: FAIL - `interleave` is not exported.

- [ ] **Step 3: Write the implementation**

Append to `packages/domain/src/queue.ts`:

```ts
export interface InterleaveItem {
  id: string;
  group: string;
}

/**
 * Chooses the largest remaining group that differs from the prior item when
 * possible. First appearance breaks ties and each bucket keeps its input order,
 * so the result is deterministic and avoids avoidable adjacent repeats.
 */
export function interleave<T extends InterleaveItem>(items: readonly T[]): T[] {
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const bucket = buckets.get(item.group) ?? [];
    bucket.push(item);
    buckets.set(item.group, bucket);
  }

  const offsets = new Map<string, number>();
  const out: T[] = [];
  let previousGroup: string | undefined;

  while (out.length < items.length) {
    let selectedGroup: string | undefined;
    let selectedRemaining = -1;

    for (const [group, bucket] of buckets) {
      const remaining = bucket.length - (offsets.get(group) ?? 0);
      if (group === previousGroup || remaining <= 0 || remaining <= selectedRemaining) continue;

      selectedGroup = group;
      selectedRemaining = remaining;
    }

    if (selectedGroup === undefined) {
      for (const [group, bucket] of buckets) {
        const remaining = bucket.length - (offsets.get(group) ?? 0);
        if (remaining > 0 && remaining > selectedRemaining) {
          selectedGroup = group;
          selectedRemaining = remaining;
        }
      }
    }

    if (selectedGroup === undefined || selectedRemaining <= 0) break;

    const offset = offsets.get(selectedGroup) ?? 0;
    const next = buckets.get(selectedGroup)?.[offset];
    if (next === undefined) break;

    out.push(next);
    offsets.set(selectedGroup, offset + 1);
    previousGroup = selectedGroup;
  }

  return out;
}

/** The interleaving group for a queue item: track first, then atom kind. */
export function groupOf(track: Track, kind: AtomKind): string {
  return `${track}:${kind}`;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/domain test`
Expected: PASS, 37 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add packages/domain
git commit -m "feat(domain): interleave the queue so adjacent reps differ"
```

---

### Task 8: Domain - the graders

**Files:**
- Create: `packages/domain/src/drill.ts`
- Create: `packages/domain/src/grading.ts`
- Modify: `packages/domain/src/index.ts`
- Test: `packages/domain/test/grading.test.ts`

- [ ] **Step 1: Write the failing test**

`packages/domain/test/grading.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { drillFor, gradeAnswer } from '../src/index.js';

describe('drillFor', () => {
  it('maps recognize to a choice drill', () => {
    expect(drillFor('component', 'recognize')).toBe('recognize-choice');
  });

  it('maps write to typed recall', () => {
    expect(drillFor('component', 'write')).toBe('recall-text');
  });

  it('maps assemble to the assembly drill', () => {
    expect(drillFor('character', 'assemble')).toBe('assemble');
  });

  it('maps say to the speech drill', () => {
    expect(drillFor('syllable', 'say')).toBe('say-speech');
  });
});

describe('gradeAnswer: recognize-choice', () => {
  const expected = { drill: 'recognize-choice' as const, atomId: 'component:ri', form: '日' };

  it('accepts the right choice', () => {
    expect(gradeAnswer(expected, { kind: 'choice', choiceId: 'component:ri' })).toMatchObject({
      correct: true,
      provenance: 'verified',
    });
  });

  it('rejects a wrong choice', () => {
    expect(gradeAnswer(expected, { kind: 'choice', choiceId: 'component:yue' })).toMatchObject({
      correct: false,
      provenance: 'verified',
    });
  });

  it('rejects an answer of the wrong shape rather than crediting it', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '日' })).toMatchObject({ correct: false });
  });
});

describe('gradeAnswer: recall-text', () => {
  const expected = { drill: 'recall-text' as const, atomId: 'component:ri', form: '日' };

  it('accepts the exact glyph', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '日' })).toMatchObject({ correct: true });
  });

  it('ignores surrounding whitespace', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '  日 ' })).toMatchObject({ correct: true });
  });

  it('rejects a different glyph', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '月' })).toMatchObject({ correct: false });
  });

  it('compares canonically composed text so a decomposed form still matches', () => {
    const latin = { drill: 'recall-text' as const, atomId: 'syllable:xiang3', form: 'xiǎng' };

    expect(gradeAnswer(latin, { kind: 'text', text: 'xiǎng' })).toMatchObject({ correct: true });
  });

  it('reports what was expected so the client can show it', () => {
    expect(gradeAnswer(expected, { kind: 'text', text: '月' }).expected).toBe('日');
  });
});

describe('gradeAnswer: assemble', () => {
  const expected = {
    drill: 'assemble' as const,
    atomId: 'character:ming',
    form: '明',
    slots: [
      { slotIndex: 0, atomId: 'component:ri' },
      { slotIndex: 1, atomId: 'component:yue' },
    ],
  };

  it('accepts every component in the right slot', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 0, atomId: 'component:ri' },
          { slotIndex: 1, atomId: 'component:yue' },
        ],
      }),
    ).toMatchObject({ correct: true, provenance: 'verified' });
  });

  it('accepts slots submitted out of order', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 1, atomId: 'component:yue' },
          { slotIndex: 0, atomId: 'component:ri' },
        ],
      }).correct,
    ).toBe(true);
  });

  it('rejects the right components in the wrong slots, because position is the point', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 0, atomId: 'component:yue' },
          { slotIndex: 1, atomId: 'component:ri' },
        ],
      }).correct,
    ).toBe(false);
  });

  it('rejects a partial assembly', () => {
    expect(
      gradeAnswer(expected, { kind: 'assembly', slots: [{ slotIndex: 0, atomId: 'component:ri' }] })
        .correct,
    ).toBe(false);
  });

  it('rejects an extra slot', () => {
    expect(
      gradeAnswer(expected, {
        kind: 'assembly',
        slots: [
          { slotIndex: 0, atomId: 'component:ri' },
          { slotIndex: 1, atomId: 'component:yue' },
          { slotIndex: 2, atomId: 'component:ri' },
        ],
      }).correct,
    ).toBe(false);
  });
});

describe('gradeAnswer: say-speech', () => {
  const expected = { drill: 'say-speech' as const, atomId: 'syllable:xiang3', form: 'xiǎng' };

  it('marks a matching transcript correct but self reported, never verified', () => {
    expect(gradeAnswer(expected, { kind: 'speech', transcript: 'xiǎng' })).toMatchObject({
      correct: true,
      provenance: 'self_reported',
    });
  });

  it('marks a mismatched transcript incorrect, still self reported', () => {
    expect(gradeAnswer(expected, { kind: 'speech', transcript: 'qiang' })).toMatchObject({
      correct: false,
      provenance: 'self_reported',
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/domain test`
Expected: FAIL - `gradeAnswer` is not exported.

- [ ] **Step 3: Write the implementation**

`packages/domain/src/drill.ts`:

```ts
import type { AtomKind, Drill, Skill } from '@app/contracts';

const DRILL_BY_SKILL: Record<Skill, Drill> = {
  recognize: 'recognize-choice',
  write: 'recall-text',
  assemble: 'assemble',
  hear: 'recall-text',
  say: 'say-speech',
};

/**
 * Which drill presents a given (kind, skill) pair. `kind` is accepted because
 * later plans vary the drill by atom kind - a stroke will be written on a canvas
 * while a character is assembled from parts - but today the skill alone decides.
 */
export function drillFor(_kind: AtomKind, skill: Skill): Drill {
  return DRILL_BY_SKILL[skill];
}
```

`packages/domain/src/grading.ts`:

```ts
import type { Answer, Drill, Provenance } from '@app/contracts';

export interface ExpectedAnswer {
  drill: Drill;
  atomId: string;
  form: string;
  slots?: readonly { slotIndex: number; atomId: string }[];
}

export interface GradeOutcome {
  correct: boolean;
  provenance: Provenance;
  expected: string;
}

/** Canonical composition, trimmed, so a decomposed diacritic still compares equal. */
function normalizeText(value: string): string {
  return value.normalize('NFC').trim();
}

function verified(correct: boolean, expected: string): GradeOutcome {
  return { correct, provenance: 'verified', expected };
}

/**
 * Grades a submitted answer against what the server knows to be true. Speech is
 * the one drill whose result cannot be verified - the transcript comes from the
 * client and no audio reaches the server - so it is always self reported, and is
 * excluded from the mastery bar by the caller.
 */
export function gradeAnswer(expected: ExpectedAnswer, answer: Answer): GradeOutcome {
  switch (expected.drill) {
    case 'recognize-choice':
      return verified(
        answer.kind === 'choice' && answer.choiceId === expected.atomId,
        expected.atomId,
      );

    case 'recall-text':
      return verified(
        answer.kind === 'text' && normalizeText(answer.text) === normalizeText(expected.form),
        expected.form,
      );

    case 'assemble': {
      const want = [...(expected.slots ?? [])].sort((a, b) => a.slotIndex - b.slotIndex);
      if (answer.kind !== 'assembly' || want.length === 0) return verified(false, expected.form);

      const got = [...answer.slots].sort((a, b) => a.slotIndex - b.slotIndex);
      const same =
        got.length === want.length &&
        want.every(
          (slot, i) => got[i]?.slotIndex === slot.slotIndex && got[i]?.atomId === slot.atomId,
        );

      return verified(same, expected.form);
    }

    case 'say-speech':
      return {
        correct:
          answer.kind === 'speech' &&
          normalizeText(answer.transcript) === normalizeText(expected.form),
        provenance: 'self_reported',
        expected: expected.form,
      };
  }
}
```

Modify `packages/domain/src/index.ts` to add:

```ts
export * from './drill.js';
export * from './grading.js';
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/domain test`
Expected: PASS, 56 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add packages/domain
git commit -m "feat(domain): add server-side graders for every answer shape"
```

---

### Task 9: Session and Rep tables

**Files:**
- Modify: `apps/api/package.json`
- Modify: `apps/api/prisma/schema.prisma`
- Test: `apps/api/test/schema-session.test.ts`

- [ ] **Step 1: Add the dependency on the scheduler package**

In `apps/api/package.json`, add to `dependencies`, keeping every existing entry:

```json
    "@app/scheduler": "workspace:*",
```

Run: `pnpm install`
Expected: links `@app/scheduler` into `apps/api/node_modules`.

- [ ] **Step 2: Write the failing test**

`apps/api/test/schema-session.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

describe('Session and Rep tables', () => {
  it('stores a session with ordered pending reps', async () => {
    await loadFixture(testDb);

    const session = await testDb.session.create({
      data: {
        userId: DEFAULT_USER_ID,
        goalReps: 40,
        reps: {
          create: [
            { position: 0, atomId: 'stroke:heng', skill: 'write', drill: 'recall-text', isNew: true },
            { position: 1, atomId: 'stroke:shu', skill: 'write', drill: 'recall-text', isNew: true },
          ],
        },
      },
      include: { reps: { orderBy: { position: 'asc' } } },
    });

    expect(session.completedAt).toBeNull();
    expect(session.reps).toHaveLength(2);
    expect(session.reps[0]).toMatchObject({ position: 0, status: 'pending', correct: null });
  });

  it('refuses two reps at the same position in one session', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40 } });

    await testDb.rep.create({
      data: { sessionId: session.id, position: 0, atomId: 'stroke:heng', skill: 'write', drill: 'recall-text' },
    });

    await expect(
      testDb.rep.create({
        data: { sessionId: session.id, position: 0, atomId: 'stroke:shu', skill: 'write', drill: 'recall-text' },
      }),
    ).rejects.toThrow();
  });

  it('carries the new FSRS columns on review state', async () => {
    await loadFixture(testDb);

    const state = await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'stroke:heng', skill: 'write' },
    });

    expect(state).toMatchObject({ fsrsState: 0, learningSteps: 0, lastReviewAt: null });
  });

  it('deletes reps when their session goes away', async () => {
    await loadFixture(testDb);

    const session = await testDb.session.create({
      data: {
        userId: DEFAULT_USER_ID,
        goalReps: 40,
        reps: { create: [{ position: 0, atomId: 'stroke:heng', skill: 'write', drill: 'recall-text' }] },
      },
    });

    await testDb.session.delete({ where: { id: session.id } });

    expect(await testDb.rep.count()).toBe(0);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run from the repo root: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: FAIL - `testDb.session` is undefined, because the model does not exist.

- [ ] **Step 4: Extend the schema**

Add to the bottom of `apps/api/prisma/schema.prisma`:

```prisma
/// One study sitting. Reps are created up front so a session is resumable and a
/// crash loses at most the rep in flight.
model Session {
  id          String    @id @default(cuid())
  userId      String
  goalReps    Int
  startedAt   DateTime  @default(now())
  completedAt DateTime?

  user User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  reps Rep[]

  @@index([userId, completedAt])
}

/// A single scheduled question. `provenance` records whether the server could
/// verify the answer; self-reported reps never count toward the mastery bar.
model Rep {
  id         String    @id @default(cuid())
  sessionId  String
  position   Int
  atomId     String
  skill      String
  drill      String
  isNew      Boolean   @default(false)
  status     String    @default("pending")
  correct    Boolean?
  rating     String?
  provenance String?
  answeredAt DateTime?
  dayKey     String?

  session Session @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  atom    Atom    @relation(fields: [atomId], references: [id], onDelete: Cascade)

  @@unique([sessionId, position])
  @@index([sessionId, status])
  @@index([dayKey])
}
```

In the existing `User` model, add to its relation list:

```prisma
  sessions Session[]
```

In the existing `Atom` model, add to its relation list:

```prisma
  reps Rep[]
```

In the existing `ReviewState` model, add these three fields after `lapses`:

```prisma
  fsrsState     Int       @default(0)
  learningSteps Int       @default(0)
  lastReviewAt  DateTime?
```

- [ ] **Step 5: Create and apply the migration**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api exec prisma migrate dev --name sessions_and_reps`
Expected: a new directory under `apps/api/prisma/migrations/` and `Your database is now in sync with your schema.`

Run: `DATABASE_URL="postgresql://app:app@localhost:5434/chinese_test" pnpm --filter @app/api exec prisma migrate deploy`
Expected: `All migrations have been successfully applied.`

- [ ] **Step 6: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, 22 tests in the package (18 from Plan 1 plus 4 here).

- [ ] **Step 7: Commit**

```bash
git add apps/api pnpm-lock.yaml
git commit -m "feat(api): add session and rep tables and FSRS columns"
```

---

### Task 10: Stats service

**Final implementation correction (2026-09-25):** The code sketch below predates the whole-branch eligibility review.
Current `loadStats` uses `loadDueItems` and the same `promptEligibility` rule as `startSession`, so its overdue count and new budget exclude locked targets and assembly targets with locked children.
The HTTP regressions in `apps/api/test/session-routes.test.ts` verify this behavior with 60 locked due rows.

Task 15 imports `dayKeyFor` from this file, so it is built before the rep service.

The daily new-material limit is shared state, not a per-session allowance.
Count distinct new `(atomId, skill)` pairs offered by sessions started on the current study day, including pending reps and closed sessions.
Task 14 must call `remainingDailyBudget` while holding its per-user session lock and persist `startedAt` from its injected `now`, so abandoning or racing sessions cannot reset the allowance.
Backlog and budget calculations count only `SCHEDULABLE_SKILLS` until audio enables the remaining skills.
An incomplete current day preserves the streak earned through yesterday.

**Files:**
- Modify: `apps/api/src/db.ts`
- Create: `apps/api/src/stats/stats-service.ts`
- Test: `apps/api/test/stats-service.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/stats-service.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { BACKLOG_THRESHOLD } from '@app/domain';
import {
  dayKeyFor,
  loadStats,
  remainingDailyBudget,
} from '../src/stats/stats-service.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

async function createSession(
  userId = DEFAULT_USER_ID,
  goalReps = 1,
  startedAt = NOW,
  completedAt: Date | null = null,
) {
  return testDb.session.create({ data: { userId, goalReps, startedAt, completedAt } });
}

async function answeredRep(sessionId: string, position: number, dayKey: string) {
  await testDb.rep.create({
    data: {
      sessionId,
      position,
      atomId: 'stroke:heng',
      skill: 'write',
      drill: 'recall-text',
      status: 'answered',
      correct: true,
      provenance: 'verified',
      rating: 'good',
      answeredAt: NOW,
      dayKey,
    },
  });
}

async function offerNewPairs(
  sessionId: string,
  pairs: readonly { atomId: string; skill: string }[],
) {
  await testDb.rep.createMany({
    data: pairs.map((pair, position) => ({
      sessionId,
      position,
      atomId: pair.atomId,
      skill: pair.skill,
      drill: 'recall-text',
      isNew: true,
    })),
  });
}

describe('dayKeyFor', () => {
  it('formats a UTC instant as YYYY-MM-DD', () => {
    expect(dayKeyFor(NOW, 'UTC')).toBe('2026-09-19');
  });

  it('is stable across the same day', () => {
    expect(dayKeyFor(new Date('2026-09-19T23:59:59.000Z'), 'UTC')).toBe('2026-09-19');
  });

  it('respects an explicit time zone', () => {
    expect(dayKeyFor(new Date('2026-09-19T20:00:00.000Z'), 'Asia/Jakarta')).toBe('2026-09-20');
  });
});

describe('remainingDailyBudget', () => {
  it('deduplicates new pairs already offered in pending reps from closed sessions', async () => {
    await loadFixture(testDb);
    const session = await createSession(DEFAULT_USER_ID, 1, NOW, NOW);
    await offerNewPairs(session.id, [
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:shu', skill: 'recognize' },
      { atomId: 'stroke:pie', skill: 'assemble' },
    ]);

    expect(await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, 0)).toBe(5);
  });

  it('clamps exhausted and backlog-stopped budgets at zero', async () => {
    await loadFixture(testDb);

    const session = await createSession();
    await offerNewPairs(session.id, [
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:heng', skill: 'recognize' },
      { atomId: 'stroke:heng', skill: 'assemble' },
      { atomId: 'stroke:shu', skill: 'write' },
      { atomId: 'stroke:shu', skill: 'recognize' },
      { atomId: 'stroke:shu', skill: 'assemble' },
      { atomId: 'stroke:pie', skill: 'write' },
      { atomId: 'stroke:pie', skill: 'recognize' },
    ]);

    expect(await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, 0)).toBe(0);

    expect(
      await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, BACKLOG_THRESHOLD),
    ).toBe(0);
  });

  it('ignores offers from previous days and other users', async () => {
    await loadFixture(testDb);
    await testDb.user.create({ data: { id: 'user:other' } });
    const yesterday = await createSession(
      DEFAULT_USER_ID,
      1,
      new Date('2026-09-18T10:00:00.000Z'),
    );
    const other = await createSession('user:other');
    await offerNewPairs(yesterday.id, [{ atomId: 'stroke:heng', skill: 'write' }]);
    await offerNewPairs(other.id, [{ atomId: 'stroke:shu', skill: 'write' }]);

    expect(await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, 0)).toBe(8);
  });
});

describe('loadStats', () => {
  it('reports an empty day for a fresh profile', async () => {
    await loadFixture(testDb);

    expect(await loadStats(testDb, DEFAULT_USER_ID, NOW)).toMatchObject({
      dayKey: '2026-09-19',
      repsToday: 0,
      goalMet: false,
      streakDays: 0,
      overdueCount: 0,
      newBudget: 8,
    });
  });

  it('counts only answered reps from today', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 2 } });

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-18');
    await testDb.rep.create({
      data: { sessionId: session.id, position: 2, atomId: 'stroke:shu', skill: 'write', drill: 'recall-text' },
    });

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).repsToday).toBe(1);
  });

  it('marks the goal met once enough reps land', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 2 } });

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-19');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).goalMet).toBe(true);
  });

  it('counts a streak of consecutive days that met the goal', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 1 } });

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-18');
    await answeredRep(session.id, 2, '2026-09-17');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).streakDays).toBe(3);
  });

  it('preserves yesterday\'s streak while today is below the goal', async () => {
    await loadFixture(testDb);
    const session = await createSession(DEFAULT_USER_ID, 2);

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-18');
    await answeredRep(session.id, 2, '2026-09-18');
    await answeredRep(session.id, 3, '2026-09-17');
    await answeredRep(session.id, 4, '2026-09-17');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).streakDays).toBe(2);
  });

  it('breaks the streak on a missed day', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 1 } });

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-17');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).streakDays).toBe(1);
  });

  it('counts only schedulable overdue review rows', async () => {
    await loadFixture(testDb);

    await testDb.reviewState.create({
      data: {
        userId: DEFAULT_USER_ID,
        atomId: 'stroke:heng',
        skill: 'write',
        dueAt: new Date(NOW.getTime() - 60_000),
      },
    });
    await testDb.reviewState.create({
      data: {
        userId: DEFAULT_USER_ID,
        atomId: 'stroke:pie',
        skill: 'hear',
        dueAt: new Date(NOW.getTime() - 60_000),
      },
    });
    await testDb.reviewState.create({
      data: {
        userId: DEFAULT_USER_ID,
        atomId: 'stroke:shu',
        skill: 'write',
        dueAt: new Date(NOW.getTime() + 60_000),
      },
    });

    const stats = await loadStats(testDb, DEFAULT_USER_ID, NOW);

    expect(stats.overdueCount).toBe(1);
    expect(stats.newBudget).toBe(8);
  });

  it('reports the daily budget remaining after new pairs were offered', async () => {
    await loadFixture(testDb);
    const session = await createSession();
    await offerNewPairs(session.id, [
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:shu', skill: 'write' },
    ]);

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).newBudget).toBe(6);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/stats/stats-service.js`.

- [ ] **Step 3: Write the implementation**

Add the shared transaction-capable client type to `apps/api/src/db.ts`:

```ts
import { Prisma, PrismaClient } from '@prisma/client';

// Existing createPrismaClient implementation remains unchanged.
export type Db = PrismaClient;
export type Tx = Db | Prisma.TransactionClient;
```

`apps/api/src/stats/stats-service.ts`:

```ts
import type { Stats } from '@app/contracts';
import {
  DEFAULT_DAILY_GOAL,
  SCHEDULABLE_SKILLS,
  newAtomBudget,
} from '@app/domain';
import type { Tx } from '../db.js';

/**
 * The study day is defined in APP_TIMEZONE, defaulting to UTC. Answered reps
 * store this key so streak queries never re-derive time zones at read time.
 */
export function dayKeyFor(
  instant: Date,
  timeZone = process.env.APP_TIMEZONE ?? 'UTC',
): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value;

  return `${part('year')}-${part('month')}-${part('day')}`;
}

function previousDayKey(dayKey: string): string {
  const [year, month, day] = dayKey.split('-').map(Number);
  const asUtc = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  return new Date(asUtc - 86_400_000).toISOString().slice(0, 10);
}

/**
 * Returns the conservative number of new (atom, skill) pairs still available
 * today. An offer consumes budget even when its session is closed or its rep
 * remains unanswered, so abandoning sessions cannot reset the daily limit.
 */
export async function remainingDailyBudget(
  db: Tx,
  userId: string,
  now: Date,
  overdueCount: number,
): Promise<number> {
  const today = dayKeyFor(now);
  const offered = await db.rep.findMany({
    where: { isNew: true, session: { userId } },
    select: {
      atomId: true,
      skill: true,
      session: { select: { startedAt: true } },
    },
  });
  const usedPairs = new Set(
    offered
      .filter((rep) => dayKeyFor(rep.session.startedAt) === today)
      .map((rep) => `${rep.atomId}\u0000${rep.skill}`),
  ).size;

  return Math.max(0, newAtomBudget(overdueCount) - usedPairs);
}

export async function loadStats(db: Tx, userId: string, now: Date): Promise<Stats> {
  const today = dayKeyFor(now);

  const [grouped, overdueCount, latestSession] = await Promise.all([
    db.rep.groupBy({
      by: ['dayKey'],
      where: { status: 'answered', session: { userId }, dayKey: { not: null } },
      _count: { _all: true },
    }),
    db.reviewState.count({
      where: {
        userId,
        skill: { in: [...SCHEDULABLE_SKILLS] },
        dueAt: { not: null, lte: now },
      },
    }),
    db.session.findFirst({ where: { userId }, orderBy: { startedAt: 'desc' } }),
  ]);

  const goalReps = latestSession?.goalReps ?? DEFAULT_DAILY_GOAL;
  const countByDay = new Map(
    grouped.flatMap((row) => (row.dayKey === null ? [] : [[row.dayKey, row._count._all] as const])),
  );

  const repsToday = countByDay.get(today) ?? 0;
  const goalMet = repsToday >= goalReps;

  let streakDays = 0;
  let cursor = goalMet ? today : previousDayKey(today);
  while ((countByDay.get(cursor) ?? 0) >= goalReps) {
    streakDays += 1;
    cursor = previousDayKey(cursor);
  }

  return {
    dayKey: today,
    repsToday,
    goalReps,
    goalMet,
    streakDays,
    overdueCount,
    newBudget: await remainingDailyBudget(db, userId, now, overdueCount),
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, 38 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add apps/api docs/superpowers/plans/2026-09-19-plan-2-scheduling-and-sessions.md
git commit -m "feat(api): report daily progress, streak and backlog"
```

---

### Task 11: Review-state repository

**Files:**
- Create: `apps/api/src/scheduler/review-state-repo.ts`
- Test: `apps/api/test/review-state-repo.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/review-state-repo.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { applyRating, emptySchedulerState } from '@app/scheduler';
import {
  loadDueItems,
  loadSchedulerState,
  saveSchedulerState,
} from '../src/scheduler/review-state-repo.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

describe('loadSchedulerState', () => {
  it('returns a fresh state for an atom never studied', async () => {
    await loadFixture(testDb);

    const state = await loadSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', NOW);

    expect(state).toMatchObject({ reps: 0, intervalDays: 0, fsrsState: 0 });
    expect(state.dueAt).toEqual(NOW);
  });
});

describe('saveSchedulerState', () => {
  it('round-trips a scheduled card through Postgres', async () => {
    await loadFixture(testDb);
    const scheduled = applyRating(emptySchedulerState(NOW), 'good', NOW);

    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', scheduled, 1);
    const reloaded = await loadSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', NOW);

    expect(reloaded.reps).toBe(scheduled.reps);
    expect(reloaded.stability).toBeCloseTo(scheduled.stability, 6);
    expect(reloaded.difficulty).toBeCloseTo(scheduled.difficulty, 6);
    expect(reloaded.intervalDays).toBe(scheduled.intervalDays);
    expect(reloaded.fsrsState).toBe(scheduled.fsrsState);
    expect(reloaded.learningSteps).toBe(scheduled.learningSteps);
    expect(reloaded.dueAt.toISOString()).toBe(scheduled.dueAt.toISOString());
    expect(reloaded.lastReviewAt?.toISOString()).toBe(scheduled.lastReviewAt?.toISOString());
  });

  it('accumulates verified successes across saves', async () => {
    await loadFixture(testDb);
    const state = applyRating(emptySchedulerState(NOW), 'good', NOW);

    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', state, 1);
    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', state, 1);

    const row = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: 'stroke:heng', skill: 'write' },
    });
    expect(row.verifiedSuccesses).toBe(2);
  });

  it('does not count a self-reported success toward the mastery bar', async () => {
    await loadFixture(testDb);
    const state = applyRating(emptySchedulerState(NOW), 'good', NOW);

    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'syllable:xiang3', 'say', state, 0);

    const row = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: 'syllable:xiang3', skill: 'say' },
    });
    expect(row.verifiedSuccesses).toBe(0);
    expect(row.reps).toBe(state.reps);
  });
});

describe('loadDueItems', () => {
  it('returns only schedulable items due at or before the cutoff', async () => {
    await loadFixture(testDb);

    await testDb.reviewState.create({
      data: {
        userId: DEFAULT_USER_ID,
        atomId: 'stroke:heng',
        skill: 'write',
        dueAt: new Date(NOW.getTime() - 60_000),
      },
    });
    await testDb.reviewState.createMany({
      data: [
        {
          userId: DEFAULT_USER_ID,
          atomId: 'stroke:pie',
          skill: 'hear',
          dueAt: new Date(NOW.getTime() - 60_000),
        },
        {
          userId: DEFAULT_USER_ID,
          atomId: 'syllable:xiang3',
          skill: 'say',
          dueAt: new Date(NOW.getTime() - 60_000),
        },
      ],
    });
    await testDb.reviewState.create({
      data: {
        userId: DEFAULT_USER_ID,
        atomId: 'stroke:shu',
        skill: 'write',
        dueAt: new Date(NOW.getTime() + 60_000),
      },
    });

    expect((await loadDueItems(testDb, DEFAULT_USER_ID, NOW)).map((i) => i.atomId)).toEqual([
      'stroke:heng',
    ]);
  });

  it('ignores rows with no due date, which have never been scheduled', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'stroke:heng', skill: 'write' },
    });

    expect(await loadDueItems(testDb, DEFAULT_USER_ID, NOW)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/scheduler/review-state-repo.js`.

- [ ] **Step 3: Write the implementation**

`apps/api/src/scheduler/review-state-repo.ts`:

```ts
import { skillSchema, type Skill } from '@app/contracts';
import { SCHEDULABLE_SKILLS, type DueItem } from '@app/domain';
import { emptySchedulerState, type SchedulerState } from '@app/scheduler';
import type { Tx } from '../db.js';

export async function loadSchedulerState(
  db: Tx,
  userId: string,
  atomId: string,
  skill: Skill,
  now: Date,
): Promise<SchedulerState> {
  const row = await db.reviewState.findUnique({
    where: { userId_atomId_skill: { userId, atomId, skill } },
  });

  if (row === null || row.dueAt === null) return emptySchedulerState(now);

  return {
    stability: row.stability,
    difficulty: row.difficulty,
    intervalDays: row.intervalDays,
    dueAt: row.dueAt,
    reps: row.reps,
    lapses: row.lapses,
    fsrsState: row.fsrsState,
    learningSteps: row.learningSteps,
    lastReviewAt: row.lastReviewAt,
  };
}

/**
 * `verifiedSuccessDelta` is 1 only for a correct rep the server could verify.
 * Speech reps pass 0, which is what stops tone-deaf ASR from unlocking atoms.
 */
export async function saveSchedulerState(
  db: Tx,
  userId: string,
  atomId: string,
  skill: Skill,
  state: SchedulerState,
  verifiedSuccessDelta: number,
): Promise<void> {
  const scalars = {
    stability: state.stability,
    difficulty: state.difficulty,
    intervalDays: state.intervalDays,
    dueAt: state.dueAt,
    reps: state.reps,
    lapses: state.lapses,
    fsrsState: state.fsrsState,
    learningSteps: state.learningSteps,
    lastReviewAt: state.lastReviewAt,
  };

  await db.reviewState.upsert({
    where: { userId_atomId_skill: { userId, atomId, skill } },
    create: { userId, atomId, skill, ...scalars, verifiedSuccesses: verifiedSuccessDelta },
    update: { ...scalars, verifiedSuccesses: { increment: verifiedSuccessDelta } },
  });
}

export async function loadDueItems(db: Tx, userId: string, now: Date): Promise<DueItem[]> {
  const rows = await db.reviewState.findMany({
    where: {
      userId,
      skill: { in: [...SCHEDULABLE_SKILLS] },
      dueAt: { not: null, lte: now },
    },
    select: { atomId: true, skill: true, dueAt: true },
    orderBy: { dueAt: 'asc' },
  });

  return rows.flatMap((row) =>
    row.dueAt === null
      ? []
      : [{ atomId: row.atomId, skill: skillSchema.parse(row.skill), dueAt: row.dueAt }],
  );
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, 37 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add apps/api
git commit -m "feat(api): persist and load FSRS scheduler state"
```

---

### Task 12: The frontier query

**Files:**
- Create: `apps/api/src/graph/frontier-repo.ts`
- Test: `apps/api/test/frontier-repo.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/frontier-repo.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { loadFrontier } from '../src/graph/frontier-repo.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

async function master(atomId: string, skill: string) {
  await testDb.reviewState.create({
    data: {
      userId: DEFAULT_USER_ID,
      atomId,
      skill,
      verifiedSuccesses: 2,
      intervalDays: 3,
      dueAt: new Date(NOW.getTime() + 3 * 86_400_000),
    },
  });
}

describe('loadFrontier', () => {
  it('offers only root atoms on a fresh profile', async () => {
    await loadFixture(testDb);

    const ids = [...new Set((await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).map((i) => i.atomId))];

    expect(ids.sort()).toEqual([
      'final:iang',
      'initial:x',
      'stroke:heng',
      'stroke:pie',
      'stroke:shu',
      'tone:2',
      'tone:3',
    ]);
  });

  it('never offers a locked atom', async () => {
    await loadFixture(testDb);

    const ids = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).map((i) => i.atomId);

    expect(ids).not.toContain('character:ming');
    expect(ids).not.toContain('component:ri');
  });

  it('offers a component once its strokes are mastered at write', async () => {
    await loadFixture(testDb);
    await master('stroke:shu', 'write');
    await master('stroke:heng', 'write');

    const ids = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).map((i) => i.atomId);

    expect(ids).toContain('component:ri');
  });

  it('does not re-offer a pair already being studied', async () => {
    await loadFixture(testDb);
    await master('stroke:heng', 'write');

    const heng = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).filter(
      (item) => item.atomId === 'stroke:heng',
    );

    expect(heng.map((item) => item.skill)).not.toContain('write');
  });

  it('reports depth so shallower atoms can be introduced first', async () => {
    await loadFixture(testDb);
    await master('stroke:shu', 'write');
    await master('stroke:heng', 'write');

    const frontier = await loadFrontier(testDb, DEFAULT_USER_ID, NOW);

    expect(frontier.find((item) => item.atomId === 'stroke:pie')?.depth).toBe(0);
    expect(frontier.find((item) => item.atomId === 'component:ri')?.depth).toBeGreaterThan(0);
  });

  it('never offers an assemble drill for an atom with no parts', async () => {
    await loadFixture(testDb);

    const strokeSkills = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW))
      .filter((item) => item.atomId === 'stroke:heng')
      .map((item) => item.skill);

    expect(strokeSkills).not.toContain('assemble');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/graph/frontier-repo.js`.

- [ ] **Step 3: Write the implementation**

`apps/api/src/graph/frontier-repo.ts`:

```ts
import { atomKindSchema, trackSchema } from '@app/contracts';
import { SCHEDULABLE_SKILLS, isUnlocked, type FrontierItem, type Graph } from '@app/domain';
import type { Db } from '../db.js';
import { loadGraph, loadMasteryLookup } from './graph-repo.js';

type Tx = Db | Parameters<Parameters<Db['$transaction']>[0]>[0];

/** Longest path down to a root, so parts are introduced before wholes. */
function depthOf(atomId: string, graph: Graph, memo: Map<string, number>): number {
  const cached = memo.get(atomId);
  if (cached !== undefined) return cached;

  memo.set(atomId, 0);
  const edges = graph.edgesByParent.get(atomId);
  const depth =
    edges === undefined || edges.length === 0
      ? 0
      : 1 + Math.max(...edges.map((edge) => depthOf(edge.childId, graph, memo)));

  memo.set(atomId, depth);
  return depth;
}

/**
 * Unlocked (atom, skill) pairs the learner has not started yet. A pair that
 * already has a review row belongs to the due queue, not here. `_now` is
 * accepted for symmetry with the other repositories and future scheduling
 * windows.
 */
export async function loadFrontier(db: Tx, userId: string, _now: Date): Promise<FrontierItem[]> {
  const [atoms, graph, isMastered, started] = await Promise.all([
    db.atom.findMany({ orderBy: { id: 'asc' } }),
    loadGraph(db),
    loadMasteryLookup(db, userId),
    db.reviewState.findMany({ where: { userId }, select: { atomId: true, skill: true } }),
  ]);

  const startedKeys = new Set(started.map((row) => `${row.atomId}:${row.skill}`));
  const memo = new Map<string, number>();
  const out: FrontierItem[] = [];

  for (const atom of atoms) {
    if (!isUnlocked(atom.id, graph, isMastered)) continue;

    const hasParts = (graph.edgesByParent.get(atom.id)?.length ?? 0) > 0;

    for (const skill of SCHEDULABLE_SKILLS) {
      if (startedKeys.has(`${atom.id}:${skill}`)) continue;
      if (skill === 'assemble' && !hasParts) continue;

      out.push({
        atomId: atom.id,
        skill,
        depth: depthOf(atom.id, graph, memo),
        track: trackSchema.parse(atom.track),
        kind: atomKindSchema.parse(atom.kind),
      });
    }
  }

  return out;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, 43 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add apps/api
git commit -m "feat(api): query the unlocked frontier of unstudied pairs"
```

---

### Task 13: Prompt builder

`pool` is the already-unlocked, session-eligible atom pool selected by Task 14.
`buildPrompt` must only choose from that supplied pool and may return fewer than four recognize choices when the pool is small; it must never add inaccessible atoms to fill the count.
The queued atom and every required assembly child must be present in that pool; fail explicitly if Task 14 supplies an incomplete pool.
Assembly candidates represent draggable tile occurrences, not distinct atoms: each composition edge supplies one required tile, even when two slots share a child atom.
Clients distinguish repeated tiles by candidate array position.

**Files:**
- Create: `apps/api/src/session/prompt-builder.ts`
- Test: `apps/api/test/prompt-builder.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/prompt-builder.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { atomSchema } from '@app/contracts';
import { buildGraph } from '@app/domain';
import { CHOICE_COUNT, buildPrompt } from '../src/session/prompt-builder.js';
import { fixtureAtoms, fixtureEdges } from '../src/fixtures/fixture-graph.js';

const graph = buildGraph(fixtureEdges);
const pool = fixtureAtoms.map((atom) => atomSchema.parse(atom));
const ri = pool.find((atom) => atom.id === 'component:ri')!;
const ming = pool.find((atom) => atom.id === 'character:ming')!;
const heng = pool.find((atom) => atom.id === 'stroke:heng')!;

describe('buildPrompt: recognize-choice', () => {
  it('offers exactly four distinct choices including the answer', () => {
    const prompt = buildPrompt('recognize-choice', ri, pool, graph);

    expect(prompt.choices).toHaveLength(CHOICE_COUNT);
    expect(new Set(prompt.choices.map((c) => c.id)).size).toBe(CHOICE_COUNT);
    expect(prompt.choices.map((c) => c.id)).toContain('component:ri');
  });

  it('prefers distractors of the same kind, which is what trains discrimination', () => {
    const prompt = buildPrompt('recognize-choice', ri, pool, graph);
    const kinds = prompt.choices.map((c) => pool.find((a) => a.id === c.id)?.kind);

    expect(kinds.filter((kind) => kind === 'component').length).toBeGreaterThan(1);
  });

  it('uses every eligible atom when the supplied pool has fewer than four choices', () => {
    const smallPool = [ri, pool.find((atom) => atom.id === 'component:yue')!];

    expect(buildPrompt('recognize-choice', ri, smallPool, graph).choices.map((choice) => choice.id)).toEqual([
      'component:ri',
      'component:yue',
    ]);
  });

  it('rejects a target that is absent from the eligible pool', () => {
    expect(() => buildPrompt('recognize-choice', ri, [heng], graph)).toThrow(
      'prompt atom component:ri is missing from the eligible pool',
    );
  });

  it('is deterministic', () => {
    expect(buildPrompt('recognize-choice', ri, pool, graph)).toEqual(
      buildPrompt('recognize-choice', ri, [...pool].reverse(), graph),
    );
  });
});

describe('buildPrompt: assemble', () => {
  it('produces one slot per composition edge, in order', () => {
    const prompt = buildPrompt('assemble', ming, pool, graph);

    expect(prompt.slots.map((slot) => slot.slotIndex)).toEqual([0, 1]);
    expect(prompt.slots[0]?.layout).toBe('left-right');
  });

  it('offers every correct child plus distractors', () => {
    const prompt = buildPrompt('assemble', ming, pool, graph);
    const ids = prompt.candidates.map((atom) => atom.id);

    expect(ids).toContain('component:ri');
    expect(ids).toContain('component:yue');
    expect(prompt.candidates.length).toBeGreaterThan(2);
  });

  it('offers a separate tile for each slot that uses the same child', () => {
    const repeatedChildGraph = buildGraph([
      ...fixtureEdges,
      {
        parentId: 'character:ming',
        childId: 'component:ri',
        slotIndex: 2,
        layout: 'left-right',
        requiredSkills: ['recognize', 'write'],
      },
    ]);
    const prompt = buildPrompt('assemble', ming, pool, repeatedChildGraph);

    expect(prompt.slots.map((slot) => slot.slotIndex)).toEqual([0, 1, 2]);
    expect(prompt.candidates.map((atom) => atom.id).filter((id) => id === 'component:ri')).toHaveLength(2);
    expect(prompt.candidates.map((atom) => atom.id).filter((id) => id === 'component:yue')).toHaveLength(1);
  });

  it('never offers the answer itself as a candidate part', () => {
    expect(
      buildPrompt('assemble', ming, pool, graph).candidates.map((atom) => atom.id),
    ).not.toContain('character:ming');
  });

  it('rejects an assembly pool that omits a correct child', () => {
    expect(() => buildPrompt('assemble', ming, [ming, ri, heng], graph)).toThrow(
      'assembly child component:yue is missing from the eligible pool',
    );
  });
});

describe('buildPrompt: recall-text', () => {
  it('needs no choices or slots', () => {
    expect(buildPrompt('recall-text', heng, pool, graph)).toEqual({
      choices: [],
      slots: [],
      candidates: [],
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/session/prompt-builder.js`.

- [ ] **Step 3: Write the implementation**

`apps/api/src/session/prompt-builder.ts`:

```ts
import { layoutSchema, type Atom, type Drill, type Layout } from '@app/contracts';
import type { Graph } from '@app/domain';

export const CHOICE_COUNT = 4;
const ASSEMBLE_DISTRACTORS = 2;

export interface PromptParts {
  choices: { id: string; label: string }[];
  slots: { slotIndex: number; layout: Layout }[];
  candidates: Atom[];
}

/**
 * Builds the renderable pieces for a queued drill.
 *
 * The caller supplies only atoms that are already unlocked and eligible for the
 * current session. This function never expands that pool to meet a choice count,
 * so a small eligible pool can produce fewer than CHOICE_COUNT choices.
 * An incomplete pool fails explicitly instead of producing an unsolvable prompt.
 */
export function buildPrompt(
  drill: Drill,
  atom: Atom,
  pool: readonly Atom[],
  graph: Graph,
): PromptParts {
  const eligibleById = new Map(pool.map((candidate) => [candidate.id, candidate]));
  if (!eligibleById.has(atom.id)) {
    throw new Error(`prompt atom ${atom.id} is missing from the eligible pool`);
  }

  if (drill === 'recognize-choice') {
    const others = pool.filter((candidate) => candidate.id !== atom.id);
    const sameKind = others.filter((candidate) => candidate.kind === atom.kind);
    const rest = others.filter((candidate) => candidate.kind !== atom.kind);

    const choices = [atom, ...sameKind.sort(compareAtomId), ...rest.sort(compareAtomId)]
      .slice(0, CHOICE_COUNT)
      .map((candidate) => ({ id: candidate.id, label: candidate.meaning ?? candidate.label }))
      .sort(compareChoiceId);

    return { choices, slots: [], candidates: [] };
  }

  if (drill === 'assemble') {
    const edges = [...(graph.edgesByParent.get(atom.id) ?? [])].sort(
      (a, b) => a.slotIndex - b.slotIndex,
    );
    const childIds = new Set(edges.map((edge) => edge.childId));
    const missingChild = edges.find((edge) => !eligibleById.has(edge.childId));
    if (missingChild !== undefined) {
      throw new Error(`assembly child ${missingChild.childId} is missing from the eligible pool`);
    }

    const children = edges.map((edge) => eligibleById.get(edge.childId)!);
    const distractors = pool
      .filter((candidate) => !childIds.has(candidate.id) && candidate.id !== atom.id)
      .sort(compareAtomId)
      .slice(0, ASSEMBLE_DISTRACTORS);

    return {
      choices: [],
      slots: edges.map((edge) => ({
        slotIndex: edge.slotIndex,
        layout: layoutSchema.parse(edge.layout),
      })),
      candidates: [...children, ...distractors].sort(compareAtomId),
    };
  }

  return { choices: [], slots: [], candidates: [] };
}

function compareAtomId(a: Atom, b: Atom): number {
  return a.id.localeCompare(b.id);
}

function compareChoiceId(a: { id: string }, b: { id: string }): number {
  return a.id.localeCompare(b.id);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, including all prompt-builder tests.

- [ ] **Step 5: Commit**

```bash
git add apps/api
git commit -m "feat(api): build renderable prompts for choice and assembly drills"
```

---

### Task 14: Session service - create, resume, complete

**Verified corrections:** Serialize starts, completions, and Task 15 rep submissions with a transaction-scoped lock on the user row.
Use the remaining daily budget after counting distinct new pairs offered on the study day, even if earlier sessions are closed or unanswered.
Return pending reps only, and build prompts from currently unlocked targets, required assembly children, and distractors.
A recognize prompt may have fewer than four choices when the eligible pool is small.
Unknown and unowned completion requests yield the same not-found outcome; an owner can repeat a completed request safely.

**Files:**
- Create: `apps/api/src/session/session-service.ts`
- Test: `apps/api/test/session-service.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/session-service.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_DAILY_GOAL } from '@app/domain';
import { completeSession, currentSession, startSession } from '../src/session/session-service.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');
const TOMORROW = new Date('2026-09-20T10:00:00.000Z');

describe('startSession', () => {
  it('persists an ordered, schedulable queue of unlocked root atoms', async () => {
    await loadFixture(testDb);

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const row = await testDb.session.findUniqueOrThrow({ where: { id: session.id } });

    expect(row.startedAt).toEqual(NOW);
    expect(session.goalReps).toBe(DEFAULT_DAILY_GOAL);
    expect(session.reps.length).toBeGreaterThan(0);
    expect(session.reps.length).toBeLessThanOrEqual(8);
    expect(session.reps.every((rep) => rep.isNew)).toBe(true);
    expect(session.reps.map((rep) => rep.position)).toEqual(session.reps.map((_, index) => index));
    expect(session.reps.map((rep) => rep.atom.id)).not.toContain('component:ri');
    expect(session.reps.map((rep) => rep.atom.id)).not.toContain('character:ming');
    expect(session.reps.map((rep) => rep.skill)).not.toContain('hear');
    expect(session.reps.map((rep) => rep.skill)).not.toContain('say');
  });

  it('builds choices only from the currently unlocked pool, even when it is small', async () => {
    await loadFixture(testDb);

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const recognize = session.reps.find((rep) => rep.drill === 'recognize-choice');
    const eligible = ['stroke:heng', 'stroke:pie', 'stroke:shu', 'initial:x', 'final:iang', 'tone:2', 'tone:3'];

    expect(recognize).toBeDefined();
    expect(recognize?.choices.map((choice) => choice.id)).toContain(recognize?.atom.id);
    expect(new Set(recognize?.choices.map((choice) => choice.id)).size).toBe(recognize?.choices.length);
    expect(recognize?.choices.every((choice) => eligible.includes(choice.id))).toBe(true);

    await completeSession(testDb, DEFAULT_USER_ID, session.id, NOW);
    await testDb.atom.deleteMany({ where: { id: { notIn: ['stroke:heng', 'stroke:shu'] } } });
    const small = await startSession(testDb, DEFAULT_USER_ID, TOMORROW);
    expect(small.reps.find((rep) => rep.drill === 'recognize-choice')?.choices).toHaveLength(2);
  });

  it('returns the same open session under concurrent starts', async () => {
    await loadFixture(testDb);

    const [first, second] = await Promise.all([
      startSession(testDb, DEFAULT_USER_ID, NOW),
      startSession(testDb, DEFAULT_USER_ID, NOW),
    ]);

    expect(second.id).toBe(first.id);
    expect(await testDb.session.count()).toBe(1);
  });

  it('counts unanswered offers from closed sessions against the daily quota', async () => {
    await loadFixture(testDb);
    const first = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(first.reps.filter((rep) => rep.isNew)).toHaveLength(8);

    await completeSession(testDb, DEFAULT_USER_ID, first.id, NOW);
    const sameDay = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(sameDay.reps.filter((rep) => rep.isNew)).toHaveLength(0);

    await completeSession(testDb, DEFAULT_USER_ID, sameDay.id, NOW);
    const nextDay = await startSession(testDb, DEFAULT_USER_ID, TOMORROW);
    expect(nextDay.reps.filter((rep) => rep.isNew).length).toBeGreaterThan(0);
  });

  it('does not queue locked due atoms or use them as choices', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'component:ri', skill: 'recognize', dueAt: NOW },
    });

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(session.reps.map((rep) => rep.atom.id)).not.toContain('component:ri');
    expect(session.reps.flatMap((rep) => rep.choices.map((choice) => choice.id))).not.toContain('component:ri');
  });

  it('does not expose assembly when a required child is currently locked', async () => {
    await loadFixture(testDb);
    for (const atomId of ['component:ri', 'component:yue']) {
      for (const skill of ['recognize', 'write']) {
        await testDb.reviewState.create({
          data: { userId: DEFAULT_USER_ID, atomId, skill, verifiedSuccesses: 2, intervalDays: 1 },
        });
      }
    }
    await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'character:ming', skill: 'assemble', dueAt: NOW },
    });

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(session.reps.some((rep) => rep.atom.id === 'character:ming' && rep.drill === 'assemble')).toBe(false);
    expect(session.reps.flatMap((rep) => rep.candidates.map((candidate) => candidate.id))).not.toContain('component:ri');
  });
});

describe('currentSession', () => {
  it('returns null when nothing is open', async () => {
    await loadFixture(testDb);
    expect(await currentSession(testDb, DEFAULT_USER_ID)).toBeNull();
  });

  it('resumes only pending reps in persisted position order', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);
    await testDb.rep.update({ where: { id: started.reps[0]!.id }, data: { status: 'answered' } });

    const resumed = await currentSession(testDb, DEFAULT_USER_ID);
    expect(resumed?.id).toBe(started.id);
    expect(resumed?.reps.map((rep) => rep.position)).toEqual(started.reps.slice(1).map((rep) => rep.position));
  });

  it('hides a queued drill if its target becomes locked', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const target = started.reps[0]!;
    await testDb.composition.create({
      data: {
        parentId: target.atom.id,
        childId: 'component:ri',
        slotIndex: 10,
        layout: 'left-right',
        requiredSkills: ['write'],
      },
    });

    const resumed = await currentSession(testDb, DEFAULT_USER_ID);
    expect(resumed?.reps.map((rep) => rep.id)).not.toContain(target.id);
  });
});

describe('completeSession', () => {
  it('returns the same not-found error for an unknown or unowned session', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);
    await testDb.user.create({ data: { id: 'user:other' } });

    await expect(completeSession(testDb, DEFAULT_USER_ID, 'session:missing', NOW)).rejects.toThrow('session not found');
    await expect(completeSession(testDb, 'user:other', started.id, NOW)).rejects.toThrow('session not found');
    await expect(completeSession(testDb, 'user:missing', started.id, NOW)).rejects.toThrow('session not found');
    expect(await currentSession(testDb, DEFAULT_USER_ID)).not.toBeNull();
  });

  it('closes the owner\'s session and treats a repeat as success', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);

    await completeSession(testDb, DEFAULT_USER_ID, started.id, NOW);
    await completeSession(testDb, DEFAULT_USER_ID, started.id, TOMORROW);
    expect(await currentSession(testDb, DEFAULT_USER_ID)).toBeNull();
    expect((await testDb.session.findUniqueOrThrow({ where: { id: started.id } })).completedAt).toEqual(NOW);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/session/session-service.js`.

- [ ] **Step 3: Write the implementation**

`apps/api/src/session/session-service.ts`:

```ts
import type { Prisma } from '@prisma/client';
import {
  atomKindSchema,
  atomSchema,
  drillSchema,
  skillSchema,
  trackSchema,
  type SessionView,
} from '@app/contracts';
import {
  DEFAULT_DAILY_GOAL,
  DEFAULT_OVERDUE_CAP,
  buildQueue,
  drillFor,
  groupOf,
  interleave,
  isUnlocked,
} from '@app/domain';
import type { Db, Tx } from '../db.js';
import { loadFrontier } from '../graph/frontier-repo.js';
import { loadGraph, loadMasteryLookup } from '../graph/graph-repo.js';
import { loadDueItems } from '../scheduler/review-state-repo.js';
import { remainingDailyBudget } from '../stats/stats-service.js';
import { buildPrompt } from './prompt-builder.js';

const SESSION_INCLUDE = {
  reps: {
    where: { status: 'pending' },
    orderBy: { position: 'asc' },
    include: { atom: true },
  },
} as const;

/** Call inside a transaction before reading or changing a user's session state. */
export async function lockUserForSession(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
}

export async function currentSession(db: Tx, userId: string): Promise<SessionView | null> {
  const row = await db.session.findFirst({
    where: { userId, completedAt: null },
    orderBy: { startedAt: 'desc' },
    include: SESSION_INCLUDE,
  });

  return row === null ? null : toView(db, userId, row);
}

export async function startSession(db: Db, userId: string, now: Date): Promise<SessionView> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const existing = await currentSession(tx, userId);
    if (existing !== null) return existing;

    const [due, frontier, atoms, graph, isMastered] = await Promise.all([
      loadDueItems(tx, userId, now),
      loadFrontier(tx, userId, now),
      tx.atom.findMany({ orderBy: { id: 'asc' } }),
      loadGraph(tx),
      loadMasteryLookup(tx, userId),
    ]);
    const atomById = new Map(atoms.map((atom) => [atom.id, atom]));
    const unlockedIds = new Set(
      atoms.filter((atom) => isUnlocked(atom.id, graph, isMastered)).map((atom) => atom.id),
    );
    const canPrompt = (atomId: string, skill: string): boolean => {
      const atom = atomById.get(atomId);
      if (atom === undefined || !unlockedIds.has(atomId)) return false;
      const drill = drillFor(atomKindSchema.parse(atom.kind), skillSchema.parse(skill));
      return drill !== 'assemble' || (graph.edgesByParent.get(atomId) ?? []).every(
        (edge) => unlockedIds.has(edge.childId),
      );
    };
    const eligibleDue = due.filter((item) => canPrompt(item.atomId, item.skill));
    const eligibleFrontier = frontier.filter((item) => canPrompt(item.atomId, item.skill));

    const selected = buildQueue({
      now,
      due: eligibleDue,
      frontier: eligibleFrontier,
      newBudget: await remainingDailyBudget(tx, userId, now, eligibleDue.length),
      overdueCap: DEFAULT_OVERDUE_CAP,
    });
    const ordered = interleave(selected.map((item, index) => {
      const atom = atomById.get(item.atomId);
      if (atom === undefined) throw new Error(`queued atom ${item.atomId} is missing from the database`);
      return {
        id: `${item.atomId}:${item.skill}:${index}`,
        group: groupOf(trackSchema.parse(atom.track), atomKindSchema.parse(atom.kind)),
        item,
      };
    })).map((entry) => entry.item);

    const created = await tx.session.create({
      data: {
        userId,
        goalReps: DEFAULT_DAILY_GOAL,
        startedAt: now,
        reps: {
          create: ordered.map((item, position) => {
            const atom = atomById.get(item.atomId);
            if (atom === undefined) throw new Error(`queued atom ${item.atomId} is missing from the database`);
            return {
              position,
              atomId: item.atomId,
              skill: item.skill,
              drill: drillFor(atomKindSchema.parse(atom.kind), item.skill),
              isNew: item.isNew,
            };
          }),
        },
      },
      include: SESSION_INCLUDE,
    });

    return toView(tx, userId, created);
  }, { maxWait: 15_000, timeout: 15_000 });
}

export async function completeSession(
  db: Db,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<void> {
  await db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const updated = await tx.session.updateMany({
      where: { id: sessionId, userId, completedAt: null },
      data: { completedAt: now },
    });
    if (updated.count > 0) return;

    const owned = await tx.session.findFirst({
      where: { id: sessionId, userId },
      select: { completedAt: true },
    });
    if (owned !== null && owned.completedAt !== null) return;
    throw new Error('session not found');
  }, { maxWait: 15_000, timeout: 15_000 });
}

interface SessionRow {
  id: string;
  goalReps: number;
  completedAt: Date | null;
  reps: {
    id: string;
    position: number;
    skill: string;
    drill: string;
    isNew: boolean;
    atom: unknown;
  }[];
}

async function toView(db: Tx, userId: string, row: SessionRow): Promise<SessionView> {
  const [graph, isMastered, atoms] = await Promise.all([
    loadGraph(db),
    loadMasteryLookup(db, userId),
    db.atom.findMany({ orderBy: { id: 'asc' } }),
  ]);
  const pool = atoms
    .filter((atom) => isUnlocked(atom.id, graph, isMastered))
    .map((atom) => atomSchema.parse(atom));
  const eligibleIds = new Set(pool.map((atom) => atom.id));

  return {
    id: row.id,
    goalReps: row.goalReps,
    completedAt: row.completedAt === null ? null : row.completedAt.toISOString(),
    reps: row.reps.flatMap((rep) => {
      const atom = atomSchema.parse(rep.atom);
      const drill = drillSchema.parse(rep.drill);
      if (!eligibleIds.has(atom.id)) return [];
      if (drill === 'assemble' && !(graph.edgesByParent.get(atom.id) ?? []).every(
        (edge) => eligibleIds.has(edge.childId),
      )) return [];

      const prompt = buildPrompt(drill, atom, pool, graph);
      return [{
        id: rep.id,
        position: rep.position,
        atom,
        skill: skillSchema.parse(rep.skill),
        drill,
        isNew: rep.isNew,
        choices: prompt.choices,
        slots: prompt.slots,
        candidates: prompt.candidates,
      }];
    }),
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, 71 tests in the package.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/session/session-service.ts apps/api/test/session-service.test.ts docs/superpowers/plans/2026-09-19-plan-2-scheduling-and-sessions.md
git commit -m "feat(api): start, resume and complete study sessions"
```

---

### Task 15: Rep commit service

The transactional heart of the plan: grade, reschedule, recompute unlocks, all or
nothing.

The user-row lock must be acquired before any rep, session, review-state, or
mastery read or write. Reuse `lockUserForSession(tx, userId)` inside the outer
transaction so submit, complete, and start serialize for one user. Use the
existing `Tx` signatures directly; no client casts are needed. Reject a
completed session and a queued target that has since become locked, including
an assembly drill whose child is now locked. Unknown and unowned references
share one not-found error. Keep already-answered separate. Use the same
15-second transaction wait and timeout as Task 14.

The speech test creates a synthetic rep because Plan 2 does not schedule audio
skills. First master the syllable's `hear` prerequisites so the target is
unlocked; the self-reported answer still adds zero verified successes. The
rollback test must fail after `saveSchedulerState` has written, then compare
both the full rep row and the full review-state row to their values before
submission. Also test concurrent duplicate answers, different reps for the
same `(atom, skill)`, and completion against submission.

**Files:**
- Create: `apps/api/src/session/rep-service.ts`
- Test: `apps/api/test/rep-service.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/rep-service.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { submitRep } from '../src/session/rep-service.js';
import { startSession } from '../src/session/session-service.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

async function repOfDrill(drill: string) {
  const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
  const rep = session.reps.find((candidate) => candidate.drill === drill);
  if (rep === undefined) throw new Error(`no ${drill} rep in the queue`);
  return { session, rep };
}

describe('submitRep', () => {
  it('grades a correct typed recall and schedules the atom forward', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('recall-text');

    const result = await submitRep(
      testDb,
      DEFAULT_USER_ID,
      session.id,
      rep.id,
      { answer: { kind: 'text', text: rep.atom.form } },
      NOW,
    );

    expect(result).toMatchObject({ correct: true, rating: 'good', provenance: 'verified' });

    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill },
    });
    expect(state.reps).toBe(1);
    expect(state.verifiedSuccesses).toBe(1);
    expect(state.dueAt?.getTime()).toBeGreaterThan(NOW.getTime());
  });

  it('grades a wrong answer as again and counts no success', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('recall-text');

    const result = await submitRep(
      testDb,
      DEFAULT_USER_ID,
      session.id,
      rep.id,
      { answer: { kind: 'text', text: 'definitely-wrong' } },
      NOW,
    );

    expect(result).toMatchObject({ correct: false, rating: 'again' });

    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill },
    });
    expect(state.verifiedSuccesses).toBe(0);
  });

  it('honours an effort hint on a correct answer', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('recall-text');

    const result = await submitRep(
      testDb,
      DEFAULT_USER_ID,
      session.id,
      rep.id,
      { answer: { kind: 'text', text: rep.atom.form }, effort: 'easy' },
      NOW,
    );

    expect(result.rating).toBe('easy');
  });

  it('marks the rep answered and records the day key', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('recall-text');

    await submitRep(
      testDb,
      DEFAULT_USER_ID,
      session.id,
      rep.id,
      { answer: { kind: 'text', text: rep.atom.form } },
      NOW,
    );

    const row = await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } });
    expect(row).toMatchObject({ status: 'answered', correct: true, provenance: 'verified' });
    expect(row.dayKey).toBe('2026-09-19');
    expect(row.answeredAt).not.toBeNull();
  });

  it('refuses to answer the same rep twice', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('recall-text');
    const payload = { answer: { kind: 'text' as const, text: rep.atom.form } };

    await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW);

    await expect(
      submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW),
    ).rejects.toThrow(/already answered/i);
  });

  it('refuses a rep that does not belong to the session', async () => {
    await loadFixture(testDb);
    const { rep } = await repOfDrill('recall-text');

    await expect(
      submitRep(
        testDb,
        DEFAULT_USER_ID,
        'session-that-does-not-exist',
        rep.id,
        { answer: { kind: 'text', text: rep.atom.form } },
        NOW,
      ),
    ).rejects.toThrow(/not found/i);
  });

  it('reports an atom that this rep just unlocked', async () => {
    await loadFixture(testDb);

    for (const atomId of ['stroke:shu', 'stroke:heng']) {
      await testDb.reviewState.create({
        data: {
          userId: DEFAULT_USER_ID,
          atomId,
          skill: 'write',
          verifiedSuccesses: 1,
          intervalDays: 3,
          dueAt: new Date(NOW.getTime() - 60_000),
        },
      });
    }

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const shu = session.reps.find((r) => r.atom.id === 'stroke:shu' && r.skill === 'write');
    const heng = session.reps.find((r) => r.atom.id === 'stroke:heng' && r.skill === 'write');
    if (shu === undefined || heng === undefined) throw new Error('expected both strokes due');

    await submitRep(
      testDb,
      DEFAULT_USER_ID,
      session.id,
      shu.id,
      { answer: { kind: 'text', text: shu.atom.form }, effort: 'easy' },
      NOW,
    );

    const result = await submitRep(
      testDb,
      DEFAULT_USER_ID,
      session.id,
      heng.id,
      { answer: { kind: 'text', text: heng.atom.form }, effort: 'easy' },
      NOW,
    );

    expect(result.newlyUnlocked.map((atom) => atom.id)).toContain('component:ri');
  });

  it('never lets a self-reported speech rep count toward mastery', async () => {
    await loadFixture(testDb);
    for (const atomId of ['initial:x', 'final:iang']) {
      await testDb.reviewState.create({
        data: { userId: DEFAULT_USER_ID, atomId, skill: 'hear', verifiedSuccesses: 2, intervalDays: 1 },
      });
    }
    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);

    const rep = await testDb.rep.create({
      data: {
        sessionId: session.id,
        position: 999,
        atomId: 'syllable:xiang3',
        skill: 'say',
        drill: 'say-speech',
      },
    });

    const result = await submitRep(
      testDb,
      DEFAULT_USER_ID,
      session.id,
      rep.id,
      { answer: { kind: 'speech', transcript: 'xiǎng' } },
      NOW,
    );

    expect(result).toMatchObject({ correct: true, provenance: 'self_reported' });

    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: 'syllable:xiang3', skill: 'say' },
    });
    expect(state.verifiedSuccesses).toBe(0);
  });

  it('rolls back a scheduler write when a later step fails', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('recall-text');
    const payload = { answer: { kind: 'text' as const, text: rep.atom.form } };
    const repBefore = await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } });
    const stateBefore = await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill,
        verifiedSuccesses: 1, dueAt: NOW },
    });

    vi.stubEnv('APP_TIMEZONE', 'Invalid/Zone');
    try {
      await expect(
        submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW),
      ).rejects.toThrow(RangeError);
    } finally {
      vi.unstubAllEnvs();
    }

    expect(await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).toEqual(repBefore);
    expect(await testDb.reviewState.findUnique({
      where: { userId_atomId_skill: {
        userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill,
      } },
    })).toEqual(stateBefore);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/session/rep-service.js`.

- [ ] **Step 3: Write the implementation**

`apps/api/src/session/rep-service.ts`:

```ts
import { atomSchema, drillSchema, skillSchema, type RepResult, type SubmitRep } from '@app/contracts';
import {
  computeNewlyUnlocked,
  deriveRating,
  gradeAnswer,
  isUnlocked,
  type ExpectedAnswer,
} from '@app/domain';
import { applyRating } from '@app/scheduler';
import type { Db } from '../db.js';
import { loadGraph, loadMasteryLookup } from '../graph/graph-repo.js';
import { loadSchedulerState, saveSchedulerState } from '../scheduler/review-state-repo.js';
import { dayKeyFor } from '../stats/stats-service.js';
import { lockUserForSession } from './session-service.js';

/**
 * Grades one rep and commits everything it implies in a single transaction: the
 * rep row, the scheduler state, and the unlock recomputation. A failure part way
 * through therefore leaves the rep unanswered rather than half-scheduled.
 */
export async function submitRep(
  db: Db,
  userId: string,
  sessionId: string,
  repId: string,
  submission: SubmitRep,
  now: Date,
): Promise<RepResult> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const rep = await tx.rep.findFirst({
      where: { id: repId, sessionId, session: { userId } },
      include: { atom: true, session: { select: { completedAt: true } } },
    });

    if (rep === null) throw new Error('rep not found');
    if (rep.session.completedAt !== null) throw new Error('session completed');
    if (rep.status !== 'pending') throw new Error('rep already answered');

    const atom = atomSchema.parse(rep.atom);
    const skill = skillSchema.parse(rep.skill);
    const drill = drillSchema.parse(rep.drill);
    const graph = await loadGraph(tx);
    const masteryBefore = await loadMasteryLookup(tx, userId);
    const wasUnlocked = (atomId: string) => isUnlocked(atomId, graph, masteryBefore);

    if (!wasUnlocked(atom.id) || (drill === 'assemble' &&
      (graph.edgesByParent.get(atom.id) ?? []).some((edge) => !wasUnlocked(edge.childId)))) {
      throw new Error('rep target is locked');
    }

    const expected: ExpectedAnswer = {
      drill,
      atomId: atom.id,
      form: atom.form,
      slots: (graph.edgesByParent.get(atom.id) ?? []).map((edge) => ({
        slotIndex: edge.slotIndex,
        atomId: edge.childId,
      })),
    };

    const outcome = gradeAnswer(expected, submission.answer);
    const rating = deriveRating(outcome.correct, submission.effort);

    const state = await loadSchedulerState(tx, userId, atom.id, skill, now);
    const verifiedDelta = outcome.correct && outcome.provenance === 'verified' ? 1 : 0;

    await saveSchedulerState(
      tx,
      userId,
      atom.id,
      skill,
      applyRating(state, rating, now),
      verifiedDelta,
    );

    await tx.rep.update({
      where: { id: repId },
      data: {
        status: 'answered',
        correct: outcome.correct,
        rating,
        provenance: outcome.provenance,
        answeredAt: now,
        dayKey: dayKeyFor(now),
      },
    });

    const masteryAfter = await loadMasteryLookup(tx, userId);
    const unlockedIds = computeNewlyUnlocked(atom.id, graph, masteryAfter, wasUnlocked);

    const unlockedRows =
      unlockedIds.length === 0
        ? []
        : await tx.atom.findMany({ where: { id: { in: unlockedIds } }, orderBy: { id: 'asc' } });

    return {
      correct: outcome.correct,
      rating,
      provenance: outcome.provenance,
      expected: outcome.expected,
      newlyUnlocked: unlockedRows.map((row) => atomSchema.parse(row)),
    };
  }, { maxWait: 15_000, timeout: 15_000 });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS. The original sketch is extended by the safety
regressions above, so use the reported test count rather than 70.

`loadGraph` and `loadMasteryLookup` already accept `Tx` in this branch.

- [ ] **Step 5: Commit**

```bash
git add apps/api
git commit -m "feat(api): grade, reschedule and recompute unlocks in one transaction"
```

---

### Task 16: Session and stats endpoints

Map unknown or unowned reps and sessions to their respective 404 codes, answered reps and closed or locked targets to distinct 409 codes, and malformed submissions to 400.
Repeated completion by the owner remains a successful 200 response.
A client-supplied correctness claim is stripped before grading, and the injected clock controls session, rep, and stats dates.

**Files:**
- Create: `apps/api/src/session/routes.ts`
- Create: `apps/api/src/stats/routes.ts`
- Modify: `apps/api/src/app.ts`
- Test: `apps/api/test/session-routes.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/session-routes.test.ts`:

```ts
import type { SessionView } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

function app(userId = DEFAULT_USER_ID) {
  return buildApp({ db: testDb, userId, now: () => NOW });
}

async function openSession() {
  const response = await app().inject({ method: 'POST', url: '/sessions' });
  expect(response.statusCode).toBe(201);
  return response.json() as SessionView;
}

function recallRep(session: SessionView) {
  const rep = session.reps.find((candidate) => candidate.drill === 'recall-text');
  if (rep === undefined) throw new Error('expected a recall rep');
  return rep;
}

describe('POST /sessions', () => {
  it('creates a session with a queue and the configured goal', async () => {
    await loadFixture(testDb);
    const session = await openSession();

    expect(session).toMatchObject({ goalReps: 40, completedAt: null });
    expect(session.reps.length).toBeGreaterThan(0);
    expect(session.reps[0]).toMatchObject({ id: expect.any(String), atom: { id: expect.any(String) } });
  });

  it('returns the open session with 201 instead of creating a second', async () => {
    await loadFixture(testDb);
    const first = await openSession();
    const second = await openSession();

    expect(second.id).toBe(first.id);
    expect(await testDb.session.count()).toBe(1);
  });
});

describe('GET /sessions/current', () => {
  it('returns 404 when no session is open', async () => {
    await loadFixture(testDb);
    const response = await app().inject({ method: 'GET', url: '/sessions/current' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: 'no_open_session' });
  });

  it('resumes only pending reps and respects user ownership', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const answer = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'text', text: rep.atom.form } },
    });
    expect(answer.statusCode).toBe(200);

    const response = await app().inject({ method: 'GET', url: '/sessions/current' });
    expect(response.statusCode).toBe(200);
    expect(response.json().id).toBe(session.id);
    expect(response.json().reps).toHaveLength(session.reps.length - 1);
    expect(response.json().reps.map((item: { id: string }) => item.id)).not.toContain(rep.id);

    await testDb.user.create({ data: { id: 'user:other' } });
    const unowned = await app('user:other').inject({ method: 'GET', url: '/sessions/current' });
    expect(unowned.statusCode).toBe(404);
    expect(unowned.json()).toEqual({ error: 'no_open_session' });
  });
});

describe('POST /sessions/:id/reps/:repId', () => {
  it('grades an answer using the injected clock and returns the result', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'text', text: rep.atom.form } },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      correct: true, rating: 'good', provenance: 'verified', expected: rep.atom.form,
      newlyUnlocked: expect.any(Array),
    });
    expect(await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).toMatchObject({
      answeredAt: NOW, dayKey: '2026-09-19',
    });
  });

  it('rejects a malformed answer with 400 without updating the rep', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'telepathy' } },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'invalid_answer' });
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('pending');
  });

  it('ignores a client-supplied correctness claim', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'text', text: 'wrong' }, correct: true },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ correct: false, rating: 'again' });
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).correct).toBe(false);
  });

  it('returns 409 for a rep already answered', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const url = `/sessions/${session.id}/reps/${rep.id}`;
    const payload = { answer: { kind: 'text', text: rep.atom.form } };
    expect((await app().inject({ method: 'POST', url, payload })).statusCode).toBe(200);

    const again = await app().inject({ method: 'POST', url, payload });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toEqual({ error: 'rep_answered' });
  });

  it('returns the same 404 for an unknown or unowned rep or session', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    await testDb.user.create({ data: { id: 'user:other' } });
    const payload = { answer: { kind: 'text', text: rep.atom.form } };

    for (const [userId, sessionId, repId] of [
      [DEFAULT_USER_ID, session.id, 'rep:missing'],
      [DEFAULT_USER_ID, 'session:missing', rep.id],
      ['user:other', session.id, rep.id],
    ]) {
      const response = await app(userId).inject({
        method: 'POST', url: `/sessions/${sessionId}/reps/${repId}`, payload,
      });
      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ error: 'rep_not_found' });
    }
  });

  it('returns 409 when the session is closed', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    expect((await app().inject({ method: 'POST', url: `/sessions/${session.id}/complete` })).statusCode).toBe(200);

    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'text', text: rep.atom.form } },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: 'session_completed' });
  });

  it('returns 409 when a queued target becomes locked', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    await testDb.composition.create({
      data: {
        parentId: rep.atom.id, childId: 'component:ri', slotIndex: 10,
        layout: 'left-right', requiredSkills: ['write'],
      },
    });

    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'text', text: rep.atom.form } },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: 'rep_locked' });
  });
});

describe('POST /sessions/:id/complete', () => {
  it('closes a session and allows its owner to repeat completion', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const url = `/sessions/${session.id}/complete`;
    const response = await app().inject({ method: 'POST', url });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'completed' });
    const current = await app().inject({ method: 'GET', url: '/sessions/current' });
    expect(current.statusCode).toBe(404);
    expect(current.json()).toEqual({ error: 'no_open_session' });
    const repeated = await app().inject({ method: 'POST', url });
    expect(repeated.statusCode).toBe(200);
    expect(repeated.json()).toEqual({ status: 'completed' });
  });

  it('returns the same 404 for unknown and unowned sessions', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    await testDb.user.create({ data: { id: 'user:other' } });

    for (const [userId, id] of [
      [DEFAULT_USER_ID, 'session:missing'],
      ['user:other', session.id],
    ]) {
      const response = await app(userId).inject({ method: 'POST', url: `/sessions/${id}/complete` });
      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ error: 'session_not_found' });
    }
    expect((await app().inject({ method: 'GET', url: '/sessions/current' })).json().id).toBe(session.id);
  });
});

describe('GET /stats', () => {
  it('reports the injected day, goal, and backlog shape', async () => {
    await loadFixture(testDb);
    const response = await app().inject({ method: 'GET', url: '/stats' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      dayKey: '2026-09-19', repsToday: 0, goalReps: 40, goalMet: false,
      streakDays: 0, overdueCount: 0, newBudget: 8,
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api exec vitest run test/session-routes.test.ts`
Expected: FAIL - all 14 endpoint tests receive 404 because the routes are not registered.

- [ ] **Step 3: Write the routes**

`apps/api/src/session/routes.ts`:

```ts
import { submitRepSchema } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { submitRep } from './rep-service.js';
import { completeSession, currentSession, startSession } from './session-service.js';

export interface SessionRouteDeps {
  db: Db;
  userId: string;
  now?: () => Date;
}

export function registerSessionRoutes(app: FastifyInstance, deps: SessionRouteDeps): void {
  const { db, userId } = deps;
  const clock = deps.now ?? (() => new Date());

  app.post('/sessions', async (_request, reply) => {
    return reply.code(201).send(await startSession(db, userId, clock()));
  });

  app.get('/sessions/current', async (_request, reply) => {
    const session = await currentSession(db, userId);
    if (session === null) return reply.code(404).send({ error: 'no_open_session' });
    return reply.send(session);
  });

  app.post('/sessions/:id/reps/:repId', async (request, reply) => {
    const { id, repId } = request.params as { id: string; repId: string };
    const submission = submitRepSchema.safeParse(request.body);
    if (!submission.success) return reply.code(400).send({ error: 'invalid_answer' });

    try {
      return reply.send(await submitRep(db, userId, id, repId, submission.data, clock()));
    } catch (error) {
      if (error instanceof Error) {
        switch (error.message) {
          case 'rep not found':
            return reply.code(404).send({ error: 'rep_not_found' });
          case 'rep already answered':
            return reply.code(409).send({ error: 'rep_answered' });
          case 'session completed':
            return reply.code(409).send({ error: 'session_completed' });
          case 'rep target is locked':
            return reply.code(409).send({ error: 'rep_locked' });
        }
      }
      throw error;
    }
  });

  app.post('/sessions/:id/complete', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      await completeSession(db, userId, id, clock());
      return reply.send({ status: 'completed' });
    } catch (error) {
      if (error instanceof Error && error.message === 'session not found') {
        return reply.code(404).send({ error: 'session_not_found' });
      }
      throw error;
    }
  });
}
```

`apps/api/src/stats/routes.ts`:

```ts
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { loadStats } from './stats-service.js';

export interface StatsRouteDeps {
  db: Db;
  userId: string;
  now?: () => Date;
}

export function registerStatsRoutes(app: FastifyInstance, deps: StatsRouteDeps): void {
  const clock = deps.now ?? (() => new Date());

  app.get('/stats', async (_request, reply) => {
    return reply.send(await loadStats(deps.db, deps.userId, clock()));
  });
}
```

Replace `apps/api/src/app.ts` with:

```ts
import Fastify, { type FastifyInstance } from 'fastify';
import type { Db } from './db.js';
import { registerGraphRoutes } from './graph/routes.js';
import { registerSessionRoutes } from './session/routes.js';
import { registerStatsRoutes } from './stats/routes.js';

export interface AppDeps {
  db: Db;
  userId: string;
  now?: () => Date;
}

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get('/health', async (_request, reply) => {
    await deps.db.$queryRaw`SELECT 1`;
    return reply.send({ status: 'ok' });
  });

  registerGraphRoutes(app, deps);
  registerSessionRoutes(app, deps);
  registerStatsRoutes(app, deps);

  return app;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, 98 tests in the package, including 14 Task 16 HTTP tests.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/session/routes.ts apps/api/src/stats/routes.ts apps/api/src/app.ts apps/api/test/session-routes.test.ts docs/superpowers/plans/2026-09-19-plan-2-scheduling-and-sessions.md
git commit -m "feat(api): expose session and stats endpoints"
```

---

### Task 17: The unlock journey, end to end over HTTP

The acceptance test for the whole plan: study the parts, watch the whole become
reachable, entirely through the API.

**Files:**
- Test: `apps/api/test/journey.test.ts`

- [ ] **Step 1: Write the test**

`apps/api/test/journey.test.ts`:

```ts
import type { Answer, AtomDetail, RepResult, RepView, SessionView, Stats } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const FIRST_DAY = new Date('2026-09-19T10:00:00.000Z');
const MAX_DAYS = 30;

type InjectResponse = Awaited<ReturnType<FastifyInstance['inject']>>;

function successfulJson<T>(response: InjectResponse, statusCode: number): T {
  expect(response.statusCode, response.body).toBe(statusCode);
  return response.json() as T;
}

function atDay(day: number): Date {
  return new Date(FIRST_DAY.getTime() + day * 24 * 60 * 60 * 1000);
}

function correctAnswerFor(rep: RepView, childrenByParent: Map<string, string[]>): Answer {
  if (rep.drill === 'recognize-choice') {
    expect(rep.choices.map((choice) => choice.id)).toContain(rep.atom.id);
    return { kind: 'choice', choiceId: rep.atom.id };
  }

  if (rep.drill === 'assemble') {
    const children = childrenByParent.get(rep.atom.id);
    if (children === undefined) throw new Error(`missing composition for ${rep.atom.id}`);
    return {
      kind: 'assembly',
      slots: rep.slots.map((slot) => {
        const atomId = children[slot.slotIndex];
        if (atomId === undefined) throw new Error(`missing slot ${slot.slotIndex} for ${rep.atom.id}`);
        return { slotIndex: slot.slotIndex, atomId };
      }),
    };
  }

  expect(rep.drill).toBe('recall-text');
  return { kind: 'text', text: rep.atom.form };
}

async function strokeProgress() {
  const rows = await testDb.reviewState.findMany({
    where: { userId: DEFAULT_USER_ID, atomId: { in: ['stroke:shu', 'stroke:heng'] } },
    select: { atomId: true, skill: true, verifiedSuccesses: true, intervalDays: true, dueAt: true },
    orderBy: [{ atomId: 'asc' }, { skill: 'asc' }],
  });
  return rows.map((row) => ({
    atom: `${row.atomId}/${row.skill}`,
    verifiedSuccesses: row.verifiedSuccesses,
    intervalDays: row.intervalDays,
    dueAt: row.dueAt?.toISOString() ?? null,
  }));
}

/** One fully answered HTTP session per day, with a bounded diagnostic trace. */
async function studyUntilOffered(targetAtomId: string) {
  const childrenByParent = new Map<string, string[]>();
  for (const edge of await testDb.composition.findMany({ orderBy: { slotIndex: 'asc' } })) {
    const children = childrenByParent.get(edge.parentId) ?? [];
    children[edge.slotIndex] = edge.childId;
    childrenByParent.set(edge.parentId, children);
  }

  const trace: unknown[] = [];
  const unlockEvents: string[] = [];
  for (let day = 0; day < MAX_DAYS; day += 1) {
    const now = atDay(day);
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => now });
    try {
      const session = successfulJson<SessionView>(
        await app.inject({ method: 'POST', url: '/sessions' }), 201,
      );
      expect(session.id).toEqual(expect.any(String));
      expect(session.completedAt).toBeNull();
      expect(session.reps).toEqual(expect.any(Array));
      trace.push({
        day, date: now.toISOString(),
        offerings: session.reps.map((rep) => `${rep.atom.id}/${rep.skill}`),
        strokes: await strokeProgress(),
      });

      if (session.reps.some((rep) => rep.atom.id === targetAtomId)) {
        return { day, session, unlockEvents };
      }

      for (const rep of session.reps) {
        const result = successfulJson<RepResult>(await app.inject({
          method: 'POST',
          url: `/sessions/${session.id}/reps/${rep.id}`,
          payload: { answer: correctAnswerFor(rep, childrenByParent), effort: 'easy' },
        }), 200);
        expect(result).toMatchObject({
          correct: true, rating: 'easy', provenance: 'verified',
          newlyUnlocked: expect.any(Array),
        });
        unlockEvents.push(...result.newlyUnlocked.map((atom) => atom.id));
      }

      const completion = successfulJson<{ status: string }>(
        await app.inject({ method: 'POST', url: `/sessions/${session.id}/complete` }), 200,
      );
      expect(completion).toEqual({ status: 'completed' });
    } finally {
      await app.close();
    }
  }

  throw new Error(`${targetAtomId} was not offered within ${MAX_DAYS} days. Trace: ${JSON.stringify(trace)}`);
}

describe('the compositional journey over HTTP', () => {
  it('offers only root atoms in the first session', async () => {
    await loadFixture(testDb);
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => FIRST_DAY });
    try {
      const session = successfulJson<SessionView>(
        await app.inject({ method: 'POST', url: '/sessions' }), 201,
      );
      const parents = new Set((await testDb.composition.findMany()).map((edge) => edge.parentId));
      expect(session.reps.length).toBeGreaterThan(0);
      expect(session.reps.every((rep) => !parents.has(rep.atom.id))).toBe(true);
      expect(session.reps.map((rep) => rep.atom.id)).not.toContain('component:ri');
      expect(session.reps.map((rep) => rep.atom.id)).not.toContain('character:ming');
    } finally {
      await app.close();
    }
  });

  it('offers component:ri after its strokes reach mastery', async () => {
    await loadFixture(testDb);
    const journey = await studyUntilOffered('component:ri');
    expect(journey.day).toBeLessThan(MAX_DAYS);
    expect(journey.session.reps.map((rep) => rep.atom.id)).toContain('component:ri');
    expect(journey.unlockEvents).toContain('component:ri');
    const writing = await testDb.reviewState.findMany({
      where: {
        userId: DEFAULT_USER_ID,
        atomId: { in: ['stroke:shu', 'stroke:heng'] },
        skill: 'write',
      },
    });
    expect(writing).toHaveLength(2);
    expect(writing.every((row) => row.verifiedSuccesses >= 2 && row.intervalDays >= 1)).toBe(true);
  }, 20_000);

  it('reports the component unlocked while the character remains locked', async () => {
    await loadFixture(testDb);
    const journey = await studyUntilOffered('component:ri');
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => atDay(journey.day) });
    try {
      const component = successfulJson<AtomDetail>(
        await app.inject({ method: 'GET', url: '/atoms/component:ri' }), 200,
      );
      const character = successfulJson<AtomDetail>(
        await app.inject({ method: 'GET', url: '/atoms/character:ming' }), 200,
      );
      expect(component).toMatchObject({ atom: { id: 'component:ri' }, unlocked: true });
      expect(component.parts.map((part) => part.atom.id).sort()).toEqual(['stroke:heng', 'stroke:shu']);
      expect(component.parts.every((part) => part.mastered)).toBe(true);
      expect(character).toMatchObject({ atom: { id: 'character:ming' }, unlocked: false });
    } finally {
      await app.close();
    }
  }, 20_000);

  it('records answered reps in HTTP stats', async () => {
    await loadFixture(testDb);
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => FIRST_DAY });
    try {
      const session = successfulJson<SessionView>(
        await app.inject({ method: 'POST', url: '/sessions' }), 201,
      );
      const rep = session.reps.find((candidate) => candidate.drill === 'recall-text');
      if (rep === undefined) throw new Error('expected a recall-text rep');
      const result = successfulJson<RepResult>(await app.inject({
        method: 'POST',
        url: `/sessions/${session.id}/reps/${rep.id}`,
        payload: { answer: { kind: 'text', text: rep.atom.form } },
      }), 200);
      expect(result).toMatchObject({ correct: true, rating: 'good', provenance: 'verified' });
      const stats = successfulJson<Stats>(await app.inject({ method: 'GET', url: '/stats' }), 200);
      expect(stats).toMatchObject({ dayKey: '2026-09-19', repsToday: 1 });
    } finally {
      await app.close();
    }
  });
});
```

- [ ] **Step 2: Run the test**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api exec vitest run test/journey.test.ts`
Expected: PASS, 4 tests.

The two tests that run `studyUntilOffered` allow 20 seconds of wall-clock time for
real HTTP and test-database work. The study loop still stops after 30 simulated days.

This test drives real scheduling, so it is the one most likely to need tuning. If
`studyUntilOffered` cannot reach `component:ri` within 30 simulated days, do NOT
relax the mastery bar or the graph rules. Report how far it got - which atoms
reached which `verifiedSuccesses` and `intervalDays` - because that says whether
the scheduler, the frontier query or the test's clock advance is at fault.

- [ ] **Step 3: Run the whole suite**

Run: `set -a && . ./.env && set +a && pnpm --filter @app/api test`
Expected: PASS, 102 tests in the package.

- [ ] **Step 4: Commit**

```bash
git add apps/api/test/journey.test.ts docs/superpowers/plans/2026-09-19-plan-2-scheduling-and-sessions.md
git commit -m "test(api): prove the unlock journey end to end over HTTP"
```

---

### Task 18: Full suite, container check and docs

**Files:**
- Modify: `.env.example`
- Modify: `docker/api.Dockerfile`
- Modify: `docker/compose.yml`
- Modify: `README.md`

- [x] **Step 1: Run every check**

Run: `set -a && . ./.env && set +a && pnpm test`
Observed: PASS across `@app/contracts` (15), `@app/domain` (58), `@app/scheduler` (9), `@app/api` (102).

Run: `pnpm typecheck`
Observed: no errors in any workspace.

- [x] **Step 2: Add the timezone setting to `.env.example` and forward it through Compose**

Append:

```
APP_TIMEZONE=UTC
```

Set `APP_TIMEZONE: ${APP_TIMEZONE:-UTC}` under the API service environment in `docker/compose.yml`.
Compose uses UTC unless `APP_TIMEZONE` is exported or the root `.env` is supplied with `--env-file .env`.

- [x] **Step 3: Teach the image about the new package**

The Dockerfile copies each workspace manifest individually before
`pnpm install --frozen-lockfile`, so the new package needs its own line. Add it
beside the existing manifest copies in `docker/api.Dockerfile`:

```dockerfile
COPY packages/scheduler/package.json packages/scheduler/
```

Run: `docker compose -f docker/compose.yml up -d --build`
Observed: image built with the frozen lockfile; the existing project database stayed running and healthy, and the API restarted successfully.

Check: `POST localhost:3000/sessions`
Observed: HTTP 201 JSON with an `id`, `goalReps` of 40 and 8 reps.

Check: `GET localhost:3000/stats`
Observed: HTTP 200 JSON carrying numeric `repsToday`, `goalReps`, `streakDays`, `overdueCount`, `newBudget`.

- [x] **Step 4: Update the README**

Replace the "What is not here yet" section with:

```markdown
## Studying

    curl -s -X POST localhost:3000/sessions          # start or resume a session
    curl -s localhost:3000/sessions/current          # resume after a reload
    curl -s localhost:3000/stats                     # day, goal, streak, backlog

Replace the two values below with IDs returned by `POST /sessions`, then answer a rep with a JSON body:

    session_id='paste-session-id'
    rep_id='paste-rep-id'
    curl -s -X POST -H 'Content-Type: application/json' \
      -d '{"answer":{"kind":"text","text":"日"},"effort":"easy"}' \
      "http://localhost:3000/sessions/$session_id/reps/$rep_id"

Other answer shapes include `{"answer":{"kind":"choice","choiceId":"component:ri"}}` and `{"answer":{"kind":"assembly","slots":[{"slotIndex":0,"atomId":"component:ri"}]}}`.
An optional `"effort":"hard"` or `"easy"` affects a correct answer's rating.
The server grades the payload; a client cannot claim it was right.

When the sitting is finished, close it even if its pending queue is empty:

    session_id='paste-session-id'
    curl -s -X POST "http://localhost:3000/sessions/$session_id/complete"

Answering every rep alone leaves the session open, so another start resumes that empty queue.
After completion, `POST /sessions` builds the next queue subject to the daily offer quota and due dates.

Scheduling is FSRS with fuzz disabled.
The queue persists as rep rows and resumes pending reps after a reload.
At most 8 new atom-skill pairs arrive per day, and new pairs stop once 60 eligible schedulable reviews are overdue.
Locked targets and assembly reps with locked children do not count toward that backlog.
The daily goal is 40 answered reps, and the study day is defined by `APP_TIMEZONE`.
Only `recognize`, `write`, and `assemble` are scheduled.

## What is not here yet

Plans 3 to 5 remain: the Python seeder that generates the real curriculum from
open datasets and Piper audio, the web client with its stroke canvas and assembly
drill, and the progress map.

Hearing and speaking drills await seeded audio.
The pinyin track cannot progress past its root atoms until Plan 3.
Speech grading exists and is tested, but its `self_reported` results cannot unlock an atom because browser speech recognition does not reliably verify tones.
```

- [x] **Step 5: Commit**

```bash
git add README.md .env.example docker/api.Dockerfile docker/compose.yml docs/superpowers/plans/2026-09-19-plan-2-scheduling-and-sessions.md
git commit -m "docs: document sessions, scheduling and the timezone setting"
```

---

## Plan 2 Acceptance

1. `pnpm test` passes with the counts above; `pnpm typecheck` is clean.
2. `POST /sessions` on a fresh database returns only root atoms, at most 8, with no `hear` or `say` drills.
3. A correct answer schedules the atom forward; a wrong answer rates `again` and does not increment `verifiedSuccesses`.
4. A speech rep is recorded `self_reported` and never increments `verifiedSuccesses`, so ASR cannot unlock anything.
5. The rep completing both strokes of 日 returns `newlyUnlocked` containing `component:ri`.
6. Studying through the API eventually offers `component:ri`; `GET /atoms/component:ri` then reports `unlocked: true` while `character:ming` stays locked.
7. `GET /stats` reports reps today, goal, streak and the throttled new-atom budget.
8. The containerized stack still builds and serves `/sessions` and `/stats`.

## Carried forward from Plan 1's review

Neither is in scope here; both are recorded so Plan 3 does not rediscover them.

- Postgres stores `layout`, `kind` and `track` as plain strings and `requiredSkills` as an unconstrained array, while the zod contracts restrict all four. Every service parses on read, but the Plan 3 seeder writes generated edges and must validate before insert, or the schema should gain database-level constraints.
- `compositionSchema` permits a self-referential edge, which would make an atom permanently unreachable: it would require its own mastery to unlock and cannot be practised while locked. Plan 3's seeder validation should reject it.

## Known rough edges in this plan

Stated so a reviewer does not have to find them.

- `buildPrompt` picks distractors deterministically by sorted id, so a recognize drill shows the same four options every time an atom appears. Good for tests, weak pedagogy. Varying them per rep belongs with the web client in Plan 4, where a shuffle can be seeded from the rep id.
- The assemble drill offers one required tile per edge plus two distractors, so a two-slot character presents four candidates even when both slots use the same atom. Once real characters arrive in Plan 3, the distractor count should scale with slot count.
- `submitRep` reloads the graph and the whole mastery lookup inside the transaction on every rep. Correct but O(graph) per answer; fine at 11 atoms, worth revisiting after Plan 3 grows the graph to several hundred.
- `loadStats` counts a streak by walking backwards one day at a time through an in-memory map built from every answered rep's day key. Fine at this scale, but it is a full scan of the rep table.
