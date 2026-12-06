# HobbyTracker

A personal hobby-tracking and journaling app. Games first; movies, TV, anime, books and music
follow. It doubles as a portfolio piece, so structure and explainability count as much as working
code — prefer the version that is easy to justify in a review over the version that is merely
shorter.

**Three documents, and they do different jobs.** `README.md` says what the app is, as a tour of
screenshots and six of the decisions worth reading, and links the rest of a reader's story in
`docs/`. **This file says how to work in the repo** — what is settled, what
fails quietly, and *which file holds the rest*. **`docs/` is one file per area**, read when the work
touches that area; the map below says which.

Working method the user asked for and has held to since the journal: **write the failing test first,
show it red, then implement.** Not implementation followed by an offer to add tests. Where a rule
exists to prevent something, its test is checked by reintroducing the thing.

## Where a session records what it learned

**In the `docs/` file for the area it touched.** This file changes only when the map gains a file, a
*settled* decision changes, the boot sequence changes, or a new trap earns a line in **What fails
silently**. If none of those four is true, this is the wrong file to append to.

The rule is here because the alternative was measured. On 25 August this file was cut from 172,464
characters to 124,573 — and eight days later it was back to 160,858, because there was exactly one
place to append and every session appended there. **Splitting only helps for as long as the appends
go to the split files.**

## The map

`docs/` is **referenced, not `@`-imported** — an import is inlined at session start, which would
organise the files and save nothing. Nothing below is loaded until something opens it, so **open the
file before editing the code it covers.** Keyed on the path about to be touched, which is the one
thing always known before an edit:

| Touching | Read first |
|---|---|
| `Domain/`, `Data/`, a migration, anything about timestamps or what year a row is in | `docs/data-model.md` |
| `LibraryService`, `LibraryController`, `frontend/src/board/`, `frontend/src/pick/` | `docs/board.md` |
| `frontend/src/journal/`, `LogEntryService`, `NoteService`, `NotePicturesController`, `PictureFormat`, `lib/shrink.ts` | `docs/journal.md` |
| `frontend/src/index.css`, `src/theme/`, `frontend/icons/`, `frontend/public/`, anything about colour, contrast or width | `docs/design.md` |
| `AuthService`, `AuthController`, `AccountService`, `AccountController`, `SessionValidator`, `Program.cs`'s auth block, `frontend/src/shell/`, `frontend/src/account/` | `docs/auth.md` |
| `StatsService`, `StatsController`, `HoursTally`, `frontend/src/stats/` | `docs/stats.md` |
| `frontend/src/export/`, `LibraryService.ExportAsync`, `ExportTitleDto`, the *Your data* group in Settings | `docs/export.md` |
| `frontend/src/news/`, `users.seen_change`, `PUT /api/account/seen-change`, a `lazy` import anywhere, `docs/history.md`'s *In the app* lines | `docs/design.md` — **What's new** — then `docs/deploy.md` for a page left open across a deploy and `docs/auth.md` for the marker |
| `ShareService`, `ShareController`, `SharedController`, `ISharedLibrary`, `ISharedStats`, `frontend/src/share/`, `lib/voice.ts` | `docs/auth.md` — **Sharing a board** — then `docs/board.md` for a shared column and its years |
| `Dockerfile`, `deploy/`, `PublicOriginMiddleware`, **or being asked to deploy** | `docs/deploy.md` — the source of truth, runbook included |
| **Picking up a feature from What is next** | `docs/plans/games-board-next.md` — its status table, its rules, then the feature's section |
| `Integrations/Igdb/`, `GameCatalogService`, `IgdbRelevance`, `DiscoverHideService`, `PasteMatcher`, `QueueService`, `frontend/src/search/`, `frontend/src/discover/`, `frontend/src/queue/`, `hobbies/games.ts` | `docs/games-igdb.md` — and for the queue's adds `docs/board.md`, for its look `docs/design.md` |
| `Integrations/Hltb/`, `Services/Hltb*`, `Services/TitleComparison`, `Infrastructure/Hltb*`, `board/estimates.ts`, `journal/HltbPin.tsx` | `docs/games-hltb.md` |
| `Integrations/OpenCritic/`, `Integrations/Steam/`, `Integrations/Wikidata/`, `GameReviewService`, `IgdbSteam`, `journal/ReviewRows.tsx`, `journal/useReviews.ts` | `docs/games-reviews.md` |
| `Integrations/Tmdb/`, `MovieCatalogService`, `TmdbOnMediaAdded`, `MoviesController`, `hobbies/movies.ts` | `docs/movies-tmdb.md` |
| `TvCatalogService`, `TvOnMediaAdded`, `TvController`, `Domain/TvShow.cs`, `hobbies/tv.ts` | `docs/tv-tmdb.md` |
| `Integrations/Mal/`, `AnimeCatalogService`, `MalRelevance`, `AnimeController`, `Domain/Anime.cs`, `hobbies/anime.ts` | `docs/anime-mal.md` |

**The last six are the hobbies; everything above them is the platform.** That is the axis the
split was made on, because the phase after it was a second hobby — and `docs/movies-tmdb.md` was
written as `docs/games-igdb.md`'s sibling, with no new section needed in any platform file.
`docs/tv-tmdb.md` is the films file's sibling in turn and assumes it: the provider, the client
and the attribution are shared, so it says only where television differs. `docs/games-reviews.md`
is `docs/games-hltb.md`'s sibling: three more providers behind a game's journal, OpenCritic,
Steam and Wikidata.

**`docs/anime-mal.md` is nobody's sibling and should be read whole.** Anime and television are
both episodic and that is where the resemblance ends: a different provider, a different client, a
pass with an episode and no season, and a card with two titles.

**Three files in `docs/` are written for a reader rather than a session**, and the README links
them: `design-notes.md` (all twenty decisions, six of which the README keeps short), `api.md`
(every route) and `history.md` (what shipped, in order). They were the README's until it became a
tour on 1 November 2026. **A route added or changed updates `api.md`, and a feature that ships
adds its entry to `history.md`, and one to the app's changelog, `frontend/src/news/changelog.ts`,
when a person using the app would notice it; a fix a person could have met adds both.** Since
#36 the app shows whoever is signed in what is new in it, and `news/changelog.test.ts` holds the
two files to each other: each app entry names its `history.md` entry, and every `history.md`
entry from #23's on names its app entries, *In the app*, or says it has none. **A changelog slug
is kept for good once shipped**, since it is each account's marker. `docs/shots/` holds the README's screenshots: a demo account on
a database of its own, never production, each a close crop framed on a soft backdrop of Shelf's
own colours, in Shelf Light and Shelf Dark as WebP at 1,760px, and the wheel as a GIF. **Each
still is a pair of Markdown images ending `#gh-light-mode-only` and `#gh-dark-mode-only`, the one
form GitHub's repo page opens bigger in the reader's own theme; a `<picture>` there is never a
link.** The wheel alone stays a `<picture>`, and `frontend/src/readme.test.ts` holds both. How
they were made is #30 in `docs/plans/games-board-next.md`.

## What exists

Everything below is built, merged and green. Nothing is half-finished.

| | | |
|---|---|---|
| **The board** | Five columns, On Hold among them, and any but Backlog taken off in Settings. Drag or a card's `⋯` menu, manual ranking, per-column sort, one year control over the whole board, and on games each column's hours under its heading, **whose counts of what the figures leave out open those titles**. **Every search result and Discover tile adds straight to Backlog, Playing or Completed**, dated as a drag would date it | `docs/board.md` |
| **Collapsing a column** | An arrow before every column's heading, side by side, **leaves the column its header, hours and sort control and none of its cards**, and still a place to drop one. Remembered per board and per browser, Dropped collapsed until it is opened; a share collapses for the visit alone, and the calendar under the board folds by the same arrow | `docs/board.md` |
| **A column past a page** | A column's first 100 titles and, under today's *Showing 100 of N*, **a *Load more* that brings the next 100**, on every board and on a share, the keyboard going to the first title it brought. **A drag sends the cards loaded and the server numbers the rest of the column after them**, in the order they had, and every sort ends on the newest pass first | `docs/board.md` |
| **A queue for adding many** | A page beside Discover and Stats where games wait off the board, **put there from a fourth quarter on every search result and Discover tile, or from a list of names pasted into a box**, each line matched against IGDB and the other names it keeps, where people's shorthand lives, and never guessed: a tie asks *Which one?*, and a year in brackets picks between two of one name. **A box on every row, Shift for a run, and a bar that adds a selection to one column in one go**, a history in its finish year, landing on the board in the queue's order. Games only, kept per account | `docs/games-igdb.md` |
| **Moving several cards at once** | *Select* in a column's header, on every board, puts a box on each of its cards: a press anywhere on one ticks it, Shift a run. **A bar at the window's foot, pinned to a phone's, moves what is ticked to another column a card at a time through a drag's route**, landing at the foot of what is loaded in the order they had. Into Completed it asks the queue's year once, out of it whether they were finished once, and **a move the server refuses stops the run there**, what moved staying moved | `docs/board.md` |
| **What should I play next?** | *Pick* in Backlog's header opens a panel: how long you want to play and genres to leave out, then a wheel of covers that spins onto one, or three suggestions. **Every title in the whole column has the same chance**, *Not this one* takes a game out of the draw, and *Start playing* is a drag's move | `docs/board.md` |
| **Stats** | A page under the games board for a year at a time: four tiles of headline numbers, then every finish as a cover by month, your hours against HowLongToBeat game by game, your ratings point by point, **each point opening the games rated there**, and the backlog oldest first with how long each title has waited. **Every finish opens its game's journal**, from its cover or its row, the board's drawer whole. **Every playthrough counts, where the board counts titles** | `docs/stats.md` |
| **The spreadsheet** | The games board as an Excel workbook, from a row in Settings: every title as its card shows it, every playthrough, every note. **Everything you have, not what the board is showing** — every column, every year, and the calendar's titles. Real dates and numbers, and nothing a formula | `docs/export.md` |
| **Deleting your account** | A tinted row in Settings, on every board, that opens into a warning naming the sign-in and counting every board, and **asks for the word *delete***. One row goes and the database cascades the rest; the catalogue stays. **Every other device is signed out at its next request**, because the session is checked against the account on every one | `docs/auth.md` |
| **What's new** | **The word *What's new* at the header's top right, or a line under it on a phone, whenever the changelog the app ships has entries newer than the newest the account has seen**, opening them, a heading and a sentence each; once opened it goes, and *What's new* in Settings holds every entry. **A page left open across a deploy says *Updated* and offers *Reload*** when it is looked at again, and *Make your own…* on one says why rather than blanking the app. Never on a share | `docs/design.md`, `docs/deploy.md` |
| **A share link** | One read-only link per board, made from a row in Settings that opens a dialog: a box for each part but Backlog, and the owner's name off until ticked. **Anybody holding it sees the board, its calendar and its Stats with nobody signed in**, under a banner, in words written to nobody, and never a note. Stopping kills the address for everyone | `docs/auth.md` |
| **The journal** | A modal over the board, or a drawer, in three ruled bands — the title, the pass, the notes; **a phone's fills the screen**. Rating, dates, dated notes, every earlier pass, and per-hobby fields. **The pass writes itself**; there is no Save button | `docs/journal.md` |
| **A game finished long ago** | **A start or a finish kept as a year**, for a game remembered only by the year: never a day nobody named, and never this year. **The ✓ on a tile asks *When did you finish it?* first**, a year, *Today* or *I don't remember*, with optional hours, its box starting at the year added last. The journal's dates each take a Day \| Year switch, on every board. A card says *2019*, the Stats page files a year's undated finishes after December, and the spreadsheet has a column of years beside each date | `docs/data-model.md` |
| **Pictures in notes** | Pasted, dropped or picked into a note, four at most, **shrunk in the browser** to a 1920 edge as WebP, and sent with the words in one request; a note can be a picture alone. A collage under the words, a lightbox Back closes, and on a card the newest note's first picture. **Kept in Postgres with the bytes apart from what a journal reads**, never on a share, and 1 GB an account but the admin's | `docs/journal.md` |
| **IGDB search** | A bar above the board. Two queries merged and re-ranked, mods and bundles filtered. **A switch beside it searches your notes instead**, on every board: every word in any order, and a note found opens its journal at the note | `docs/games-igdb.md` |
| **HowLongToBeat** | Four completion figures, a matcher that refuses rather than guesses, a queue, a backfill **that runs itself once a day**, a pin for when it refuses, and **an arrow beside the pin that asks again**, for a game matched before it had times | `docs/games-hltb.md` |
| **OpenCritic and Steam** | Two rows in a game's journal under HowLongToBeat's, on every column: **OpenCritic's top critics, tier and share who recommend it, and Steam's word and share positive**, each beside a link to its page. The pages are found the first time a journal asks — Steam's from IGDB, OpenCritic's from Wikidata with no matching — and an *OpenCritic ID* box pins one. **OpenCritic's key is optional**: without it the row is its link alone | `docs/games-reviews.md` |
| **The release calendar** | A *Coming soon* agenda under the board, **derived from Backlog rather than stored**: a title arrives in the column on its release day with no job having run. Dates shown at the precision a publisher announced, and a nightly sweep because they slip. **And a month at a time, from *Agenda · Month* at its heading's end**: a title announced to the day as its cover on that day's square, a month window in a strip over the grid, and everything vaguer listed under every month, never on a day nobody named; on a phone a mark per title, a press listing them | `docs/games-igdb.md` |
| **Discover** | A wall of covers for filling a board without searching, offered from under an empty search box: New releases, Popular now, Most anticipated, Most played, one list at a time. Every list was measured against IGDB before it was chosen, and every one carries a filter a search deliberately lacks. **And a fifth made from your own board, From your ratings**: what IGDB calls like the games you finished and rated 8 or more, less your board, each tile saying *Because you rated …*. **An eye on a tile's cover hides that game from all five for good**, until *Show again* in the list *1 hidden* opens | `docs/games-igdb.md` |
| **Films, from TMDB** | A second hobby end to end: its own board, search, detail table, and a drawer with a film's fields rather than a game's | `docs/movies-tmdb.md` |
| **Television, from TMDB** | A third hobby, on the same client and a **second source row**: seasons in a table of their own, and a pass that says which episode you are on | `docs/tv-tmdb.md` |
| **Anime, from MAL** | A fourth hobby, **one card per cour**: no seasons table, a pass with an episode and no season, a card with two titles, and a re-rank because MAL's order is wrong for a person | `docs/anime-mal.md` |
| **The design layer** | Semantic tokens, eight themes and one of your own behind a palette in the header, **Settings a dialog behind a gear beside it**, two densities, and a board that works at every width — **on a phone, one column at a time under a switcher pinned to the top**. An icon, and a manifest per theme, so it installs to a home screen **and both of its bars wear the theme**, the one at the bottom a day or so after a change | `docs/design.md` |
| **A theme of your own** | Three colours, the ground, the card and the accent, **made from one of the eight, which works the other seventeen out its own way**, in a panel beside the board that the board repaints behind as you pick, half the screen on a phone. **A tinted warning under a colour that cannot be read, and it can still be kept.** One per browser, a tenth choice in the palette's list, **stamped before the bundle like the eight** | `docs/design.md` |
| **Auth** | Google and Discord, an httpOnly cookie, and every pass and note scoped to whoever wrote it | `docs/auth.md` |
| **The sign-in page** | **The app's name and the README's first line**, naming the boards that are built, beside the README's hero with the journal and Stats under it, the card first on a phone. **Each picture in the theme's light or dark, never the device's**, on a backdrop of the theme's own colours. **Signing in comes back to where you were going**, and signing out does not | `docs/design.md`, `docs/auth.md` |
| **Deployment** | One Dockerfile, a compose file, Caddy in front, and an origin the app is told rather than left to guess | `docs/deploy.md` |
| **The schema** | Table-Per-Type over a shared `Media`, an Eastern journal clock, and instants rather than dates | `docs/data-model.md` |

