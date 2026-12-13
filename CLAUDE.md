# HobbyTracker

A personal hobby-tracking and journaling app. Games first; films, television and anime followed,
and books and music are on hold. It doubles as a portfolio piece, so structure and explainability
count as much as working code — prefer the version that is easy to justify in a review over the
version that is merely shorter.

**Three tiers of document, and each fact lives in one of them.** This file is read by every
session: how to work here, the boot traps, the map, and the decisions and traps that cross areas.
**`docs/` is one file per area**, read when the work touches that area; the map says which. **The
archive** is how each thing was decided — the renders, the picks, the dates — in
`docs/plans/games-board-next.md`, `docs/history.md` and git. `README.md` is the tour for a reader.

Working method the user asked for and has held to since the journal: **write the failing test
first, show it red, then implement.** Not implementation followed by an offer to add tests. Where
a rule exists to prevent something, its test is checked by reintroducing the thing.

## Where a session records what it learned

**In the `docs/` file for the area it touched**, and how it was decided in the archive. This file
changes only when the map gains a file, a decision that crosses areas changes, the boot sequence
changes, or a trap no file path catches earns a line in **What fails silently**.

**`frontend/src/docs.test.ts` holds this file under 25,000 characters**, and every section cited
from code or a doc to a heading that is still there. The number is there because a rule alone did
not hold it: cut to 124,573 characters once, this file stood at 160,858 eight days later, since it
was the one place to append, and at 136,178 when the test went in. **A ceiling is raised on purpose
or not at all**, and each area doc has its own in the same test.

## The map

`docs/` is **referenced, not `@`-imported** — an import is inlined at session start, which would
organise the files and save nothing. **Open the file before editing the code it covers.** A rule in
`.claude/rules/` says so too, the moment a file it names is read or edited, with that area's
tripwires; a rule whose frontmatter does not parse loads in every session instead, which is why
`docs.test.ts` reads them.

| Touching | Read first |
|---|---|
| `Domain/`, `Data/`, a migration, the schema, anything about timestamps or what year a row is in | `docs/data-model.md` |
| `LibraryService`, `LibraryController`, `frontend/src/board/`, `frontend/src/pick/` | `docs/board.md` |
| `frontend/src/journal/`, `LogEntryService`, `NoteService`, `NotePicturesController`, `PictureFormat`, `lib/shrink.ts` | `docs/journal.md` |
| `frontend/src/index.css`, `src/theme/`, `frontend/icons/`, `frontend/public/`, anything about colour, contrast or width | `docs/design.md` |
| `AuthService`, `AuthController`, `ExternalSignIn`, `SignUpService`, `SignUpController`, `AdminOnly`, `AccountService`, `AccountController`, `SessionValidator`, `Program.cs`'s auth block, `frontend/src/shell/`, `frontend/src/account/` | `docs/auth.md` |
| `StatsService`, `StatsController`, `HoursTally`, `frontend/src/stats/` | `docs/stats.md` |
| `frontend/src/export/`, `LibraryService.ExportAsync`, `ExportTitleDto`, the *Your data* group in Settings | `docs/export.md` |
| `frontend/src/news/`, `users.seen_change`, `PUT /api/account/seen-change`, a `lazy` import anywhere, `docs/history.md`'s *In the app* lines | `docs/design.md` — **What's new** — then `docs/deploy.md` for a page left open across a deploy and `docs/auth.md` for the marker |
| `ShareService`, `ShareController`, `SharedController`, `ISharedLibrary`, `ISharedStats`, `frontend/src/share/`, `lib/voice.ts` | `docs/auth.md` — **Sharing a board** — then `docs/board.md` for a shared column and its years |
| `Dockerfile`, `deploy/`, `PublicOriginMiddleware`, **or being asked to deploy** | `docs/deploy.md` — the source of truth, runbook included |
| Any test, `frontend/e2e/`, `vite.config.ts`, `playwright.config.ts`, `backend/Directory.Build.props` | `docs/testing.md` |
| Setting up a machine, the credentials, a stand-in sign-in provider, **or where something lives** | `docs/setup.md` |
| **Planning a feature** | `docs/plans/rules.md`, then the area's own file |
| **Adding a hobby**, or `frontend/src/hobbies/` as a whole | `docs/adding-a-hobby.md` |
| `Integrations/Igdb/`, `Domain/Release*.cs`, `Infrastructure/ReleaseRefresh*`, `GameCatalogService`, `IgdbRelease`, `IgdbRelevance`, `DiscoverHideService`, `PasteMatcher`, `QueueService`, `frontend/src/search/`, `frontend/src/discover/`, `frontend/src/queue/`, `hobbies/games.ts` | `docs/games-igdb.md` — and for the queue's adds `docs/board.md`, for its look `docs/design.md` |
| `Integrations/Hltb/`, `Services/Hltb*`, `Services/TitleComparison`, `Infrastructure/Hltb*`, `board/estimates.ts`, `journal/HltbPin.tsx` | `docs/games-hltb.md` |
| `Integrations/OpenCritic/`, `Integrations/Steam/`, `Integrations/Wikidata/`, `GameReviewService`, `IgdbSteam`, `journal/ReviewRows.tsx`, `journal/useReviews.ts` | `docs/games-reviews.md` |
| `Integrations/Tmdb/`, `MovieCatalogService`, `TmdbOnMediaAdded`, `MoviesController`, `hobbies/movies.ts` | `docs/movies-tmdb.md` |
| `TvCatalogService`, `TvOnMediaAdded`, `TvController`, `Domain/TvShow.cs`, `hobbies/tv.ts` | `docs/tv-tmdb.md` |
| `Integrations/Mal/`, `AnimeCatalogService`, `MalRelevance`, `AnimeController`, `Domain/Anime.cs`, `hobbies/anime.ts` | `docs/anime-mal.md` |

