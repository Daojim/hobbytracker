# Trimming the docs

Written 10 December 2026 at the user's request. **CLAUDE.md and the session-facing files in
`docs/` cut so that a session loads and reads far less, without losing a rule, a trap or a
reason.** Docs only, over more than one session: no deploy and no changelog entry.

## Status

| Step | State |
|---|---|
| 1. Branch `trimming-the-docs` from `origin/main` (99f022c, #134) | done |
| 2. This inventory, and the open decisions asked | done; answers in **Decided** |
| 2b. Every destination holds what CLAUDE.md is about to cut | done |
| 3. CLAUDE.md rewritten | done: 136,178 → 22,072 characters |
| 4. `frontend/src/docs.test.ts` red, then green, each fault put back | done |
| 5. `.claude/rules/`, nineteen rules | done |
| 6. `docs/design.md` | done: 181,881 → 127,379 characters, ceiling 141,000; 27 old sections moved word for word to their features in the archive |
| 7. `docs/board.md` | done: 135,622 → 133,219 characters, ceiling 147,000. Little workshop record: dates and feature history in the prose. The fault tables stay, as the tests that hold each rule |
| 8. `docs/games-igdb.md` | done: 112,413 → 108,194 characters, ceiling 120,000. What the archive lacked went there word for word: #11's and #17's to their sections, and the add control's and the Discover page's render tables and the genre palette's workshop, which no numbered section holds, to a new last section, *Outside the numbered features* |
| 9. `docs/journal.md` | done: 68,092 → 67,106 characters, ceiling 74,000. Rules and traps already; only the dates and *since #N* went, and nothing the archive lacked |
| 10. `docs/auth.md` | done: 63,748 → 63,023 characters, ceiling 70,000. The dates and PR numbers, which the archive's table has; nothing it lacked |
| 11. The rest, largest first: deploy, data-model, stats, games-hltb, anime-mal, export, games-reviews, movies-tmdb, tv-tmdb | done. deploy: 40,684 → 38,944 characters, ceiling 43,000; one-off records of past deploys to the archive's *Outside* section, every instruction kept. data-model done: 43,273 → 42,660, ceiling 47,000; dates and *since #N*, and two lines the code had outgrown. stats done: 38,680 → 34,783, ceiling 39,000; what the plan got wrong, and three rows about a pile a year no longer makes, to #5's section. games-hltb done: 37,796 → 35,765, ceiling 40,000; how the thirteen-day outage was dated, to the archive's *Outside* section. anime-mal done: 27,444 → 26,688, ceiling 30,000; its dates and the two notes about its swept plan, to *Outside*. export done: 20,105 → 18,042, ceiling 20,000; what the plan got wrong, to #7's section, and the years' picks, to #24's. games-reviews done: 19,629 → 18,570, ceiling 21,000; #22's section had all of its record already. movies-tmdb done: 18,271 → 17,706, ceiling 20,000; its palette's workshop, to *Outside*. tv-tmdb done: 18,082 → 17,605, ceiling 20,000; the same, and a database rule that had gone |
| 11b. The three docs step 2b made from CLAUDE.md, `testing.md`, `setup.md` and `adding-a-hobby.md`, which step 11 left out | done: a light pass, ceilings 14,000, 13,000 and 6,000, and a test that every area doc has one |
| 12. The plan file's note at its top, and `docs/plans/rules.md` | done |
| 13. Vitest, typecheck, the backend built for the `.cs` comments; the PR | |

## Where it stands

**Second session, 10–11 December 2026: design, board, games-igdb, journal, auth and deploy done**,
a commit each with its ceiling. The method, for the rest: cut the dates, *since #N*, PR numbers,
render tables and build-against-prototype measurements, keeping every rule, reason, trap, fault
table and *the user's pick*; then check by script that every link, number, date and code span of
the old doc, and every paragraph and table row, is in the new doc, the archive or the code; move
what is not, word for word from `git show HEAD:<doc>`, to its feature's section of the archive
under *As `<doc>` told it until 10 December 2026*, or to *Outside the numbered features* at the
archive's end. Most of these docs were rules already, so most trims are small. A ceiling over a
doc already under it is shown red by planting growth past it. Step 13 is still to run.

Branch `trimming-the-docs`, from `origin/main` at #134's merge, **not pushed**. Steps 1 to 5 and
12 are done, a commit per file; Vitest (92 files, 2,016 tests) and the typecheck were green at
the end of the first session, and the backend built clean after the `.cs` comments changed.

**CLAUDE.md is 22,072 characters**, under the ceiling of 25,000. Every destination was given what
CLAUDE.md held before it was cut, and checked by script: 43 traps told in full in their docs but
the plans sweep, which CLAUDE.md keeps; 47 facts of *What exists*, of the four phases
`docs/history.md` lacks and of the anime plan. Two things no doc had went into one:
`docs/journal.md` now tells the `ThenInclude` trap, and `docs/games-hltb.md` and
`docs/anime-mal.md` keep their swept plans' corrections. The phase list CLAUDE.md kept is
`git show 99f022c:CLAUDE.md`.

**`frontend/src/docs.test.ts`**: CLAUDE.md's ceiling and a `CEILINGS` map for the docs to join;
every doc CLAUDE.md names exists; every section cited in bold, four Markdown forms and the C#
`<b>`/`<c>` one, names a heading or bold lead-in (the archive is not scanned; an example of a
form writes `docs/….md`, which no scan reads as a file); and the rules' paths parse as a quoted
list, match tracked files, and name docs there are. Faults put back, each red alone: CLAUDE.md past
25,000; either old broken citation; a cited heading renamed; the map naming a doc there is not; the
scan's commonest form unread; a glob matching nothing; paths as one string; a rule's doc there is
not; and no rules at all.

**The rules work.** Claude Code loaded `.claude/rules/testing.md` alone, mid-session, the moment
`docs.test.ts` was read: the CRLF frontmatter parses and the scope holds.

**Next, steps 6 to 11: the area docs**, largest and most read first — design, board, games-igdb,
journal, auth, then deploy, data-model, stats, games-hltb, anime-mal, export, games-reviews,
movies-tmdb, tv-tmdb. For each: what is true now and why stays, with the traps, the tests that
hold them, the Settled table at its top and every *the user's pick*; the workshop record (renders,
picks, dates, PR numbers, measurements as taken) goes, once grepped for in the feature's section
of the archive, and is added there if it is missing, since the archive is added to but never
trimmed. A measurement that is a reason stays, as its number. A heading something cites stays,
or every citation is updated, which `docs.test.ts` catches. **One commit per doc, adding its
ceiling to `CEILINGS` at its trimmed size plus 10%, rounded up to the thousand.** `design.md`'s
icon section, which opens with a quarter of workshop record before its rules, is the example the
user gave. Then step 13: Vitest, typecheck, the backend built if a `.cs` comment changed, and the
PR, docs only: no deploy and no changelog entry.