**Four hobbies are live**, anime included, and **no new phase is queued**: every feature on the
games board's planned list is built, #37 the last, and books and music are on hold. See
**What is next**, which also lists the smaller things named but not built.

## Start here

Five things that will otherwise cost a first run an hour.

- **Sign-in and metadata credentials are all required to boot.** Google *and* Discord, IGDB *and*
  TMDB *and* MAL. The host fails deliberately and names the missing key; that is `ValidateOnStart`,
  not a bug to work around. **OpenCritic's key is the one exception**: without it a game's journal
  shows OpenCritic's link alone, and nothing refuses to boot.
- **Use http://localhost:5173, not the API's port.** The whole sign-in has to stay on one origin, and
  the Vite proxy is what makes that true. See **The five traps** in `docs/auth.md`.
- **Docker has to be up before the e2e suite is.** `docker compose up -d db`, and the daemon itself if
  Docker Desktop is not running — Playwright reports a database that is not there as the same
  unhelpful *"Process from config.webServer was not able to start"* that a build lock does.
- **A `dotnet run` of your own no longer stops the e2e suite,** but it does still stop `dotnet test`.
  See **Tests**.
- **Restart the API after pulling anything.** A running `dotnet run` goes on executing the binary it
  started with. Obvious written down, and not obvious at the time — it is most of why the
  HowLongToBeat repairs looked as though they had not worked, because the half of that feature you
  would test by hand (pinning an id) needs no restart to keep working. See **X may have slashes in
  it** in `docs/games-hltb.md`.

```bash
docker compose up -d db                      # Postgres on localhost:5432

# One-time: IGDB credentials. These are Twitch credentials — register an app at
# https://dev.twitch.tv/console/apps. Never put them in appsettings.json.
dotnet user-secrets set "Igdb:ClientId" "..."     --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Igdb:ClientSecret" "..." --project backend/src/HobbyTracker.Api

# One-time: TMDB credentials. One token, not a pair — TMDB's v4 read access token, from
# https://www.themoviedb.org/settings/api. No handshake and no expiry, which is why there is
# no auth handler behind it where IGDB has one.
dotnet user-secrets set "Tmdb:AccessToken" "..." --project backend/src/HobbyTracker.Api

# One-time: MAL credentials. A client id and nothing else — register an app at
# https://myanimelist.net/apiconfig. One header, no handshake, no expiry, and so no auth handler.
# There is deliberately no client secret: it signs the OAuth exchange this app never performs.
# Client-ID-only access is undocumented by MAL and was measured working; see docs/anime-mal.md.
dotnet user-secrets set "Mal:ClientId" "..." --project backend/src/HobbyTracker.Api

# Optional: OpenCritic's key, for the scores in a game's journal. A RapidAPI key, from
# https://rapidapi.com/opencritic-opencritic-default/api/opencritic-api — free for 200 requests a
# day. Without it the journal shows OpenCritic's link alone. Steam and Wikidata need no key.
dotnet user-secrets set "OpenCritic:ApiKey" "..." --project backend/src/HobbyTracker.Api

# One-time: sign-in credentials, one pair per provider. Both are required. Register the apps at
# https://console.cloud.google.com/apis/credentials and
# https://discord.com/developers/applications, each with
# http://localhost:5173/api/auth/{provider}/callback as an authorised redirect URI — the
# frontend's port, not the API's.
dotnet user-secrets set "Auth:Google:ClientId" "..."      --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Auth:Google:ClientSecret" "..."  --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Auth:Discord:ClientId" "..."     --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Auth:Discord:ClientSecret" "..." --project backend/src/HobbyTracker.Api

dotnet ef database update --project backend/src/HobbyTracker.Api --startup-project backend/src/HobbyTracker.Api
dotnet run --project backend/src/HobbyTracker.Api   # http://localhost:5201

cd frontend && npm install && npm run dev           # http://localhost:5173
```

**No provider app to hand?** The e2e Google stub doubles as a local provider:
`node frontend/e2e/support/google-stub.mjs`, then point `Auth:Google:AuthorizationEndpoint`,
`TokenEndpoint` and `UserInfoEndpoint` at `http://localhost:5397/o/oauth2/v2/auth`, `/token` and
`/v1/userinfo` in user-secrets. `dotnet user-secrets remove` them to go back to the real thing.

`docker compose exec db psql -U admin -d hobbytracker` for a shell. Credentials are `admin`/`password`
— a localhost throwaway, which is why they sit in `appsettings.Development.json` while the IGDB and
sign-in secrets do not.

**Every route but a share's reads is `[Authorize]`d, so a bare `curl` gets a 401** — including the
two maintenance refresh routes. Sign in in the browser and call them from its console, or drive `curl` with a cookie jar:

```bash
# Sign in once into a jar, then spend it. The redirect chain ends on the board.
curl -c /tmp/jar -L "http://localhost:5173/api/auth/google/start?returnUrl=/board" -o /dev/null
curl -b /tmp/jar -X POST http://localhost:5173/api/games/refresh
```

New migration:

```bash
dotnet ef migrations add <Name> \
  --project backend/src/HobbyTracker.Api --startup-project backend/src/HobbyTracker.Api \
  --output-dir Data/Migrations
```

**After a migration that adds a column a provider owns, run that provider's refresh** — `media`
rows are only ever written by a search, so a new column stays empty on the library you already have
until something goes and asks. `POST /api/games/refresh` for IGDB's columns;
`POST /api/movies/refresh` and `POST /api/tv/refresh` for TMDB's — **two routes, because films and
shows are separate source rows**; and `POST /api/anime/refresh` for MAL's. HowLongToBeat has its
own, which answers immediately rather than when the work is done: `POST /api/games/hltb/refresh`.
It also runs once a day by itself, but only over what `hltb_checked_at` says is due, so a migration
adding an `hltb_*` column clears that stamp or waits a month. See **The backfill runs once a day**
in `docs/games-hltb.md`.

**The release calendar is the first time that rule has a visible symptom**, so it is worth knowing
before it looks like a bug: until `POST /api/games/refresh` has been run once, every game has a null
release window, every game therefore reads as released, and the *Coming soon* section is empty on a
board full of titles that have not come out. The nightly sweep does **not** fix this — it
deliberately asks only about titles already known to be unreleased, because sweeping the ones with
no window never terminates. See **The backfill is a thing you run, and the sweep is not** in
`docs/games-igdb.md`.

**`POST /api/anime/refresh` exists for that and only that.** The other three also recover a title
whose enrichment failed on add; anime has no enrichment step, because a MAL search already answers
with everything a detail call would.

## Stack

| | |
|---|---|
| API | ASP.NET Core 10 Web API (controllers, not minimal APIs) |
| Data | EF Core 10 + Npgsql 10, PostgreSQL 17 |
| Frontend | React 19 + TypeScript, Vite 8, Tailwind v4, TanStack Query, dnd-kit, and write-excel-file for the spreadsheet, loaded only when one is asked for |
| External data | IGDB v4 (games) through Twitch; HowLongToBeat by scrape; TMDB v3 (**films and shows**, two source rows) on a static bearer; MAL v2 (anime) on a client id alone; and for a game's reviews, OpenCritic through RapidAPI (**an optional key**), Steam's review summary and Wikidata's query service, both keyless |

Pinned: `Npgsql.EntityFrameworkCore.PostgreSQL` 10.0.3, `Microsoft.EntityFrameworkCore.Design`
10.0.11, `EFCore.NamingConventions` 10.0.1. The `dotnet-ef` CLI must match EF Core (10.0.11).