**The last six are the hobbies; everything above them is the platform.** `docs/movies-tmdb.md`
is `docs/games-igdb.md`'s sibling, and `docs/tv-tmdb.md` assumes the films file: the provider,
the client and the attribution are shared, so it says only where television differs.
`docs/games-reviews.md` is `docs/games-hltb.md`'s sibling. **`docs/anime-mal.md` is nobody's
sibling and should be read whole.**

**Three files in `docs/` are written for a reader rather than a session**, and the README links
them: `design-notes.md` (twenty decisions), `api.md` (every route) and `history.md` (what
shipped, in order). **A route added or changed updates `api.md`, and a feature that ships adds its
entry to `history.md`, and one to the app's changelog, `frontend/src/news/changelog.ts`, when a
person using the app would notice it; a fix a person could have met adds both.**
`news/changelog.test.ts` holds the two files to each other: each app entry names its `history.md`
entry, and every `history.md` entry from #23's on names its app entries, *In the app*, or says it
has none. **A changelog slug is kept for good once shipped**, since it is each account's marker.
`docs/shots/` holds the README's screenshots, made on a demo account with a database of its own,
never production; `frontend/src/readme.test.ts` holds their form, and #30 in the archive how they
were made.

## Start here

Five things that will otherwise cost a first run an hour.

- **Sign-in and metadata credentials are all required to boot.** Google *and* Discord, IGDB *and*
  TMDB *and* MAL. The host fails deliberately and names the missing key; that is
  `ValidateOnStart`, not a bug to work around. **OpenCritic's key is the one exception.** Each is
  a user-secret, never in `appsettings.json`; `docs/setup.md` has every command.
- **Use http://localhost:5173, not the API's port.** The whole sign-in has to stay on one origin,
  and the Vite proxy is what makes that true. See **The five traps** in `docs/auth.md`.
- **Docker has to be up before the e2e suite is.** `docker compose up -d db`, and the daemon
  itself if Docker Desktop is not running — Playwright reports a database that is not there as
  the same unhelpful *"Process from config.webServer was not able to start"* that a build lock does.
- **A `dotnet run` of your own no longer stops the e2e suite,** but it does still stop
  `dotnet test`. See **Tests**.
- **Restart the API after pulling anything.** A running `dotnet run` goes on executing the binary
  it started with — most of why the HowLongToBeat repairs once looked as though they had not
  worked. See **X may have slashes in it** in `docs/games-hltb.md`.

```bash
docker compose up -d db                      # Postgres on localhost:5432
dotnet ef database update --project backend/src/HobbyTracker.Api --startup-project backend/src/HobbyTracker.Api
dotnet run --project backend/src/HobbyTracker.Api   # http://localhost:5201
cd frontend && npm install && npm run dev           # http://localhost:5173
```