## The three tiers

1. **CLAUDE.md, for every session**: how to work here, the commands and boot traps, the map, the
   layering rule, the decisions that cut across areas (one line each, with their doc), the traps
   no file path can catch, what is queued, and the growth rule. **About 20,000 characters, with a
   ceiling of 25,000** that `frontend/src/docs.test.ts` holds.
2. **`docs/<area>.md`, read when touching the area**: what is true now and why, the area's traps,
   and its settled decisions in full.
3. **The archive**: how each thing was decided, meaning the renders, the picks, the dates, the PR
   numbers and the measurements as they were taken. Its home is the feature's section of
   `docs/plans/games-board-next.md`, where most of it already is, then `docs/history.md` and git.

## How each piece of text is moved

- **Keep what a future session would get wrong without**: the rule, the reason, the trap, the
  test that holds it, and a measurement when it is the reason, as the number rather than the date.
- **Where a decision was the user's, *the user's pick* stays**, so it is not reopened. The rest of
  the workshop record goes to the archive.
- **Move, don't lose.** Before a paragraph is cut, find where its facts already live or put them
  there, then grep the destination for them. Only what already lives elsewhere is deleted, and the
  evidence goes in the tables below as each row is done.
- **A heading or bold lead-in that something cites stays, or every citation is updated**: code
  comments, docs, CLAUDE.md, and the auto-memory notes. The private deployment note is never
  copied into the repo.