**All package versions live in `backend/Directory.Packages.props`** — add a `PackageVersion` there and
a bare `PackageReference` (no `Version`) in the csproj. `CentralPackageTransitivePinningEnabled` is on
deliberately: without it the test project resolves EF Core 10.0.4 (Npgsql's declared minimum) while
the API resolves 10.0.11 via the Design package, which does not flow across a `ProjectReference`.

## Layout and conventions

```
/                        monorepo root
├── Dockerfile            two targets: the API, and Caddy serving the built SPA
├── .dockerignore         keeps a Windows bin/ and node_modules out of the build context
├── docker-compose.yml    local Postgres 17
├── deploy/               compose.yml, Caddyfile, .env.example, scripts/backup.sh
├── global.json           opts dotnet test into Microsoft.Testing.Platform
├── frontend/
│   ├── index.html        stamps the chosen theme, and the bar's colour, before the bundle loads
│   ├── vite.config.ts    /api proxy to :5201, and the Vitest config
│   ├── playwright.config.ts  starts three stubs, the API and Vite itself
│   ├── e2e/              specs, plus the IGDB, HowLongToBeat and OAuth stubs
│   ├── icons/            the icon's drawings; `npm run icons` renders public/'s PNGs from them
│   ├── public/           the manifest and the icons, copied into dist as they are
│   └── src/
│       ├── api/          one module per resource, mirroring Contracts/
│       ├── lib/time.ts   instants → Eastern, pinned. Never new Date().getFullYear()
│       ├── lib/release.ts  release DAYS, which are not instants — a publisher's calendar
│       │                 day belongs to no zone. Never new Date('2026-09-26')
│       ├── lib/passDate.ts  a pass's date: a day, or since #24 a year kept as the year it
│       │                 is, which never goes through lib/time. Hand it both halves
│       ├── lib/hours.ts  formatHours and formatMinutes — display, so board/ need not reach
│       │                 into journal/
│       ├── lib/useWheelStep.ts  a non-passive wheel listener; React's onWheel cannot cancel
│       ├── lib/useSelection.ts  ticks by id with Shift for a run, Shift read from the key: the
│       │                 queue's, and since #37 the board's Select mode's
│       ├── lib/useOverlayHistory.ts  the drawer's openness as a history entry, so Back closes it
│       ├── lib/storage.ts  localStorage that may refuse, read and written without throwing
│       ├── lib/preferenceStore.ts  a stored preference two components share, with no provider
│       ├── lib/pace.ts   how much you play: "How long will it take me?" and Backlog's line
│       ├── lib/voice.ts  who a page's words are to: the owner, or — on a share — nobody
│       ├── lib/useModalPanel.ts  a modal panel's keyboard: the journal's, the share dialog's,
│       │                 the picker's and a note picture's lightbox
│       ├── lib/shrink.ts a picture redrawn in the browser before it is sent; jsdom has no
│       │                 canvas, so Vitest replaces it and Playwright proves it
│       ├── hobbies/      ONE FILE PER HOBBY — every word a person reads, the genre list,
│       │                 search dispatch, and which fields a pass of that kind has
│       ├── board/        keys.ts owns every query key, sensors.ts the drag's activation
│       │                 distance, useBoard the writes, grid.ts the tracks the columns and the
│       │                 calendar share, hiddenColumns.ts what Settings takes off a board,
│       │                 useSelecting.ts and SelectBar.tsx a column's Select mode and its bar
│       ├── journal/      the drawer over the board
│       ├── search/       the bar and result strip above the board, and the add both surfaces share
│       ├── discover/     the Discover page: a wall of what is popular, or like what you rated
│       │                 highest, one list at a time
│       ├── pick/         "What should I play next?": draw.ts is its arithmetic, Wheel.tsx the
│       │                 wheel, PickPanel.tsx the panel over the board
│       ├── queue/        the queue's page: the box a list is pasted into (usePaste its lines),
│       │                 the queue and its bar, and useQueued, which the tiles' quarter reads
│       ├── stats/        the Stats page; stats.ts is its arithmetic, done in hundredths
│       ├── export/       the spreadsheet: sheets.ts builds the three sheets in the hobby's words,
│       │                 download.ts loads the writer only when the row in Settings is pressed
│       ├── account/      deleting your account: the tinted row and its warning, the sentence
│       │                 (warning.ts), and the delete the Settings menu holds
│       ├── news/         what's new: changelog.ts, the app's changelog beside docs/history.md;
│       │                 the header's word and a phone's line (WhatsNew.tsx), Settings' list of
│       │                 every entry, and behind.ts, whether the page is behind its deploy
│       ├── share/        a share link: its row in Settings and the dialog, and the two pages a
│       │                 visitor reads outside the session gate, under query keys of their own
│       ├── shell/        header, sign-in screen, session gate, hobbies, providers
│       ├── theme/        the eight themes, two densities, and the menu that picks them; a theme
│       │                 of your own: its arithmetic, the pairs it is held to, and the panel
│       └── test/         MSW server, fixtures, and the render helper
└── backend/
    ├── Directory.Packages.props   ALL package versions (central management)
    ├── Directory.Build.props      keeps bin/ and obj/ out of the source globs whatever
    │                              BaseOutputPath is. Not optional — see Tests
    ├── src/HobbyTracker.Api/
    │   ├── Program.cs        composition root — DI wiring lives here, nowhere else
    │   ├── Domain/           EF entities, no attributes, no persistence concerns
    │   ├── Data/             DbContext, SeedData, Configurations/, Migrations/
    │   ├── Integrations/Igdb/   client, auth handler, wire DTOs
    │   ├── Integrations/Hltb/   session, client, throttle, wire DTOs
    │   ├── Integrations/Tmdb/   client, image helper, wire models for films AND shows — no auth
    │   │                        handler, because a v4 read token never expires. (And no
    │   │                        Integrations/Auth: the OAuth handler is the framework's)
    │   ├── Integrations/Mal/    client, options, ONE wire model — search and detail answer the
    │   │                        same node, so there is nothing for a second one to say. No auth
    │   │                        handler and no image helper: a client id never expires, and MAL
    │   │                        sends full cover URLs where TMDB sends bare paths
    │   ├── Integrations/OpenCritic/  client and options — the key optional and stamped per
    │   │                        request, because whether there is one decides whether there is a
    │   │                        request at all
    │   ├── Integrations/Steam/       client and options, keyless: the review summary alone
    │   ├── Integrations/Wikidata/    client and options, keyless: IGDB's slug to OpenCritic's ids
    │   ├── Services/         orchestration (provider → database → DTO), and AuthService
    │   ├── Contracts/        what the API accepts and returns
    │   ├── Controllers/
    │   └── Infrastructure/   cross-cutting: exception handlers, the journal clock, JSON,
    │                         the HowLongToBeat queue + worker, AuthOptions, ICurrentUser
    └── tests/HobbyTracker.Api.Tests/
        ├── Infrastructure/   container fixture, host factory, fakes, TestAuthHandler
        └── Data/  Services/  Integrations/  Endpoints/
```

**The layering rule worth keeping: a provider's wire types never leave its own `Integrations/`
folder, and EF entities never leave the service layer.** Controllers speak `Contracts/` only.

Table and column names are snake_case, applied by `EFCore.NamingConventions`
(`UseSnakeCaseNamingConvention()` in `Program.cs`). Explicit `ToTable()` calls still win, which is how
the lookup tables keep their `_lu` suffix.

## Tests

```bash
dotnet test --solution backend/HobbyTracker.slnx    # backend
cd frontend && npm test                             # frontend
cd frontend && npm run test:e2e                     # a real browser
```

Note `--solution`: the .NET 10 SDK's Microsoft.Testing.Platform mode (opted into via `global.json`)
takes it, where the old VSTest mode took a bare path. The backend suite starts its own throwaway
Postgres via Testcontainers, so it neither needs nor touches the docker-compose database — but it does
need Docker running. A full run is about twenty seconds, and `npm run test:e2e` about five and a
half minutes end to end at 201 specs, measured on 9 October 2026. It took two and a half at 100,
so a longer run is the suite growing rather than the build slowing; count `bin/` if in doubt.

**A dev server blocks a build, and the ports being one apart never saves you.** Windows will not let a
build overwrite `bin/Debug/net10.0/HobbyTracker.Api.exe` while a `dotnet run` of yours is executing
it. It arrives as `MSB3027` buried inside a web server that Playwright describes only as *"Process
from config.webServer was not able to start"*. **`BaseOutputPath: 'bin/e2e/'` in
`playwright.config.ts` already holds the e2e run**, and three things sit behind that one line:

- **It is an environment variable, not a `-p:` flag.** MSBuild reads the environment as properties,
  and that API web server is *two* dotnet invocations chained — the `dotnet ef database update` in
  front has nowhere to take an MSBuild flag, and it is the one that fails first.
- **`obj/` stays shared on purpose.** The compilation is identical either way, so only the copy
  destination differs and the second build is a copy rather than a rebuild. `bin/e2e/` rather than a
  sibling `bin-e2e/`, so the existing `[Bb]in/` rule in `.gitignore` already covers it.
- **Reproducing the lock needs a `touch`.** With nothing changed MSBuild skips the copy, never
  attempts the locked file, and the suite passes while telling you nothing.
- **`backend/Directory.Build.props` is what keeps the trick from eating the machine, and it is not
  optional.** The SDK excludes only `$(BaseOutputPath)**` from the default globs — so the moment
  that points at `bin/e2e/`, the sibling `bin/testrun/` becomes ordinary Content and the build
  **copies it into the output**. The next run does it in the other direction, and it compounds.
  See **A build that gets slower every time you run it** below.

**`dotnet test` has no such fix and hits the same lock** — one environment variable at the call site,
because unlike the e2e run this is a thing you type rather than a thing that runs itself. Stopping the
dev server works just as well, and the default path is the right one when nothing is holding it, so do
not put this in a config file:

```bash
BaseOutputPath='bin/testrun/' dotnet test --solution backend/HobbyTracker.slnx
```

Choices worth not re-litigating:

- **Real Postgres, not in-memory or SQLite.** What is worth testing here is Postgres-specific: the
  partial unique index behind upsert idempotency, the `23505` the upsert recovers from, `text[]`
  columns, check constraints. A fake provider passes tests production fails.
- **Migrations, not `EnsureCreated`**, which builds DDL from the model and skips migrations entirely,
  so anything expressed only in a migration would vanish.
- **Respawn ignores `hobby_lu` and `source_lu`, and only those.** They are migration-managed reference
  data whose ids `SeedData` exposes as compile-time constants; wiping them between tests shows up as
  baffling foreign-key failures. **`users` is deliberately not on that list**: each test makes its own,
  which is what lets one test act as two people.
- **`ApiFactory` runs under a "Testing" environment**, so `appsettings.Development.json` and
  user-secrets do not load and real IGDB credentials cannot leak into a run.
- **No `Microsoft.NET.Test.Sdk` or `xunit.runner.visualstudio`.** Those make the project support VSTest
  as well as MTP, which is the mixed configuration the .NET 10 SDK refuses to run.
- **Shouldly, not FluentAssertions** — v8+ of the latter is Xceed-owned and "all rights reserved".

The frontend suite is Vitest over **MSW**, with no handlers registered by default and
`onUnhandledRequest: 'error'` — a request the test did not state is refused with an error printed,
not passed through. **That fails the request, not the test**: the suite stays green unless
something waits on the answer, so a request that must not be made needs a case that says so.
Measured on 9 October 2026, when a search bar asking for your notes while it searched titles
passed every case in its file but the one written for it. `src/test/library.ts` stubs a whole board in one call, because a component test would
otherwise have to state four column requests and the year list before it could assert anything.

**`renderWithProviders` sets `gcTime: 0`, and that default hides a whole class of bug.** A query is
collected the instant its last observer goes, so a board can never be handed a cache entry it left
behind — which is exactly how a card ends up rendered in two columns at once. Pass
`keepsCache: true` for a test about what the cache is left holding; two tests ask for it, both
about that card, and everything else is better off without a query outliving its test. See **A card
mounted twice** in `docs/board.md`.

**The drag gets a real browser.** jsdom has no layout and no pointer events, so a dnd-kit assertion
there passes or fails for reasons unrelated to whether dragging a card works. `npm run test:e2e`
starts ten servers itself — no manual setup beyond `docker compose up -d db`: a **HowLongToBeat
stub** on :5398 with `Hltb__MinSecondsBetweenRequests=0` (see **Testing it** in
`docs/games-hltb.md`); an **OAuth provider stub** on :5397 (see **The test harnesses** in
`docs/auth.md`); an **IGDB stub** on :5399, a **TMDB stub** on :5396 and a **MAL stub** on :5395,
which are what make "seed through the API, never the provider" possible at all, since `media` rows
are *only* ever written by a search; a **Steam stub** on :5394, an **OpenCritic stub** on :5393 and
a **Wikidata stub** on :5392, which every game's journal reaches when it opens (see **Testing it**
in `docs/games-reviews.md`); **the API** on :5202 under `ASPNETCORE_ENVIRONMENT=E2E`; and
**Vite** on :5174 with `VITE_API_TARGET` pointed at :5202. Two things about that wiring fail
quietly:

- **`--no-launch-profile` matters** — without it `launchSettings.json` pins :5201 and quietly wins over
  `ASPNETCORE_URLS`.
- **The migration is chained into the API's command rather than run from `globalSetup`**, because
  Playwright starts its web servers *first*: the API would be answering readiness checks from a
  database that did not exist yet.

**A separate `hobbytracker_e2e` database, on purpose.** The specs truncate between cases and the
development database holds the games you actually logged; one environment variable makes it impossible
for a test run to delete your backlog. Truncation leaves `hobby_lu` and `source_lu` standing, exactly
as Respawn does — but it does take `users` and `auth_identities`, so a run starts with nobody signed up
and one spec cannot be satisfied by the sign-in of the one before it.

### A build that gets slower every time you run it

**Fixed on 6 September 2026 by `backend/Directory.Build.props`. Kept because the symptom was
misdiagnosed twice, and the second misdiagnosis is in this file's own history.**

For weeks the e2e suite's API `webServer` would blow through its ten-minute timeout. It was
blamed on the machine and on a live virus scanner. **It was neither.** The build was slow because
**each run made the next one slower**, and nothing anywhere said so.

The SDK excludes `$(BaseOutputPath)**` from the default Compile/Content/None globs. That is
sufficient while `BaseOutputPath` is its default `bin/` — but **two things here override it**, the
e2e run to `bin/e2e/` and `dotnet test` to `bin/testrun/`, both to dodge the build lock above. With
it pointed at `bin/e2e/`, the sibling `bin/testrun/` is no longer excluded, so it is globbed as
ordinary Content and **copied into the output**. The next run, pointed the other way, copies the
now-larger tree back. It doubles.

What that had reached, measured before the fix:

| | |
|---|---|
| `bin/` across the two projects | **289,490 files, 1.68 GB** |
| Nesting | `bin/e2e/…/bin/testrun/…/bin/e2e/…` **twenty-five levels deep** |
| A *no-op* incremental build | **3m21s** — 37.9s in `DefineStaticWebAssets`, 23.2s in `_CopyOutOfDateSourceItemsToOutputDirectory`, both just walking the pile |
| The same build, after | **7.6s** |
| `npm run test:e2e`, start to finish | **timed out at 10m** → **2m37s, 100 specs** |

**What made it hard to see.** Every symptom pointed somewhere else. Playwright reports a slow
`webServer` the same way it reports a missing database. `git status` is clean throughout, because
`bin/` is ignored. The build genuinely is compute-bound, so "the machine is busy" fits. And it is
*intermittent by construction* — it only crosses the ten-minute line once the pile is big enough,
which is why it worked, then flaked, then failed reliably.

**The measurement that broke it open was `-clp:PerformanceSummary`.** CPU sampling had already
ruled out the virus scanner — the build processes burned ~1s of CPU per second of wall clock,
which is compute-bound, where AV interference looks like *low* CPU and high wall time. The
performance summary then named `DefineStaticWebAssets` and the copy target, and Static Web Assets
has no business taking 38 seconds in an API with no `wwwroot`.

**If a build here is ever mysteriously slow, count the files in `bin/` before anything else.**

```bash
find backend/src/HobbyTracker.Api/bin -type f | wc -l    # ~200 is right; 100,000 is the fault
```

**Do not pipe a suite through `tail` — the exit code you get back is `tail`'s.** A run that
reports success while a spec failed is worse than no run at all, and this cost a merge: `npm run
test:e2e | tail -40` came back green with one spec red. Redirect to a file and echo `$?`, or let
the command exit on its own. Both suites are long enough that the temptation is real.

**`journal.spec.ts`'s "a replay starts empty" can go red under full-suite load, and it is a flake.**
It fails inside `writeNote` with *"element was detached from the DOM, retrying"* — a React
re-render race between the locator resolving and the click, not a logic failure. It has passed
alone and in a full re-run since. If it recurs, the fix is waiting for the drawer to settle in
`e2e/support/board.ts`, not anything in `NoteList`.

**`journal.spec.ts`'s "clicking away from the drawer closes it" is a second one, and it is worse.**
The backdrop click does not close the drawer, and the assertion sits there watching it for ten
seconds. **Measured rather than assumed**, on a machine busy with something else: 6 passes to 7
failures over thirteen runs of that spec alone; **1 failure in 3 with the `/board/:hobby` work
reverted**, so it is not that change's doing; and **0 failures in 8** when the same test body is
copied verbatim into a file of its own. That last number is the useful one — it says the cause is
not the click, the timing or the history entry, all of which a probe showed behaving correctly.
Do not "fix" it by adding a wait before the click: a copy with no wait passed 4 of 4. **It did not
recur across four full-suite runs on 6 September**, including two while a build was running, so it
is genuinely intermittent rather than steadily worsening — but the measurements above stand and
this note stays until something explains them.

**Run `journal.spec.ts` on its own and "a finished game dragged back to the backlog stays there"
fails, every time so far.** Measured on 2 October 2026: it failed all four runs of the file
alone, two on `main` and two on the #4 branch, and passed in both full-suite runs that day. After
the reload the card is back in Completed, so the move did not persist. The likely cause, not yet
proved, is that the spec reloads as soon as the optimistic move shows, which can abort the move's
request. "Clicking away from the drawer" failed in one of those two full-suite runs, in two of
the four lone runs of the file (one on each branch), and in none of ten runs of it alone. Neither
is a reason to doubt a change that passes the full suite; both are reasons to read a lone run of
that file with care.

## Settled — do not reopen

Decided with the user. Each is a real decision with a cost that was accepted, not a default.

