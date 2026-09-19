# Plan 1: Foundation and Atom Graph - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the monorepo, database, and the atom graph engine that enforces "an atom is locked until every part is mastered", proven end to end against a hand-written fixture graph covering both the hanzi and pinyin tracks.

**Architecture:** Pure domain logic (`packages/domain`) has no database and no framework: it answers "is this atom unlocked" given a graph and a mastery lookup. `packages/contracts` holds zod schemas shared by API and web. `apps/api` (Fastify + Prisma) loads the graph from Postgres, applies the domain logic, and exposes read endpoints. Docker Compose runs Postgres now and the API by the end of the plan.

**Tech Stack:** pnpm workspaces, TypeScript 5.6 (ESM, strict), zod, Vitest, Fastify 5, Prisma 5, Postgres 16, Docker Compose, tsx.

**Source spec:** `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`

**Out of scope for this plan:** FSRS scheduling, session/queue building, grading, the Python seeder, and any web UI. `ReviewState` rows exist and are read, but nothing writes them yet except fixtures.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `pnpm-workspace.yaml`, `package.json`, `tsconfig.base.json` | Workspace wiring and shared compiler settings |
| `docker/compose.yml` | Postgres service, and later the API service |
| `docker/initdb/01-create-test-db.sql` | Creates the separate test database on first boot |
| `packages/contracts/src/atom.ts` | Zod schemas and types for atoms, compositions, skills, layouts |
| `packages/contracts/src/api.ts` | Zod schemas for API request/response payloads |
| `packages/domain/src/mastery.ts` | The mastery bar. Pure, no imports beyond contracts types |
| `packages/domain/src/graph.ts` | Graph construction, unlock rule, dependents walk. Pure |
| `apps/api/prisma/schema.prisma` | User, Atom, Composition, ReviewState |
| `apps/api/src/db.ts` | Prisma client singleton |
| `apps/api/src/graph/graph-repo.ts` | Loads the graph and mastery state out of Postgres |
| `apps/api/src/graph/routes.ts` | `GET /atoms/:id`, `GET /atoms` |
| `apps/api/src/app.ts` | Fastify app factory (no listen), used by tests |
| `apps/api/src/server.ts` | Process entrypoint that listens |
| `apps/api/src/fixtures/fixture-graph.ts` | The hand-written two-track fixture graph |
| `apps/api/src/fixtures/load-fixture.ts` | Idempotent loader script for the fixture |

---

### Task 1: Workspace skeleton

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.env.example`

- [ ] **Step 1: Create the root `package.json`**

```json
{
  "name": "chinese-atom-graph",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "pnpm -r test",
    "typecheck": "pnpm -r typecheck"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 2: Create `pnpm-workspace.yaml`**

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

- [ ] **Step 3: Create `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  }
}
```

- [ ] **Step 4: Create `.gitignore`**

```
node_modules/
dist/
.env
coverage/
audio/
*.log
```

- [ ] **Step 5: Create `.env.example`**

```
DATABASE_URL=postgresql://app:app@localhost:5434/chinese
TEST_DATABASE_URL=postgresql://app:app@localhost:5434/chinese_test
PORT=3000
```

- [ ] **Step 6: Install and verify**

Run: `pnpm install`
Expected: completes without error and creates `node_modules/` plus `pnpm-lock.yaml`.

Run: `pnpm exec tsc --version`
Expected: `Version 5.6.x`

- [ ] **Step 7: Commit**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json .gitignore .env.example pnpm-lock.yaml
git commit -m "chore: initialize pnpm workspace with shared TypeScript config"
```

---

### Task 2: Contracts package - atom and composition schemas

**Files:**
- Create: `packages/contracts/package.json`
- Create: `packages/contracts/tsconfig.json`
- Create: `packages/contracts/src/atom.ts`
- Create: `packages/contracts/src/index.ts`
- Test: `packages/contracts/test/atom.test.ts`

- [ ] **Step 1: Create the package manifest**

`packages/contracts/package.json`:

```json
{
  "name": "@app/contracts",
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
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

`packages/contracts/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "test"]
}
```

Run: `pnpm install`
Expected: adds `zod` under `packages/contracts/node_modules`.

- [ ] **Step 2: Write the failing test**

`packages/contracts/test/atom.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { atomSchema, compositionSchema } from '../src/index.js';

describe('atomSchema', () => {
  it('accepts a well-formed hanzi component', () => {
    const parsed = atomSchema.parse({
      id: 'component:ri',
      kind: 'component',
      track: 'hanzi',
      form: '日',
      label: 'sun',
      meaning: 'sun, day',
      pinyin: 'ri4',
      mnemonic: null,
    });

    expect(parsed.kind).toBe('component');
    expect(parsed.mnemonic).toBeNull();
  });

  it('defaults the optional descriptive fields to null', () => {
    const parsed = atomSchema.parse({
      id: 'stroke:heng',
      kind: 'stroke',
      track: 'hanzi',
      form: '一',
      label: 'heng',
    });

    expect(parsed.meaning).toBeNull();
    expect(parsed.pinyin).toBeNull();
    expect(parsed.mnemonic).toBeNull();
  });

  it('rejects an unknown kind', () => {
    expect(() =>
      atomSchema.parse({
        id: 'x',
        kind: 'sentence',
        track: 'hanzi',
        form: 'x',
        label: 'x',
      }),
    ).toThrow();
  });
});

describe('compositionSchema', () => {
  it('accepts an edge with required skills', () => {
    const parsed = compositionSchema.parse({
      parentId: 'character:ming',
      childId: 'component:ri',
      slotIndex: 0,
      layout: 'left-right',
      requiredSkills: ['recognize', 'write'],
    });

    expect(parsed.requiredSkills).toEqual(['recognize', 'write']);
  });

  it('rejects an edge with no required skills, because it could never gate anything', () => {
    expect(() =>
      compositionSchema.parse({
        parentId: 'character:ming',
        childId: 'component:ri',
        slotIndex: 0,
        layout: 'left-right',
        requiredSkills: [],
      }),
    ).toThrow();
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm --filter @app/contracts test`
Expected: FAIL - `Failed to resolve import "../src/index.js"`.

- [ ] **Step 4: Write the implementation**

`packages/contracts/src/atom.ts`:

```ts
import { z } from 'zod';

export const atomKindSchema = z.enum([
  'stroke',
  'component',
  'character',
  'initial',
  'final',
  'tone',
  'syllable',
]);
export type AtomKind = z.infer<typeof atomKindSchema>;

export const trackSchema = z.enum(['hanzi', 'pinyin']);
export type Track = z.infer<typeof trackSchema>;

export const skillSchema = z.enum(['recognize', 'write', 'assemble', 'hear', 'say']);
export type Skill = z.infer<typeof skillSchema>;

/**
 * How a parent arranges its children.
 * The first three mirror IDS operators for hanzi; the rest are structural slots
 * for stroke sequences and for pinyin syllables.
 */
export const layoutSchema = z.enum([
  'left-right',
  'top-bottom',
  'enclosure',
  'stroke-seq',
  'initial',
  'final',
  'tone',
]);
export type Layout = z.infer<typeof layoutSchema>;

export const atomSchema = z.object({
  id: z.string().min(1),
  kind: atomKindSchema,
  track: trackSchema,
  form: z.string().min(1),
  label: z.string().min(1),
  meaning: z.string().nullable().default(null),
  pinyin: z.string().nullable().default(null),
  mnemonic: z.string().nullable().default(null),
});
export type Atom = z.infer<typeof atomSchema>;

export const compositionSchema = z.object({
  parentId: z.string().min(1),
  childId: z.string().min(1),
  slotIndex: z.number().int().min(0),
  layout: layoutSchema,
  requiredSkills: z.array(skillSchema).min(1),
});
export type Composition = z.infer<typeof compositionSchema>;
```

`packages/contracts/src/index.ts`:

```ts
export * from './atom.js';
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter @app/contracts test`
Expected: PASS, 5 tests.

- [ ] **Step 6: Commit**

```bash
git add packages/contracts pnpm-lock.yaml
git commit -m "feat(contracts): add atom and composition schemas shared across the stack"
```

---

### Task 3: Domain package - the mastery bar

**Files:**
- Create: `packages/domain/package.json`
- Create: `packages/domain/tsconfig.json`
- Create: `packages/domain/src/mastery.ts`
- Create: `packages/domain/src/index.ts`
- Test: `packages/domain/test/mastery.test.ts`

- [ ] **Step 1: Create the package manifest**

`packages/domain/package.json`:

```json
{
  "name": "@app/domain",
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
    "@app/contracts": "workspace:*"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

`packages/domain/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "test"]
}
```

Run: `pnpm install`
Expected: links `@app/contracts` into `packages/domain/node_modules`.

- [ ] **Step 2: Write the failing test**

`packages/domain/test/mastery.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { meetsMasteryBar } from '../src/index.js';