- **The reader-facing files are left alone**: `README.md`, `docs/history.md`,
  `docs/design-notes.md` and `docs/api.md`. `readme.test.ts` reads the first and
  `news/changelog.test.ts` the second.
- **`docs/plans/games-board-next.md` is not trimmed**, since nothing loads it. It gains a short note
  at its top, and its *Rules every plan below follows* is copied into `docs/plans/rules.md` for
  plans to come; the archive keeps its own copy as it stood.
- The Edit tool, and `git ls-files --eol` on every changed file before each commit, because the
  tree is CRLF. One commit per file.

## Measured, 10 December 2026

**CLAUDE.md: 136,178 characters with its line endings as LF, 138,314 bytes on disk, 1,073 lines.**
It holds *the user's pick* 35 times, *the recommendation* 40, *from renders* or *from rendered*
26, a PR number 33 times and 78 dates. It was cut to 124,573 characters on 25 August and stood at
160,858 eight days later.

| Session-facing doc | Characters (LF) |
|---|---|
| `docs/design.md` | 178,804 |
| `docs/board.md` | 127,837 |
| `docs/games-igdb.md` | 106,708 |
| `docs/journal.md` | 66,371 |
| `docs/auth.md` | 60,322 |
| `docs/deploy.md` | 40,743 |
| `docs/data-model.md` | 37,731 |
| `docs/stats.md` | 37,506 |
| `docs/games-hltb.md` | 36,768 |
| `docs/anime-mal.md` | 26,035 |
| `docs/export.md` | 19,877 |
| `docs/games-reviews.md` | 19,054 |
| `docs/movies-tmdb.md` | 18,338 |
| `docs/tv-tmdb.md` | 18,159 |
| **Total** | **744,253** |

`docs/plans/games-board-next.md` is 803,729 bytes, every feature in it shipped, and 64 places
outside it cite it.

## CLAUDE.md, section by section