**No provider app to hand?** The e2e Google stub doubles as a local provider; `docs/setup.md` says
how, and has a shell on the database. **Every route but a share's reads is `[Authorize]`d, so a
bare `curl` gets a 401**: sign in in the browser and call a route from its console, or use the
cookie jar in `docs/setup.md`.

A new migration, then **its provider's refresh if it adds a column a provider owns** (**What fails
silently**):

```bash
dotnet ef migrations add <Name> \
  --project backend/src/HobbyTracker.Api --startup-project backend/src/HobbyTracker.Api \
  --output-dir Data/Migrations
```

## Stack

| | |
|---|---|
| API | ASP.NET Core 10 Web API (controllers, not minimal APIs) |
| Data | EF Core 10 + Npgsql 10, PostgreSQL 17 |
| Frontend | React 19 + TypeScript, Vite 8, Tailwind v4, TanStack Query, dnd-kit, and write-excel-file for the spreadsheet, loaded only when one is asked for |
| External data | IGDB v4 (games) through Twitch; HowLongToBeat by scrape; TMDB v3 (**films and shows**, two source rows) on a static bearer; MAL v2 (anime) on a client id alone; and for a game's reviews, OpenCritic through RapidAPI (**an optional key**), Steam's review summary and Wikidata's query service, both keyless |

Pinned: `Npgsql.EntityFrameworkCore.PostgreSQL` 10.0.4, `Microsoft.EntityFrameworkCore.Design`
10.0.16, `EFCore.NamingConventions` 10.0.1. The `dotnet-ef` CLI must match EF Core (10.0.16).

**All package versions live in `backend/Directory.Packages.props`** — add a `PackageVersion` there
and a bare `PackageReference` (no `Version`) in the csproj. `CentralPackageTransitivePinningEnabled`
is on deliberately: without it the test project resolves EF Core 10.0.15 (Npgsql's declared
minimum) while the API resolves 10.0.16 via the Design package, which does not flow across a
`ProjectReference`.

## Layout and conventions

The tree, a line for every folder, is in `docs/setup.md`. What a session needs from it:

- **A provider's wire types never leave its own `Integrations/` folder, and EF entities never
  leave the service layer.** Controllers speak `Contracts/` only. That is the layering rule worth
  keeping.
- `Program.cs` is the composition root — DI wiring lives there and nowhere else.
- `frontend/src/hobbies/` is **one file per hobby**, `board/keys.ts` owns every board query key,
  and `api/` is one module per resource, mirroring `Contracts/`.
- **Three kinds of date, three files**: `lib/time.ts` for instants, pinned to Eastern — never
  `new Date().getFullYear()`; `lib/release.ts` for a publisher's release days, which belong to no
  zone — never `new Date('2026-09-26')`; and `lib/passDate.ts` for a pass's date, a day or a year,
  handed both halves.
- Table and column names are snake_case, applied by `EFCore.NamingConventions`. An explicit
  `ToTable()` still wins, which is how the lookup tables keep their `_lu` suffix.

## Tests

```bash
dotnet test --solution backend/HobbyTracker.slnx    # backend; Docker must be running
cd frontend && npm test                             # frontend
cd frontend && npm run test:e2e                     # a real browser; docker compose up -d db first
```

`--solution`, because `global.json` opts the .NET 10 SDK into Microsoft.Testing.Platform, which
takes it where VSTest took a bare path. The backend starts its own throwaway Postgres in
Testcontainers. The e2e suite runs the real API on **a database of its own, `hobbytracker_e2e`**,
so a run can never delete the games you logged, and **seeds through the API, never the provider**:
every provider is a stub. How it is all wired, and what it has cost, is `docs/testing.md`.

**A dev server blocks a build.** Windows will not let a build overwrite the API's exe while a
`dotnet run` of yours executes it, and it arrives as `MSB3027` inside Playwright's unhelpful line.
The e2e run already builds to `bin/e2e/`; `dotnet test` needs telling, or the dev server stopped:

```bash
BaseOutputPath='bin/testrun/' dotnet test --solution backend/HobbyTracker.slnx
```

**If a build is ever mysteriously slow, count the files in `bin/` before anything else** — about
200 is right. Overriding `BaseOutputPath` once made every build copy its siblings into itself,
289,490 files and twenty-five levels deep, while `git status` stayed clean; `backend/Directory.Build.props`
is what stops it, and it is not optional.

