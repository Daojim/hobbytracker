# Open items

**What could be improved, from a review of the whole project on 10 December 2026**, weighed for
one developer who is also nearly the only user. The site is public, which is why the security
items stay on the list. Nothing here is planned yet. Each item gives a rough time, what it gains,
and whether it is worth doing. `docs/auth.md`'s *Not built yet* and
CLAUDE.md's *What is next* hold the rest of what is open.

The times include writing the tests first and running the suites. Every figure is from that day,
so re-measure before acting on one.

## Worth doing, in this order

1. **Firefox in the e2e suite, a few specs first.** 15 minutes to add the project, and little to
   fix. Firefox is the browser the app is used in, and two of CLAUDE.md's traps were bugs only
   Firefox showed: a box that commits on blur, and Shift on a click from a key. A subset keeps the
   run from doubling: whole, on 12 December 2026 in Firefox 162, it took 28 minutes to Chromium's
   12. **309 passed, 8 skipped themselves and 14 failed, none a fault in the app.** Eleven want what
   only Chromium has: a CDP session (the phone cases in `board.spec.ts` and `share.spec.ts`), its
   `channel` (`install.spec.ts`) or the clipboard's permission (`share.spec.ts`). `icons.spec.ts`
   copies an SVG to a canvas, which Firefox draws differently. One was out of memory, and passed ten
   times of ten after. The last is the drag in the flaky specs below.
2. **ESLint, with the React Hooks rules.** 1–3 hours, depending on what it finds. Three
   `eslint-disable-next-line react-hooks/exhaustive-deps` comments (`news/EveryChange.tsx`,
   `news/useNews.ts`, `pick/Wheel.tsx`) switch off a rule nothing runs, because ESLint is not
   installed. A stale dependency in a hook fails quietly, which is this project's usual trouble.
3. **A header against framing, in `deploy/Caddyfile`.** 30–60 minutes. Neither the API nor Caddy
   sends `Content-Security-Policy`, `X-Frame-Options` or `Referrer-Policy`; the one header of that
   kind is `nosniff`, on a note's pictures. Cloudflare's edge was not checked. A policy of
   `frame-ancestors 'none'` alone, with `X-Frame-Options: DENY` for older browsers, stops another
   site framing Settings, account deletion included, or a share, and restricts nothing else.
   `nosniff` everywhere and a `Referrer-Policy` are cheap extras, since browsers already send only
   the origin to other sites. A full Content-Security-Policy would need testing against the fonts,
   the pictures and the pre-paint script, so leave it. `CaddyfileTests` runs the file.
4. **The two flaky specs in `journal.spec.ts`.** 1–3 hours, cause not known. *A finished game
   dragged back to the backlog stays there* fails every time its file runs alone; the likely cause
   is a reload before the move's request finishes, so wait for that request before reloading.
   *Clicking away from the drawer closes it* fails now and then, unexplained. Worth it once they
   cost a run. `docs/testing.md` has the measurements. **In Firefox a third has the first one's
   shape**: `board.spec.ts`'s *a drag with 100 of 140 loaded* was back where it began after its
   reload in 1 run of 10, on the packages from before the update.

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

## Packages held back, and why

- **Major versions, on purpose**, each its own change with a reason: EF Core, Npgsql and
  EFCore.NamingConventions 11 (.NET 10 is the long-term release), MSW 3, jsdom 29, TypeScript 7 and
  jest-dom 8.
- **`write-excel-file` at 4.1.1**, though `npm outdated` offers 4.1.13. Every version from 4.1.2
  brings `archiver-node` 8, which streams a file in Node, where the app never writes one, and which
  brings a `minimatch` with two advisories. 4.1.13 wrote a workbook shaped like the app's the same
  but for two fixes, a cell that says only `constructor` or `toString` and text like `_x0041_`. Move
  once it takes `archiver-node` 9, which has no advisory.

## Dropped, and why

- **Rate limiting.** Closed sign-up covers it while the accounts are few and known. It comes back if
  `ALLOW_NEW_ACCOUNTS` is ever set.
- **Splitting the JavaScript bundle.** The last build's main file was 622 KB minified, in one
  piece, 28 of them new in React DOM 19.3, but a browser keeps it after the first visit, and every
  file loaded on demand is another chance at the 404 after a deploy (CLAUDE.md, *What fails
  silently*).

## Done since

- **One `LatestFirst()` sort for a title's passes**, on 13 December 2026. The ten copies are ten
  calls to `Services/PassOrder.cs`, and `PassOrderTests` fails on one written by hand
  (`docs/board.md`, *Library is not the catalog*). Nothing in the app changed: 188 requests over
  passes logged out of order answered the same byte for byte before and after, and the SQL differed
  only in the order of its `WHERE` conditions. The test said to hold the drawer to the card could
  not, since its passes shared one instant, and can now. Five of the ten reads still have no test
  that would notice a sort by `id` alone, as before. **Deployed the same day** (PR #142), at about
  02:55 Eastern, `5e2d9fc` to `4cb2811`: the API alone, in 12 seconds, with no migration, variable
  or route. `LatestFirst` and `PassOrder` count 1 each in the running DLL, where they counted 0.
- **Patch and minor updates**, on 12 December 2026. By then `npm audit` named six packages rather
  than the one, and it names none now. **Of `react-router`'s six advisories one reached this app**,
  and not the CSRF one this list led with: matching an address with a long run of slashes, 2.6
  seconds for 80,000 of them and 8 ms now, in the browser of whoever opened the link. The other five
  need server rendering or a data router, and the app has neither. The backend's share was larger
  than this list said: EF Core and ASP.NET Core 10.0.16 and Npgsql's 10.0.4 were hidden behind 11
  (`docs/setup.md`, **Updating the packages**). **Deployed the same day** (PR #140), at about 23:10
  Eastern, `8ef7205` to `5e2d9fc`: both halves in 20 seconds, with no migration, variable or route.
  The served bundle's React went from 19.2.8 to 19.3.1 and the stylesheet is the local build's byte
  for byte. The running API's `HobbyTracker.Api.deps.json` names EF Core 10.0.16 where it named
  10.0.11, which is how a package update is proved inside the container.
- **Closing sign-up**, which was first on the list, with a way to open it for somebody you know: a
  switch in the admin's Settings that lets in one person and closes itself.
  `docs/plans/closing-sign-up.md` is its record. It also stands in for rate limiting, and leaves the
  five refresh routes to the accounts there already are (`docs/auth.md`, **Not built yet**).
- **Trimming CLAUDE.md and the docs, and leaving `docs/plans/games-board-next.md` as the archive.**
  Finished on 11 December 2026; `docs/plans/trimming-the-docs.md` is its record.