| | |
|---|---|
| Shape | Vite + React + TS SPA, client routing. Not Next.js |
| Scope | **`/board/:hobby`, `/board/:hobby/discover/:list`, `/board/:hobby/stats/:year` and, since #32, `/board/:hobby/queue`, behind a session, plus `/signin`, and a share's `/share/:token` and `/share/:token/stats/:year?` outside it.** Search is a bar on the board, not a screen; `/board` and `/search` both redirect to the games board. There is no title detail page and no year-in-review page, both dropped on 1 November 2026: the journal drawer holds a title, and the Stats page is the year in review |
| Columns | Backlog · Playing · **On Hold** · Completed, **then Dropped last** — **and the labels are the hobby's**: a film or a show is Watching and Watched. `columnsFor` in `hobbies/` is the one list; the board draws it less anything taken off in Settings, and hands *that* list to every card's menu. **No columns a person names themselves** — `LogStatus` is one shared vocabulary, and the year rules and the transitions depend on what each value means |
| On Hold | **After Playing, a plain column, and exempt from the year like Backlog** — Playing with the controller put down, so it takes Playing's rule for the dates and keeps where you were in a show. A fifth `LogStatus` with **no migration**, because `status` is unconstrained text. Position, look and width were each picked from rendered screenshots on 17 September 2026. `docs/board.md` |
| Hiding a column | **Any but Backlog, per board, per browser, from a Columns group of checkboxes in Settings.** Not rendered, not fetched, not a drop target, not offered in a card's menu — and nothing written, so its titles are there when it comes back. Backlog stays because search adds to it. `docs/board.md` |
| Collapsing a column | **The journal's chevron before every column's heading, side by side only, Backlog too**: a collapsed column keeps its heading, count, hours and sort control, loses its cards and stays a drop target, **which is what makes it not hiding**. **Per board and per browser** in `board/collapsedColumns.ts`, Dropped collapsed with nothing stored and open once opened; named *Collapse Completed* / *Expand Completed*, so the board no longer says *hide* for a fold; **nothing in Settings**, #27's open question; a share collapses for the visit and stores nothing; the calendar's *Hide* became the same arrow. Eleven picks in a round of words and a round of renders on 22 November 2026, every one the recommendation. `docs/board.md`, `docs/design.md` |
| A column past a page | **Its first 100, then *Load more*, the next 100 a press, on your board and on a share**: today's *Showing 100 of N* centred over Discover's button word for word, at its own width on a phone too; *Loading…* while a page comes and a failure's words over the button; **no button collapsed, its pages kept, and nothing once every page is in**. A column keeps its pages through a move, an add, a removal, the journal and the poll; a reload, a sort or a year starts at 100. **The server numbers what a drag did not send after what it did**, in the order it had, so a drag under a year puts that year above every other as a block, and **every sort ends on the newest pass first**. The keyboard to the first card a press added, and on a share to its name, the user's pick at the build. Seven picks in a round of words and a round of renders on 28 November 2026, every one the recommendation. `docs/board.md`, `docs/design.md` |
| Settings and the themes | **The themes a palette in the header, the user's own answer, to prepare for #28; Settings a dialog behind a gear beside it, the user's addition**: 768 wide from 768px, the user's pick over 672, *Every board* beside this board's settings and *Your data* across the foot, the user's pick, each choice one line. **Seven settings added, each a store per browser that its reader subscribes to**: your pace with *Clear*, which forgets both answers; what a card shows, which a share ignores; which board `/` opens on; which boards the header names, never the one you're on; dates day first, the time of day as it was; skipping the wheel's spin; and the games hidden from Discover. A board's setting only where the board has it. **The journal a modal by default, and below 768px the drawer's full screen whichever is chosen.** Two rounds of renders on 21 November 2026; the built header and dialog match the picked prototype to the pixel. `docs/design.md`, `docs/board.md`, `docs/journal.md` |
| A theme of your own | **Three colours, the ground, the card and the accent, made from one of the eight, and the other seventeen worked out as that theme works them out**: a colour between two others stays as far between them, and one there to be read keeps its hue and has its lightness solved until it reads on the new card as it did on the old. **A tinted warning under the colour a failing pair answers to, and the theme can still be kept**, because it is your own screen: *Hard to read* against text's 4.5:1, *Hard to see* against a mark's and a stripe's floors, from **one list of seventeen pairs that `index.css.test.ts` reads too**. **One, per browser, never on a share**; *Your own · From Shelf Dark* a tenth choice in the palette's list, *Make your own…* or *Edit…* under it in the accent; **a panel beside the board with no scrim**, the board repainting as you pick and a press on it doing nothing, a sheet over half a phone's screen; the browser's swatch and a box for a typed colour; *Made from* keeping your three. **Kept as the twenty values worked out, so the pre-paint script only copies**, and `THEMES` stays the eight and System. All thirteen picks were the recommendation, from two rounds on 21 November 2026, and the built list and panel match the picked prototype to the pixel. `docs/design.md` |
| The installed app's bars | **Both are the theme's ground**: the status bar from the page's `theme-color`, and since #31 the bar at the bottom from **a manifest per theme**, because since Chrome 153 an installed app's navigation bar is its manifest's `theme_color`, read from the copy kept in the app, and no tag reaches it. **A day or so behind a change**, Chrome's own cadence: a check on a launch at most once a day, then the app built again on a charger and Wi-Fi. **Every field but `theme_color` is System's**, the `id` above all, or Chrome would take it for another app. **System keeps Shelf Light's paper at the bottom**, since a bar a day behind could never follow the device at sunset, and **a theme of your own takes its base's**, as a manifest is a file. Measured on the user's phone on 25 November 2026, checked against Chromium's source on the 27th, and every pick the recommendation. `docs/design.md` |
| On a phone | **One column at a time below Tailwind's `md`, chosen from a segmented switcher pinned to the top** that counts every column and takes a dropped card. A finger holds still for a quarter of a second to drag, so a swipe scrolls; a mouse still drags from 8px. Picked from four layouts rendered at 390px on 1 October 2026. **A column not shown is not mounted**, because a hidden one is still a drop target. `docs/design.md`, `docs/board.md` |
| A hobby's words | **`frontend/src/hobbies/`, one file per hobby.** Column labels, the length label and its format, the pass noun, the genre list, search dispatch, which fields a pass has, and how it says where you are in one. Never a branch on the slug |
| Anime | **Its own hobby, from MAL, and one card per cour** — Frieren and Frieren 2nd Season are two cards because they are two MAL ids. Anime does not appear in a TV search; **the Movies board is deliberately left alone**, and that asymmetry is intended. A film reads fine on two boards; a series with episode progress on two boards is the confusing case. `docs/anime-mal.md` |
| An anime's name | **The English title leads and the romaji one sits under it** — card, drawer and search tile alike, and `sort=title` files it under the name on screen. It shipped the other way round and was reversed the same day, so the code-shaped argument for romaji-first is a temptation rather than a finding: `media.title` still holds the romaji, because that is what a MAL search matches on. Presentation only, and nothing is stored twice. `docs/anime-mal.md` |
| Where you are | The season-and-episode pair is **television's**; anime has the episode alone, because the cour *is* the entry. `PassFields.progress` is `false \| 'episode' \| 'season-episode'`, and **the database no longer holds the rule** — `ck_log_entries_episode_needs_season` is gone, and each hobby's form holds it instead |
| Dropped | A muted well **at the far right**, after the progression, collapsed by default. It spent 29 August to 7 September 2026 ahead of Backlog and came back; the argument on both sides is in `docs/board.md`. *Move to Dropped* in a card's menu, or a drag — **collapsed or not**; drag out to un-drop |
| Card corner | An **`⋯` options menu on every column**: every other column the board is drawing, then *Remove from board* |
| Adding from a tile | **+ ▶ ✓, one control in equal thirds, on every search result and Discover tile** — Backlog, Playing, Completed, and never On Hold or Dropped, less any column taken off in Settings; a title not out offers *Add to calendar* alone. **`POST /api/library/{mediaId}` names the column and the server dates the first pass by the drag's own rule**, so an add and a drag cannot disagree, and a title already on your board is a 409. **Since #24 the ✓ asks when the title was finished first**, and the add names the finish it was told. **Since #32 a board with a queue has quarters for thirds**, the queue's mark last, putting the title in your queue and not on the board, and a title queued says *In your queue* in the control's place; never on a title not out. A tile then names the column the title is in. Picked from rendered comparisons on 24 September 2026, the quarter on 27 November; what it says mid-add is still to be designed. `docs/board.md`, `docs/games-igdb.md` |
| Note on a card | The last thing you wrote about a title, **across every pass**, clamped to two lines. Every other field on a card comes from the current pass; this one deliberately does not |
| Column hours | **A muted line under each heading, games only for now**: what the column's titles take to beat, added up over the whole column rather than the page, and on Completed your hours against that, over the games that have both. **Playing says *to beat*, not what is left.** On a phone it sits beside the sort control rather than in the switcher. Each was picked from renders on 1 October 2026. `docs/board.md`, `docs/design.md` |
| What a header leaves out | **On your board each count after a figure is a button in the accent, the user's pick over a dotted underline**, opening a list of the titles it counts: a cover and a name each, no heading, **under the whole header at the column's width**, one list at a time. A title in it opens its journal, **at Hours played from the list without your hours**. The lists come with the column, from the rows its sums read, in its order; **a share and the Stats page count and never name**. Two choices in words and three from renders on 3 November 2026. `docs/board.md`, `docs/design.md` |
| How long | **A quiz behind a link under a game's estimates**, not a calculator always open: how much you play, how you will play it, then a date. Remembered per board and per browser, so the next game is one press; a card's `⋯` menu opens it as *How long for me?*. Backlog, Playing and On Hold only. **Backlog's header gains a second line at your pace.** The user's own idea, picked over the recommendation from renders on 2 October 2026. `docs/journal.md`, `docs/design.md` |
| Saving a pass | **The pass writes itself and there is no Save button.** A change arms a 500ms timer; the timer checks the rules and sends every field. Leaving a field deliberately does *not* send it — that would be a write per stop while tabbing, and would write "season 2, no episode" on the way to naming one — but **closing the drawer does**, which is the one hole a form like this opens. A refused value stops the write and stays on screen to be corrected. `docs/journal.md` |
| Stats | **A dashboard under the board, one year at a time** — `/all` for every year — that counts **every playthrough rather than every title**: a finish replayed since still counts in its year, so the Completed column can show a different count. Completion is the share of what was *started* in the year, finished. Games only, from `HobbyDefinition.stats`. All twelve choices — four before any render, eight from renders on 2 October 2026 — were the recommendations. `docs/stats.md`, `docs/design.md` |
| A rating's games | **On your Stats page each rated column of the Ratings chart is a button**, its count in the accent and a tab under it when open, **opening the finishes rated at that point in the panel, two across**: a cover, a name and the exact rating a row, the user's pick, highest first. **Nothing opened from a row until #25, which reversed it**: a row now opens its game's journal. A game finished twice at the point is two rows, each with its day, the user's pick. **One filing for a column and its list**, so a count is its list's length. A press elsewhere leaves it open, since closing it would move what is under the pointer. **A share's chart is the picture it was.** Five choices in words and four from renders of the user's finishes on 7 November 2026. `docs/stats.md`, `docs/design.md` |
| A finish's journal | **On your Stats page a finish's cover and its row in a rating's list open its game's journal, current pass first: the board's drawer, whole, moves included.** A move made there lands last in its new column, where the board's own journal lands it. **Every write that can change a finish settles the page**, from the drawer over it and from the board, because the app keeps an answer 30 seconds and a move was missing from the page on the way back. A cover rings in the accent under the pointer, a row is a button with its name in the accent, and a phone keeps today's 32px covers. **Not on a share**, which `Dashboard`'s type holds. The hours chart's rows and the backlog's were offered and left alone. Four choices in words and three from renders of the user's finishes on 20 November 2026, every one the recommendation. `docs/stats.md`, `docs/design.md` |
| What's new | **A changelog beside `docs/history.md`, `frontend/src/news/changelog.ts`, in the app's own words, oldest first, each entry a slug of the day it deployed and a name, kept for good once shipped**, and a test holding every `history.md` entry from #23's to its app entries. **Seen per account, `users.seen_change`, and when opened**: the word *What's new* first in the header's top right from 768px, in the accent in *Sign out*'s frame, opening a panel 416 wide; below 768px a line under the nav, *New*, the newest's heading and *and more*. A heading and a sentence an entry, never a count; nothing offered to a new account; every account there at #36's deploy shown #36's entry once; and the month before #36 written up too, the user's pick. **A page learns it is behind by the bundle's own name** when it comes back into view, after every frontend deploy, and says *Updated* and *Reload* in the word's place; *Make your own…* on one says why in the palette's list. **Nothing reloads by itself.** Settings' *What's new* last in *Every board*, every entry newest first in a dialog, and reading it counts as seeing them, decided at the build. Never on a share or the sign-in page. Sixteen picks in two rounds on 5 December 2026, fifteen the recommendation. `docs/design.md`, `docs/deploy.md`, `docs/auth.md` |
| Deleting an account | **A tinted row under *Your data* on every board, opening into a warning that asks for the word *delete***, in any case, before its filled button works. It names the sign-in, counts each board in the hobby's own word, and says the nightly backups keep a copy for about two weeks. **`DELETE /api/account` removes the `users` row and the cascades take the rest**; `SessionValidator` checks every cookie against its account, so other devices are signed out rather than left as a user with no row. Afterwards the sign-in card reads *Account deleted*. Every choice was the recommendation, from renders on 4 October 2026. `docs/auth.md`, `docs/design.md` |
| Sharing | **One revocable link per board, from a Sharing row in Settings that opens a dialog.** Every part but Backlog is a box (Playing, On Hold, Completed, Dropped, Coming soon, Stats), **stored as the list shown**, so anything added to the app later stays off existing shares; the owner's name is a box, off until ticked; **notes never**. A share is the board, its calendar and its Stats page, read-only, under a banner, in words written to nobody, and **Stats is whole**. Unknown, stopped and switched off are **one 404**, and a share's years come only from the columns it shows. The token is plain text, so Settings can show it again, and stopping deletes the row. **Scoping stays at the call site**: a share's reads name the token's owner, and `ICurrentUser` is never swapped for one. Every choice but the banner, the user's own over a heading, was the recommendation, from renders on 4 and 5 October 2026. `docs/auth.md`, `docs/design.md` |
| The sign-in page | **The card says *HobbyTracker* and the README's first line**, its nouns the built boards' `titleNoun(2)`, so a fifth board joins by being built; **no credits line, the user's pick**. **The README's hero beside the card from `lg`, and the journal and Stats side by side under them with their tops at the first screen's foot: three pictures, the user's pick over the hero alone**; one column below `lg`, the card first, so both providers are on a phone's first screen. **Every picture on the README's soft backdrop made from the theme's own ground and accent**, and **light or dark by the root's computed `color-scheme`, never the device's**, which a `<picture>` would follow. Copies made for the page at the widths it draws them, in `srcset`, fingerprinted by Vite; never the GIF. **After a delete the card alone, and a share's two cards as they are.** **Signing in comes back to the address the gate turned away; signing out carries none**, so it opens the board that opens first. Fourteen picks in two rounds of renders and a follow-up on 3 and 4 December 2026, twelve the recommendation; the built page differs from the picked prototype by no pixel. `docs/design.md`, `docs/auth.md` |
| Searching notes | **A *Titles \| Notes* switch beside the search box: one box, and never both at once**, starting on Titles at every load. **Every word in any order, each matched as the characters it is by `ILIKE`** — not full-text search, because notes are written in Japanese — over one board's notes, newest first, fifty at most. A card per title with its cover, and a note found opens the journal **at that note**: scrolled to, a bar beside it, its words marked and the keyboard on it. **The words wear the accent at 25%, the user's pick over bold, which puts red behind text on Ember.** Four choices before any render and four from renders on 9 October 2026. `docs/games-igdb.md`, `docs/journal.md`, `docs/design.md` |
| Pictures in notes | **Kept in Postgres, in two tables with the bytes apart**, on every board at once. In by a paste, a drop or a picker button, **a paste carrying words being words** (Excel puts a picture of the cells beside them), and sent with the words in one request, never ahead. **Shrunk in the browser to a 1920 edge as WebP at 85**, with a small copy for the card. Four to a note, 2 MB a picture, and **1 GB an account unless `users.role` is `admin`**, the user's choice for their own, the column's first reader. A collage under the words, a lightbox Back closes, the edit box taking pictures as the compose box does, a *Pictures* count in the spreadsheet, and pictures counted in the deletion warning. **On a card, the newest note's first picture 28px tall, the user's pick over the words *A picture***. Six choices in words and seven from renders on 30 October 2026. `docs/journal.md`, `docs/data-model.md`, `docs/design.md` |
| Picking what to play | **A *Pick* button in Backlog's header, the user's pick over a sentence under the search box**, opening a dialog: four bands of the hours a card prints (an evening, a weekend, a few weeks, a long haul) and genres left out by the one a card is painted as, then *Spin*, a wheel of up to eight covers, or *Suggest three*. *Not this one* takes a game out of the draw until the panel closes. **The whole column, never a page, and the pick made before the wheel turns**, so reduced motion shows the same pick. Backlog only, games only, never on a share, nothing offered unasked and nothing recorded. Four choices in words and six from renders of the real backlog on 25 October 2026. **Since #26, 576 wide and centred from 768px with a 400 wheel, and each length's count on a line of its own**, four picks from renders on 20 November 2026, every one the recommendation. `docs/board.md`, `docs/design.md` |
| A queue | **A page of its own at `/board/:hobby/queue`, games first and kept per account**, the box a list is pasted into beside the queue at 1440 and above it on a phone. **A line is matched on the server by its name or one of IGDB's other names, then by the part after a colon only when no name is close, with `HltbMatcher`'s checks; a tie is *Which one?*, never a guess**, and a year in brackets breaks a tie and does nothing else. A line found goes in at once with *Not this one* beside it, every line stays in the box until *Paste more*, and a title on your board or not out is never queued. **A box on every row, *Select all* and Shift; the bar under the heading, pinned to a phone's foot**: one column, and for Completed a year, *Today* or *I don't remember*, the year box starting at the year added last, by the bar or the ✓. **Added a game at a time through the tile's own route, last first**, so the column reads as the queue did; a 409 kept on its row, any other failure stopping the run. One line every 700ms at most, for everybody. Twenty-six picks at the workshop on 27 November 2026 and five at the build on the 28th, every one the recommendation. `docs/games-igdb.md`, `docs/board.md`, `docs/design.md` |
| Moving several cards | **A Select mode on one column at a time, entered and left on purpose, on every board**, the user's pick over the plan's games first: *Select* in the header after *Pick* and before the sort control, *Done* in its place; in it a card keeps its face, loses its corner and its way into the journal, drags nowhere, and a press anywhere on it ticks it, its box before the stripe and its edge in the accent once ticked; Shift a run, *Select all* or *Select the 100 shown*. **Moves only**: removing stays a card's. **The bar floats at the window's foot from `md`, pinned to a phone's**, with a quiet *Done* of its own and a line when a move into Backlog clears starts. **A card at a time through a drag's route, never at once**, at the foot of what is loaded in the order they had, the order written once in My order, settled once; **a refusal stops the run there**, the rest ticked. Into Completed #24's year asked once, **the move route taking `completedYear` and `undated`**, a year before a pass's start refused in the journal's words; out of it #14's question once. Ends once the lot has moved, the line under the heading and the keyboard on *Select*, and on Escape, a phone's switch, the year or the column's sort. Eighteen picks in two rounds on 5 and 6 December 2026, every one the recommendation, and seven more decided at the build; the built mode matches the picked prototype to the pixel in eight states. `docs/board.md`, `docs/design.md` |
| A game's critics and players | **Two rows under HowLongToBeat's in the journal's top band, on every column**: OpenCritic's top critics rounded, its tier and the share who recommend it, **the user's pick** over score and tier alone, knowing it takes two lines in the drawer and three on a phone; and Steam's word with the share positive, English and all time, the store page's line. Each beside *View on OpenCritic* or *View on Steam* of its own, in a new tab. ***Not out yet* before release and *Too few reviews* after** where OpenCritic has no score; `…` while asked; **OpenCritic's link alone without a key**, which is optional; and **no Steam row for a game with no page of its own there**, collections included. **Steam's page from IGDB, OpenCritic's from Wikidata by IGDB's slug** — the plan's OpenCritic search was not taken — kept on `games` once found; the verdicts kept a day under each provider's own id, never a person's. **An *OpenCritic ID* box on every game** takes a number or a whole address, checked against OpenCritic when there is a key. Eight choices in words and five from renders with real scores on 12 November 2026, every one but OpenCritic's words the recommendation. `docs/games-reviews.md`, `docs/design.md` |
| Asking HowLongToBeat again | **A circular arrow between the pin's box and its link, on every game, the user's pick over *Check now* in the no-estimate line.** There and then, as the pin is, and the title back; **a 409 naming an id HowLongToBeat no longer has**, because its old figures are kept. It turns in place while it checks and dims under reduced motion. ***Last checked Sep 11* under the row on a game with no figures, the user's pick over every game**, and *Checked just now* after a press, nothing more, until the drawer closes. **The backfill once a day by its own 30-day rule, the user's pick over nightly for a release's first three months**, off in Development and in both test harnesses. Two choices in words and five from renders on 3 November 2026. `docs/games-hltb.md`, `docs/design.md` |
| Spreadsheet | **A three-sheet `.xlsx` of everything on the board** — Games as the cards show them, every playthrough, every note — from a row in the *Your data* group across the foot of Settings. Every column, every year and the calendar's titles, because the year control and Settings decide what you see, not what you have. ISO dates as real date cells, numbers as numbers, nothing a formula, and the HowLongToBeat link a plain address. **The server sends facts and the client writes the words**, through write-excel-file loaded when the row is pressed. Games only, from `HobbyDefinition.export`. Every choice but one was the recommendation, from renders on 4 October 2026; *All genres* and the link were the user's. `docs/export.md`, `docs/design.md` |
| Year | **One control above the whole board**, defaulting to the latest year there is. Backlog and On Hold are exempt; the other three filter on the date each is about. It **follows that list both ways** — a replay brings a year into existence and undoing it takes one away — and holds only when the list empties entirely, which is the one case where following changes nothing but the label. `docs/board.md` |
| Coming soon | **A view of Backlog, under the board — not a status and not a column of its own.** An unreleased title is a real Backlog entry, so release day needs no job: the same row starts answering the other question. Shown at the precision a publisher announced, never a day nobody named. **Only a day counts down**, in words and in a bar, and never for a cancelled title; **each title sits at the last day it could come out, with a quarter under a heading of its own**, so no heading repeats. It sat at the first day until 23 October 2026, when all four choices were picked from renders, each the recommendation. And it is **two of the board's tracks wide** rather than the whole of it — laid out on the board's own grid, so it follows the column count. **Since #33 it shows a month at a time too, from *Agenda · Month* at its heading's end** in the journal's *Day \| Year* form, the agenda the default, kept per board and per browser and on a share for the visit: still two tracks, covers alone; a month window in its strip, and every wider window and the undated listed under every month's grid; arrows from this month to the last holding a day, opening on the first holding a title; Sunday first; on a phone a mark per title, a pressed day listing them. **No week view**: 10 of the 13 weeks on the user's calendar were empty. Sixteen picks in two rounds on 29 November 2026, every one the recommendation. Games only, because IGDB is the only provider asked for a release window — and that is a fact about providers, not a branch on the slug. `docs/games-igdb.md`, `docs/design.md` |
| What counts as coming | **Asked a provider and got no date at all is *TBA* on the calendar**, whatever shape the nothing arrived in — that is *Stellar Blade: Blood Rain*, and it read as released until 12 September 2026. **A title the provider calls a rumour is not**, because it was never announced, and it stays in the Backlog column. Measured both ways round in `docs/games-igdb.md` |
| Discover | **A page of its own, a wall with tabs, one list at a time**, offered by a sentence under the empty search box — for finding what to add, where search is for adding what you have in mind. Four lists the same for everybody and a fifth made from your board, **48 covers a page, with a Load more that asks for the next page from the place the server said the last one stopped — never by page number**, because two lists drop titles after IGDB answers. Tile, density, tabs, words and the on-board chip were each picked from rendered comparisons on 23 September 2026, and the Load more button and the line that ends a list on the 24th. **Browsing upserts, as search does**, and **every list carries `themes != (42)` and leaves DLC, seasons and updates off, which search deliberately does not.** Games only, and that is a fact about providers. `docs/games-igdb.md` |
| From your ratings | **A fifth Discover tab, last, of what IGDB calls like the games whose latest finish you rated 8 or more**, ordered by how many of those name a game and then by how many people rated it. **A version asks about its original; your board and every board title's original are left out, from any column; nothing fewer than ten people rated is offered**, because the user would not rest it on IGDB's scores. **Its two IGDB questions are cached under the ids each asked about, never under the list and the day**, which would hand one person's list to the next. Each tile says *Because you rated Hollow Knight 9 and 2 more* in up to three lines, the user's pick over *Like …*, and with nothing rated 8 or more the tab says so in a line of its own. Every other choice was the recommendation, from the user's real ratings and renders on 7 November 2026. `docs/games-igdb.md` |
| Hiding from Discover | **That one IGDB entry, never its series or its versions, the user's picks, off all five lists and never out of a search; kept per account.** An eye struck through on the cover's top-right corner, **the user's pick**, shown under the pointer, with the keyboard in the tile and always on a phone, **the user's pick over always**. A hide made on this visit is **a plain card with Undo in its tile's place until the page is left**; *1 hidden* by the way back to the board opens the list, newest first, *Show again* on each, **and since #27 so does a row in Settings**, which counts them. A title on your board offers no hide, and the deletion warning does not count them. **Applied after IGDB's answer is kept, never in the shared question or key**, and so **every list asks IGDB for twice the wall**, the user's pick when the build asked on 13 November 2026, so a page with hides on it still holds 48. Nine of thirteen choices were the recommendation, from renders of the user's own list on 13 November 2026. `docs/games-igdb.md`, `docs/design.md` |
| Ordering | `manual` is the default sort; dragging is enabled **only** in that mode |
| Sort control | **Per column**, not board-wide. Completed reads well by rating while Backlog stays in the order you put it in |
| Libraries | TanStack Query, dnd-kit, Tailwind v4 |
| Dev wiring | Vite proxy `/api` → `:5201`, **`changeOrigin: false`** so sign-in stays on one origin. **No CORS change needed or wanted** |
| Testing | Vitest + RTL + MSW for logic and components; Playwright for the drag |
| E2E harness | Real API and real Postgres on a **separate `hobbytracker_e2e` database**, with IGDB, TMDB, MAL, HowLongToBeat and the OAuth provider stubbed |
| Sessions | An **httpOnly cookie**, and every board route is `[Authorize]`d **but a share's six reads**, which are `[AllowAnonymous]`, answer for the token's owner, and never ask `ICurrentUser`. `docs/auth.md` |
| Timezone | `America/New_York`, server-configured, DST-following |
| Timestamps | `started_at` / `completed_at` / `logged_at` are instants, not dates |
| A date kept as a year | **`started_year` and `completed_year` beside the two instants, read where the instant is empty, and never both for one date**: the user's pick at #24's workshop over a precision beside the instant, because a reader that forgets a year shows less than the truth, where one that forgets a precision prints *Dec 31, 2019*. **Years only, on every pass in every column, on every board.** The ✓ on a tile asks *When did you finish it?* (*watch* on a film) in a panel over the tile, a year, *Today* or *I don't remember*, with optional hours, its box starting at the year added last on that board for the visit; the journal's dates each take a Day \| Year switch. A card prints *2019*, a word runs on *in 2019*, the Stats page files a year's undated finishes after December behind a rule and draws All years a row per year, and the spreadsheet has *Started in* and *Finished in*. **No fifth place for the zone.** Nineteen choices in three rounds of renders on 14 November 2026, every one the recommendation, and ten more asked at the build. `docs/data-model.md`, `docs/games-igdb.md`, `docs/journal.md`, `docs/stats.md`, `docs/design.md` |

