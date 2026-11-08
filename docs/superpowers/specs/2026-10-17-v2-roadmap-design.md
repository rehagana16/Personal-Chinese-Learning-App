# v2 Roadmap Design

Date: 2026-10-17
Status: approved in brainstorming on 2026-10-17; each sub-project still needs its own spec and plan.
Scope: every item listed under "Out of Scope for v1" in `2026-09-18-chinese-atom-graph-design.md`, with "Mobile PWA packaging" and "Cloud sync and accounts" replaced by a hosted, mobile-first web app on Vercel.

## Context

v1 (Plans 1-6) is complete, merged, and installed locally on Docker Compose.
On 2026-10-17 the main learner had one user and no reviews, sessions, or reps; v2-0 resets learner progress after a snapshot, so v2 needs no progress migration.
Haga asked for a v2 plan that covers everything v1 left out, but replaces the phone-installable app with a responsive mobile web view deployed to Vercel, because this is a personal app.

## Decisions

| Question | Decision | Reason |
|---|---|---|
| First priority | Study from the phone | It changes daily use the most, and every later sub-project benefits from it |
| Sign-in | One owner password | Single learner; a public URL still needs a gate |
| Offline | Online only | Avoids a service worker, sync, and conflict handling |
| Order | Interleave content and grading sub-projects | Each content track gets a matching verified grader soon after, so nothing waits on a long grading backlog |
| Hosting | Everything on Vercel: static web, API as one Vercel Function, Marketplace Postgres, Vercel Blob for audio | One platform, free tiers, personal non-commercial use fits Hobby |

## Sub-projects

| # | Sub-project | Track | Depends on |
|---|---|---|---|
| v2-0 | Curriculum quality: teaching order, named strokes, one atom per form, correct glosses, used syllables only | Content | v1 |
| v2-1 | Hosted mobile: Vercel, owner sign-in, mobile polish | Platform | v2-0 |
| v2-2 | Words and vocabulary | Content | v2-1 |
| v2-3 | Free-draw handwriting from memory | Grading | v2-1 |
| v2-4 | Grammar and sentence patterns | Content | v2-2 |
| v2-5 | Pitch-based tone grading, which lets `say` count | Grading | v2-1 |
| v2-6 | Reading passages | Content | v2-2, v2-4 |

v2-3 and v2-5 do not depend on the content tracks, so they can move earlier or later without blocking anything.

v2-0 was added on 2026-10-18 after a review of the installed curriculum found alphabetical teaching order, mostly unnamed strokes, wrong glosses, duplicate atoms, and unused syllables.
Its design is `2026-10-18-v2-0-curriculum-quality-design.md`; it resets learner progress and adds `Atom.rank` and `Atom.introducedBy`.

## v2-0 Curriculum quality

See `2026-10-18-v2-0-curriculum-quality-design.md`.

## Shared rules

- One graph.
  New atom kinds join through ordinary `Composition` edges: words from characters, patterns from words, passages from words and patterns.
  The existing unlock rule applies unchanged.
- Grading stays server-authoritative.
  Nothing unlocks through a skill until its grader is server-verified.
- Content comes only from the seeder: pinned, license-checked sources, loaded in one transaction with a content digest, preserving learner progress.
- Phone first: every page works at 360-430 pixels with touch input, 44-pixel targets, visible focus, `lang="zh"` on Chinese text, and no horizontal overflow, verified by Playwright.
- One learner, online only.
- Each sub-project follows spec, plan, implementation, independent OCR review including tests, then a PR that Haga authorizes.
- Hosted upgrades follow the existing snapshot-and-confirm rule.

## v2-1 Hosted mobile

### Runtime layout

- The Vite build is served as static files on Vercel.
- The existing Fastify app (`buildApp`) runs as one Vercel Function behind `/api`, keeping same-origin requests so no CORS setup is needed.
- Postgres comes from the Vercel Marketplace, Neon by default, which is plain Postgres.
  The app uses a pooled connection URL; `prisma migrate deploy` and the seeder use the direct URL.
