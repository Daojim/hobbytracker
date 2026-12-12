---
paths:
  - "frontend/src/**/*.test.{ts,tsx}"
  - "frontend/src/test/**"
  - "frontend/e2e/**"
  - "frontend/vite.config.ts"
  - "frontend/playwright.config.ts"
  - "backend/tests/**"
  - "backend/Directory.Build.props"
---

# Tests

Before changing these files, read `docs/testing.md`, for how the suites are wired and what they have cost.

What fails here without a word, each told in full in its doc:

- **MSW's `onUnhandledRequest: 'error'` fails the request, not the test.** A request that must never be made needs a case asserting it was not.
- **A test that returns while its writes are on the way hands them to the next test**, whose recorder counts them. Wait for what the work ends with, a line it draws (`docs/board.md`).
- **The app keeps an answer fresh for 30 seconds and the test client for nought**, so no page test sees a stale answer. Test what the cache is left holding, with `keepsCache` (`docs/stats.md`).
- **A spy on `Storage.prototype` refuses nothing**: `src/test/setup.ts` supplies a `localStorage` that is not one. Spy on the instance (`docs/design.md`).
- **Vitest hands a test an empty string for every stylesheet it imports, `?raw` included**, unless `test.css.include` in `vite.config.ts` names it (`docs/design.md`).
- **On the suite's stopped clock the real OAuth handler ends every case in *Correlation failed***, and one about *Cancel* passes without testing it. `SignInFailureTests` keeps real time for that (`docs/auth.md`).
- **A stub that mirrors only today's shape cannot warn you about tomorrow's.** Serve every endpoint the client calls (`docs/games-hltb.md`).
- **Overriding `BaseOutputPath` un-excludes every other output directory from the source globs**, and each build copies its siblings into itself. `backend/Directory.Build.props` holds it.