Three more tables live with their areas: `docs/design.md`, `docs/auth.md`, `docs/games-hltb.md`.

## What fails silently

Each of these is invisible while it is happening — an empty board, a green suite over broken code, a
500 on a request that had nothing wrong with it. **The reason in full lives in the file named beside
it**; what is here is the tripwire, and a tripwire only has to fire *before* the mistake rather than
explain it.

A trap earns a line here if hitting it does **not** require already working in its own area. The rest
— some seventy of them — stay in their own file, and **The map** is what reaches them. Three more are
stated in full further down rather than indexed, because their sections are in this file: the build
lock and the `tail` exit code under **Tests**, and restarting the API after a pull under **Start
here**.

| | |
|---|---|
| **Project board rows with member-init, not a positional record.** EF can decompose `new BoardRow { A = … }` and push a later `Where`/`OrderBy` into SQL; a positional record is opaque to it and every filter on the projected latest entry fails to translate — **surfacing as an empty library, not an error** | `docs/board.md` |
| **TPT downcasts live in terminal projections only, never in `BoardQuery`.** Every `Where` and `OrderBy` is pushed through `BoardQuery`, so a downcast that stops translating there **empties the whole board with no error** | `docs/board.md` |
| **Validation attributes go on record primary-constructor parameters**, not `[property:]` targets — MVC throws `InvalidOperationException` rather than skipping them | `docs/board.md` |
| **The sort and the year belong in the query key**, not only in the request. Left out, the cache serves the previous ordering and corrects itself only on the next refetch — a board showing one order while claiming another. A move invalidates the column *prefix* and `'years'`, never the fully-qualified key | `docs/board.md` |
| **Two cards with one media id leave the survivor permanently undraggable.** dnd-kit keys its draggables by id, so the second mount overwrites the first and its unmount deletes the entry the *other* one is now using — after which no sensor ever activates on it. The card is visible, in the right column, and stuck until a reload. It needs no bug of its own to happen: a stale cache entry rendered for one frame while it refetches is enough, which is why a move **removes** the inactive views of both columns rather than only marking them stale | `docs/board.md` |
| **`builder.ToTable("games", …)` is the entire mechanism that makes EF choose Table-Per-Type.** Delete that line and EF **silently** falls back to Table-Per-Hierarchy, folding every hobby's columns into `media` behind a discriminator. Nothing errors | `docs/data-model.md` |
| **Npgsql writes only an offset-0 `DateTimeOffset` to `timestamptz`.** Anything else throws `ArgumentException` — a 500, not a validation error | `docs/data-model.md` |
| **`System.Text.Json` reads a bare `"2026-03-03"` as midnight *UTC*** — 7pm on the 2nd here, which is the original timezone bug walking back in through the API | `docs/data-model.md` |
| **The year filter is a range, never an `EXTRACT`.** `date_part('year', …)` on a `timestamptz` reads the *session's* timezone, so the same query answers differently depending on how the connection was opened | `docs/data-model.md` |
| **A pass's status written around `SaveChanges` leaves no history.** `StatusHistoryRecorder` is an interceptor, so an `ExecuteUpdate`, raw SQL or a context built without it moves a pass with no `status_changes` row and no error — and history not written down cannot be recovered. Anything that writes `status` in bulk, an import included, goes through tracked entities | `docs/data-model.md` |
| **A finished pass moved in place reads to the history as a finish put back**, and the row that recorded its finish is erased. The board never moves one in place for any other reason, so the recorder needs no signal; anything new that does, an import or a bulk edit, loses that history with no error. Leave a finished pass alone and insert, as a replay does | `docs/data-model.md` |
| **A pass's date is a day or a year, and a reader of the instant alone leaves the year out with no error.** Since #24 a start or a finish can be kept as a year with its instant null, so a filter, a list of years, a sort or a format that reads only `completed_at` files the pass under All years and nowhere else. Every reader takes the pair: `InYear`, both lists of years and the Stats page's reads on the server, and `lib/passDate.ts` on the client, which is handed both | `docs/data-model.md` |
| **Tailwind v4 scans source text**, so an interpolated class name generates nothing and the element renders unstyled rather than failing — `` `bg-genre-${x}` `` paints a transparent stripe | `docs/design.md` |
| **A new theme has more lists to join than it looks**, and the one that fails quietly stamps nothing: the theme is offered, chosen, stored, and then repainted after the bundle mounts on every load — the flash the pre-paint script exists to prevent, on the one theme nobody would test for it | `docs/design.md` |
| **Choosing any theme takes every custom property off the root's inline style.** A theme of your own lives there, over its base's block, where it outranks any selector, so it has to go when another is chosen; anything else that sets a `--*` inline on `<html>` goes with it, with no error | `docs/design.md` |
| **Vitest hands a test an empty string for every stylesheet it imports, `?raw` included**, unless `test.css.include` in `vite.config.ts` names it. A test that looks for something in the text finds nothing, and can pass for it; `index.css?raw` is named there, for the panel that reads the eight themes out of it | `docs/design.md` |
| **`log_entries` and `notes` are yours; `media`, `games` and the lookup tables are shared and must stay shared.** Scoping is an injected `ICurrentUser` at sixteen call sites rather than a query filter, and a missed one shows as a stranger's data on your board, never as an error | `docs/auth.md` |
| **Options captured from `builder.Configuration` while `Program.cs` runs miss any source added afterwards** — which is exactly what `ApiFactory` does. It surfaced once as all 153 endpoint tests 500ing on an empty ClientId | `docs/auth.md` |
| **Data Protection falls back to keys held only in memory when its directory is not writable**, and says so in a log line nobody is reading at the time — so every redeploy signs everybody out | `docs/deploy.md` |
| **A new *required* variable in `deploy/compose.yml` does not reach a deployment that already exists.** `.env` lives on the server and is gitignored, so `${NEW_THING:?…}` fails at interpolation — before compose picks a profile or looks at a service — and nothing starts. Loud, and it leaves the running site up; the quiet version is the same variable without `:?` | `docs/deploy.md` |
| **A part of the app loaded on demand is gone after a frontend deploy.** The server keeps the new build's files alone, so a page left open across one is told 404 for a chunk it has not loaded yet, and a `lazy` with nothing to catch the failure unmounts the whole app: *Make your own…* did, from #28 until #36. Cancelling Vite's `vite:preloadError` saves nothing. Load a chunk where it is asked for, catch it there, and say so, as `theme/ThemeMenu.tsx` does | `docs/deploy.md` |
| **`OPENCRITIC_API_KEY` is that quiet version on purpose.** It has no `:?`, because the app boots without it, so a server whose `.env` predates #22 starts cleanly and shows OpenCritic's link alone on every game, with no error and no log line: nothing was asked that could fail. Set it before the deploy that carries #22 | `docs/deploy.md` |
| **Overriding `BaseOutputPath` un-excludes every *other* output directory from the source globs**, so the build copies its siblings into itself and compounds every run. It reached 289,490 files and 1.68 GB, nesting twenty-five deep, and presented only as a build that got slower — `git status` stays clean, because `bin/` is ignored. `backend/Directory.Build.props` holds it; delete those two lines and one build reproduces it | **Tests**, above |
| **A cache must hold a provider's answer, never the rows it became.** The e2e suite truncates `media` with `RESTART IDENTITY` between specs while the API lives on, so a cached media id names a row that is gone — or, once the sequence comes round, a different title, and the wrong game is added with no error. The Discover lists upsert on every view for exactly this reason. **And a cache in front of anything made from a board is keyed on what it asked**: under the list and the day, as the other four lists are, From your ratings would hand one person's list to the next | `docs/games-igdb.md` |
| **`media` rows are only ever written by a search**, so a column added by a migration stays empty on the library you already have until something asks. `POST /api/games/refresh`, `POST /api/movies/refresh`, `POST /api/games/hltb/refresh` — **none has any UI, and this has now caught people twice**. HowLongToBeat's runs itself daily since #19, over only what `hltb_checked_at` says is due: a new column on titles asked last week fills in a month from now | `docs/games-hltb.md` |
| **A `TitleDetail` field a hobby leaves empty and one it has no idea of look identical**, which is why `journal.fields` is stated rather than inferred: an unenriched game has no platforms either, and it still wants the select. Inferring it hides the control on a title that was merely not fetched yet | `docs/movies-tmdb.md` |
| **TMDB numbers films and shows separately, so one shared `tmdb` source row makes film 1396 and show 1396 the same row.** In production that would not even error: `UpsertAsync`'s `23505` recovery re-reads and hands back the film, and a show is silently a film. `tmdb-tv` is a **fourth source row**, `mal` a **fifth**, and a second provider for an existing hobby needs one too | `docs/tv-tmdb.md` |
| **A MAL node carries `id`, `title` and `main_picture` whatever `fields` asks for, and nothing else.** A column added to `anime` without a word added to `MalClient.Fields` fills with nulls for ever — and a null there is **indistinguishable from a title MAL has nothing to say about**. `MalClientTests` asserts the list rather than trusting it | `docs/anime-mal.md` |
| **MAL answers `0`, not null, for a figure nobody has filled in** — an unaired cour's episode count and duration, an unrated title's mean. Nought is not merely a lie a card would print: `ck_anime_counts_positive` and `ck_anime_mean_score_range` **refuse the write**, so an ordinary search becomes a 500 | `docs/anime-mal.md` |
| **MSW's `onUnhandledRequest: 'error'` fails the request, not the test.** A request no test stated is refused and printed, and the suite stays green unless something waits on its answer — so a request that must never be made needs a case asserting it was not | **Tests**, above |
| **A test that returns while its writes are still on the way hands them to the next test.** MSW is reset to the next test's handlers between tests, not the requests in flight, so the next test's recorder counts them: #37's order case read the order the case before it had written late, and went red with somebody else's request. Wait for what the work ends with, a line it draws, before a test returns | `docs/board.md` |
| **The app keeps an answer fresh for 30 seconds, and the test client for nought.** A page whose answer a write elsewhere changes must be settled by that write, by key or prefix; left alone, it shows the old answer for 30 seconds after a visit and draws it first for the five minutes an unwatched answer is kept. `renderWithProviders`' stale time of nought hides the first half from every page test, so test what the cache is left holding, with `keepsCache`. The Stats page did this until #25 | `docs/stats.md` |
| **A navigation is a transition, so a write made straight after one is heard first by the page being left.** `navigate` hands React the new location in `startTransition`, and TanStack tells a query's readers of a write on a timer, so a guard still drawn on the old page can act on the write before the new page is drawn. Signing out wrote the session as nobody after its `navigate`, and the gate turned the board away with its address: a case red 7 runs in 20 under load and none in 20 idle. Write it from the page arrived at, as `useForgetSession` does | `docs/auth.md` |
| **The test server keeps no `[RequestSizeLimit]`, and `MultipartBodyLengthLimit` limits each part of a form rather than the request.** A backend test of a route's size limit passes because something further in refused the request, and the limit was never what refused it. Prove one against Kestrel in the e2e suite, asking with `Expect: 100-continue` so the answer comes before any body is sent | `docs/journal.md` |
| **A read that carries a pass's notes has to `ThenInclude` their pictures**, or every note in it arrives with none and nothing fails: `NoteDto.From` maps what was loaded. Eleven reads do. A new one joins them and the `ReadsThatCarryNotes` list in `NotePicturesEndpointTests`, which proves each brings its pictures and never their bytes | `docs/journal.md` |
| **A spy on `Storage.prototype` refuses nothing in the frontend suite.** `src/test/setup.ts` supplies a `localStorage` that implements `Storage` without being one, so a test of storage refusing passes without storage ever refusing — green over the very fallback it names, which is how the hidden-columns store's first version of that test went. Spy on the instance: `vi.spyOn(localStorage, 'setItem')` | `docs/design.md` |
| **A box that commits on blur and disables itself is blurred by the disabling, and only Firefox's blur reaches React.** Chromium fires it inside React's commit, while React's own events are off, and Firefox a microtask later. So a guard against the second commit is Firefox's alone, and the e2e suite, which runs Chromium alone, stays green without it: two requests in the user's browser and nothing red anywhere. Prove one with `--browser=firefox` | `docs/games-reviews.md` |
| **A click from a key carries Shift in Chromium and none in Firefox.** Shift+Space on a checkbox fires a click whose `shiftKey` is true in Chromium and false in Firefox, so a run of boxes read from the click selects one box in the user's browser and the whole run in the e2e suite's, which is Chromium alone: green over the bug. Read Shift from the key as well, as the queue's boxes do, and prove it with `--browser=firefox` | `docs/design.md` |
| **A stub that mirrors only today's shape cannot warn you about tomorrow's.** HowLongToBeat's search endpoint became a two-segment path and a guard refused it; the suite stayed green because the stub was a single segment for as long as the site was | `docs/games-hltb.md` |
| **A null `media.release_precision` means *nobody has asked a provider* and must read as *released*.** Every row that existed before the release calendar carries it. Get it backwards and the migration empties every user's Backlog column on deploy day — no error, no log line, just a board with its queue gone. It is `games.hltb_checked_at`'s distinction, and `Unknown` is the *different* claim that a provider was asked and had no date. **No provider mapping writes null any more**, only the absence of one, so the two states no longer share a shape | `docs/data-model.md` |
| **`~/.claude/plans/` is swept after 30 days, without a word.** Claude Code's `cleanupPeriodDays` deletes plan files along with old transcripts, and the hosting plan this file once called the source of truth went that way. Anything meant to last goes in the repo — plans in `docs/plans/` — or, if it must stay private, in this project's auto memory, which the sweep spares | **The plan archive**, below |
| **A release date is a day and must never go through the journal zone.** `new Date('2026-09-26')` is midnight *UTC*, so rendering one the way every other date in this app is rendered shows the 25th — the `System.Text.Json` trap above, arriving from the other side of the wire. Days live in `lib/release.ts`; `lib/time.ts` is instants | `docs/data-model.md` |

