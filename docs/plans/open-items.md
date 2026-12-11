# Open items

**What could be improved, from a review of the whole project on 10 December 2026**, weighed for
one developer who is also nearly the only user. The site is still public with sign-up open, which
is why the security items stay on the list. Nothing here is planned yet. Each item gives a rough
time, what it gains, and whether it is worth doing. `docs/auth.md`'s *Not built yet* and the
last paragraph but one of CLAUDE.md hold the rest of what is open.

The times include writing the tests first and running the suites. Every figure is from that day,
so re-measure before acting on one.

## Worth doing, in this order

1. **Close sign-up: `Auth:AllowNewAccounts`.** 2–3 hours. Strangers can no longer make accounts,
   existing ones keep working, and an environment variable switches it back without a rebuild.
   While you are the only user it also stands in for rate limiting and for role-checking the five
   refresh routes. Its design is already in `docs/auth.md`'s *Not built yet*, and a share link is how
   anybody else sees a board. A feature like any other: workshop what a refused sign-in says,
   then build and deploy.
2. **Patch and minor updates, with `react-router`'s advisory.** 30–60 minutes and a full run.
   `npm audit` reported one high-severity advisory in `react-router`, a cross-scheme CSRF bypass in
   its Origin check (GHSA-8wpx-2pj4-ggvx). `npm audit fix` resolves it within 8.x, where 8.5.4 is
   the newest; whether it reaches an app that runs only in the browser was not checked. Also
   waiting: React 19.3.1, TanStack Query 5.108.7, Vite 8.4.2, Playwright 1.66.0, Tailwind 4.3.5,
   write-excel-file 4.1.12 and the rest of `npm outdated`; on the backend, Testcontainers.PostgreSql
   4.17.0 and xunit.v3 4.0.4, in `backend/Directory.Packages.props`. NuGet reports no vulnerable
   packages. **Major versions are held back on purpose**, each its own change with a reason:
   EF Core, Npgsql and EFCore.NamingConventions 11 (.NET 10 is the long-term release), MSW 3,
   jsdom 29, TypeScript 7 and jest-dom 8.
3. **One `LatestFirst()` helper for a title's passes.** 30–60 minutes. `logged_at DESC, id DESC`
   is written out at ten call sites that must agree, with no helper (`docs/board.md`, *Library is not
   the catalog*). One helper ends the counting, and an eleventh copy that differs
   could no longer fail quietly.
4. **Firefox in the e2e suite, a few specs first.** 15 minutes to add the project; fixing what it
   finds is unknown. Firefox is the browser the app is used in, and two of CLAUDE.md's traps were
   bugs only Firefox showed: a box that commits on blur, and Shift on a click from a key. A subset
   keeps the run from doubling.
5. **ESLint, with the React Hooks rules.** 1–3 hours, depending on what it finds. Three
   `eslint-disable-next-line react-hooks/exhaustive-deps` comments (`news/EveryChange.tsx`,
   `news/useNews.ts`, `pick/Wheel.tsx`) switch off a rule nothing runs, because ESLint is not
   installed. A stale dependency in a hook fails quietly, which is this project's usual trouble.
6. **A header against framing, in `deploy/Caddyfile`.** 30–60 minutes. Neither the API nor Caddy
   sends `Content-Security-Policy`, `X-Frame-Options` or `Referrer-Policy`; the one header of that
   kind is `nosniff`, on a note's pictures. Cloudflare's edge was not checked. A policy of
   `frame-ancestors 'none'` alone, with `X-Frame-Options: DENY` for older browsers, stops another
   site framing Settings, account deletion included, or a share, and restricts nothing else.
   `nosniff` everywhere and a `Referrer-Policy` are cheap extras, since browsers already send only
   the origin to other sites. A full Content-Security-Policy would need testing against the fonts,
   the pictures and the pre-paint script, so leave it. `CaddyfileTests` runs the file.
7. **The two flaky specs in `journal.spec.ts`.** 1–3 hours, cause not known. *A finished game
   dragged back to the backlog stays there* fails every time its file runs alone; the likely cause
   is a reload before the move's request finishes, so wait for that request before reloading.
   *Clicking away from the drawer closes it* fails now and then, unexplained. Worth it once they
   cost a run. `docs/testing.md` has the measurements.

## Only worth it for the portfolio

- **CI on GitHub.** 1–2 hours for the backend suite (Testcontainers runs on GitHub's Ubuntu
  runners), Vitest and typecheck; 2–4 more for the e2e suite and its stubs. There is no
  `.github/workflows/`. A reviewer would see green checks on every PR; the suites already run
  locally before each one.
- **Split `LibraryService.cs`.** 3–4 hours. At 1,652 lines it is twice the next file, and it splits
  into the board's reads, moves and positions, the header hours, and the export. Its tests cover
  it, so the risk is low, and so is the gain day to day. Next in line: `EntryDrawer.tsx` and
  `EntryForm.tsx`, about 920 lines each, then `Column.tsx` and `Card.tsx`, about 800.

## A small one, which needs a pick first

- **A `/` hint in the search box's placeholder**, left from #10 (its section in
  `docs/plans/games-board-next.md`). How it looks is a visual choice, and it should show only on a
  desktop, since a phone has no `/` key.

## Dropped, and why

- **Rate limiting.** Closing sign-up covers it while there is one user. It comes back if sign-up
  opens.
- **Splitting the JavaScript bundle.** The last build's main file was 585 KB minified, in one
  piece, but a browser keeps it after the first visit, and every file loaded on demand is another
  chance at the 404 after a deploy (CLAUDE.md, *What fails silently*).

## Covered elsewhere

- **Trimming CLAUDE.md and the docs, and leaving `docs/plans/games-board-next.md` as the archive.**
  A session of its own, planned in `docs/plans/trimming-the-docs.md` once it starts.