describe('meetsMasteryBar', () => {
  it('is not met by a single success', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 1, intervalDays: 4 })).toBe(false);
  });

  it('is not met when the interval is still under a day, however many successes', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 9, intervalDays: 0.5 })).toBe(false);
  });

  it('is met at exactly two successes and a one day interval', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 2, intervalDays: 1 })).toBe(true);
  });

  it('is met comfortably past the bar', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 7, intervalDays: 30 })).toBe(true);
  });

  it('treats a never-reviewed atom as unmastered', () => {
    expect(meetsMasteryBar({ verifiedSuccesses: 0, intervalDays: 0 })).toBe(false);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm --filter @app/domain test`
Expected: FAIL - cannot resolve `../src/index.js`.

- [ ] **Step 4: Write the implementation**

`packages/domain/src/mastery.ts`:

```ts
/**
 * `verifiedSuccesses` counts only reps the server could verify.
 * Speech reps are self-reported and must never be counted here, or ASR
 * (which cannot hear tones) would unlock downstream atoms.
 */
export interface MasteryInput {
  verifiedSuccesses: number;
  intervalDays: number;
}

export const MASTERY_MIN_SUCCESSES = 2;
export const MASTERY_MIN_INTERVAL_DAYS = 1;

export function meetsMasteryBar(state: MasteryInput): boolean {
  return (
    state.verifiedSuccesses >= MASTERY_MIN_SUCCESSES &&
    state.intervalDays >= MASTERY_MIN_INTERVAL_DAYS
  );
}
```

`packages/domain/src/index.ts`:

```ts
export * from './mastery.js';
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter @app/domain test`
Expected: PASS, 5 tests.

- [ ] **Step 6: Commit**

```bash
git add packages/domain pnpm-lock.yaml
git commit -m "feat(domain): add the mastery bar used to gate unlocking"
```

---

### Task 4: Domain package - graph construction and the unlock rule

This is the core of the whole product. The test fixture deliberately covers both
tracks, because the central design claim is that one rule serves both.

**Files:**
- Create: `packages/domain/src/graph.ts`
- Modify: `packages/domain/src/index.ts`
- Create: `packages/domain/test/fixture.ts`
- Test: `packages/domain/test/graph.test.ts`

- [ ] **Step 1: Create the shared test fixture**

`packages/domain/test/fixture.ts`:

```ts
import type { Composition } from '@app/contracts';

/**
 * Two tracks, same shape:
 *   character:ming  <- component:ri + component:yue   (left-right)
 *   component:ri    <- stroke:shu + stroke:heng       (stroke-seq)
 *   syllable:xiang3 <- initial:x + final:iang + tone:3
 * Roots (strokes, initials, finals, tones) have no edges and are always unlocked.
 */
export const fixtureEdges: Composition[] = [
  {
    parentId: 'component:ri',
    childId: 'stroke:shu',
    slotIndex: 0,
    layout: 'stroke-seq',
    requiredSkills: ['write'],
  },
  {
    parentId: 'component:ri',
    childId: 'stroke:heng',
    slotIndex: 1,
    layout: 'stroke-seq',
    requiredSkills: ['write'],
  },
  {
    parentId: 'character:ming',
    childId: 'component:ri',
    slotIndex: 0,
    layout: 'left-right',
    requiredSkills: ['recognize', 'write'],
  },
  {
    parentId: 'character:ming',
    childId: 'component:yue',
    slotIndex: 1,
    layout: 'left-right',
    requiredSkills: ['recognize', 'write'],
  },
  {
    parentId: 'syllable:xiang3',
    childId: 'initial:x',
    slotIndex: 0,
    layout: 'initial',
    requiredSkills: ['hear'],
  },
  {
    parentId: 'syllable:xiang3',
    childId: 'final:iang',
    slotIndex: 1,
    layout: 'final',
    requiredSkills: ['hear'],
  },
  {
    parentId: 'syllable:xiang3',
    childId: 'tone:3',
    slotIndex: 2,
    layout: 'tone',
    requiredSkills: ['hear'],
  },
];

/** Builds an `IsMastered` lookup from a list of "atomId:skill" strings. */
export function masteredSet(pairs: string[]) {
  const set = new Set(pairs);
  return (atomId: string, skill: string) => set.has(`${atomId}:${skill}`);
}
```

- [ ] **Step 2: Write the failing test**

`packages/domain/test/graph.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildGraph, computeNewlyUnlocked, dependentsOf, isUnlocked } from '../src/index.js';
import { fixtureEdges, masteredSet } from './fixture.js';

const graph = buildGraph(fixtureEdges);

describe('isUnlocked', () => {
  it('unlocks an atom with no parts, which is how a fresh profile gets anything to do', () => {
    expect(isUnlocked('stroke:heng', graph, masteredSet([]))).toBe(true);
    expect(isUnlocked('initial:x', graph, masteredSet([]))).toBe(true);
  });

  it('locks a component until every one of its strokes is mastered at write', () => {
    const oneStroke = masteredSet(['stroke:shu:write']);
    expect(isUnlocked('component:ri', graph, oneStroke)).toBe(false);

    const bothStrokes = masteredSet(['stroke:shu:write', 'stroke:heng:write']);
    expect(isUnlocked('component:ri', graph, bothStrokes)).toBe(true);
  });

  it('locks a character until both components are mastered at every required skill', () => {
    const partial = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
    ]);
    expect(isUnlocked('character:ming', graph, partial)).toBe(false);

    const complete = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
      'component:yue:write',
    ]);
    expect(isUnlocked('character:ming', graph, complete)).toBe(true);
  });

  it('gates on the specific skill an edge requires, not on any mastery at all', () => {
    const wrongSkill = masteredSet([
      'component:ri:recognize',
      'component:ri:hear',
      'component:yue:recognize',
      'component:yue:hear',
    ]);
    expect(isUnlocked('character:ming', graph, wrongSkill)).toBe(false);
  });

  it('applies the identical rule to a pinyin syllable', () => {
    const twoOfThree = masteredSet(['initial:x:hear', 'final:iang:hear']);
    expect(isUnlocked('syllable:xiang3', graph, twoOfThree)).toBe(false);

    const allThree = masteredSet(['initial:x:hear', 'final:iang:hear', 'tone:3:hear']);
    expect(isUnlocked('syllable:xiang3', graph, allThree)).toBe(true);
  });
});