- Facts checked on 2026-10-17 and re-verified at the start of the v2-1 spec: Vercel runs zero-config Fastify as a single function on Fluid compute; functions get a read-only filesystem with a 500 MB `/tmp`; request bodies are limited to 4.5 MB; Hobby allows up to 300 seconds per invocation and a 250 MB bundle; Blob is free up to 1 GB on Hobby; Marketplace Postgres needs connection pooling.
- The exact monorepo wiring (one Vercel project or two, and the rewrite rules) is an open item that the v2-1 spec settles against current Vercel docs, with a preview-deploy spike before the full port.

### Owner sign-in

- The password exists only as a scrypt hash in an environment variable, computed with Node's built-in `crypto`, with no new dependency.
- `POST /auth/login` checks the password in constant time and sets a signed, HttpOnly, Secure, SameSite cookie valid for 30 days.
- The cookie is signed with HMAC using a separate secret environment variable; rotating that secret logs out every session.
- `POST /auth/logout` clears the cookie.
- Every API route rejects requests without a valid session, except `/health` and `/auth/login`.
- The web app shows a sign-in page when the API returns 401.
- Failed logins are rate-limited through the database, because serverless instances share no memory.
- State-changing routes require a JSON content type, which together with SameSite blocks cross-site form posts.
- Sign-in is enforced in every environment; the local `.env` and the test harness supply their own hash and secret, and tests cover both the accepted and rejected paths.

### Audio

- The seeder already renders and decodes every clip.
  It will also record a verified SHA-256 for each clip and publish clips under content-hashed names.
- The API stops spawning FFmpeg per request.
  Hearing-drill eligibility and the media route trust the seeder's verified record instead.
- An audio-store interface serves clips from local disk in development and tests, and from Vercel Blob when hosted.
- This deliberately changes one Plan 4 rule, the runtime decode check in `apps/api/src/media/routes.ts`.
  The v2-1 spec states the change and replaces its tests with seed-time verification tests and audio-store tests.

### Seeding and upgrades

- Haga runs migrations and then the seeder from the local machine against the hosted database's direct URL.
- The hosted database is seeded fresh; there is no learner history to migrate.
- Later hosted upgrades take a learner snapshot before and after, the same as the installed-stack upgrade today.

### Mobile polish

- Audit every page at 360-430 pixels.
- Respect safe-area insets on notched phones.
- Keep primary practice actions within thumb reach.
- Add a web app manifest and icons for "add to home screen", with no service worker and no offline mode.

### Local development

Docker Compose stays the development and test platform for every suite.

### Secrets and deployment

- Secrets live only in Vercel environment variables and the local untracked `.env`; nothing secret is committed.
- Preview and production deployments use separate settings.
- Every production deploy needs Haga's authorization.

### v2-1 testing

- API route tests for login, logout, rate limiting, and rejected unauthenticated requests.
- Playwright for the sign-in flow at desktop and 360 pixels.
- Tests for both audio-store backends and for seed-time audio verification.
- A smoke run against the Vercel preview URL (GET-only plus sign-in) before production.

## v2-2 Words

- New atom kind `word`, built from character atoms.
- Recommendation: word-to-character edges require only `recognize`, so writing does not become the bottleneck for vocabulary.
- Skills: `recognize` (meaning, multiple choice), `hear` (word audio rendered by the seeder with the same voice), and `assemble` (pick characters in order).
- Sources: CC-CEDICT for glosses (CC BY-SA, license to verify) and a word frequency list to select and rank words (license to verify).
- First scope is capped, for example the 1,000-2,000 most frequent words whose characters already exist in the graph.
- The v1 spec claimed later tracks need no schema change.
  New `kind` and skill values probably touch contracts and may need an enum migration; the v2-2 spec checks this against the real schema.

## v2-3 Free-draw handwriting