## Schema

The tables and their columns. **Why they are shaped this way** — Table-Per-Type and the one line
that makes EF choose it, the decisions that will look arbitrary later, and the Eastern journal clock
— is `docs/data-model.md`.

| Table | Columns |
|---|---|
| `hobby_lu` | `id`, `name` — games, movies, tv, anime, books, music |
| `source_lu` | `id`, `name`, `base_url` (null for `manual`) |
| `media` | `id`, `hobby_id`, `source_id`, `title`, `external_id`, `cover_url`, `release_date`, `release_end`, `release_precision`, `release_status`. **The four release columns are here rather than on `games` deliberately** — the board *filters* on them, and a TPT downcast in a filter position empties it with no error |
| `games` | `media_id` (PK **and** FK to media), `platforms`, `platform_short_names` (**IGDB's, in IGDB's order**, `'{}'` until next asked), `developers`, `genres`, `primary_genre`, `release_year`, `hltb_all_styles_hours`, `hltb_main_story_hours`, `hltb_main_extra_hours`, `hltb_completionist_hours`, `hltb_id`, `hltb_checked_at`, `steam_app_id`, `steam_looked_for_at`, `opencritic_id`, `opencritic_looked_for_at`. **A look writes the two ids only into an empty slot**, in the statement's own `WHERE`, which is what keeps a pinned `opencritic_id` from being overwritten |
| `movies` | `media_id` (PK **and** FK to media), `release_year`, `runtime_minutes`, `genres`, `primary_genre`, `directors` |
| `tv_shows` | `media_id` (PK **and** FK to media), `first_air_year`, `last_air_year`, `air_status`, `number_of_seasons`, `number_of_episodes`, `episode_runtime_minutes`, `total_runtime_minutes` (**generated**), `genres`, `primary_genre`, `creators` |
| `tv_seasons` | `media_id` + `season_number` (composite PK), `name`, `episode_count`, `air_date` |
| `anime` | `media_id` (PK **and** FK to media), `english_title`, `media_type`, `episode_count`, `episode_runtime_seconds` (**MAL's own unit**), `total_runtime_minutes` (**generated**, and it converts), `start_season`, `start_year`, `air_status`, `source_material`, `genres`, `primary_genre`, `studios`, `mean_score`. **No seasons table** — a cour is its own MAL entry |
| `log_entries` | `id`, `user_id` (**NOT NULL**), `media_id`, `status`, `position`, `rating`, `platform`, `hours_played`, `season_number`, `episode_number`, `started_at`, `completed_at`, `started_year`, `completed_year` (**a date kept as a year, never beside its instant, checked**), `logged_at` |
| `notes` | `id`, `log_entry_id`, `body` (**empty, never null, on a note that is a picture alone**), `written_at` |
| `note_pictures` | `id`, `note_id` (**cascades**), `position` (unique in its note), `content_type` (**JPEG, PNG or WebP, checked**), `width`, `height`, `byte_count` (the picture and its thumbnail). What the drawer draws, and **no bytes**: every read that carries notes reads this |
| `note_picture_bytes` | `picture_id` (key, **cascades**), `bytes`, `thumbnail`, `thumbnail_type`. Read by the two picture routes and nothing else; a picture has no navigation to it |
| `status_changes` | `id`, `log_entry_id`, `from_status` (**null when the pass was made**), `to_status`, `changed_at`. Written by `StatusHistoryRecorder` during the save, never by a service; a shuffle inside ten minutes folds away |
| `users` | `id`, `display_name`, `role`, `created_at`, `seen_change` (**the newest entry of the app's changelog seen, by its slug**; null is an account shown nothing yet, and every account there at #36's deploy was set to #34's) |
| `auth_identities` | `id`, `user_id`, `provider`, `provider_user_id`, `email` |
| `board_shares` | `id`, `user_id` (**cascades**), `hobby_id`, `token` (**unique, plain text**), `parts` (`text[]` of **what it shows**), `shows_name`, `created_at`. One per board: unique on `(user_id, hobby_id)` |
| `discover_hides` | `user_id` (**cascades**) + `media_id` (**cascades**) (composite PK), `hidden_at`. A game you hid from Discover: one row per person per title, read by the lists as the title's IGDB id |
| `queued_titles` | `user_id` (**cascades**) + `media_id` (**cascades**) (composite PK), `position`. A title waiting in your queue to go on your board: one row per person per title, a board's queue its titles of that hobby, in `position` order |

## What is next

**Phases are referred to by name, not by number**, anywhere outside this list. The order has changed
twice — auth deferred, then HowLongToBeat brought forward — and each reorder silently invalidated
every "by Phase 4" scattered through the code. "Once movies exist" stays true however the list is
shuffled.

- [x] **Schema and search** — schema + migration, IGDB integration, `GET /api/games`.
- [x] **The journal** — log-entry CRUD, library and game-detail reads, the test suite.
- [x] **The board** — transitions, manual ordering, the year filter, the Eastern clock, the drag, the drawer.
- [x] **HowLongToBeat** — four figures, a matcher that refuses, the queue, `sort=hours`, the pin, a stub of the whole site.
- [x] **The redesign** — semantic tokens, themes, two densities, the Shelf re-skin, every width, the hobby nav.
- [x] **Auth** — Google and Discord, an httpOnly cookie, sixteen query sites scoped, `user_id NOT NULL`.
- [x] **Living with it** — the last note on a card, the `⋯` menu, removing that removes, a year over the whole board.
- [x] **Deployment** — the origin pin, one Dockerfile, the tunnel behind a profile, keys that outlive the container.
- [x] **A polish pass** — three more themes, a Visual Novel genre, the estimates as a grid, the drawer's three bands.
- [x] **Blood Red, and a note box that answers Enter** — an eighth theme whose *ground* is the colour, and Enter sends.
- [x] **Back closes the drawer, and a drop says when** — the journal's openness as a history entry; Dropped stamps a start.
- [x] **The platform stops naming games** — `/board/:hobby`, `mediaKey(hobby, id)`, `LengthHours`
      replacing the HowLongToBeat headline on a board row, and `IMediaAdded` in place of an
      unguarded enqueue. No feature; the existing suite is what said it worked.
- [x] **Films, from TMDB** — a `movies` table, a TMDB integration with no auth handler, enrichment
      on add rather than in a queue, `frontend/src/hobbies/` holding every word a hobby owns, and a
      drawer whose fields are the hobby's.
- [x] **Television, from TMDB** — a third hobby on the same client and a **second source row**;
      `tv_seasons` as a table because EF refuses JSON on a TPT entity; a pass that says which
      episode you are on, on the card as well as in the drawer.
- [x] **Anime, from MAL** — its own hobby rather than a filter on television, **one card per
      cour**, and a fifth source row. The platform stretched twice and both stretches went in as
      additions to every hobby's contract: `ck_log_entries_episode_needs_season` was dropped and
      `PassFields.progress` became three-valued, because a cour *is* the entry; and
      `LibraryItemDto.Subtitle` gave the board row a second title. No `IMediaAdded` handler,
      because a MAL search answers everything a detail call would.
- [ ] **The games board, before the other hobbies — the current focus.** Decided 1 October 2026:
      a feature is built on the games board first and taken to the other hobbies afterwards. Ten
      were planned in `docs/plans/games-board-next.md`, one section each, to be picked up in any
      order, an eleventh, a bug, was added on 4 October 2026, two about the journal on
      7 October, two more about it on 8 October, after a mistaken finish cost a pass its
      notes, two from suggestions the user picked on 23 October, one asked for on 30 October,
      two more on 3 November, one on 4 November, one on 7 November, out of #17's workshop,
      two on 8 November, five on 14 November, one on 20 November, four on 25 November, one on
      27 November, out of #32's workshop, and two on 3 December:
      - [x] a board that works on a phone — a swipe scrolls and a hold drags; one column at a
        time under a pinned switcher; and since 2 October 2026 a manifest and an icon, so it
        installs to a home screen (PR #48, deployed). Installed on an Android phone and reported
        working on 4 October 2026, which was the last of it
      - [x] recording when a title changes column — `status_changes`, written by one
        interceptor rather than four services, with shuffles folded away on the way in
      - [x] hours in the column headers — a line under each heading adding up what its cards
        print, and on Completed your hours against HowLongToBeat's. Games only for now; the
        other hobbies' wording is noted in the plan
      - [x] "how long will it take me?" — a quiz under a game's estimates that answers with a
        date, remembered per board; a card's menu opening it; and Backlog's header at your pace.
        The user's own idea, picked from renders over the recommendation (PR #50, deployed)
      - [x] stats — a page under the board, a year at a time, counting every playthrough:
        what you finished as covers by month, your hours against HowLongToBeat game by game,
        your ratings, the share of what you started that you finished, and how long each title
        has waited in the backlog — the column history's first reader. Every choice was the
        recommendation, twelve of them, eight from renders (PR #52, deployed)
      - [x] searching your notes — a *Titles | Notes* switch beside the search box, every word in
        any order over one board's notes, and a note found opening its journal at the note with
        its words marked. The renders found the drop tint invisible behind a word on Dusk, so a
        word found wears the accent, the user's pick over bold. Seven of the eight choices were
        the recommendation (PR #76, deployed)
      - [x] export to a spreadsheet — a workbook of three sheets from a row in Settings: every
        game as its card shows it, every playthrough and every note, whatever the board is
        showing. Every choice but one was the recommendation, from renders (PR #61, deployed)
      - [x] deleting an account — a word to type in a tinted warning that counts every board and
        names the sign-in, one row deleted for the cascades to finish, and a session check that
        signs every other device out. Every choice was the recommendation, from renders (PR #63,
        deployed)
      - [x] a read-only share link — one per board, from a row in Settings that opens a dialog of
        boxes, read with nobody signed in: the board, its calendar and its Stats, under a banner,
        in words written to nobody, and never a note. The user picked the banner over the
        recommended heading; every other choice was the recommendation (PR #65, deployed)
      - [x] `/` to the search box — from anywhere on the board, except in a field, with the
        journal open, or while a card is being carried (PR #58, deployed). The plan missed that
        last one; Chromium found it, because a space typed for the search dropped the card
      - [x] a release window that has begun — a bug found while rendering the share link: a
        window was measured from its first day, so a title not out yet read "276 days ago". Only
        a day counts down now, and a window sits at its last day under a heading of its own,
        which stopped headings repeating. The order was not in the plan; the renders found it.
        Every choice was the recommendation (PR #78, deployed)
      - [x] the journal from a search result — a result on your board opens its journal from its
        name, in the accent: the user's pick from renders over a card's plain name. A journal
        opened from the calendar now hands the keyboard back, which it never did (PR #68,
        deployed)
      - [x] a column dropdown in the journal — the pass's heading opens on the board's columns,
        and leaving Completed asks first, in a tinted box: the user's pick over a line. It
        reverses *No status control* in `docs/journal.md`. The autosave could undo a move made
        while a save was pending, which was reproduced red both ways round before the fix (PR
        #70, deployed)
      - [x] putting a finished pass back — leaving Completed asks *Did you finish it on Oct 8,
        2026?*, in the journal and on a card a drag or its menu is taking out of Completed. *No*
        moves the finished pass itself and takes its finish, and the history forgets the finish
        whatever its age. Found on 8 October 2026: the tidy-up the drawer offered deleted the
        real pass, and its nine notes came back from the nightly backup. Every choice was the
        recommendation, two of them over the plan's (PR #72, deployed)
      - [x] deleting a pass keeps its notes — they move to the current pass in the same save,
        dates unchanged, and every confirm that deletes notes says so: where they go, or on the
        only pass how many go with it. The renders found a sentence running on from a pass's
        facts, so a confirm with something to say takes a line of its own. Every choice was the
        recommendation, two of them widening the plan (PR #74, deployed)
      - [x] what should I play next? — *Pick* in Backlog's header opens a panel: four bands of
        hours and genres to leave out, then a wheel of covers or three suggestions, over the whole
        column with every title an equal chance. The real backlog was read before anything was
        drawn, six games all 28 hours or more, which added *A long haul*. Five of six looks were
        the recommendation; the way in was the user's (PR #80, deployed)
      - [x] a Discover list from your ratings — IGDB's similar games for what you rated highest,
        less what is on your board. Looked at and workshopped on 7 November 2026 and built
        tests first on the 8th: seeds rated 8 and up, a port or remake asking about its
        original, the board and every board title's original left out, and nothing with fewer
        than 10 ratings, because the user would not rest it on IGDB's scores. A tab *From your
        ratings*, last, and each tile saying *Because you rated …*, the user's pick over *Like …*.
        Built against the live API, it made the workshop's list exactly (PR #93, deployed)
      - [x] pictures in notes — pasted, dropped or picked, shrunk in the browser to a 1920 edge as
        WebP, sent with the words in one request, and a note that can be a picture alone. Two
        tables in Postgres with the bytes apart, a collage under the words, a lightbox Back
        closes, and on the card the newest note's first picture 28px tall, the user's pick over
        the words *A picture*. Four to a note, and 1 GB an account but the admin's. On every
        board at once (PR #84, deployed)
      - [x] an estimate that catches up — a circular arrow beside the HowLongToBeat id that asks
        again there and then, on every game, turning in place while it checks; *Last checked* under
        the row on a game with no figures; clearing a pin queues a lookup; and the backfill on a
        timer, once a day by its own 30-day rule. For a game matched before it came out, which
        HowLongToBeat lists with no times. Three of the picks were the user's over the
        recommendation (PR #87, deployed)
      - [x] the titles a column's header leaves out — a count in a header, in the accent, opening
        a list of covers and names under the whole header at the column's width, each opening its
        journal, at Hours played from the list without your hours. The lists come with the
        column from the rows its sums read, and a share counts without naming. Your board's
        columns only. The accent was the user's pick over a dotted underline (PR #89, deployed)
      - [x] the titles behind a rating on the Stats page — each rated column of the Rating chart
        a button, its count in the accent, opening the finishes rated at that point in the
        panel, two across, with a tab under the open one: a cover, a name and the exact rating a
        row, and nothing opened from one. One filing for a column and its list, and a share's
        chart as it was. The rating on a row and dated replays were the user's picks (PR #91,
        deployed)
      - [x] a game's OpenCritic and Steam pages — two rows in the journal under HowLongToBeat's:
        OpenCritic's top critics, tier and share who recommend it, the user's pick, and Steam's
        word and share positive, each beside a link to its page. Measured before the workshop,
        which moved all three providers: Steam's review route is deprecated, OpenCritic's pages
        may not be read, and Wikidata finds 61 of the board's 91 OpenCritic pages with no
        matching. OpenCritic's key is optional, and production's was set before the deploy (PR
        #95, deployed)
      - [x] hiding a game from Discover — an eye on the cover's corner, under the pointer, with
        the keyboard and always on a phone, hides that one IGDB entry, never its series or
        versions, from every list and never from a search, kept per account. A plain card with
        Undo where the tile was, and *1 hidden* opening the list. Applied after the shared
        cache, so every list now asks IGDB for twice the wall, the user's pick at the build
        (PR #97, deployed)
      - [x] a game finished long ago — a year kept as a year beside each date, never a made-up
        day and never this year. The ✓ asks *When did you finish it?* over the tile, a year,
        *Today* or *I don't remember* with an optional hours box, its box starting at the year
        added last; the journal's dates each take a Day | Year switch, on every board. A card
        says *2019*, the Stats page files a year's undated finishes after December, and the
        spreadsheet gains a column of years. Built 14 November 2026, the day it was workshopped,
        tests first (PR #99, deployed)
      - [x] a journal from the Stats page — a cover in a year's months and a row in a rating's
        list open that game's journal over the page, which reversed #21's *nothing opened from a
        row*: the board's drawer whole, its way in lifted out of `BoardPage`, and a move landing
        last in its column as from the board. Every write that can change a finish settles the
        page, which fixed a Stats page that kept its old numbers 30 seconds. All seven choices
        were the recommendation (PR #101, deployed)
      - [x] the picker, roomier — #16's panel 576 wide and centred on a desktop, its wheel 400,
        and each length chip saying *5 games* on a line of its own above its hours. A phone
        starts it 16px from the top, because the chips' new line put it 19px off the screen.
        All four picks were the recommendation (PR #103, deployed)
      - [x] Settings, rearranged — the themes a palette in the header, and Settings a dialog
        behind a gear: every board's settings beside this board's, *Your data* across the foot,
        each choice one line, and seven settings added, five of them ones recommended against.
        The journal a modal by default, and a phone's the full screen whichever is chosen. The
        renders found two bugs on main, a long calendar title widening a phone's page and the
        modal running off one, both fixed. Four picks were the user's over the recommendation
        (PR #105, deployed)
      - [x] a theme of your own — the ground, the card and the accent, made from one of the
        eight, which works out the other seventeen; a panel beside the board with no scrim, so
        the board repaints as you pick, and a sheet over half a phone; a warning under a colour
        that cannot be read, from the seventeen pairs the contrast test holds the eight to; one
        per browser, a tenth choice in the palette's list, stamped before the bundle. Every pick
        was the recommendation (PR #107, deployed)
      - [x] collapsing a column — the journal's chevron before every heading, side by side,
        leaving a column its header, hours and sort control and none of its cards, still a drop
        target; remembered per board, Dropped collapsed until opened, a share collapsing for the
        visit, and the calendar's *Hide* turned into the same arrow. Every pick was the
        recommendation (PR #109, deployed)
      - [x] the README, refreshed — every shot a close crop framed on a soft backdrop, the hero
        the board with a phone over its corner, each still a light and dark pair that opens
        bigger in the reader's own theme, and the wheel a 656px GIF in a column of its own, where
        GitHub had drawn it 88px wide. The share link and Settings joined the tour, the user's
        picks over a theme of your own; every other pick was the recommendation (PR #111, which
        needs no deploy)
      - [x] the installed app's bottom bar — a bug, measured on the user's Android phone on
        25 November 2026: since Chrome 153 an installed app's navigation bar is its manifest's
        `theme_color`, from the copy kept in the app, and nothing on the page reaches it. So each
        theme links a manifest of its own, and Chrome builds the app again with it a day or so
        later; System keeps today's paper and a theme of your own takes its base's. Every pick
        was the recommendation (PR #113, deployed)
      - [x] a queue for adding many games at once — a page of its own beside Discover and
        Stats, filled from a fourth quarter on every tile or from a pasted list of names matched
        against IGDB and the other names it keeps, never guessed, and a selection added to one
        column in one go, #24's year and all, landing in the queue's order. The app's first
        multi-select. Workshopped on 27 November 2026 with the user's own list asked live, built
        tests first on the 28th once the Load more below had shipped, and every one of thirty-one
        picks the recommendation (PR #119, deployed)
      - [x] a column's Load more — the next 100 under a column past its first, under today's
        *Showing 100 of N*, on your board and on a share, the keyboard to the first title it
        brought. The server numbers what a drag did not send after what it did, which also ended
        the interleave a year's drags had left in Completed under All years, and every sort ends
        on the newest pass first. Built before the queue, the user's pick at #32's workshop; all
        eight picks the recommendation (PR #116, deployed)
      - [x] the release calendar a month at a time — *Agenda · Month* at the heading's end, the
        journal's *Day | Year* switch lifted into `lib/`, kept per board; a day's titles as covers
        on its square, a month window over the grid and everything vaguer under it, never on a day
        nobody named; on a phone a mark per title. No week view, because the user's calendar,
        read from production first, had 10 of 13 weeks empty. Workshopped and built tests first
        on 29 November 2026, every one of sixteen picks the recommendation, and the built month
        the prototype's to the pixel (PR #121, deployed)
      - [x] a better sign-in page — *HobbyTracker* and the README's first line on the card,
        naming the built boards, beside the README's hero with the journal and Stats under it,
        three pictures the user's pick over the hero alone; each on a backdrop of the theme's
        own colours, in the theme's light or dark, never the device's; and signing in coming
        back to where you were going, signing out not. Workshopped on 3 and 4 December 2026,
        fourteen picks, twelve the recommendation, and built tests first on the 4th, the built
        page the prototype's to the pixel in 24 states (PR #125, deployed)
      - [x] what's new, after a deploy — a changelog beside `docs/history.md` in the app's own
        words, held to it by a test, and the newest entry seen kept on the account: the word
        *What's new* at the header's top right, a line under it on a phone, and every entry in
        Settings. A page open across a deploy, measured going blank on *Make your own…* before
        anything was built, learns it is behind by the bundle's own name and offers to reload,
        and *Make your own…* on one says why. Workshopped and built tests first on 5 December
        2026, sixteen picks, fifteen the recommendation and the last month's entries the user's
        (PR #129, deployed)
      - [x] moving several cards at once — *Select* in a column's header puts a box on each of
        its cards, a press ticking one and Shift a run, the queue's selection lifted into `lib/`;
        a bar floating at the window's foot, pinned to a phone's, moves them to one column a card
        at a time through a drag's route, at the foot of what is loaded in their order. Into
        Completed it asks #24's year once, the move route taking a finish now; out of it #14's
        question once for the lot. Moves only, on every board at once, the user's pick over games
        first; workshopped in two rounds on 5 and 6 December 2026 and built tests first on the
        6th, all eighteen picks the recommendation (PR #131, deployed)

      **Noted for the other hobbies and deliberately not planned:** a +1 episode button on
      Watching cards. Importing a MAL list was dropped on 1 November 2026.
- **Detail and review — dropped on 1 November 2026**, both halves, by the user's choice. The
      Stats page is the year in review, and the journal drawer already holds what a title detail
      page would have shown; nothing more than its name was ever written down.
- [x] **The release calendar** — a *Coming soon* agenda under the board, and the first half of
      *filling the board without searching*. Not a fifth status and not a fifth column: the same
      Backlog rows read the other way round, which is the whole of why release day needs no job.
      Four `media.release_*` columns rather than `games.*`, because the board filters on them;
      one expression owning the word *released*, negated for the other half; and IGDB's
      `date_format` and `game_status`, which are the deprecated-twin trap a second time.
- [x] **On Hold, and columns you can take off** — a fifth `LogStatus` with no migration, after
      Playing and exempt from the year; any column but Backlog left off a board from Settings,
      per board and per browser, through a store the header and the board share. Look, width and
      the Settings checkboxes were each picked from rendered screenshots before any value was written.
- [x] **Filling the board without searching** — the calendar, then the Discover page: four of
      IGDB's lists as a wall of covers, one click to add, each list measured before it was chosen.
- [ ] **The hobbies after it — on hold.** Decided 1 November 2026: books are on hold, and
      whether music is built at all is undecided, so neither is picked up until the user says.
      Each would be a sibling detail table deriving from `Media`, plus its source integration:
      the `source_lu` row with the client, and a file in `frontend/src/hobbies/`. **What a
      fifth hobby has to do**, below, is the checklist.

**A completed phase gets one line, because what it *learned* is in the `docs/` file for the area
it touched** — that is the growth rule at work, applied to this list. `docs/history.md` is the
same history written for a reader rather than for a session.

**Auth was deferred three times on purpose, and that is now history rather than guidance.** The
original brief had it second, but `log_entries.user_id` was nullable, so sequencing auth first would
have left the app unable to do its job while it was built. The column is `NOT NULL` now, and the
deferral is spent.

### What a fifth hobby has to do

**Television went through this list on 7 September 2026 and it held. Anime went through it the
same day and it held again**, which is the more useful of the two runs: television is TMDB twice
and anime is a provider nothing here had seen. Nothing in `board/`, `search/` or the platform
needed touching either time. What *did* change both times was `PassFields` and `TitleDetail`,
because each hobby had an idea no other one has — which is the list working rather than the list
being wrong. Both rows are marked below.

**Anime found three things this list did not say, and they are now in it:**

- **A provider may need no enrichment at all.** MAL's search and detail endpoints answer the same
  node, so there is no `IMediaAdded` handler and a card is complete the moment it is *found*.
  The Enrichment row already said "if the provider needs a second call"; it is worth knowing that
  one of four does not.
- **A hobby may need a field on the *board row*.** `LibraryItemDto.Subtitle` was the first
  addition there since television's progress pair, and it goes in through the same downcast in
  both projections.
- **A hobby may need a rule *removed*.** `ck_log_entries_episode_needs_season` was true of every
  hobby that existed when it was written and false for the fourth.

| | |
|---|---|
| Schema | A `Domain/<Thing>.cs` deriving from `Media`, and a configuration copying `MovieConfiguration` — **including `ToTable(...)`, which is the entire mechanism that makes EF choose TPT.** A `SeedData.Sources` id, its `NameFor` arm and its `HasData` row; `hobby_lu` already carries all six hobbies |
| Backend | An `Integrations/<Provider>/` client and exception handler, a catalog service on `MovieCatalogService`'s shape (the `23505` catch included), a controller, and the `Program.cs` block — **resolving `IOptions` inside the configuring lambda**, never from `builder.Configuration` |
| `LibraryService` | One more `?? (row.Media as <Thing>)!` beside the existing pair, in **both terminal projections, the `LibrarySort.Length` arm and `HoursOfAsync`, the column header's sum — and nowhere near `BoardQuery`**. Nulling only `ItemAsync` fails the move-and-list-agree test and nothing else, which reads as drag flicker. Missing the sum leaves the new hobby's headers with no total and fails nothing **unless the hobby is added to `The_total_is_the_sum_of_what_the_cards_print_for_every_hobby`**, which names four. **`LibrarySort.Title` carries a downcast too**, added when anime's English title became the name a card leads with — so `Sorted` now has two arms a hobby can need and `BoardQuery` still has none. **The four `release_*` fields need nothing** — they are on `media`, so both projections read them plainly, which is the argument for putting a shared fact on the shared table rather than filing it by provider |
| Frontend | `api/<thing>.ts`, its two types, one file in `hobbies/`, and `ready: true` in `shell/hobbies.ts`. **Nothing else in `board/`, `journal/` or `search/` should need touching** — if it does, that is the finding, and it is a finding worth having rather than a failure. TV's was `PassFields.progress`; anime's widened that same field to three values and added `TitleDetail.episodeCount` and `LibraryItemDto.Subtitle`. All four went into the contract for every hobby rather than branching on the slug |
| The flip | **`index.css`'s tokens and `ready: true` are one atomic commit.** `palette.test.ts` fails in both directions — hues with the hobby unbuilt fail *are all spoken for*, and the hobby built with unpainted genres fails *paints every genre it names*. `App.test.tsx`'s "a hobby nobody has built" example has to move to a still-unbuilt slug, and it does **not** fail when it should: it passes for the wrong reason |
| Enrichment | An `IMediaAdded` implementation if the provider needs a second call. Decline by hobby id first, and never let a failure take the log entry with it |
| Tests | A fake client, an `ApiFactory` entry (**a missing required option refuses to boot the whole suite**), a `Given<Thing>Async`, an e2e stub serving *every* endpoint the client calls, and one case in `StatusTransitionTests` |

**Two things are still true of the platform and are worth not rediscovering.**

- **`BoardPositions.TopOfColumnAsync` is scoped to `(status, user)` and not to hobby.** A film
  taking `min(position) - 1` lowers a floor the games board shares — and moves nothing, because
  only the *relative* order inside a column is ever read. Its own comment says so. Do not change it.
- **A title's entries order `logged_at DESC, id DESC` at ten call sites that must agree, with
  no shared helper**: three in `LibraryService`, one in each catalogue service,
  `HltbService.DetailAsync`, `LogEntryService.DeleteAsync`, which picks the pass that keeps a
  deleted pass's notes, and the latest finish Discover's From your ratings seeds by. This line
  said six until the spreadsheet's made eight, and counting them then found `HltbService`'s had
  been left out; #15's made nine and #17's ten. Count with the grep in **Library is not the
  catalog** in `docs/board.md` rather than trusting a number here.

### Small things, named so they are not rediscovered

- **What a tile says while an add is on its way.** *Adding…* went with the word *Add* on 24
  September 2026, when the add became three symbols, and the control only dims until something
  replaces it — deliberately left to be workshopped. `search/AddControl.tsx`.
- **Linking a second provider to an existing account.** The schema has been ready since the first
  migration — `auth_identities` is unique on `(provider, provider_user_id)` and many rows may point at
  one user — and a test pins that two identities give one board. What does not exist is the deliberate
  act. Until it does, **the same person at two providers is two accounts**, which is correct rather
  than a gap. **Email is informational and never a login key**, because providers reuse addresses and
  trusting one to merge accounts would let anybody who can get an address at either walk into the
  other's journal.
- **`Auth:AllowNewAccounts` does not exist, and sign-up is wide open.** Correct while this ran on
  localhost; on a public hostname it means anybody who finds the address gets an account. The
  *scoping* is sound — nineteen tests, each checked red — so nobody reads anybody else's journal.
  The exposure is resources: unbounded rows into `media`, the IGDB quota against a 4 req/s limit,
  TMDB's against roughly 40 req/s, and unbounded HowLongToBeat lookups **from whatever address the
  app is deployed on**, at a site with a documented history of blocking unofficial clients. That
  last one is the real risk. **Since #18 the disk is one too**: pictures are capped at 1 GB an
  account, which bounds one account and not how many get made, and every nightly dump holds them
  again. Sign-up was kept open when that was weighed at the #18 pickup. Until the setting exists the gate belongs *in front of* the app rather
  than in it. Design when it is wanted: a bool on `AuthOptions`, checked in
  `AuthService.SignInAsync` **before creating a user** so existing accounts keep working while it
  is off, and flippable by environment variable without a rebuild. One wrinkle — throwing inside
  `OnCreatingTicket` surfaces as a 500, and a refusal wants a real error path.
- **`Season` is not in the game-type filter**, so "Mario Kart" returns ten *Mario Kart Tour: … Tour*
  seasons and none of the actual games. One id in one clause. Nobody has asked for it.
- **`users.role` has one reader, the cap on an account's pictures**, which `admin` does not have
  (#18). It defaults to `"user"`, and nothing in the app grants `admin`: it is one `UPDATE`, in
  `docs/deploy.md`. **Any signed-in account can still call the five refresh routes.** The IGDB and
  TMDB refreshes re-fetch every title *anybody* has logged. With sign-up open, that is the same
  exposure as `Auth:AllowNewAccounts` above. The same role checked on those routes would close it.

## The plan archive

Each phase before the most recent was planned in a file under `C:\Users\jimmy\.claude\plans\`. Those
are **machine-local and outside the repo**, and none of them is a source of truth. This file is,
with `docs/`.

**Claude Code deletes them after 30 days.** `plans/` is in the sweep that `cleanupPeriodDays` runs,
30 days by default, which its documentation confirmed on 1 October 2026. On that day every plan
file older than a month was gone and the oldest left was 29 days old. Nobody moved anything, and
nothing said a word. **Anything meant to outlast a month goes in the repo, or, if it has to stay
private, in this project's auto memory**, which the documentation says the sweep leaves alone. Its
notes from August were all still there.

**Deploying: `docs/deploy.md` is the source of truth**, runbook included. It replaced the
machine-local hosting plan, which held the hosting decisions until the sweep deleted it. The
machine-specific half (which host, which directory, the public address) stays out of this public
repo, in the auto-memory note `hobbytracker-self-hosted-deployment.md`. That note also keeps what
survives of the hosting decisions: the approaches already ruled out, and the one reason that was
recorded elsewhere. **Read it before proposing any change to how the app is hosted. Do not copy it
into this repo, and do not publish it anywhere.**

**`docs/plans/games-board-next.md` is current, and it is in the repo so the sweep cannot reach
it.** It holds the plans for the games-board work queued under **What is next**. There is a status
table at the top, rules every feature follows, and one section per feature, each with its tests
listed first and the decisions it leaves for the day it is picked up. **Read a feature's section
before starting it, and update the table and the section when it ships.** A plan for a later phase
goes in `docs/plans/` beside it rather than in `~/.claude/plans/`.

**`anime-as-its-own-hobby.md` is history, and the sweep takes it in October 2026.** Its contents
live in `docs/anime-mal.md`: the decisions, the provider measurements, and the two stretches it
predicted. The phase shipped on 7 September 2026, the day after the file was written. Two things it
got wrong are worth keeping without it. It expected the genre palette to be workshopped with the
user, and it was picked, at the user's request. And it left the search re-rank's rules open, where
they are now measured and pinned.

The HowLongToBeat plan, `for-the-next-part-delightful-alpaca.md`, has already been swept, and
what it got wrong is worth keeping without it. Three of its assumptions did not survive contact
with the site:
- It has an `HltbSessionHandler` mirroring `IgdbAuthHandler`, which is impossible given the
  body-borne credential.
- It assumes fetching by id needs the same handshake, which needs none.
- It argues `release_year` was needed to stop remasters being matched by coin flip, where the
  ambiguity margin already refuses those safely.