describe('dependentsOf', () => {
  it('lists the parents that a given atom feeds into', () => {
    expect(dependentsOf('stroke:heng', graph)).toEqual(['component:ri']);
    expect(dependentsOf('component:yue', graph)).toEqual(['character:ming']);
    expect(dependentsOf('character:ming', graph)).toEqual([]);
  });
});

describe('computeNewlyUnlocked', () => {
  it('reports a parent that the latest mastery just opened up', () => {
    const mastered = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
      'component:yue:write',
    ]);

    const unlocked = computeNewlyUnlocked('component:yue', graph, mastered, () => false);
    expect(unlocked).toEqual(['character:ming']);
  });

  it('does not re-report a parent that was already unlocked', () => {
    const mastered = masteredSet([
      'component:ri:recognize',
      'component:ri:write',
      'component:yue:recognize',
      'component:yue:write',
    ]);

    const unlocked = computeNewlyUnlocked(
      'component:yue',
      graph,
      mastered,
      (atomId) => atomId === 'character:ming',
    );
    expect(unlocked).toEqual([]);
  });

  it('reports nothing when the parent still has an unmastered sibling part', () => {
    const mastered = masteredSet(['component:yue:recognize', 'component:yue:write']);
    expect(computeNewlyUnlocked('component:yue', graph, mastered, () => false)).toEqual([]);
  });

  it('reports a parent only once even though the atom feeds several of its slots', () => {
    const selfEdges = buildGraph([
      {
        parentId: 'component:double',
        childId: 'stroke:heng',
        slotIndex: 0,
        layout: 'stroke-seq',
        requiredSkills: ['write'],
      },
      {
        parentId: 'component:double',
        childId: 'stroke:heng',
        slotIndex: 1,
        layout: 'stroke-seq',
        requiredSkills: ['write'],
      },
    ]);

    const mastered = masteredSet(['stroke:heng:write']);
    expect(computeNewlyUnlocked('stroke:heng', selfEdges, mastered, () => false)).toEqual([
      'component:double',
    ]);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm --filter @app/domain test`
Expected: FAIL - `buildGraph is not exported`.

- [ ] **Step 4: Write the implementation**

`packages/domain/src/graph.ts`:

```ts
import type { Composition, Skill } from '@app/contracts';

export interface Graph {
  edgesByParent: ReadonlyMap<string, readonly Composition[]>;
  edgesByChild: ReadonlyMap<string, readonly Composition[]>;
}

export type IsMastered = (atomId: string, skill: Skill) => boolean;
export type WasUnlocked = (atomId: string) => boolean;

export function buildGraph(edges: readonly Composition[]): Graph {
  const edgesByParent = new Map<string, Composition[]>();
  const edgesByChild = new Map<string, Composition[]>();

  for (const edge of edges) {
    const parentBucket = edgesByParent.get(edge.parentId) ?? [];
    parentBucket.push(edge);
    edgesByParent.set(edge.parentId, parentBucket);

    const childBucket = edgesByChild.get(edge.childId) ?? [];
    childBucket.push(edge);
    edgesByChild.set(edge.childId, childBucket);
  }

  return { edgesByParent, edgesByChild };
}

/**
 * An atom with no parts is a root and is always available.
 * Otherwise every part must be mastered at every skill its edge requires.
 */
export function isUnlocked(atomId: string, graph: Graph, isMastered: IsMastered): boolean {
  const edges = graph.edgesByParent.get(atomId);
  if (edges === undefined || edges.length === 0) return true;

  return edges.every((edge) =>
    edge.requiredSkills.every((skill) => isMastered(edge.childId, skill)),
  );
}

export function dependentsOf(atomId: string, graph: Graph): string[] {
  const edges = graph.edgesByChild.get(atomId) ?? [];
  return [...new Set(edges.map((edge) => edge.parentId))];
}

/**
 * Called after a rep changes one atom's mastery. Only that atom's dependents can
 * have changed state, so this never walks the whole graph.
 */
export function computeNewlyUnlocked(
  changedAtomId: string,
  graph: Graph,
  isMastered: IsMastered,
  wasUnlocked: WasUnlocked,
): string[] {
  return dependentsOf(changedAtomId, graph).filter(
    (parentId) => !wasUnlocked(parentId) && isUnlocked(parentId, graph, isMastered),
  );
}
```

Modify `packages/domain/src/index.ts` to:

```ts
export * from './mastery.js';
export * from './graph.js';
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter @app/domain test`
Expected: PASS, 15 tests total in the package.

- [ ] **Step 6: Commit**

```bash
git add packages/domain
git commit -m "feat(domain): add the graph unlock rule shared by both tracks"
```

---

### Task 5: Postgres via Docker Compose

**Files:**
- Create: `docker/compose.yml`
- Create: `docker/initdb/01-create-test-db.sql`

- [ ] **Step 1: Create the compose file**

`docker/compose.yml`:

```yaml
name: chinese-atom-graph

services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: chinese
    ports:
      - "127.0.0.1:5434:5432"
    volumes:
      - db-data:/var/lib/postgresql/data
      - ./initdb:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d chinese"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  db-data:
```

The port binds to `127.0.0.1` so the database is not exposed on the network.

- [ ] **Step 2: Create the test-database init script**

`docker/initdb/01-create-test-db.sql`:

```sql
CREATE DATABASE chinese_test;
```

- [ ] **Step 3: Start the database and verify both databases exist**

Run: `docker compose -f docker/compose.yml up -d db`
Expected: `Container chinese-atom-graph-db-1  Started`

Run: `docker compose -f docker/compose.yml exec db psql -U app -d chinese -c "\l" | grep chinese`
Expected: two rows, `chinese` and `chinese_test`.

- [ ] **Step 4: Commit**

```bash
git add docker
git commit -m "chore: add Postgres service with a separate test database"
```

---

### Task 6: API package skeleton and Prisma schema

**Files:**
- Create: `apps/api/package.json`
- Create: `apps/api/tsconfig.json`
- Create: `apps/api/prisma/schema.prisma`
- Create: `apps/api/src/db.ts`

- [ ] **Step 1: Create the package manifest**

`apps/api/package.json`:

```json
{
  "name": "@app/api",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "start": "tsx src/server.ts",
    "test": "vitest run",
    "typecheck": "tsc --noEmit",
    "migrate": "prisma migrate deploy",
    "migrate:dev": "prisma migrate dev",
    "generate": "prisma generate",
    "fixture": "tsx src/fixtures/load-fixture.ts"
  },
  "dependencies": {
    "@app/contracts": "workspace:*",
    "@app/domain": "workspace:*",
    "@prisma/client": "^5.20.0",
    "fastify": "^5.0.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/node": "^22.7.0",
    "prisma": "^5.20.0",
    "tsx": "^4.19.0",
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

`apps/api/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "types": ["node"]
  },
  "include": ["src", "test"]
}
```

Run: `pnpm install`
Expected: installs Fastify, Prisma, tsx.

- [ ] **Step 2: Write the Prisma schema**

`apps/api/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String        @id @default(cuid())
  createdAt    DateTime      @default(now())
  reviewStates ReviewState[]
}

/// Atom ids are deterministic strings such as "component:ri" or "syllable:xiang3",
/// so the seeder can re-run without creating duplicates.
model Atom {
  id       String  @id
  kind     String
  track    String
  form     String
  label    String
  meaning  String?
  pinyin   String?
  mnemonic String?

  parentEdges  Composition[] @relation("parent")
  childEdges   Composition[] @relation("child")
  reviewStates ReviewState[]

  @@index([kind])
  @@index([track])
}

model Composition {
  id             String   @id @default(cuid())
  parentId       String
  childId        String
  slotIndex      Int
  layout         String
  requiredSkills String[]

  parent Atom @relation("parent", fields: [parentId], references: [id], onDelete: Cascade)
  child  Atom @relation("child", fields: [childId], references: [id], onDelete: Cascade)

  @@unique([parentId, slotIndex])
  @@index([childId])
}

/// One row per (user, atom, skill). FSRS fields are written by Plan 2; this plan
/// only reads verifiedSuccesses and intervalDays to evaluate the mastery bar.
model ReviewState {
  id                String    @id @default(cuid())
  userId            String
  atomId            String
  skill             String
  stability         Float     @default(0)
  difficulty        Float     @default(0)
  intervalDays      Float     @default(0)
  dueAt             DateTime?
  reps              Int       @default(0)
  verifiedSuccesses Int       @default(0)
  lapses            Int       @default(0)
  updatedAt         DateTime  @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  atom Atom @relation(fields: [atomId], references: [id], onDelete: Cascade)

  @@unique([userId, atomId, skill])
  @@index([userId, dueAt])
}
```

- [ ] **Step 3: Create the migration**

Run: `cp .env.example .env`

Run: `pnpm --filter @app/api exec prisma migrate dev --name init`
Expected: creates `apps/api/prisma/migrations/<timestamp>_init/migration.sql` and prints `Your database is now in sync with your schema.`

- [ ] **Step 4: Apply the migration to the test database and verify**

Run: `DATABASE_URL="postgresql://app:app@localhost:5434/chinese_test" pnpm --filter @app/api exec prisma migrate deploy`
Expected: `All migrations have been successfully applied.`

Run: `docker compose -f docker/compose.yml exec db psql -U app -d chinese -c "\dt"`
Expected: tables `User`, `Atom`, `Composition`, `ReviewState`, `_prisma_migrations`.

- [ ] **Step 5: Create the Prisma client singleton**

`apps/api/src/db.ts`:

```ts
import { PrismaClient } from '@prisma/client';

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  return new PrismaClient(
    databaseUrl ? { datasources: { db: { url: databaseUrl } } } : undefined,
  );
}

export type Db = PrismaClient;
```

- [ ] **Step 6: Commit**

```bash
git add apps/api pnpm-lock.yaml
git commit -m "feat(api): add Prisma schema for atoms, compositions and review state"
```

---

### Task 7: Fixture graph and idempotent loader

The fixture is the two-track graph from Task 4 plus the atom rows themselves, so
the API has real data to serve long before the Python seeder exists.

**Files:**
- Create: `apps/api/src/fixtures/fixture-graph.ts`
- Create: `apps/api/src/fixtures/load-fixture.ts`
- Create: `apps/api/vitest.config.ts`
- Create: `apps/api/test/db-helper.ts`
- Test: `apps/api/test/load-fixture.test.ts`

- [ ] **Step 1: Create the Vitest config and database helper**

`apps/api/vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    pool: 'forks',
    fileParallelism: false,
    setupFiles: ['./test/db-helper.ts'],
  },
});
```

`apps/api/test/db-helper.ts`:

```ts
import { afterAll, beforeEach } from 'vitest';
import { createPrismaClient } from '../src/db.js';

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error('TEST_DATABASE_URL must be set to run API tests');
}

export const testDb = createPrismaClient(url);

beforeEach(async () => {
  await testDb.$executeRawUnsafe(
    'TRUNCATE TABLE "ReviewState", "Composition", "Atom", "User" RESTART IDENTITY CASCADE',
  );
});

afterAll(async () => {
  await testDb.$disconnect();
});
```

Note: the test scripts need `TEST_DATABASE_URL` in the environment. Load `.env`
before running tests, for example `set -a && . ./.env && set +a` on a POSIX shell,
or the PowerShell equivalent on Windows.

- [ ] **Step 2: Write the failing test**

`apps/api/test/load-fixture.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { testDb } from './db-helper.js';

describe('loadFixture', () => {
  it('inserts the two-track fixture graph', async () => {
    await loadFixture(testDb);

    expect(await testDb.atom.count()).toBe(11);
    expect(await testDb.composition.count()).toBe(7);
  });

  it('is idempotent, so re-running the loader never duplicates atoms', async () => {
    await loadFixture(testDb);
    await loadFixture(testDb);

    expect(await testDb.atom.count()).toBe(11);
    expect(await testDb.composition.count()).toBe(7);
  });

  it('creates exactly one default user', async () => {
    await loadFixture(testDb);
    await loadFixture(testDb);

    expect(await testDb.user.count()).toBe(1);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/fixtures/load-fixture.js`.

- [ ] **Step 4: Write the implementation**

`apps/api/src/fixtures/fixture-graph.ts`:

```ts
import type { Atom, Composition } from '@app/contracts';

export const DEFAULT_USER_ID = 'user:default';

export const fixtureAtoms: Atom[] = [
  { id: 'stroke:heng', kind: 'stroke', track: 'hanzi', form: '一', label: 'heng', meaning: 'horizontal stroke', pinyin: null, mnemonic: null },
  { id: 'stroke:shu', kind: 'stroke', track: 'hanzi', form: '丨', label: 'shu', meaning: 'vertical stroke', pinyin: null, mnemonic: null },
  { id: 'stroke:pie', kind: 'stroke', track: 'hanzi', form: '丿', label: 'pie', meaning: 'left-falling stroke', pinyin: null, mnemonic: null },
  { id: 'component:ri', kind: 'component', track: 'hanzi', form: '日', label: 'sun', meaning: 'sun, day', pinyin: 'ri4', mnemonic: null },
  { id: 'component:yue', kind: 'component', track: 'hanzi', form: '月', label: 'moon', meaning: 'moon, month', pinyin: 'yue4', mnemonic: null },
  { id: 'character:ming', kind: 'character', track: 'hanzi', form: '明', label: 'bright', meaning: 'bright, clear', pinyin: 'ming2', mnemonic: null },
  { id: 'initial:x', kind: 'initial', track: 'pinyin', form: 'x', label: 'initial x', meaning: null, pinyin: 'x', mnemonic: null },
  { id: 'final:iang', kind: 'final', track: 'pinyin', form: 'iang', label: 'final iang', meaning: null, pinyin: 'iang', mnemonic: null },
  { id: 'tone:3', kind: 'tone', track: 'pinyin', form: 'v', label: 'third tone', meaning: 'dipping tone', pinyin: null, mnemonic: null },
  { id: 'tone:2', kind: 'tone', track: 'pinyin', form: '/', label: 'second tone', meaning: 'rising tone', pinyin: null, mnemonic: null },
  { id: 'syllable:xiang3', kind: 'syllable', track: 'pinyin', form: 'xiǎng', label: 'xiang3', meaning: null, pinyin: 'xiang3', mnemonic: null },
];

/**
 * Note: syllable:xiang3 is wired to only two of its three parts here, and
 * component:yue to a single stroke. That keeps several atoms locked on a fresh
 * database, which is what the route tests in Task 9 assert against.
 */
export const fixtureEdges: Composition[] = [
  { parentId: 'component:ri', childId: 'stroke:shu', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] },
  { parentId: 'component:ri', childId: 'stroke:heng', slotIndex: 1, layout: 'stroke-seq', requiredSkills: ['write'] },
  { parentId: 'component:yue', childId: 'stroke:pie', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] },
  { parentId: 'character:ming', childId: 'component:ri', slotIndex: 0, layout: 'left-right', requiredSkills: ['recognize', 'write'] },
  { parentId: 'character:ming', childId: 'component:yue', slotIndex: 1, layout: 'left-right', requiredSkills: ['recognize', 'write'] },
  { parentId: 'syllable:xiang3', childId: 'initial:x', slotIndex: 0, layout: 'initial', requiredSkills: ['hear'] },
  { parentId: 'syllable:xiang3', childId: 'final:iang', slotIndex: 1, layout: 'final', requiredSkills: ['hear'] },
];
```

`apps/api/src/fixtures/load-fixture.ts`:

```ts
import type { Db } from '../db.js';
import { createPrismaClient } from '../db.js';
import { DEFAULT_USER_ID, fixtureAtoms, fixtureEdges } from './fixture-graph.js';

export async function loadFixture(db: Db): Promise<void> {
  await db.user.upsert({
    where: { id: DEFAULT_USER_ID },
    update: {},
    create: { id: DEFAULT_USER_ID },
  });

  for (const atom of fixtureAtoms) {
    await db.atom.upsert({ where: { id: atom.id }, update: atom, create: atom });
  }

  for (const edge of fixtureEdges) {
    await db.composition.upsert({
      where: { parentId_slotIndex: { parentId: edge.parentId, slotIndex: edge.slotIndex } },
      update: edge,
      create: edge,
    });
  }
}

const isEntrypoint = process.argv[1]?.endsWith('load-fixture.ts') ?? false;
if (isEntrypoint) {
  const db = createPrismaClient();
  await loadFixture(db);
  await db.$disconnect();
  console.log(`Loaded ${fixtureAtoms.length} atoms and ${fixtureEdges.length} edges.`);
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter @app/api test`
Expected: PASS, 3 tests.

- [ ] **Step 6: Load the fixture into the dev database**

Run: `pnpm --filter @app/api fixture`
Expected: `Loaded 11 atoms and 7 edges.`

- [ ] **Step 7: Commit**

```bash
git add apps/api
git commit -m "feat(api): add an idempotent two-track fixture graph loader"
```

---

### Task 8: Graph repository - load the graph and mastery state from Postgres

**Files:**
- Create: `apps/api/src/graph/graph-repo.ts`
- Test: `apps/api/test/graph-repo.test.ts`

- [ ] **Step 1: Write the failing test**

`apps/api/test/graph-repo.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isUnlocked } from '@app/domain';
import { loadGraph, loadMasteryLookup } from '../src/graph/graph-repo.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

async function setMastery(
  atomId: string,
  skill: string,
  verifiedSuccesses: number,
  intervalDays: number,
) {
  await testDb.reviewState.create({
    data: { userId: DEFAULT_USER_ID, atomId, skill, verifiedSuccesses, intervalDays },
  });
}

describe('loadGraph', () => {
  it('rebuilds the composition edges out of the database', async () => {
    await loadFixture(testDb);
    const graph = await loadGraph(testDb);

    expect(graph.edgesByParent.get('character:ming')?.length).toBe(2);
    expect(graph.edgesByChild.get('stroke:heng')?.length).toBe(1);
  });
});

describe('loadMasteryLookup', () => {
  it('reports an atom above the bar as mastered', async () => {
    await loadFixture(testDb);
    await setMastery('stroke:shu', 'write', 3, 6);

    const isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isMastered('stroke:shu', 'write')).toBe(true);
  });

  it('reports an atom below the interval bar as not mastered', async () => {
    await loadFixture(testDb);
    await setMastery('stroke:shu', 'write', 5, 0.2);

    const isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isMastered('stroke:shu', 'write')).toBe(false);
  });

  it('reports an atom with no review row as not mastered', async () => {
    await loadFixture(testDb);

    const isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isMastered('stroke:shu', 'write')).toBe(false);
  });

  it('drives the unlock rule end to end against real rows', async () => {
    await loadFixture(testDb);
    await setMastery('stroke:shu', 'write', 2, 1);

    const graph = await loadGraph(testDb);
    let isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isUnlocked('component:ri', graph, isMastered)).toBe(false);

    await setMastery('stroke:heng', 'write', 2, 1);
    isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isUnlocked('component:ri', graph, isMastered)).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/graph/graph-repo.js`.

- [ ] **Step 3: Write the implementation**

`apps/api/src/graph/graph-repo.ts`:

```ts
import { compositionSchema, type Skill } from '@app/contracts';
import { buildGraph, meetsMasteryBar, type Graph, type IsMastered } from '@app/domain';
import type { Db } from '../db.js';

export async function loadGraph(db: Db): Promise<Graph> {
  const rows = await db.composition.findMany({
    orderBy: [{ parentId: 'asc' }, { slotIndex: 'asc' }],
  });

  const edges = rows.map((row) =>
    compositionSchema.parse({
      parentId: row.parentId,
      childId: row.childId,
      slotIndex: row.slotIndex,
      layout: row.layout,
      requiredSkills: row.requiredSkills,
    }),
  );

  return buildGraph(edges);
}

/**
 * Loads every review row for the user once and returns a synchronous lookup,
 * so the unlock rule stays a pure function with no database access inside it.
 */
export async function loadMasteryLookup(db: Db, userId: string): Promise<IsMastered> {
  const rows = await db.reviewState.findMany({
    where: { userId },
    select: { atomId: true, skill: true, verifiedSuccesses: true, intervalDays: true },
  });

  const mastered = new Set<string>();
  for (const row of rows) {
    if (meetsMasteryBar(row)) {
      mastered.add(`${row.atomId}:${row.skill}`);
    }
  }

  return (atomId: string, skill: Skill) => mastered.has(`${atomId}:${skill}`);
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter @app/api test`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add apps/api
git commit -m "feat(api): load the atom graph and mastery lookup from Postgres"
```

---

### Task 9: Read endpoints for atoms

**Files:**
- Create: `packages/contracts/src/api.ts`
- Modify: `packages/contracts/src/index.ts`
- Create: `apps/api/src/graph/routes.ts`
- Create: `apps/api/src/app.ts`
- Test: `apps/api/test/routes.test.ts`

- [ ] **Step 1: Add the API payload schemas**

`packages/contracts/src/api.ts`:

```ts
import { z } from 'zod';
import { atomSchema, layoutSchema, skillSchema } from './atom.js';

export const atomStatusSchema = z.enum(['unlocked', 'locked', 'all']);
export type AtomStatus = z.infer<typeof atomStatusSchema>;

export const atomPartSchema = z.object({
  atom: atomSchema,
  slotIndex: z.number().int().min(0),
  layout: layoutSchema,
  requiredSkills: z.array(skillSchema).min(1),
  mastered: z.boolean(),
});
export type AtomPart = z.infer<typeof atomPartSchema>;

export const atomDetailSchema = z.object({
  atom: atomSchema,
  unlocked: z.boolean(),
  parts: z.array(atomPartSchema),
});
export type AtomDetail = z.infer<typeof atomDetailSchema>;

export const atomListQuerySchema = z.object({
  status: atomStatusSchema.default('all'),
});

export const atomListResponseSchema = z.object({
  atoms: z.array(z.object({ atom: atomSchema, unlocked: z.boolean() })),
});
export type AtomListResponse = z.infer<typeof atomListResponseSchema>;
```

Modify `packages/contracts/src/index.ts` to:

```ts
export * from './atom.js';
export * from './api.js';
```

- [ ] **Step 2: Write the failing test**

`apps/api/test/routes.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

function app() {
  return buildApp({ db: testDb, userId: DEFAULT_USER_ID });
}

async function master(atomId: string, skill: string) {
  await testDb.reviewState.create({
    data: { userId: DEFAULT_USER_ID, atomId, skill, verifiedSuccesses: 2, intervalDays: 1 },
  });
}

describe('GET /health', () => {
  it('reports ok when the database answers', async () => {
    const response = await app().inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });
});

describe('GET /atoms/:id', () => {
  it('returns a root atom as unlocked with no parts', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms/stroke:heng' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      atom: { id: 'stroke:heng', kind: 'stroke' },
      unlocked: true,
      parts: [],
    });
  });

  it('returns a character as locked, with its parts and their mastery flags', async () => {
    await loadFixture(testDb);
    await master('component:ri', 'recognize');

    const response = await app().inject({ method: 'GET', url: '/atoms/character:ming' });
    const body = response.json();

    expect(body.unlocked).toBe(false);
    expect(body.parts).toHaveLength(2);
    expect(body.parts[0]).toMatchObject({
      atom: { id: 'component:ri' },
      slotIndex: 0,
      layout: 'left-right',
      mastered: false,
    });
  });

  it('flips to unlocked once every part is mastered at every required skill', async () => {
    await loadFixture(testDb);
    await master('component:ri', 'recognize');
    await master('component:ri', 'write');
    await master('component:yue', 'recognize');
    await master('component:yue', 'write');

    const response = await app().inject({ method: 'GET', url: '/atoms/character:ming' });

    expect(response.json().unlocked).toBe(true);
  });

  it('returns 404 for an unknown atom', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms/character:nope' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: 'atom_not_found' });
  });
});

