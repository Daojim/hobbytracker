# Tests

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

The three commands, the build lock's one line and the traps every session needs are in
CLAUDE.md's **Tests**. This file is the rest: how the suites are wired, why, and what they have
cost.

| | |
|---|---|
| Testing | **Vitest + RTL + MSW for logic and components; Playwright for the drag** |
| E2E harness | **Real API and real Postgres on a separate `hobbytracker_e2e` database**, with IGDB, TMDB, MAL, HowLongToBeat, Steam, OpenCritic, Wikidata and the OAuth provider stubbed |

## Choices worth not re-litigating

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

## The frontend suite

Vitest over **MSW**, with no handlers registered by default and `onUnhandledRequest: 'error'` — a
request the test did not state is refused with an error printed, not passed through. **That fails
the request, not the test**: the suite stays green unless something waits on the answer, so a
request that must not be made needs a case that says so. Measured on 9 October 2026, when a search
bar asking for your notes while it searched titles passed every case in its file but the one
written for it. `src/test/library.ts` stubs a whole board in one call, because a component test
would otherwise have to state four column requests and the year list before it could assert
anything.

**`renderWithProviders` sets `gcTime: 0`, and that default hides a whole class of bug.** A query is
collected the instant its last observer goes, so a board can never be handed a cache entry it left
behind — which is exactly how a card ends up rendered in two columns at once. Pass
`keepsCache: true` for a test about what the cache is left holding; two tests ask for it, both
about that card, and everything else is better off without a query outliving its test. See **A card
mounted twice** in `docs/board.md`.

## The end-to-end suite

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

**How long a run takes.** A full backend run is about twenty seconds, and `npm run test:e2e` about
five and a half minutes end to end at 201 specs, measured on 9 October 2026. It took two and a half
at 100, so a longer run is the suite growing rather than the build slowing; count `bin/` if in doubt.

## A dev server blocks a build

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
not put this in a config file. The command is in CLAUDE.md's **Tests**.

## A build that gets slower every time you run it

**Fixed on 6 September 2026 by `backend/Directory.Build.props`. Kept because the symptom was
misdiagnosed twice, and the second misdiagnosis is in CLAUDE.md's own history.**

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

**Overriding `BaseOutputPath` un-excludes every *other* output directory from the source globs**, so
the build copies its siblings into itself and compounds every run. `backend/Directory.Build.props`
holds it; delete those two lines and one build reproduces it.

## Specs known to flake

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