| Section | Now | Fate | After, about |
|---|---|---|---|
| Opening (*HobbyTracker*, the three documents, test first) | 1,002 | Keep, tightened | 800 |
| Where a session records what it learned | 648 | Keep, rewritten to name `docs.test.ts` and its ceiling; the two numbers stay as the reason | 700 |
| The map | 5,509 | Keep. Rows added for `docs/testing.md`, `docs/setup.md`, `docs/adding-a-hobby.md` and `docs/plans/rules.md`; the shots paragraph to one line, its detail already in `readme.test.ts`'s comment and #30; the changelog rule kept whole | 5,000 |
| What exists | 11,172 | Delete: the README's tour, `docs/history.md` and each row's own doc hold it (see its table). *Four hobbies are live, nothing is queued* moves to **What is next** | 0 |
| Start here | 6,880 | Keep the five boot traps and a short command block. The user-secrets block, the stand-in Google, `psql` and the cookie-jar `curl` move to `docs/setup.md`, one line each pointing there, because `README.md` and `docs/deploy.md` cite **Start here** for them. The refresh-after-a-migration rule stays as one line; the calendar's symptom of it is already **The backfill is a thing you run** in `docs/games-igdb.md`, and anime's route to `docs/anime-mal.md` | 2,600 |
| Stack | 1,221 | Keep: the pinned versions and central package management are boot traps | 1,000 |
| Layout and conventions | 7,849 | The layering rule, snake_case and five conventions stay. The annotated tree moves whole to `docs/setup.md` | 1,800 |
| Tests | 7,287 | Commands, `--solution`, Docker, the build lock's one command, a separate e2e database, *seed through the API*, and the `tail` exit code stay. The ten servers' wiring, the choices worth not re-litigating and the flaky specs move to `docs/testing.md`. **Tests** stays a heading: `backend/Directory.Build.props` cites it | 2,000 |
| A build that gets slower every time you run it | 5,214 | To `docs/testing.md` whole; CLAUDE.md keeps the tripwire, *count the files in `bin/`* | 200 |
| Settled — do not reopen | 34,280 | The ten decisions that cut across areas stay, a line each; the other 44 rows move to a Settled table in their doc (see its table) | 2,000 |
| What fails silently | 16,172 | The traps no path catches stay, a line each; the rest become tripwires in `.claude/rules/` and stay in full in their doc (see its table). Without rules files, all stay as a line each, about 6,600 | 3,000 |
| Schema | 4,239 | To `docs/data-model.md` whole, as **Schema**; the map's data-model row says so | 0 |
| What is next | 23,639 | Shrinks to a few lines: four hobbies live, nothing queued, books and music on hold, and the open items. The checked list is `docs/history.md` written for a session. Four small phases have no entry there (Blood Red and Enter; Back and a drop's date; the platform no longer naming games; *Living with it*): their rules are checked in their docs, and the list itself stays in git, which the new lines name as `git show 99f022c:CLAUDE.md`. *Phases are referred to by name* stays as a line | 1,000 |
| What a fifth hobby has to do | 5,175 | To `docs/adding-a-hobby.md` whole, with its map row. **Two things are still true of the platform** goes to `docs/board.md`, beside the grep in **Library is not the catalog** | 0 |
| Small things, named so they are not rediscovered | 2,887 | Each to its area: the add's mid-flight words and *Season* to `docs/games-igdb.md`; a second provider, `Auth:AllowNewAccounts` and `users.role` to `docs/auth.md`. **What is next** keeps a line naming each | 400 |
| The plan archive | 3,005 | The sweep, the deployment's source of truth and its private note, and where plans go stay. The anime plan's two corrections and the HowLongToBeat plan's three go to their docs if they are not there already | 900 |
| **Total** | **136,178** | | **about 21,400** |

## Settled, row by row

**Keep** is one line in CLAUDE.md. **Move** puts the row whole in a Settled table in the doc
named, less its workshop record, which goes to the feature's section of the plan if it is not
there already. *User's pick* marks a row where that phrase stays.

| Row | Now | Fate | Doc | User's pick |
|---|---|---|---|---|
| Shape | 63 | Keep | — | |
| Scope | 508 | Keep, a line | `board.md` | |
| Columns | 457 | Keep, a line | `board.md` | |
| On Hold | 393 | Move | `board.md` | |
| Hiding a column | 314 | Move | `board.md` | |
| Collapsing a column | 766 | Move | `board.md` | |
| A column past a page | 945 | Move | `board.md` | yes |
| Settings and the themes | 1,014 | Move | `design.md` | yes |
| A theme of your own | 1,320 | Move | `design.md` | |
| The installed app's bars | 918 | Move | `design.md` | |
| On a phone | 453 | Move | `design.md` | |
| A hobby's words | 257 | Keep | `adding-a-hobby.md` | |
| Anime | 380 | Move | `anime-mal.md` | |
| An anime's name | 471 | Move | `anime-mal.md` | |
| Where you are | 332 | Move | `anime-mal.md` | |
| Dropped | 305 | Move | `board.md` | |
| Card corner | 125 | Move | `board.md` | |
| Adding from a tile | 989 | Move | `board.md` | |
| Note on a card | 194 | Move | `board.md` | |
| Column hours | 441 | Move | `board.md` | |
| What a header leaves out | 603 | Move | `board.md` | yes |
| How long | 479 | Move | `journal.md` | yes |
| Saving a pass | 483 | Move | `journal.md` | |
| Stats | 506 | Move | `stats.md` | |
| A rating's games | 807 | Move | `stats.md` | yes |
| A finish's journal | 880 | Move | `stats.md` | |
| What's new | 1,320 | Move | `design.md` | yes |
| Deleting an account | 674 | Move | `auth.md` | |
| Sharing | 950 | Move | `auth.md` | yes |
| The sign-in page | 1,208 | Move | `design.md` | yes |
| Searching notes | 726 | Move | `games-igdb.md` | yes |
| Pictures in notes | 939 | Move | `journal.md` | yes |
| Picking what to play | 923 | Move | `board.md` | yes |
| A queue | 1,223 | Move | `games-igdb.md` | |
| Moving several cards | 1,470 | Move | `board.md` | yes |
| A game's critics and players | 1,239 | Move | `games-reviews.md` | yes |
| Asking HowLongToBeat again | 808 | Move | `games-hltb.md` | yes |
| Spreadsheet | 758 | Move | `export.md` | yes |
| Year | 411 | Move | `board.md` | |
| Coming soon | 1,593 | Move | `games-igdb.md` | |
| What counts as coming | 389 | Move | `games-igdb.md` | |
| Discover | 873 | Move | `games-igdb.md` | |
| From your ratings | 888 | Move | `games-igdb.md` | yes |
| Hiding from Discover | 1,072 | Move | `games-igdb.md` | yes |
| Ordering | 87 | Move | `board.md` | |
| Sort control | 129 | Move | `board.md` | |
| Libraries | 53 | Delete, already in **Stack** | — | |
| Dev wiring | 140 | Keep | `auth.md` | |
| Testing | 83 | Keep, in **Tests** | `testing.md` | |
| E2E harness | 159 | Keep, a line in **Tests** | `testing.md` | |
| Sessions | 213 | Keep, with the share's scoping | `auth.md` | |
| Timezone | 68 | Keep | `data-model.md` | |
| Timestamps | 85 | Keep | `data-model.md` | |
| A date kept as a year | 1,159 | Keep, a line | `data-model.md` | yes |
| **54 rows** | **34,043** | 11 kept, two of them in **Tests**; 42 moved; 1 deleted | | |

## What exists, row by row

Every row is deleted from CLAUDE.md. Its facts are already in the places named, which are checked
by grep before the cut.

| Row | Now | Already in |
|---|---|---|
| The board | 452 | README's tour; `history.md`; `board.md` |
| Collapsing a column | 385 | `history.md`; `board.md` **Collapsing a column** |
| A column past a page | 401 | `history.md`; `board.md` **A column past a page** |
| A queue for adding many | 634 | `history.md`; `games-igdb.md` **A pasted list, matched**; `design.md` **Your queue** |
| Moving several cards at once | 547 | `history.md`; `board.md` **Moving several cards at once** |
| What should I play next? | 351 | README's tour; `history.md`; `board.md` **What should I play next?** |
| Stats | 500 | README's tour; `history.md`; `stats.md` |
| The spreadsheet | 328 | `history.md`; `export.md` |
| Deleting your account | 390 | `history.md`; `auth.md` **Deleting an account** |
| What's new | 533 | `history.md`; `design.md` **What's new**; `deploy.md` |
| A share link | 382 | README's tour; `history.md`; `auth.md` **Sharing a board** |
| The journal | 288 | README's tour; `journal.md` |
| A game finished long ago | 554 | `history.md`; `data-model.md`; `design.md` **A game finished long ago** |
| Pictures in notes | 443 | `history.md`; `journal.md` **Pictures in notes** |
| IGDB search | 269 | `history.md`; `games-igdb.md` |
| HowLongToBeat | 284 | `history.md`; `games-hltb.md` |
| OpenCritic and Steam | 483 | `history.md`; `games-reviews.md` |
| The release calendar | 606 | README's tour; `history.md`; `games-igdb.md` **The release calendar** |
| Discover | 635 | README's tour; `history.md`; `games-igdb.md` **Discovery** |
| Films, from TMDB | 170 | README's tour; `movies-tmdb.md` |
| Television, from TMDB | 194 | `history.md`; `tv-tmdb.md` |
| Anime, from MAL | 223 | `history.md`; `anime-mal.md` |
| The design layer | 460 | `design.md` |
| A theme of your own | 465 | `history.md`; `design.md` **A theme of your own** |
| Auth | 123 | `history.md`; `auth.md` |
| The sign-in page | 418 | `history.md`; `design.md` **The sign-in page** |
| Deployment | 144 | `history.md`; `deploy.md` |
| The schema | 139 | `data-model.md` |
| **28 rows** | **10,801** | |

## What fails silently, row by row

**Typed in** is where the mistake would be written. **CLAUDE.md** keeps a line for a trap that
could be typed anywhere. **Rule** makes it a tripwire in that `.claude/rules/` file, which loads
when a file matching its paths is read or edited, and the trap stays in full in its doc either way.

| Trap | Now | Typed in | Fate |
|---|---|---|---|
| Project board rows with member-init | 327 | `LibraryService` | Rule: board |
| TPT downcasts in terminal projections only | 243 | `LibraryService` | Rule: board |
| Validation attributes on record parameters | 186 | `Contracts/` | Rule: contracts |
| The sort and the year belong in the query key | 328 | `board/keys.ts`, `board/useBoard.ts` | Rule: board |
| Two cards with one media id | 565 | `board/` | Rule: board |
| `ToTable("games", …)` is the whole of TPT | 276 | `Data/Configurations/` | Rule: data-model |
| Npgsql writes only an offset-0 `DateTimeOffset` | 170 | any service that writes a time | Rule: data-model, its paths taking `Services/` |
| `System.Text.Json` reads a bare day as UTC midnight | 186 | `Contracts/`, `api/` | CLAUDE.md, one line with *a release day* below: a day is not an instant on either side of the wire |
| The year filter is a range | 234 | any service query | Rule: data-model |
| Status written around `SaveChanges` | 395 | any service, any import | Rule: data-model |
| A finished pass moved in place | 384 | any service | Rule: data-model, beside the row above |
| A pass's date is a day or a year | 497 | every reader, both ends | CLAUDE.md |
| Tailwind scans source text | 211 | any component | CLAUDE.md |
| A new theme has more lists to join | 313 | `theme/`, `index.css`, `index.html` | Rule: design |
| Choosing a theme clears the root's inline style | 310 | `theme/` | Rule: design |
| Vitest hands a stylesheet back empty | 333 | `vite.config.ts`, a test | Rule: testing |
| `log_entries` and `notes` are yours | 299 | any service | CLAUDE.md |
| Options captured from `builder.Configuration` | 242 | `Program.cs` | Rule: auth, whose row names `Program.cs` |
| Data Protection falls back to memory | 214 | `deploy/`, `Program.cs` | Rule: deploy |
| A new required variable in `deploy/compose.yml` | 386 | `deploy/` | Rule: deploy |
| A chunk loaded on demand is gone after a deploy | 479 | a `lazy` anywhere | CLAUDE.md |
| `OPENCRITIC_API_KEY` is quiet on purpose | 342 | `deploy/` | Rule: deploy |
| Overriding `BaseOutputPath` | 449 | `Directory.Build.props`, `playwright.config.ts` | Rule: testing; CLAUDE.md keeps *count the files in `bin/`* |
| A cache holds a provider's answer | 598 | any cache | CLAUDE.md |
| `media` rows are only written by a search | 481 | a migration | CLAUDE.md, a line in **Start here**, and Rule: data-model |
| A `TitleDetail` field left empty or unknown | 328 | `hobbies/` | Rule: adding-a-hobby |
| TMDB numbers films and shows apart | 399 | `Integrations/Tmdb/`, `SeedData` | Rule: tv-tmdb |
| A MAL node carries three fields unasked | 368 | `Integrations/Mal/` | Rule: anime-mal |
| MAL answers `0` for nothing | 328 | `Integrations/Mal/`, `AnimeCatalogService` | Rule: anime-mal |
| MSW fails the request, not the test | 281 | a frontend test | Rule: testing |
| A test returning with its writes on the way | 423 | a frontend test | Rule: testing |
| Fresh for 30 seconds, and nought in tests | 513 | a write, a page, its test | Rule: testing |
| A navigation is a transition | 574 | any `navigate` | CLAUDE.md |
| The test server keeps no `[RequestSizeLimit]` | 418 | `NotePicturesController`, its tests | Rule: journal |
| A read carrying notes `ThenInclude`s pictures | 359 | the eleven reads | Rule: journal, its paths taking the services that hold them |
| A spy on `Storage.prototype` refuses nothing | 424 | a frontend test | Rule: testing |
| A box that commits on blur, in Firefox | 478 | any component | CLAUDE.md, one line with the next: the e2e suite is Chromium alone |
| A click from a key carries Shift, in Chromium | 447 | any component | CLAUDE.md, with the row above |
| A stub mirrors only today's shape | 275 | `e2e/support/` | Rule: testing |
| A null `release_precision` reads as released | 576 | `Domain/Media.cs`, a migration, `games-igdb` | Rule: data-model |
| `~/.claude/plans/` is swept after 30 days | 406 | nowhere in the repo | CLAUDE.md, in **The plan archive** |
| A release day never goes through the zone | 360 | any component | CLAUDE.md, with `System.Text.Json`'s row |
| **42 rows** | **15,405** | | **11 lines kept for 13 traps; 31 tripwires** |

## The rules files, if adopted

One small file per map row in `.claude/rules/`, committed, each saying which doc to read before
changing the files its `paths` name and holding that area's tripwires in a line each. A
`paths` value must parse as YAML, or Claude Code loads the rule in every session as if it had none.

| File | Paths, from the map row | Tripwires |
|---|---|---|
| `data-model.md` | `Domain/`, `Data/`, migrations, and `Services/` for the time and history traps | 7 |
| `board.md` | `LibraryService`, `LibraryController`, `board/`, `pick/` | 4 |
| `contracts.md` | `Contracts/` (no map row; added for its one trap) | 1 |
| `journal.md` | `journal/`, `LogEntryService`, `NoteService`, `NotePicturesController`, `PictureFormat`, `lib/shrink.ts` | 2 |
| `design.md` | `index.css`, `theme/`, `icons/`, `public/`, `index.html` | 2 |
| `auth.md` | the auth row's services and controllers, `Program.cs`, `shell/`, `account/` | 1 |
| `deploy.md` | `Dockerfile`, `deploy/`, `PublicOriginMiddleware` | 3 |
| `testing.md` | tests on both sides, `src/test/`, `e2e/`, `vite.config.ts`, `playwright.config.ts`, `Directory.Build.props` | 7 |
| `adding-a-hobby.md` | `hobbies/`, `shell/hobbies.ts`: the new map row for the checklist | 1 |
| `tv-tmdb.md` | the TV row, with `Integrations/Tmdb/` and `SeedData` | 1 |
| `anime-mal.md` | the anime row | 2 |
| one each for the other map rows: stats, export, news, share, games-igdb, games-hltb, games-reviews, movies-tmdb | as their rows | 0, a pointer alone |

## Citations to update

**Section citations**, found by the scan `docs.test.ts` will run: 96 when this was written, of
which two are broken.

| Citing | Cites | Now | Then |
|---|---|---|---|
| `frontend/src/lib/time.ts` | *Time*, in CLAUDE.md | Broken | `docs/data-model.md`'s **Time**, which it cites already |
| `Infrastructure/HltbBackfillWorker.cs` | *Three things a sweep had to get right* in `docs/games-hltb.md` | Broken: the doc says *The three things the sweep* | The doc's words |
| `backend/Directory.Build.props` | *Tests*, in CLAUDE.md | Holds | Stays a heading |
| `README.md`, `docs/deploy.md` | *Start here*, in CLAUDE.md | Holds | Stays a heading |
| `docs/movies-tmdb.md`, `docs/games-igdb.md`, `docs/anime-mal.md`, `DiscoverHideTests.cs` | *What fails silently*, in CLAUDE.md | Holds | Stays; the two that mean a trap moving to a rule point to its doc |
| `docs/deploy.md` | *Small things*, in CLAUDE.md | Holds | Its new section in `docs/auth.md` |

**Loose citations**, which no scan can read and each is checked by hand:

| Citing | Says | Then |
|---|---|---|
| `Migrations/…RequireLogEntryUser.cs` | *see CLAUDE.md under Auth* | `docs/auth.md`, **`user_id` is `NOT NULL`, and what that cost** |
| `HobbyTracker.Api.http` | *the upsert note in CLAUDE.md* | Where the partial unique index is explained, in `docs/data-model.md` |
| `HobbyTracker.Api.csproj` | user-secrets, *see CLAUDE.md* | `docs/setup.md` |
| `Program.cs` | *the Vite proxy note in CLAUDE.md* | Holds: **Dev wiring** stays |
| `LibraryEndpointTests.cs` | *CLAUDE.md already warns* about the order of a title's entries | `docs/board.md`, where that note goes |
| `e2e/support/igdb-stub.mjs` | *CLAUDE.md asks that end-to-end tests seed through the API* | Holds: it stays in **Tests** |
| `e2e/support/tmdb-stub.mjs` | *CLAUDE.md already records what a half-mirrored stub costs* | `docs/games-hltb.md`, where the trap is told in full |
| `docs/anime-mal.md` | the fifth hobby's checklist *in CLAUDE.md* | `docs/adding-a-hobby.md` |
| `docs/data-model.md`, `docs/deploy.md`, `docs/games-igdb.md` | *CLAUDE.md's rule for a column a provider owns* | Holds: the line stays in **Start here** |
| `docs/design.md` | *the changelog's rule is CLAUDE.md's* | Holds |
| `docs/export.md` | *where CLAUDE.md said six … CLAUDE.md names* | `docs/board.md` |
| every area doc's header | *The root is CLAUDE.md — boot, layout, tests, the settled decisions, and the index of what fails silently* | What the root holds afterwards |
| memory `hobbytracker-phase-plan.md` | CLAUDE.md as the source of truth for the phase list and the settled decisions | CLAUDE.md for what is queued and the decisions across areas; each area's doc for its own |
| memory `session-handoff-via-claude-md.md` | the growth rule | Holds |
| memory `parallel-sessions-…`, `editing-from-git-bash.md`, `hobbytracker-self-hosted-deployment.md` | CLAUDE.md as a file, in a story of what happened | Hold |

## The guardrails, in `frontend/src/docs.test.ts`

Each written first, shown red, made green, and checked by putting its fault back.

- **CLAUDE.md stays under 25,000 characters**, its line endings counted as LF. Red today at
  136,178.
- **Every section citation resolves.** A heading in bold cited as being in a `docs/` file or
  CLAUDE.md, in the four forms the scan found (*in* the file, the file's, the file and a comma, the
  file and a dash), or in a C# comment between `<b>` and `<c>` tags, from any tracked file but the
  plans, names a heading or a bold lead-in in that file. Red today on `lib/time.ts` and
  `HltbBackfillWorker.cs`.
- **If rules are adopted**: every rules file's frontmatter parses with a `paths` list, every glob
  in it matches a tracked file, and every doc it names exists. **Every doc the map names exists.**
- **Ceilings for the area docs**, if the user wants them, at each one's trimmed size and a margin.

## Open decisions

Asked with the inventory; the answers go in **Decided**.

1. Adopt `.claude/rules/`, one file per map row, holding the tripwires typed in those files?
2. CLAUDE.md's Settled keeps only the decisions across areas, and each area's go to a Settled
   table in its doc?
3. The new homes: `docs/testing.md`, `docs/setup.md` (with the layout's tree),
   `docs/adding-a-hobby.md`, and the schema in `docs/data-model.md`?
4. *What exists* goes, and *What is next* shrinks to a few lines and a short open-items list?
5. Ceilings for the area docs?
6. `docs/plans/open-items.md`, untracked: committed here as the list **What is next** points to,
   its four CLAUDE.md citations updated?

## Decided

All six on 10 December 2026, each the recommendation.

1. **Rules files, one per map row**: nineteen small committed files, the sixteen rows with paths
   and three new ones (testing, contracts, adding a hobby). Each says which doc to read and holds
   its area's tripwires; eight are a pointer alone.
2. **Settled is split.** CLAUDE.md keeps the eleven decisions across areas, a line each; the
   other forty-two move whole, less the workshop record, to a Settled table in their doc, with
   *the user's pick* kept.
3. **The new homes as proposed, the layout's tree in `docs/setup.md`**: `docs/testing.md`,
   `docs/setup.md`, `docs/adding-a-hobby.md`, and the schema in `docs/data-model.md`, each with a
   map row.
4. ***What exists* goes and *What is next* shrinks to a few lines**, pointing at
   `docs/plans/open-items.md`, which is committed on this branch with its CLAUDE.md citations
   updated.
5. **The area docs get ceilings at their trimmed size plus 10%**, each set in `docs.test.ts` in
   the commit that trims that doc.