describe('GET /atoms', () => {
  it('returns only unlocked atoms when asked, which for a fresh profile is the roots', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms?status=unlocked' });
    const ids = response.json().atoms.map((entry: { atom: { id: string } }) => entry.atom.id);

    expect(ids.sort()).toEqual(
      ['final:iang', 'initial:x', 'stroke:heng', 'stroke:pie', 'stroke:shu', 'tone:2', 'tone:3'].sort(),
    );
  });

  it('returns only locked atoms when asked', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms?status=locked' });
    const ids = response.json().atoms.map((entry: { atom: { id: string } }) => entry.atom.id);

    expect(ids.sort()).toEqual(
      ['character:ming', 'component:ri', 'component:yue', 'syllable:xiang3'].sort(),
    );
  });

  it('returns every atom by default', async () => {
    await loadFixture(testDb);

    const response = await app().inject({ method: 'GET', url: '/atoms' });

    expect(response.json().atoms).toHaveLength(11);
  });

  it('rejects an unknown status with 400', async () => {
    const response = await app().inject({ method: 'GET', url: '/atoms?status=maybe' });

    expect(response.statusCode).toBe(400);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm --filter @app/api test`
Expected: FAIL - cannot resolve `../src/app.js`.

- [ ] **Step 4: Write the routes**

`apps/api/src/graph/routes.ts`:

```ts
import {
  atomListQuerySchema,
  atomSchema,
  type AtomDetail,
  type AtomListResponse,
} from '@app/contracts';
import { isUnlocked } from '@app/domain';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';
import { loadGraph, loadMasteryLookup } from './graph-repo.js';

export interface GraphRouteDeps {
  db: Db;
  userId: string;
}

export function registerGraphRoutes(app: FastifyInstance, deps: GraphRouteDeps): void {
  const { db, userId } = deps;

  app.get('/atoms/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const row = await db.atom.findUnique({ where: { id } });
    if (row === null) {
      return reply.code(404).send({ error: 'atom_not_found' });
    }

    const [graph, isMastered] = await Promise.all([
      loadGraph(db),
      loadMasteryLookup(db, userId),
    ]);

    const edges = [...(graph.edgesByParent.get(id) ?? [])];
    const childRows = await db.atom.findMany({
      where: { id: { in: edges.map((edge) => edge.childId) } },
    });
    const childById = new Map(childRows.map((child) => [child.id, child]));

    const detail: AtomDetail = {
      atom: atomSchema.parse(row),
      unlocked: isUnlocked(id, graph, isMastered),
      parts: edges.map((edge) => ({
        atom: atomSchema.parse(childById.get(edge.childId)),
        slotIndex: edge.slotIndex,
        layout: edge.layout,
        requiredSkills: edge.requiredSkills,
        mastered: edge.requiredSkills.every((skill) => isMastered(edge.childId, skill)),
      })),
    };

    return reply.send(detail);
  });

  app.get('/atoms', async (request, reply) => {
    const query = atomListQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ error: 'invalid_query' });
    }

    const [rows, graph, isMastered] = await Promise.all([
      db.atom.findMany({ orderBy: { id: 'asc' } }),
      loadGraph(db),
      loadMasteryLookup(db, userId),
    ]);

    const all = rows.map((row) => ({
      atom: atomSchema.parse(row),
      unlocked: isUnlocked(row.id, graph, isMastered),
    }));

    const status = query.data.status;
    const atoms =
      status === 'all' ? all : all.filter((entry) => entry.unlocked === (status === 'unlocked'));

    const response: AtomListResponse = { atoms };
    return reply.send(response);
  });
}
```

`apps/api/src/app.ts`:

```ts
import Fastify, { type FastifyInstance } from 'fastify';
import type { Db } from './db.js';
import { registerGraphRoutes } from './graph/routes.js';