**Do not pipe a suite through `tail` — the exit code you get back is `tail`'s.** A run that
reported success while a spec failed cost a merge. Redirect to a file and echo `$?`, or let the
command exit on its own.

**`journal.spec.ts` holds the known flakes**: two specs go red now and then under load, and one
fails every time that file runs alone. `docs/testing.md` has the measurements; neither is a reason
to doubt a change that passes the full suite.

## Settled — do not reopen

Decided with the user. Each is a real decision with a cost that was accepted, not a default. These
are the ones that cross areas; **each area's own are a Settled table at the top of its doc**, with
the user's picks marked so they are not reopened.

| | |
|---|---|
| Shape | Vite + React + TS SPA, client routing. Not Next.js |
| Scope | **`/board/:hobby`, `/board/:hobby/discover/:list`, `/board/:hobby/stats/:year` and `/board/:hobby/queue`, behind a session, plus `/signin`, and a share's `/share/:token` and `/share/:token/stats/:year?` outside it.** Search is a bar on the board, not a screen; `/board` and `/search` both redirect to the games board. **No title detail page and no year-in-review page**, both dropped by the user's choice: the journal drawer holds a title, and the Stats page is the year in review |
| Columns | Backlog · Playing · On Hold · Completed · Dropped, **labelled by the hobby** through `columnsFor` in `hobbies/`. **No columns a person names**: `LogStatus` is one vocabulary, and the year rules and the transitions depend on what each value means. `docs/board.md` |
| A hobby's words | **`frontend/src/hobbies/`, one file per hobby.** Column labels, the length label and its format, the pass noun, the genre list, search dispatch, which fields a pass has, and how it says where you are in one. **Never a branch on the slug**: games-only behaviour follows the data, `TitleDetail.hltb` or `PassFields.hoursPlayed`. `docs/adding-a-hobby.md` |
| Sessions | An **httpOnly cookie**, and every board route `[Authorize]`d **but a share's six reads**, which are `[AllowAnonymous]`, answer for the token's owner, and never ask `ICurrentUser`. `docs/auth.md` |
| Dev wiring | Vite proxy `/api` → `:5201`, **`changeOrigin: false`** so sign-in stays on one origin. **No CORS change needed or wanted** |
| Timezone | `America/New_York`, server-configured, DST-following |
| Timestamps | `started_at` / `completed_at` / `logged_at` are instants, not dates |
| A date kept as a year | **`started_year` and `completed_year` beside the instants, read where the instant is empty, and never both for one date**, the user's pick over a precision beside the instant. `docs/data-model.md` |
| Testing | **Vitest + RTL + MSW** for logic and components, **Playwright for the drag**, and **real Postgres** on both sides, never in-memory or SQLite, because what is worth testing here is Postgres's own. `docs/testing.md` |

## What fails silently

Each of these is invisible while it is happening — an empty board, a green suite over broken code,
a 500 on a request that had nothing wrong with it. **A trap earns a line here only if no file path
catches it.** The rest are tripwires in `.claude/rules/`, loaded with the files the mistake would
be typed in, and every trap is told in full in the doc named beside it.