- Today `gradeWriting` in `packages/domain/src/writing.ts` performs an ordered, directed tracing comparison against reference strokes.
- Free-draw means writing a known target from memory with no outline shown.
  It does not mean open-set recognition of an unknown character, which study does not need.
- The grader normalizes submitted strokes by their own bounding box, then checks stroke count, order, and direction within tolerances.
- It becomes a harder `write` drill offered after tracing is mastered, and stays server-graded.
- Calibration needs real phone-drawn samples, both correct and incorrect, committed as fixtures with measured accuracy.

## v2-4 Grammar patterns

- New atom kind `pattern` (for example 是...的 or 把), built from word atoms.
- Drills reuse existing server-graded answer types: `assembly` for sentence order and `choice` for gap filling.
- Source: a small hand-authored pattern list committed in the repo, with example sentences from Tatoeba (CC BY 2.0 FR, license to verify).
  Openly licensed grammar references are rare, so authoring our own list is the safe route.

## v2-5 Tone grading

- The browser records a short clip and decodes it to mono PCM with Web Audio, so the server needs no FFmpeg and the upload stays far below 4.5 MB.
- The server extracts pitch with a pure-TypeScript method (YIN or autocorrelation, no dependency), normalizes it to the learner's own voice range, and compares the contour with templates for the four tones and the neutral tone.
- `say` stays self-reported until the grader meets an accuracy threshold on a labelled set of Haga's recordings.
  Only then can `say` count toward mastery.
  If the threshold is never met, `say` stays as it is today, which is an acceptable result.
- Recordings are graded and then discarded; only the score is stored.

## v2-6 Reading passages

- New atom kind `passage`, built from the words and patterns it uses, so the normal unlock rule shows a passage only when everything in it is known.
- Drill: read the passage, with optional audio, then answer server-graded comprehension questions (`choice`).
- Source, decided in the v2-6 spec: Tatoeba sentence chains, or short graded passages written offline, reviewed, and committed as project content.

## Testing and verification

- Test-driven as in v1: domain tests for pure rules, API route tests on the guarded `_test` database, Playwright at desktop and 360 pixels, and seeder unittest plus golden files for new content.
- A grader ships only with committed labelled fixtures and a recorded pass and fail rate.
- Hosted work adds a preview-URL smoke run before production and a learner snapshot comparison around every hosted upgrade.
- The release gate stays sequential: `pnpm test`, `pnpm typecheck`, the web build, the full Playwright suite, OCR delegate review including tests, then a PR.
  Merge and deploy happen only with Haga's authorization.

## Risks

| Risk | Mitigation |
|---|---|
| Vercel monorepo, Fastify, or Prisma wiring differs from the docs | Verify against current docs at the start of v2-1 and spike a preview deploy before porting everything |
| Function cold start plus Neon wake-up feels slow on the phone | Measure on the preview; if slow, document a keep-warm or paid-tier option for Haga to choose |
| Leaked password or cookie secret | Only the hash and the secret live in Vercel environment variables; rotating the secret ends every session |
| Content licenses (CC-CEDICT share-alike, frequency list, Tatoeba attribution) | Each content spec checks the license first and updates `seeder/SOURCES.md` |
| Tone grader never becomes accurate enough | `say` stays self-reported |
| Free-tier limits change or run out (Blob 1 GB, Neon storage) | Record storage sizes after each seed; current audio is about 1,235 small clips, far below 1 GB, to re-check after v2-2 |
| Hosted and local behavior drift | Docker Compose stays the test platform; one audio-store interface with two tested backends |

## Out of scope for v2

- Native or store-installed apps, and offline study with a service worker.
- More than one learner, sharing, or public sign-up.
- Open-set handwriting recognition.

## Next steps

1. Write Plan 7 for v2-0 with the writing-plans skill.
2. Write Plan 8 for v2-1 after v2-0 merges, once its open items (Vercel wiring and audio-store interface) are verified against current docs.
3. Write each later sub-project's spec and plan when it starts.