export interface AppDeps {
  db: Db;
  userId: string;
}

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get('/health', async (_request, reply) => {
    await deps.db.$queryRaw`SELECT 1`;
    return reply.send({ status: 'ok' });
  });

  registerGraphRoutes(app, deps);

  return app;
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter @app/api test`
Expected: PASS, 17 tests.

- [ ] **Step 6: Commit**

```bash
git add apps/api packages/contracts
git commit -m "feat(api): expose atom detail and atom list endpoints with unlock status"
```

---

### Task 10: Server entrypoint and API container

**Files:**
- Create: `apps/api/src/server.ts`
- Create: `docker/api.Dockerfile`
- Modify: `docker/compose.yml`

- [ ] **Step 1: Write the entrypoint**

`apps/api/src/server.ts`:

```ts
import { buildApp } from './app.js';
import { createPrismaClient } from './db.js';
import { DEFAULT_USER_ID } from './fixtures/fixture-graph.js';

const port = Number(process.env.PORT ?? 3000);
const db = createPrismaClient();
const app = buildApp({ db, userId: DEFAULT_USER_ID });

await app.listen({ port, host: '0.0.0.0' });
console.log(`api listening on ${port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await app.close();
    await db.$disconnect();
    process.exit(0);
  });
}
```

- [ ] **Step 2: Verify it runs locally**

Start the API in one terminal: `pnpm --filter @app/api start`

In another terminal run: `curl -s localhost:3000/health`
Expected: `{"status":"ok"}`

Run: `curl -s "localhost:3000/atoms?status=unlocked" | head -c 120`
Expected: JSON beginning `{"atoms":[{"atom":{"id":"final:iang"`

Stop the API before continuing.

- [ ] **Step 3: Create `.dockerignore` at the repository root**

The build context is the repo root, and pnpm's `node_modules` are symlinks into a
host-absolute store. Copying them into the image shadows the correct Linux install
and breaks `prisma generate`, so they must be excluded.

```
**/node_modules
.git
.env
audio
coverage
dist
*.log
```

- [ ] **Step 4: Write the Dockerfile**

`docker/api.Dockerfile`:

```dockerfile
FROM node:22-alpine

# Prisma's schema engine needs OpenSSL, and probes for it by running the openssl
# CLI. node:22-alpine ships neither the CLI nor the 1.1 compat libs, so without
# this Prisma guesses openssl-1.1.x and the engine fails to load at startup.
RUN apk add --no-cache openssl

RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/domain/package.json packages/domain/
COPY apps/api/package.json apps/api/

RUN pnpm install --frozen-lockfile

COPY packages packages
COPY apps/api apps/api

RUN pnpm --filter @app/api exec prisma generate

EXPOSE 3000
CMD ["sh", "-c", "pnpm --filter @app/api migrate && pnpm --filter @app/api start"]
```

- [ ] **Step 5: Add the API service to compose**

Add to `docker/compose.yml` under `services`, after the `db` service:

```yaml
  api:
    build:
      context: ..
      dockerfile: docker/api.Dockerfile
    restart: unless-stopped
    environment:
      DATABASE_URL: postgresql://app:app@db:5432/chinese
      PORT: "3000"
    ports:
      - "127.0.0.1:3000:3000"
    depends_on:
      db:
        condition: service_healthy
```

- [ ] **Step 6: Verify the full stack comes up**

Run: `docker compose -f docker/compose.yml up -d --build`
Expected: both `db` and `api` reach running state.

Run: `curl -s localhost:3000/health`
Expected: `{"status":"ok"}`

Run: `docker compose -f docker/compose.yml exec api pnpm --filter @app/api fixture`
Expected: `Loaded 11 atoms and 7 edges.`

Run: `curl -s "localhost:3000/atoms/character:ming"`
Expected: JSON with `"unlocked":false` and two entries in `parts`.

- [ ] **Step 7: Commit**

```bash
git add apps/api/src/server.ts docker
git commit -m "feat(api): add server entrypoint and containerize the API service"
```

---

### Task 11: Full-suite green and README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Run every check**

Run: `pnpm test`
Expected: PASS across `@app/contracts` (5), `@app/domain` (15), `@app/api` (17).

Run: `pnpm typecheck`
Expected: no errors in any workspace.

- [ ] **Step 2: Write the README**

`README.md`:

```markdown
# Compositional Mandarin Learning App

A self-hosted Mandarin trainer whose curriculum is a prerequisite graph rather than a
lesson list. Strokes and components compose characters; initials, finals and tones
compose syllables. An atom stays locked until every one of its parts is mastered.

Design: `docs/superpowers/specs/2026-09-18-chinese-atom-graph-design.md`
Plans: `docs/superpowers/plans/`

## Requirements

Docker, Node 22, pnpm 9.

## Setup

    cp .env.example .env
    pnpm install
    docker compose -f docker/compose.yml up -d db
    pnpm --filter @app/api migrate:dev
    pnpm --filter @app/api fixture

## Run

    pnpm --filter @app/api dev                           # API on http://localhost:3000
    docker compose -f docker/compose.yml up -d --build   # full stack in containers

## Test

    pnpm test                         # every workspace
    pnpm --filter @app/domain test    # pure unlock logic, no database needed
    pnpm --filter @app/api test       # requires TEST_DATABASE_URL and a running db

Run a single test file:

    pnpm --filter @app/api exec vitest run test/routes.test.ts

## Layout

| Path | Purpose |
| --- | --- |
| `packages/contracts` | zod schemas shared by API and web |
| `packages/domain` | pure unlock and mastery logic, no I/O |
| `apps/api` | Fastify + Prisma service |
| `docker` | compose topology and images |
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: add README covering setup, run and test commands"
```

---

## Plan 1 Acceptance

Plan 1 is done when all of the following hold:

1. `pnpm test` passes with the counts above and `pnpm typecheck` is clean.
2. `docker compose -f docker/compose.yml up -d --build` yields a healthy `/health`.
3. `GET /atoms?status=unlocked` on a fresh database returns only root atoms: strokes, initials, finals, tones.
4. `GET /atoms/character:ming` reports `unlocked: false` until all four `(component, skill)` pairs are mastered, then `true`.
5. The identical rule produces the identical behaviour for `syllable:xiang3`, proving one engine serves both tracks.

## Roadmap - Remaining Plans

Each is written as its own plan document when the previous one lands.

| Plan | Scope | Key risk it retires |
| --- | --- | --- |
| 2 | FSRS scheduler, queue builder with backlog throttle, session and rep models, server-authoritative graders, unlock recompute on commit | Scheduling correctness and transactional rep commit |
| 3 | Python seeder: dataset vendoring, stroke-type classification, transitive atom selection, Piper audio, mnemonic pass, idempotent load | Stroke taxonomy heuristics, the one genuinely unknown piece |
| 4 | Web app: rep runner, stroke canvas, assemble drill, listening and ASR drills, Playwright end-to-end acceptance test | Drill UX and the client/server grading boundary |
| 5 | Progress map, stats, streak and daily goal, `/health` content view | Nothing architectural; polish and visibility |
