# Plan 6: v1 Polish

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the small follow-ups left after Plan 5 without changing learning rules, data, or dependencies.

**Context:** Plan 5 merged as PR #4 (`5000744`); its final review and handover listed these follow-ups.
Haga chose this polish pass on 2026-10-17 over starting a v2 feature.

## Scope decisions

- Duplicate atom names: corpus characters store `label` equal to `form` (`seeder/hanzi.py` sets `label=character`), so every page that renders `form label` shows names such as `一 一`.
- Overlong cursors: query schemas cap cursors at 1,024 characters, so an overlong cursor fails query parsing and returns 400 `invalid_query`, while every other bad cursor returns 400 `invalid_cursor`.
- Dropped: a per-digest graph cache for Map and Health.
  On the installed stack on 2026-10-17, warm GETs measured about 100-150 ms for `/api/progress` and `/api/content/health`, the same order as the existing `/api/stats` (110-310 ms).
  A cache would save tens of milliseconds while adding staleness risk for demo and test graphs whose digest is null, so it is not worth its complexity now.

## Global constraints

- No new dependencies, endpoints, migrations, or contract shape changes.
- Grading, unlock, mastery, scheduling, and session receipts stay server-authoritative; session navigation safeguards stay unchanged.
- Keep 44-pixel targets, visible focus, `lang="zh"` on Chinese text, and no 360-pixel overflow.
- API, Python loader, and Playwright suites share the guarded test database and run sequentially.

### Task 1: Render each atom name once

**Files:** Create `apps/web/src/atom-name.tsx`; modify `apps/web/src/pages/{today,atom-detail,map,content-health}.tsx` and `apps/web/src/progress/neighborhood.tsx`; add `apps/web/test/atom-name.test.tsx`; update tests or e2e specs only where they assert the duplicated text.

**Interfaces:** Export `atomName(atom: Pick<AtomSummary, 'form' | 'label'>): string`, returning `form` when `label === form` and `` `${form} ${label}` `` otherwise, for accessible names and plain strings.
Export `AtomName({ atom }: { atom: Pick<AtomSummary, 'form' | 'label'> }): React.JSX.Element`, rendering `<span lang="zh">{form}</span>` followed by ` {label}` only when the label differs.

- [x] **Step 1:** Add `atom-name.test.tsx` covering equal and distinct labels for both exports, plus one page-level assertion (Map catalog or atom detail) that a corpus-style atom with `label === form` renders the form once.
- [x] **Step 2:** Run the new and page tests; require RED.
- [x] **Step 3:** Replace every `form label` render and aria-label in the five files with the helpers; keep existing classes, links, and markup structure.
- [x] **Step 4:** Run the full web suite, web typecheck and build, then the Plan 5 and study Playwright specs; require PASS.
- [x] **Step 5:** Commit as `fix(web): render each atom name once`.

### Task 2: Report overlong cursors as invalid cursors

**Files:** Modify `apps/api/src/pagination.ts`, `apps/api/src/progress/routes.ts`, `apps/api/src/content-health/routes.ts`, `apps/api/test/progress-routes.test.ts`, and `apps/api/test/content-health.test.ts`.

**Interfaces:** Export `queryErrorCode(error: ZodError): 'invalid_cursor' | 'invalid_query'` from `pagination.ts`, returning `invalid_cursor` only when every issue's first path segment is `cursor`, `partsCursor`, or `buildsCursor`.

- [x] **Step 1:** Change the existing overlong-cursor assertions to expect 400 `invalid_cursor`, and add a case where an overlong cursor plus an invalid limit still returns `invalid_query`.
- [x] **Step 2:** Run both route test files; require RED.
- [x] **Step 3:** Use `queryErrorCode` in all four report routes' query-parse failure branches; leave the 409 path and other routes unchanged.
- [x] **Step 4:** Run both route files, the corpus test, and API typecheck; require PASS.
- [x] **Step 5:** Commit as `fix(api): report overlong cursors as invalid cursors`.

### Task 3: Verify, review, and integrate

- [x] **Step 1:** Run `pnpm test`, `pnpm typecheck`, the web build, and the full Playwright suite sequentially; require PASS.
- [x] **Step 2:** Review `5000744..HEAD` with OCR delegate mode, including excluded tests; fix confirmed findings with regression proof.
- [x] **Step 3:** Update README only if a behavior statement changed, and add a dated handover note.
- [ ] **Step 4:** Push and open a PR; merging needs Haga's authorization, and an installed-stack refresh (rebuild `api web`, no migration or reseed) needs separate confirmation.