| | |
|---|---|
| **`log_entries` and `notes` are yours; `media`, `games` and the lookup tables are shared and must stay shared.** Scoping is an injected `ICurrentUser` at every call site rather than a query filter, and a missed one shows as a stranger's data on your board, never as an error | `docs/auth.md` |
| **A pass's date is a day or a year, and a reader of the instant alone leaves the year out with no error.** A filter, a list of years, a sort or a format that reads only `completed_at` files the pass under All years and nowhere else. Every reader takes the pair: `InYear`, both lists of years and the Stats page's reads on the server, and `lib/passDate.ts` on the client | `docs/data-model.md` |
| **A day is not an instant, on either side of the wire.** `System.Text.Json` reads a bare `"2026-03-03"` as midnight *UTC*, 7pm on the 2nd here, which is the original timezone bug; and `new Date('2026-09-26')` is midnight UTC too, so a release day rendered like every other date shows the 25th. Days live in `lib/release.ts`, instants in `lib/time.ts` | `docs/data-model.md` |
| **A cache must hold a provider's answer, never the rows it became.** The e2e suite truncates `media` with `RESTART IDENTITY` while the API lives on, so a cached media id names a row that is gone, or a different title, and the wrong game is added with no error. **And a cache in front of anything made from a board is keyed on what it asked**: under the list and the day, From your ratings would hand one person's list to the next | `docs/games-igdb.md` |
| **`media` rows are only ever written by a search**, so a column a migration adds stays empty on the library you already have until its provider's refresh runs: `POST /api/games/refresh`; `/api/movies/refresh` and `/api/tv/refresh`, two because films and shows are two source rows; `/api/anime/refresh`, which exists for that alone, where the other three also recover a title whose enrichment failed on add; and HowLongToBeat's `/api/games/hltb/refresh`, which answers at once and runs daily over what `hltb_checked_at` says is due. **None has any UI, and this has caught people twice.** Until the first has run once, the calendar reads every game as released | `docs/games-igdb.md`, `docs/games-hltb.md` |
| **Tailwind v4 scans source text**, so an interpolated class name generates nothing and the element renders unstyled rather than failing — `` `bg-genre-${x}` `` paints a transparent stripe. Write whole class names | `docs/games-igdb.md` |
| **A part of the app loaded on demand is gone after a frontend deploy**, and a `lazy` with nothing to catch the failure unmounts the whole app, as *Make your own…* did from #28 until #36. Cancelling Vite's `vite:preloadError` saves nothing. Load a chunk where it is asked for, catch it there and say so, as `theme/ThemeMenu.tsx` does | `docs/deploy.md` |
| **A navigation is a transition, so a write made straight after one is heard first by the page being left.** A guard still drawn on the old page can act on the write before the new page is drawn: signing out wrote the session as nobody after its `navigate`, and the gate turned the board away with its address. Write it from the page arrived at, as `useForgetSession` does | `docs/auth.md` |
| **The e2e suite is Chromium alone, and the user's browser is Firefox.** A box that commits on blur and disables itself is blurred by the disabling, and only Firefox's blur reaches React; Shift+Space on a checkbox clicks with `shiftKey` in Chromium and without it in Firefox, so a run read from the click works in the suite alone. Read Shift from the key, and prove either with `--browser=firefox` | `docs/games-reviews.md`, `docs/design.md` |

## What is next

**Four hobbies are live and nothing is queued.** Every feature on the games board's planned list
shipped, #37 the last, and `docs/history.md` has every phase and feature in order; the phase list
this file kept until December 2026 is `git show 99f022c:CLAUDE.md`. **Books are on hold and
whether music is built at all is undecided**, so neither is picked up until the user says;
`docs/adding-a-hobby.md` is the checklist. **Phases and features are referred to by name**, never
by a place in an order that has changed: auth was deferred three times and HowLongToBeat brought
forward, and each reorder broke every "by Phase 4".

**Open, and named so it is not rediscovered**: what a tile says while an add is on its way, and
`Season` left out of the game-type filter (`docs/games-igdb.md`); linking a second provider, and
the refresh routes any account can call (`docs/auth.md`, **Not built yet**); and a +1 episode
button on Watching cards, noted for the other hobbies. **`docs/plans/open-items.md`** is the
review of 10 December 2026, weighed for one developer: what is worth doing, and in what order.

## The plan archive

**`docs/plans/games-board-next.md` is the archive.** Every feature in it shipped, and each section
is how that feature was decided. It is never trimmed and nothing loads it: read it for history
only. **A plan for something new goes in `docs/plans/` and follows `docs/plans/rules.md`.**

**`~/.claude/plans/` is swept after 30 days, without a word.** Claude Code's `cleanupPeriodDays`
deletes plan files along with old transcripts, and the hosting plan this file once called the
source of truth went that way. **Anything meant to outlast a month goes in the repo, or, if it has
to stay private, in this project's auto memory**, which the sweep spares.

**Deploying: `docs/deploy.md` is the source of truth**, runbook included. The machine-specific
half — which host, which directory, the public address — stays out of this public repo, in the
auto-memory note `hobbytracker-self-hosted-deployment.md`, with what survives of the hosting
decisions: the approaches already ruled out, and the one reason recorded nowhere else. **Read it
before proposing any change to how the app is hosted. Do not copy it into this repo, and do not
publish it anywhere.**
