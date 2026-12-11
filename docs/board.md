# The board

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

## Settled

Decided with the user. Each is a real decision with a cost that was accepted, not a default. How
each was decided is its feature's section of `docs/plans/games-board-next.md`.

| | |
|---|---|
| Columns | Backlog · Playing · **On Hold** · Completed, **then Dropped last** — **and the labels are the hobby's**: a film or a show is Watching and Watched. `columnsFor` in `hobbies/` is the one list; the board draws it less anything taken off in Settings, and hands *that* list to every card's menu. **No columns a person names themselves** — `LogStatus` is one shared vocabulary, and the year rules and the transitions depend on what each value means |
| On Hold | **After Playing, a plain column, and exempt from the year like Backlog** — Playing with the controller put down, so it takes Playing's rule for the dates and keeps where you were in a show. A fifth `LogStatus` with **no migration**, because `status` is unconstrained text |
| Hiding a column | **Any but Backlog, per board, per browser, from a Columns group of checkboxes in Settings.** Not rendered, not fetched, not a drop target, not offered in a card's menu — and nothing written, so its titles are there when it comes back. Backlog stays because search adds to it |
| Collapsing a column | **The journal's chevron before every column's heading, side by side only, Backlog too**: a collapsed column keeps its heading, count, hours and sort control, loses its cards and stays a drop target, **which is what makes it not hiding**. **Per board and per browser** in `board/collapsedColumns.ts`, Dropped collapsed with nothing stored and open once opened; named *Collapse Completed* / *Expand Completed*, so the board no longer says *hide* for a fold; **nothing in Settings**, #27's open question; a share collapses for the visit and stores nothing; the calendar's *Hide* became the same arrow. #29. `docs/design.md` |
| A column past a page | **Its first 100, then *Load more*, the next 100 a press, on your board and on a share**: today's *Showing 100 of N* centred over Discover's button word for word, at its own width on a phone too; *Loading…* while a page comes and a failure's words over the button; **no button collapsed, its pages kept, and nothing once every page is in**. A column keeps its pages through a move, an add, a removal, the journal and the poll; a reload, a sort or a year starts at 100. **The server numbers what a drag did not send after what it did**, in the order it had, so a drag under a year puts that year above every other as a block, and **every sort ends on the newest pass first**. The keyboard to the first card a press added, and on a share to its name, the user's pick at the build. #35. `docs/design.md` |
| Dropped | A muted well **at the far right**, after the progression, collapsed by default. It spent nine days ahead of Backlog and came back; the argument on both sides is under **Board semantics**. *Move to Dropped* in a card's menu, or a drag — **collapsed or not**; drag out to un-drop |
| Card corner | An **`⋯` options menu on every column**: every other column the board is drawing, then *Remove from board* |
| Adding from a tile | **+ ▶ ✓, one control in equal thirds, on every search result and Discover tile** — Backlog, Playing, Completed, and never On Hold or Dropped, less any column taken off in Settings; a title not out offers *Add to calendar* alone. **`POST /api/library/{mediaId}` names the column and the server dates the first pass by the drag's own rule**, so an add and a drag cannot disagree, and a title already on your board is a 409. **Since #24 the ✓ asks when the title was finished first**, and the add names the finish it was told. **Since #32 a board with a queue has quarters for thirds**, the queue's mark last, putting the title in your queue and not on the board, and a title queued says *In your queue* in the control's place; never on a title not out. A tile then names the column the title is in. What it says mid-add is still to be designed. `docs/games-igdb.md` |
| Note on a card | The last thing you wrote about a title, **across every pass**, clamped to two lines. Every other field on a card comes from the current pass; this one deliberately does not |
| Column hours | **A muted line under each heading, games only for now**: what the column's titles take to beat, added up over the whole column rather than the page, and on Completed your hours against that, over the games that have both. **Playing says *to beat*, not what is left.** On a phone it sits beside the sort control rather than in the switcher. #3. `docs/design.md` |
| What a header leaves out | **On your board each count after a figure is a button in the accent, the user's pick over a dotted underline**, opening a list of the titles it counts: a cover and a name each, no heading, **under the whole header at the column's width**, one list at a time. A title in it opens its journal, **at Hours played from the list without your hours**. The lists come with the column, from the rows its sums read, in its order; **a share and the Stats page count and never name**. #20. `docs/design.md` |
| Picking what to play | **A *Pick* button in Backlog's header, the user's pick over a sentence under the search box**, opening a dialog: four bands of the hours a card prints (an evening, a weekend, a few weeks, a long haul) and genres left out by the one a card is painted as, then *Spin*, a wheel of up to eight covers, or *Suggest three*. *Not this one* takes a game out of the draw until the panel closes. **The whole column, never a page, and the pick made before the wheel turns**, so reduced motion shows the same pick. Backlog only, games only, never on a share, nothing offered unasked and nothing recorded. **Since #26, 576 wide and centred from 768px with a 400 wheel, and each length's count on a line of its own.** #16. `docs/design.md` |
| Moving several cards | **A Select mode on one column at a time, entered and left on purpose, on every board**, the user's pick over the plan's games first: *Select* in the header after *Pick* and before the sort control, *Done* in its place; in it a card keeps its face, loses its corner and its way into the journal, drags nowhere, and a press anywhere on it ticks it, its box before the stripe and its edge in the accent once ticked; Shift a run, *Select all* or *Select the 100 shown*. **Moves only**: removing stays a card's. **The bar floats at the window's foot from `md`, pinned to a phone's**, with a quiet *Done* of its own and a line when a move into Backlog clears starts. **A card at a time through a drag's route, never at once**, at the foot of what is loaded in the order they had, the order written once in My order, settled once; **a refusal stops the run there**, the rest ticked. Into Completed #24's year asked once, **the move route taking `completedYear` and `undated`**, a year before a pass's start refused in the journal's words; out of it #14's question once. Ends once the lot has moved, the line under the heading and the keyboard on *Select*, and on Escape, a phone's switch, the year or the column's sort. #37. `docs/design.md` |
| Year | **One control above the whole board**, defaulting to the latest year there is. Backlog and On Hold are exempt; the other three filter on the date each is about. It **follows that list both ways** — a replay brings a year into existence and undoing it takes one away — and holds only when the list empties entirely, which is the one case where following changes nothing but the label |
| Ordering | `manual` is the default sort; dragging is enabled **only** in that mode |
| Sort control | **Per column**, not board-wide. Completed reads well by rating while Backlog stays in the order you put it in |

## The board and its API

**Everything below `/api/auth` requires a session and answers 401 without one, except a share's
reads.** Those six, under `/api/shared/{token}`, answer for the token's owner with nobody signed
in. They and the sign-in routes are the only anonymous ones, and `SharedBoardTests` reads the list
off the routing table; see **Sharing a board** in `docs/auth.md`.

| Route | |
|---|---|
| `GET /api/auth/{provider}/start?returnUrl=` | 302 to Google or Discord. A navigation, not a fetch. A non-local `returnUrl` is a **400** |
| `GET /api/auth/{provider}/callback` | the handler's own `CallbackPath`. There is no action behind it |
| `GET /api/auth/me` | who is signed in, or **200 and a literal `null`**. Never 401 |
| `POST /api/auth/logout` | ends the session. POST, so an `<img>` cannot sign you out |
| `GET /api/games?search=&limit=` | search IGDB, upsert, return |
| `GET /api/games/discover/{list}` | one of the Discover page's lists — `new-releases`, `popular-now`, `most-anticipated`, `most-played` — upserted as a search is. IGDB is asked once a day per list. **404** for a list that names nothing |
| `GET /api/games/{id}` | one stored game plus its log entries |
| `POST /api/games/refresh` | re-fetch every IGDB title on the board. Maintenance; no UI |
| `POST /api/games/hltb/refresh` | queue the board for HowLongToBeat. **202 with a count of what was queued**, not of what changed |
| `PUT /api/games/{mediaId}/genre` | choose the genre that colours a card, or null for automatic |
| `PUT /api/games/{mediaId}/hltb` | pin the HowLongToBeat entry by hand, or null to take the pin back |
| `GET /api/log-entries?mediaId=&status=&page=&pageSize=` | the journal, newest first |
| `POST /api/log-entries` | record a pass through a title |
| `GET PUT DELETE /api/log-entries/{id}` | |
| `POST /api/log-entries/{entryId}/notes` | write a note against a pass — an append, never an overwrite. **JSON for words alone; `multipart/form-data` for a note with pictures**, two actions told apart by `[Consumes]`. See **Pictures in notes** in `docs/journal.md` |
| `GET PUT DELETE /api/notes/{id}` | a note id is enough on its own. Rewriting does not move its date. A JSON `PUT` leaves the note's pictures alone; a form `PUT` names the ones it keeps |
| `GET /api/note-pictures/{id}` and `/{id}/thumbnail` | a picture in a note, and the small copy a card draws, as the type they were kept as. `private, max-age=31536000, immutable` and `nosniff`. **404** for another account's, **401** signed out, share link or not |
| `GET /api/library?hobby=&status=&year=&sort=&page=&pageSize=` | your collection / one board column, **with the hours its header says over the whole column**, and the titles each of its counts leaves out, named |
| `GET /api/library/years?hobby=` | years with any activity — started **or** finished — newest first |
| `GET /api/library/upcoming?hobby=` | the release calendar: Backlog entries whose title is not out yet, each at the last day it could come out and the undated last. **Not paged.** See **What a window says, and where it sits** in `docs/games-igdb.md` |
| `GET /api/library/export?hobby=` | everything on your board for the spreadsheet in Settings: every title in every column, the calendar's too, with every pass of yours and every note, in the board's order. **Not paged.** See `docs/export.md` |
| `POST /api/library/{mediaId}/status` | move a title to a board column — what a drag calls. **`notFinished: true` puts a finish back**: the finished pass itself moves, without its finish. **Into Completed it can name the finish** (#37), `completedYear` or `undated: true`, as an add does, and a year before the pass's start is a 400 in the journal's words. See **Moving several cards at once** |
| `POST /api/library/{mediaId}` | put a title on your board, in a column — what a tile's +, ▶ and ✓ call. **201** with the card; **409** when it is already on your board |
| `DELETE /api/library/{mediaId}` | take a title off the board — **every pass of yours** |
| `PUT /api/library/order` | store one column's manual ranking: the titles sent first, in the order sent, and every other title in the column after them, in the order it had. See **A column past a page** |
| `GET /api/stats?hobby=&year=` | the Stats page's year: every finish in it, your hours against them, what became of what was started, and the Backlog column. Every playthrough, not every title. **400** for a year outside 1–9998. See `docs/stats.md` |
| `GET /api/stats/years?hobby=` | the years the Stats page can show — every pass's, where the board's are its current passes' |
| `GET POST PUT DELETE /api/share?hobby=` | your board's read-only link: see it, make it, change what it shows, stop it. Addressed by hobby, never by an id. See **Sharing a board** in `docs/auth.md` |
| `GET /api/shared/{token}`, and `library`, `years`, `upcoming`, `stats`, `stats/years` under it | **anonymous**: a share, read by its link, answering for its owner. Reads only, and every refusal is one 404. See **A share of the board** |

List endpoints return `PagedResult<T>`; search returns a bare array capped by `limit`. A board
column's is `LibraryPage`, which extends it with the column's hours — see **Hours in the column
headers**.

**Updates are `PUT`, not `PATCH`**: a field absent from the body is *cleared*. That is the whole
reason for choosing PUT — PATCH cannot distinguish "clear the rating" from "leave it alone" without
an `Optional<T>` wrapper. `mediaId` is not replaceable; moving an entry to a different title is a
delete and a create.

**Validation returns 400, never 500.** Unknown `mediaId` is checked before insert, since a raw
foreign-key violation would be a 500; `dateCompleted < dateStarted` is caught by `IValidatableObject`
before the check constraint can throw; and ratings must be 1.0–10.0 **with at most one decimal
place**, because `numeric(3,1)` *rounds* 8.75 to 8.8 rather than rejecting it, so accepting two places
would mean the response reporting a rating the database does not hold.

### Library is not the catalog

Searching upserts every IGDB result, so `media` accumulates everything ever typed into a search box.
`/api/library` joins to `log_entries` and returns only titles you actually recorded something about —
one row per title regardless of replays. **Do not "fix" it to list all of `media`.**

**`currentStatus` is the most recent entry's status**, ordered `logged_at DESC, id DESC`: a pass is
current because it was recorded most recently, not because it happens to carry a date. `?status=`
filters on that, not on "has ever been" — a game completed in 2024 and being replayed now appears
under `InProgress` and must not also appear under `Completed`. EF turns the nested `First()` into a
LATERAL join, not N queries.

**It used to read `started_at DESC NULLS LAST`, and that was a bug on the ordinary path**: leaving
Completed for Backlog or Dropped writes an entry with no dates by rule, so it could never outrank the
completion it replaced — the card sprang back to Completed and every retry added another orphan
entry. `id` breaks ties, which is not a footnote: fixtures on a stopped clock share one `logged_at`,
so the tie-break carries the whole ordering in the test suite.

**Every place that orders a title's entries must agree, and there are ten**:
`LibraryService.BoardQuery`, `LibraryService.LatestEntryFor`, `LibraryService.ExportAsync`,
`GameCatalogService.GetAsync`, `HltbService.DetailAsync`, `EntriesFor` in the film, show and
anime catalogues, `LogEntryService.DeleteAsync`, which picks the pass that keeps a deleted
pass's notes, and `GameCatalogService.BoardOfAsync`, which picks the latest finish Discover's
From your ratings seeds by. `GetAsync` used to order by `id DESC` alone, which meant the drawer
could offer to edit one entry while the card reported another.
`LibraryEndpointTests.The_board_and_the_game_detail_agree_about_which_pass_is_current` pins it so a
future drift fails loudly, and `LibraryExportTests.A_titles_first_pass_is_the_one_its_card_shows`
pins the spreadsheet's, which was the eighth, on 4 October 2026.
`DeletingAPassTests.The_notes_go_to_the_pass_the_board_calls_current_and_not_the_one_beside_it`
pins the ninth, added on 9 October 2026, with passes logged in the opposite order to their ids.
`FromYourRatingsTests.A_title_seeds_by_its_latest_finish` pins the tenth, added on 8 November
2026 the same way; it orders only a title's finished passes, and by `id` alone it went red.

**This was written down as three for months, and the fourth is the one that says so** —
`HltbService.DetailAsync`'s own comment reads *"three places decide which pass is current"* while
being one of them. A rule that names its call sites goes stale each time one is added, and the
miscount is invisible: a site ordering differently shows up as the drawer and the card disagreeing
about which pass is current, with nothing failing. Count them rather than trusting this sentence —
`grep -rn "OrderByDescending(entry => entry.LoggedAt)" backend/src/HobbyTracker.Api/Services/`.

**`latestNotePreview` is the one field on that row that does not come from the current pass** — it is
the most recent note across *every* pass of yours, so a replay begun this morning still shows what
you said the first time round. Two consequences, both load-bearing:

- **It carries its own `UserId` predicate.** Riding on `Latest` would have inherited `BoardQuery`'s
  scoping for free, but reaching every pass on a title reaches a *shared* title — without it a
  stranger's journal prints on your card. Notes have no user column, so it is a join.
  `UserScopingTests.Someone_elses_note_never_reaches_my_card` catches it.
- **It lives in the two terminal DTO projections and nowhere near `BoardQuery`.** A terminal subquery
  that fails to translate throws and names itself, where the same thing in `BoardQuery` empties the
  board and says nothing. `ItemAsync` needs its own copy, or a move answers with a null note.
- **Since the share link, the column's projection takes its note from the caller.** It is
  `CardsWith(note)`: one card for your board and a share of it, with `LatestNoteOf(ownerId)` in the
  slot for a board and `NoNote`, a constant null, for a share, so a share's SQL never names `notes`.
  A condition inside the projection would not do: it is a `CASE` around the subquery, and the
  subquery still runs. The note is spliced in by a `Rebind` visitor swapping the lambda's second
  parameter for the note's body, `ReleaseWindow.NotOutOn`'s trick, because EF cannot translate an
  `Invoke`. `ItemAsync` keeps its own copy, so there are still two terminal projections, and the
  calendar reads through the column's.

Cut to `LibraryService.NotePreviewLength` (200) on the wire — far enough out that what a reader sees
cut is always the client's two-line clamp, which is what lets the cut answer to the card's width and
the density setting as a character count cannot.

**Since #18 the newest note brings its pictures too**: `latestNotePicture`, its first picture's id
and size, and `latestNotePictures`, how many it has. The card draws the first from its thumbnail
beside the words, and says how many to a screen reader; `docs/design.md`, **Pictures in notes**,
has how it looks. Four things hold it together:

- **A note that is a picture alone answers empty words, never none.** Null is how a card knows its
  title has no notes, and it is what tells *Remove from board* not to warn that notes go with it.
  Leaving those notes out of the preview instead would let a title whose only notes are pictures
  leave the board with no warning: #14's nine notes again, as pictures.
  `A_card_whose_newest_note_is_a_picture_alone_still_has_a_note` and the card's *says its notes go
  with it when the only one is a picture* each go red when it is taken out.
- **The slot is three expressions now**, `CardNote`'s preview, picture and count, each spliced in by
  `Rebind` as the one was. They each find the newest note for themselves, with the same `UserId`
  predicate and the same order, so a card never draws an older note's picture beside a newer
  note's words, nor a stranger's picture on your card
  (`UserScopingTests.Someone_elses_picture_never_reaches_my_card`). Three expressions rather than
  one object, so the card stays flat on the wire. `NoNote` is three constants, and a share's SQL
  names neither `notes` nor `note_pictures`.
- **`ItemAsync` keeps its copy of all three**, for the preview's reason, and
  `A_moved_card_carries_the_same_picture_the_column_does` holds the two together. It reads the same
  rows `CardsWith` does and could take the column's card whole; that would end the copy and is not
  done here.
- **What EF writes for the picture, measured on 30 October 2026**: the count is a correlated scalar
  subquery like the preview, and the first picture, a nested `FirstOrDefault` of an object, is a
  `ROW_NUMBER()` over `note_pictures` partitioned by note and ordered by place, joined on the newest
  note's id after the page is cut. That window ranks every row of the table, everyone's, which is
  cheap because the table is narrow, the bytes being elsewhere, and the `(note_id, position)` index
  feeds it in order. A scalar subquery for each of the three fields is the change if it ever
  shows in a profile.

### Board semantics

`POST /api/library/{mediaId}/status` is what dragging a card calls. The caller names only a target
column; which entry gets touched and which dates get set is decided server-side.

| Latest entry is | Target | Effect |
|---|---|---|
| not Completed | `Backlog` | edit in place; **clear both timestamps** |
| not Completed | `InProgress` | edit in place; set `started_at` = now *only if null*; clear `completed_at` |
| not Completed | `Completed` | edit in place; set `completed_at` = now |
| not Completed | `OnHold` | edit in place; **Playing's rule exactly** — `started_at` = now *only if null*; clear `completed_at` |
| not Completed | `Dropped` | edit in place; set `started_at` = now *only if null*; leave `completed_at` alone |
| **Completed** | anything else | **insert a new entry** at the top of the target column |
| **Completed**, with `notFinished` | anything else | **edit in place**: clear `completed_at`, then the target's own row above |
| same as target | — | no-op |

**Leaving `Completed` inserts rather than edits.** Replaying a game finished in 2024 must not
overwrite that completion — preserving it is the entire reason the schema allows several entries per
title, and editing in place would destroy the record silently, on a gesture as casual as a drag.
`StatusTransitionTests` covers every row above; do not "simplify" this into a plain update.

**Unless the caller says the finish never happened**, since 8 October 2026 (#14). Until then
nothing could move a finished pass, so a mistaken finish moved back left a blank pass above the real
one, and the real one was then deleted to tidy up, notes and all. `notFinished` is that answer, and
it is never a default: a client sends it only when somebody has said *No* to *Did you finish it?*
(see **Leaving Completed asks first** below). The finish is cleared before the target's own rule
runs, because Dropped's leaves a finish alone and would keep the one being taken back, and fall
back to it for a start. It means nothing to a pass that is not finished.
`InProgress` sets `started_at` only when null, so picking a dropped game back up keeps the moment you
actually started it, and a pass inserted by a drag out of Completed gets a null platform and null
hours rather than inheriting the last one's.

**Every move is written down, and nothing in this table does it.** Since 1 October 2026 a drag, a
menu move, a drop on the phone's switcher and an add each leave a row in `status_changes` — which
column the pass left, which it reached, and when — written by `StatusHistoryRecorder` during the
save, so `TransitionAsync` and `NewPassAsync` carry no line for it. Leaving Completed records the
replay being made and nothing against the finished pass, which did not change. A card
shuffled between columns inside ten minutes folds away rather than being recorded, and a finish put
back folds away however old it is. See **A pass's history** in `docs/data-model.md`.

**Dropping stamps a start when the pass has none**, which is the one rule in that table that adds a
fact rather than preserving one. A Backlog entry has both timestamps cleared by rule and the Dropped
column is narrowed by *either* of them, so a card dragged straight out of the queue used to leave the
board altogether — findable only under *All years*, which reads as a drag that lost the game rather
than as a filter being strict. It also agrees with what the column is for: Dropped is a game you
picked up and gave up on, and the day you gave up is the day it was on your hands. The value falls
back to the pass's own completion when there is an earlier one, because a pass can carry a finish and
no start — the drawer's form writes every field, so a game being played can be given a completion
date and left without a beginning — and `now` over that would put the start after the finish, which
`ck_log_entries_timestamp_order` answers with a 500 on a request that had nothing wrong with it. The
`Completed` arm carries the same guard facing the other way.

**On Hold is Playing with the controller put down**, and takes Playing's rule for the dates: a
start already there is kept, so resuming in September still says May, and a title paused straight
out of the queue is stamped today, because you cannot pause what you never began. Clearing the
completion is what keeps that stamp from landing after one. Season and episode are left alone, as
every arm but Backlog's leaves them — a show paused at S2 E5 is exactly when S2 E5 is worth keeping.
It was added on 17 September 2026 as a fifth `LogStatus`, **with no migration**: `status` is
`varchar(20)` text with no check constraint on what it holds, which `dotnet ef migrations
has-pending-model-changes` confirmed rather than anybody assuming.

**Since #24 a date can be kept as a year, and every arm moves the year with its instant**, because
a pass holds a day or a year for each date and never both (`docs/data-model.md`). Backlog clears
all four. Playing and On Hold stamp a start only when there is neither kind, so a start kept as
2019 survives a pause, and clear the finish of both kinds. Completed stamps a finish over a year.
**Dropped copies a finish into a missing start as the kind it is**, a year as a year: otherwise a
Playing pass given a finish year in the journal, dragged to Dropped, would be stamped a start of
today after a finish in 2019, and the order rule would refuse a drag with nothing wrong with it.
And #14's *No* takes a finish year back as it takes a finish day. `StatusTransitionTests` holds
each arm with a kept year, that Dropped case among them.

**A new status needs a decision in four places, and each fails silently without one.**
`ApplyTransitionTimestamps` is a `switch` *statement* with no default, so a status with no arm
compiles and stamps nothing — On Hold's first red run was exactly that, three `StartedAt` nulls.
And `InYear` is a switch *expression* whose `_` arm answers "either date", so a status left out of
it looks almost right. Stats added a third, `StatsService.CompletionAsync`, where a status in none
of its three counts is left out of the completion rate, and the share link a fourth,
`OpenShare.Shows`, whose default keeps a new column off every share until it has a part of its own
to tick. `LogStatus.cs` names all four for the next one. This paragraph said two until 5 October
2026.

**Dropped sits last, and this board has had it both ways.** `BOARD_STATUSES` in
`frontend/src/hobbies/index.ts` is the one list the order comes from, so a hobby can rename a
column and cannot reorder the board out from under the drag. It ran Backlog · Playing · Completed ·
Dropped until 29 August 2026, when Dropped moved to the front on this argument: the titles in it
*left* the progression rather than finished it, so a muted well ahead of Backlog sits off the path
the eye takes across a board it reads left to right, which is what a column collapsed by default
wants anyway. **That argument is still sound, and nine days of living with it settled the question
the other way** — it moved back to the far right on 7 September 2026. Neither position is provable;
what decided it was use, which is the only evidence either of them was ever going to get.

**Moving it is one line, and two tests are what say so.** `otherColumns` filters the same list, so
a card's menu follows the board without a second ordering to keep in step — which is why *Move to
Dropped* is the last of a card's moves, above the one item that is not a move. Nothing else moved
either time: every e2e locator names its column rather than its position. What goes red is
`BoardPage.test.tsx`'s exhaustive list of the `<h2>`s, in all three hobbies it checks, and
`Card.test.tsx`'s menu-order rows.

**On Hold sits straight after Playing**, decided on 17 September 2026: it is Playing with the
controller put down, so pausing and resuming are a drag to the next column and left to right still
reads as the life of a title. The alternative was beside Dropped, grouping the two stalled states at
the right as MAL's list does. It is the same one line to move, and the same tests say so. **Its
look is a plain column, not Dropped's muted well** — picked from rendered screenshots: it is a list
you come back to, which is why it ignores the year, and fading it works against that.

**A card's corner is an `⋯` menu, same items from every column** — *Open journal*, every other
column the board is drawing, then *Remove from board*. `columnsFor` in `frontend/src/hobbies/` is
the one list of a hobby's five; the board draws those less any taken off in Settings, and hands
that list to every card's menu as `CardMenu.columns`. `otherColumns` filters it, never offering a
card its own column, because `TransitionAsync` treats a move to the status a title already has as
a silent no-op. It is called
*Open journal* rather than a noun for the thing, so every hobby gets this menu unmodified, and
**it is offered in every sort mode**, unlike the drag: a menu move writes no ranking, so there is
none for it to promise.

**The journal's heading is the third way to move a title**, after the drag and this menu, since
7 October 2026: the current pass's column name opens a list of the same columns, from the same
list `BoardPage` hands every card. It calls the same mutation through `useBoard().moveAndWait`, so
it moves the card, refetches the columns, the years, the calendar and the strip's chips, and the
server applies the transition table, with nothing written twice. What it adds is the drawer's, not
the board's — a form held still while the move is on its way. See **The pass's heading moves the
title** in `docs/journal.md`. It asked before leaving Completed from the start; since #14 the board
asks too, below.

### Leaving Completed asks first

**A drag or a menu move out of Completed leaves the card where it is and asks on it whether it was
finished**, since 8 October 2026 (#14): *Did you finish it on Oct 8, 2026?*, answered *Yes — start
a new pass*, *No — move it to Playing* or *Cancel*. Yes is a replay, as every move out of Completed
was; no is a finish put back (**Unless the caller says the finish never happened**, above). The
journal asks the same question in the same words, from `lib/finishQuestion.ts`.

- **Decided at the pickup over an *Undo* after every move, which was the plan's recommendation.**
  An *Undo* is not a move back: undoing a replay has to delete the new pass, where a move back to
  Completed would mark the blank pass finished, and undoing a move into Backlog has to put the start
  back, where a move to Playing stamps today. It also lasts seconds, and the mistaken finish #14
  was found from was noticed six hours later. The cost, accepted: a replay by drag takes one more
  press.
- **The question is a row of its own under the card's contents, the card's full width**, picked
  from the renders over the place *Remove from board*'s confirm takes, which at 1440 is the column
  beside the cover: 111px wide, where both answers wrapped. The full-width row is 210px.
  `CARD_CLASS` carries `flex-wrap` for it, and its comment says why nothing else can wrap.
- **`useBoard` holds which card is asking**, as `leaving`, because a refetch remounts cards, for
  the reason the remove confirm is held above them. `moveOrAsk` is the one place a board move turns
  into a question: `onDragEnd` and the menu's `move` both go through it, and `moveAndWait`, the
  journal's, does not, because the drawer asks for itself. The drop's index is kept, so a replay
  in manual sort lands where it was let go.
- **The board hands the keyboard to the first answer, by id, when the question starts**:
  `cardAnswerId`, from an effect on `leaving` in `BoardPage`. The card does not focus itself on
  mount, because a refetch remounts it, and a question that took the keyboard on every mount would
  take it from wherever it had gone since, the search box included. *Cancel* and Escape hand it to
  the card's corner, by `cardMenuId`, as the menu's Escape does.
- **Every answer stops the press from starting a drag** (`NOT_A_DRAG`): three small buttons on a
  card that drags. `Card.test.tsx` presses each one every way a sensor can start.
- **On a phone the question is asked where the card still is.** A drop on a segment of the
  switcher does not switch columns, so the column being left stays on screen. `board.spec.ts` drops
  a finished card on Playing's segment and answers.
- **Not on a share.** A share is read-only, with no menu and no drag, so it never asks, and the
  question is not a `Voiced` pair.
- **A click within 50ms of a drop lands on nothing.** dnd-kit's sensor stops every click on the
  page while a drag is on and takes that listener off on a timeout after it ends
  (`AbstractPointerSensor.detach`, 6.3.1). A person cannot click that fast and a spec can: the
  first e2e run had seven specs red that answered the question the moment `drag()` returned. Any
  spec that clicks straight after a drag meets it, which is why `answerFinished` in
  `e2e/support/board.ts` presses until the question goes.

**One item comes and goes: *How long for me?*,** under *Open journal*. Added on 2 October 2026 for
#4, it opens the same drawer with "How long will it take me?" already asked — see
`docs/journal.md`. It is offered where the drawer would ask: a pass that records hours
(`PassFields.hoursPlayed`), a card with a length to count down, and a finish still ahead (Backlog,
Playing or On Hold). All three are the data's say rather than the hobby's name, and the first is
there because the second is not enough: a film's card has a length too, its runtime. **Which door
the drawer came through is told to it on every opening** (`OpenJournal`'s `askHowLong`, held by
`BoardPage`), so a question asked from the menu is never still open when the next title is
opened by its name.

**It replaced a `×` that meant *drop* on Playing and *remove* on Backlog and was absent on the other
two.** What was wrong was letting the column choose which ending you got, and leaving half the board
with no control at all. Dropping is still not removing. **Do not undo this.**

**Remove from board takes every pass of yours, not the current one.** Deleting only the newest was
defensible on paper and wrong in the hand: a title replayed five times was five presses from leaving
the board, and each press looked like a failure because the card came straight back in whichever
column the pass underneath sat in. Nothing checks whether it was the last pass — `BoardQuery` already
filters on `LogEntries.Any()` — and **the server re-reads** rather than trusting the caller, because
one read from a card rendered a moment ago can already name a pass that has stopped being current.
**Deleting one pass is the drawer's**, through `DELETE /api/log-entries/{id}`, where the pass is
named and its dates are on screen. It confirms inline and counts what is going, since "off your
board" alone reads like a card is being lost rather than three records. Since #15 a title with
one pass and a note says *and its notes* as well: the drawer counts them when its last pass goes,
and the card, which knows only that there is a note, says so without a number.

Four things about the menu, each of which had to differ from `SettingsMenu`, the only other menu in
the app:

- **Which card is asking, and which has its menu open, are both held by `BoardPage` rather than the
  card** — refetches remount cards, the same fact that makes focus go back by id — and holding them
  above the board is also what makes one at a time fall out.
- **Escape is handled on the menu container, not on `document`** (the drawer already listens there),
  which bubbling reaches from the corner and from every item. Focus goes back to the corner **by id**
  (`cardMenuId`, beside `cardTitleId`). Outside-click stays a `document` `pointerdown` listener,
  because there is no other way to hear a press elsewhere.
- **The open card takes `relative z-10`**, which costs nothing. This said `@container` on
  `CARD_CLASS` implies `contain: layout`, making every card a stacking context, so the panel was
  painted under the card below it. **Measured false at #37's build on 6 December 2026**, in
  Chromium and Firefox and against `contain: layout` itself as the control
  (`workshop.local/moving-several-cards/probe-container.mjs`): `container-type` applies no layout
  containment, as the CSS Containment spec has it now, so a card is neither a stacking context nor
  the containing block of an absolutely positioned child, and the panel, z-10 from the corner's
  `relative` wrapper, paints over the cards after it with or without the lift. Round two of #37's
  workshop met the second half first: a box drawn over a card's cover landed against the page.
- **`aria-disabled` is dropped from the card.** dnd-kit stamps it when the sortable is off, which is
  true and is not what the attribute claims on a list item — both screen readers and Playwright read
  it as disabling every control *inside* the card.

**The panel is a `role="group"` of buttons, not a `role="menu"`**, which promises arrow-key roving
focus this does not implement. The title is on the group's label and **never on an item**: the e2e
`card()` locator filters on a card's own text, so an item carrying a title would make it match any
card whose menu mentioned another card's game. *Remove from board* wears a **translucent danger fill,
not danger text** — Ember's `--danger` is one hue from its `--accent`, so a red word there reads as
the emphasised item rather than the dangerous one.

**A card's surface carries two gestures, and the sensors' activation constraints are the whole of
what tells them apart**: 8px of travel for a mouse, a quarter of a second held still for a finger.
`useBoardSensors` in `board/sensors.ts` is the one place that decides it. Short of the constraint the
drag never begins and the click lands on whatever button was pressed; past it dnd-kit adds a
capture-phase `click` listener of its own, so the press that moved a card cannot also open its
drawer. **The title therefore does not stop the press**. It is most of the card's surface, and
swallowing the press there left the drag only the margins to start from. The options corner, the
open panel and the remove confirm all do stop it — see **A finger on a card** below for which
events that means. Nothing is needed for the keyboard: dnd-kit's keyboard sensor refuses to activate
from a nested element.

**The test harness mounts cards under those same sensors**, which is why they are a module rather
than a few lines inside `useBoard`. A bare `DndContext` takes dnd-kit's defaults, which carry no
activation constraint — every press activates a drag from the first pixel and the click that follows
is swallowed, which made the journal look unopenable in jsdom while working perfectly in a browser.

**A column tints from dnd-kit's `over`, not from its own `useDroppable().isOver`, and the difference
is the whole of why an occupied column used to feel closed.** `isOver` is true only when `over` *is*
that droppable — but `over` is whatever the cursor is nearest, and inside a column that is almost
always one of its cards, because a column with anything in it is mostly cards. So the tint appeared
on the empty strip below the last card and nowhere else, and the empty strip is where people learned
to aim. **The drop was never blocked**: `onDragEnd` has always read the target status off whatever is
under the cursor, and a card carries `{ status }` in its sortable data exactly as the column does in
its droppable data. One comparison against that answers "would a drag land here" without caring which
kind of thing replied. It stays true while reordering inside one column, which is correct — that is
where the card is going to land. Pinned by two e2e cases, one dropping onto the middle of a stack and
one asserting the tint mid-gesture with the button still down; the second was red and the first was
green before the change, which is what said the defect was the answer rather than the drop.

### A finger on a card

**Reported 1 October 2026: on a phone, a swipe that began on a card dragged the card instead of
scrolling the page.** Every card was `touch-none`, which hands every touch on it to the page, and
the board ran one `PointerSensor` starting at 8px. On a phone the cards are most of the board, so
there was almost nowhere a swipe could start that the browser was allowed to scroll from.

**The fix is two sensors where there was one, and a card that leaves touches to the browser.**
`MouseSensor` keeps the 8px exactly. `TouchSensor` waits for a finger to hold still for 250ms with
5px of tolerance, and a finger that moves sooner is a swipe the sensor lets go of. Cards wear
`touch-manipulation`, so until a hold has made it a drag, the browser is free to scroll. Three facts
about dnd-kit 6.3.1 decided the shape, and all three were read in the installed source
(`node_modules/@dnd-kit/core/dist/core.esm.js`) rather than its documentation:

- **A pointer sensor takes one activation constraint for every kind of pointer.** A delay for the
  finger would have slowed the mouse drag the 8px is tuned for.
- **A pointer sensor can keep a finger from scrolling only with `touch-action: none`**, because the
  browser takes a pan before any `pointermove` can refuse it. That *was* the bug.
- **`TouchSensor` refuses the scroll itself, and only once it is active**: its `touchmove` listener
  is non-passive and calls `preventDefault()` after activation and never before. Its `setup()` adds
  the window-level non-passive listener iOS Safari needs before a dynamically added one is allowed
  to cancel anything.

**The documentation index now answers with a different library.** Asked about touch, it returns
the `@dnd-kit/dom` 0.x API, where one `PointerSensor` branches on `event.pointerType` and
`MouseSensor` and `TouchSensor` are gone. None of that exists in `@dnd-kit/core` 6, which is what
this app runs. Its touch default there is the same 250ms and 5px, for what that corroboration is
worth.

**The trap in changing sensors: it changes which events start a drag.** The corner, the open panel
and the remove confirm kept a press from the drag by stopping `pointerdown`, which was all a
pointer sensor read. The new sensors start from `mousedown` and `touchstart`, so after the swap the
old stop would have caught an event nothing reads any more, and a finger held on the `⋯` corner
would have carried the card off by it. The jsdom tests would have stayed green, because they
spied on `pointerdown` too. Now:

- **`NOT_A_DRAG` in `Card.tsx` stops both events**, spread onto all three controls.
- **`Card.test.tsx` presses each control both ways**, and *presses a card every way a board sensor
  can be started* reads the activator events off `useBoardSensors()` itself, so the press list
  cannot drift from the sensors the way the `pointerdown` spy did.
- **Checked by reintroducing it.** `NOT_A_DRAG` without `onTouchStart` fails exactly the three
  finger cases. The new sensors with the corner stopping `pointerdown` alone fail the e2e case *a
  finger held on the options corner does not pick the card up*, and nothing else.

**One consequence, measured.** Nothing stops `pointerdown` on a card any more, so a press on a
card's corner now reaches the `document`. A Settings menu or another card's menu that is open
closes, which is what *a press anywhere else shuts the menu* always claimed. Before, React's
`stopPropagation()` stopped the native event at the root container, and a listener on `document`
heard 0 presses on a card's corner, where it hears 1 now.

**`select-none` and `[-webkit-touch-callout:none]` are the hold's other half.** Holding a finger
still is also how a phone asks to select text, and how iOS asks to save an image. Either would open
a callout over the card just as it was picked up. Nothing is lost on a desktop: 8px of mouse travel
across a card is already a drag, and dnd-kit clears any selection the moment one starts. Android's
long-press menu needs nothing, because dnd-kit cancels `contextmenu` while a sensor is pending.

**Testing it, which needs Chromium's protocol, and one measurement saved a red-for-ever spec.**
Playwright can tap and nothing more, so `holdAndDrag` and `swipeUp` in `e2e/support/board.ts`
dispatch touch events through CDP in a `hasTouch`, `isMobile` context. **Headless Chromium accepts
`Input.synthesizeScrollGesture` and ignores it.** It moved the page 0px from the board's gutter in
both the headless shell and the new headless mode, where hand-written touch events scrolled the
same page 285px and 674px. A swipe test built on it fails before the fix and after it, and looks
like the bug both times. The touches are also the more honest test: on the board before the fix,
that swipe on a card scrolled nothing and dragged the card two places up its column. The four
cases are `board.spec.ts`'s *on a phone* block:

| Case | Old code | New sensors, corner stopping `pointerdown` only | Fixed |
|---|---|---|---|
| A swipe that begins on a card scrolls the board | **red** — `scrollY` 0 | green | green |
| A finger held still on a card carries it to another column | green | green | green |
| A finger held on the options corner does not pick the card up | green | **red** | green |
| A tap on a title still opens its journal | green | green | green |

**Not checked by any of this: iOS Safari.** WebKit's touch handling is its own, the callout is
WebKit's alone, and a hold there wants checking on a real phone.

### Carrying a card onto the phone's switcher

**On a phone the other columns are not on the board at all**: one column at a time, chosen from a
switcher pinned to the top of the screen (the layout is `docs/design.md`, **On a phone**). So a
drag to another column lands on that column's **segment**. Each segment is a droppable with
`{ status }` in its data, as a column is, and `onDragEnd` needs no new branch: a segment's id
names no card, so the move lands where a menu move does, at the end of the column, through the
same `move` mutation. Letting go on the card's own segment moves nothing, and that segment never
lights. Three things had to be true for this to work, and two of them were found by measuring.

**A segment is a target only while the finger is on it.** `board/collisions.ts` asks
`pointerWithin` about the segments and `closestCorners` about everything else. With
`closestCorners` alone, a segment competes on distance with the column it sits on top of. Carry
a column's last card up to just under the switcher and a segment's corners are nearer than
anything in the column: a drop where the finger never went. `collisions.test.ts` builds that
arrangement and asserts that plain `closestCorners` does choose the segment in it, so the test
cannot pass by being set up wrong.

**A segment is measured where it is, not where dnd-kit thinks it is.** dnd-kit measures every
droppable once, when the drag starts. Its `frequency: 'optimized'` is not a number, so the
re-measuring timer never runs. After that, its `Rect` getters add the page's scroll since then to
every edge. That is right for anything that scrolls with the page and wrong for a bar pinned to
the screen. Measured from deep in a long column at 390×844, logging `over` and `scrollY` on every
`onDragOver`:

| `scrollY` | The drag was over |
|---|---|
| 615 | five cards in turn, on the way up — the bar pinned at y=4 |
| 569 | `segment:Completed`, after 46px of autoscroll on the approach |
| 564 | a card in its own column — dnd-kit now had the 43px segment 51px lower than it was |

The bar never moved: it ended at y=4. So segments are read with `getBoundingClientRect()` at
every collision, five rectangles a move. `collisions.test.ts` gives dnd-kit's belief and the
page's answer separately, 120px apart, as a pinned bar after a scroll would.

**The page holds still while a card is over a segment.** `useBoard` turns `autoScroll` off for
exactly that long, from `onDragOver`. The top edge is both where the switcher is pinned and where
a drag asks the page to scroll up. Left on, a finger waiting over a segment scrolls the page to
its top, the bar comes unpinned and slides down with it, and the card is let go on whatever is
under the finger by then. The approach still scrolls, which is right: it is how a long column is
reordered from a phone.

**Every column's count comes from that column's own query.** `columnQuery` in `Column.tsx` is the
request and key both. The switcher takes it as `requestFor`, so a share hands it
`sharedColumnQuery` and counts from the share's own answers, never the signed-in board's. The switcher observes every drawn column's current view, so when a move
writes the cached answers optimistically the counts change at once. Since #35 each segment
observes its column's pages itself and reads the count off the first, because a column's answer
is an infinite query and `useQueries` cannot hold one; see **A column past a page**. Those views also count as
active, so a move's `removeQueries({ type: 'inactive' })` leaves them alone and drops only the
other sorts and years of the two columns, as before.

**Checked by putting each back.** Each was run against the finished feature. The second and third
were put back together, and each turned only its own case red:

| Put back | What goes red |
|---|---|
| Segments read from dnd-kit's rects | *finds a segment where it is on the screen* in `collisions.test.ts`, and *a card carried up to the switcher from deep in a long column lands where it is let go* in `board.spec.ts`, which said "Completed 0" |
| `autoScroll` left on over a segment | that `board.spec.ts` case alone |
| No scroll to a new column's start | *choosing a column from deep in another shows the new one from its top* alone |
| The switcher counting with the board's year rather than each column's | *counts each column from the column's own request* — Backlog fetched twice |

**That last spec needed a smaller phone to mean anything.** Chosen from the bottom of a long
column, a short one shrinks the page, the browser clamps the scroll, and the new column is on
screen whether the fix is there or not. It runs at 375×667 with six titles in one column and
five in the other, so the clamp still leaves the new column's top above the screen without the
fix. `holdAndDrag` gained a `lingerMs`, because a person waits over a target to see it light, and
that wait is when a scrolling page does its damage.

### Adding straight to a column

**An add is a move from nowhere.** `POST /api/library/{mediaId}` takes a column and nothing else,
as a move does, and builds the first pass with `NewPassAsync` — the code a drag out of Completed
uses to build a replay: on top of its column, with the dates `ApplyTransitionTimestamps` gives a
move into it. So adding straight to a column and adding to Backlog then dragging leave the same
record:

| Added to | `started_at` | `completed_at` |
|---|---|---|
| Backlog | — | — |
| Playing | now | — |
| Completed | — | now — **no start is made up**, as a drag out of Backlog makes none. Or, since #24, the year the ✓ was told, or none |

`AddingToBoardTests.An_add_leaves_exactly_what_adding_to_the_backlog_and_moving_would` states that
as an equivalence over **all five** columns, so a rule that changes cannot leave the two behind
each other. Leaving the dates out of the add fails four of its five cases — Backlog has no dates to
lose — and the three other tests that name a date, and nothing else. The API takes all five and a
tile offers three: which three is the client's decision, written up with the tile in
`docs/games-igdb.md`.

**It is a route of its own because each of the three nearer ones breaks something.**

- **`POST /api/log-entries` with another status** writes exactly the fields it is sent — no dates
  unless given some — which is right for the journal and for the e2e suite's seeding, and wrong for
  a button: a Playing pass with no start belongs to no year, and the board reads one year at a
  time.
- **A client sending `startedAt: now`** is a second copy of the drag's rules, free to drift from the
  first. `library.test.ts` already said so about a move.
- **Letting a move insert when there is no entry** would make a stale card, removed in another tab,
  re-add itself when dragged. `Moving_a_title_that_has_never_been_logged_is_a_404` still pins that.

**409 for a title already on your board**, rather than a second pass nobody made — on top of a
2024 completion that reads as the game being started again. Only a stale tile can get there. It is
asked through `LatestEntryFor`, the query a move already uses, so *already on your board* means
yours: somebody else having the title never blocks you, and there is **no new user-scoping site**.
404 for a title the catalogue does not hold, because here it is the resource addressed.

**Arriving still fetches metadata**, whichever column a title arrives in. The `IMediaAdded`
announcement moved out of `LogEntryService`, unchanged, into `MediaAddedAnnouncements`, which both
add paths call — so a handler that throws still cannot lose the pass, and still cannot rob the
handlers behind it of the news.

**An add to Completed names its finish, since #24.** A game finished in 2019 and added straight to
Completed was stamped today, because today was the only finish anybody had said, which is exactly
what a drag does. That was written here as a consequence worth knowing rather than fixing, until
the user asked for a way to add a game they remember only by its year. Now the tile's ✓ asks when,
and the body carries the answer beside `status`: `completedYear`, kept as the year it is;
`undated: true` for *I don't remember*, the state a finish cleared by hand already has; and
`hoursPlayed`, if they are known. **Saying neither is today**, the drag's rule, which is what
*Today* sends, so the request a ✓ always sent still means what it meant. Each is refused with any
column but Completed (*Only an add to Completed names a finish.*, *Only an add to Completed takes
hours.*), the two together are refused (*A finish is a year or none, never both.*), and a year is
held to the year boxes' rule, *A year from 1900 to 2026.*, ending at this year here.
`AddingToBoardTests` holds all of it. The tile's half, the panel that asks, is in
`docs/games-igdb.md`.

**The queue adds a selection through this route, one game after another, last first** (#32, 28
November 2026). Its page sends `POST /api/library/{mediaId}` once a game, in turn and never at
once, with the bar's column and, for Completed, a year, *Today* or *I don't remember*: every rule
above holds as it is, and a 409 is one game's answer rather than the whole add's, round one's pick
over one route for the lot, one transaction and a second set of rules. **Last first**, because each
add lands on the top of its column through `TopOfColumnAsync`, which reads the top and then writes
under it. Sent in the queue's order the column would read in reverse, and sent at once two adds
could read the same top. So the column reads top to bottom as the queue did, the first selected on
top. Each title leaves the queue as it lands. **A 409, a title that reached the board some other
way meanwhile, is taken out of the queue too**, and kept on its row, *Already on your board ·
Playing*, until the page is left; **any other failure stops the run there**, with the API's words in
the bar and what was not added still selected, so *Add* again is the retry and carries on in the
queue's order. What changed on the board is settled as a tile's add settles it, under
`['library', hobby]` and through `settleStats`. Sent at once or first first, *adds a selection one
game at a time, last first, so the column reads as the queue did* goes red in `QueuePage.test.tsx`,
against a server that records the most requests of a kind ever in flight at once; first first,
*a selection goes on the board finished in a year, in the queue's order* goes red in
`e2e/queue.spec.ts`. The page is `docs/design.md`'s, and a pasted line's matching
`docs/games-igdb.md`'s.

### Moving several cards at once

**A column's *Select* puts a box on each of its cards, and a bar at the window's foot moves what is
ticked to one other column, a card at a time through the route a drag uses.** Built on 6 December
2026 for #37 in `docs/plans/games-board-next.md`, which has both rounds of its workshop and every
pick, all eighteen the recommendation; the look is `docs/design.md`'s, under **Moving several
cards at once**. On every board at once, round one's pick over the plan's games first, because
nothing in a move is one hobby's: no `HobbyDefinition` flag, and the words each board's own.

- **A mode, one column at a time** (`board/useSelecting.ts`), held in `BoardPage` above the cards,
  as the card asking whether it was finished is, so a refetch keeps what is ticked. In it a card is
  `SelectingCard`: the face with no corner and no way into the journal, as a share's card, and no
  sortable, so nothing starts a drag from it, pointer or keyboard. A press anywhere on it ticks it
  and takes the keyboard to its box. **The ticks, the last press and Shift for a run are the
  queue's**, lifted out of `QueueList` into `lib/useSelection.ts`, Shift read from the key as well
  as the click (see **Your queue** in `docs/design.md`). The rest of the board works as it did:
  another column's cards drag and open, and a card dropped into the column selecting lands there.
- ***Select all*, or *Select the 100 shown*** while the column holds more than it has loaded: a
  selection is what is on screen, the rest a Load more away (#35). A ticked card that leaves the
  column another way meanwhile is simply not drawn, so it is not counted or moved: every reader
  reads the ticks against the cards the column has.
- **The moves are `useBoard`'s `moveMany`, one after another, never at once**, each card's
  optimistic write reading the cache as the card before left it: off whichever page holds it, and
  at the foot of what the column it goes to has loaded, a menu move's place, so the lot lands in
  the order it had. Sent at once, two writes would race over one column's pages, and on the real
  server the order would race the moves: *into a column showing 100 of 140* in `e2e/select.spec.ts`
  goes red. **In My order the order is written once, after the moves**, every card the column has
  loaded with the lot at their foot, the server numbering what was never loaded after them; and
  **everything a move refreshes is settled once for the lot**, `settleMoves` in `board/settle.ts`,
  of which `settleMove` is now the one-card case.
- **A move that fails stops the run there**, round one's pick and the queue's rule: its card goes
  back where it was (`restore` of the snapshot taken before it), what moved stays moved, the API's
  words go over the bar's controls, *Hades was not moved: Cannot be earlier than Started.*, the
  rest stay ticked and *Move* again is the retry, the keyboard on it. A failure of the order
  written afterwards is a drag's: the moves stand and the settle shows the order the server kept.
- **Into Completed the bar asks #24's question once for the lot**, and the move route takes the
  answer: `StatusTransitionRequest` gained the add's `CompletedYear` and `Undated`, refused for
  any other column through the one rule both requests now share, `LogEntryRules.NamedFinish`, so a
  drag and a menu move, which send neither, still stamp today. **A year before the pass's start is
  the one refusal an add cannot meet**, since an add makes a pass with no start: `TransitionAsync`
  answers `FinishBeforeStart`, writes nothing, and the controller says *Cannot be earlier than
  Started.* on `completedYear`, the journal's rule through `LogEntryRules.OutOfOrder`, the day's
  year here through `SpanOf`. A title already finished is left as it is, a finish named or not.
- **Out of Completed it asks #14's question once for the lot**: *Yes* a replay for each, *No*
  each pass moved itself with `notFinished`, so each finish leaves the history (#14). One card is
  asked as #14 asks a card, in its words with its own day, decided at the build.
- **Once the lot has moved the mode ends**, the line under the column's heading says so, *3 moved
  to Dropped.*, until selecting begins again anywhere, and the keyboard goes back to *Select*. **A
  column its selection emptied offers no *Select*** (it is offered while a column has cards), so
  the keyboard goes to the column's sort control then, the control beside where *Select* was,
  decided at the build: `sortControlId` in `board/SortSelect.tsx`. The board's fixtures in Vitest
  answer the same cards after any move, so a case there empties the column itself to see it.
- **What else ends it**, with the keyboard left where the reader put it: a phone's switch to
  another column, so the pinned bar never acts on cards out of sight, and a change of the year or
  of the column's sort, since the cards on screen may no longer be the ones ticked, round one's
  picks; and, decided at the build for the same reason, the column collapsed or taken off in
  Settings. The year and sort a selection began under are kept with it and compared while the board
  renders, as the board follows its list of years.
- **Never on a share**: `SharedColumn` hands its frame no action, so there is no *Select*.

**A test of a run waits for the line it ends with**, because a case that returns while its moves'
requests are on the way hands them to the next case: MSW is reset to the next case's handlers
between cases, not the requests in flight, so the order the run writes after its moves landed in
the next case's recorder and turned that case red with another case's order. Found by the first
full Vitest run of #37's step 4, and true of any write a test starts and does not see finish.

**Checked by putting each fault back**, one at a time against the finished feature, by the
gitignored `workshop.local/moving-several-cards/faults.mjs`, which restores each file after its
run. Sixty in all, over the six steps; the plan's three, and the ones that say something about the
board:

| Fault | What goes red |
|---|---|
| The moves sent at once | four cases in `SelectMode.test.tsx`, one counting the most in flight, and end to end *into a column showing 100 of 140* |
| Shift read from the click alone | the Space and Shift case in Vitest, and *the keyboard ticks …* in `e2e/select.spec.ts` in Firefox alone, green in Chromium |
| A press in the mode opening the journal | *ticks a card pressed anywhere on it, and opens no journal*, and end to end *a card in the mode opens no journal* |
| The order written once a card, or not at all | *writes the order once, after the moves* |
| The lot landing on top | that case, and *draws it once, at the foot of the one it went to* |
| Settled once a card | *settles the board once for the lot* |
| A failed card left where its move put it | **nothing, at first**: the settle refetch redrew the column. *Puts a card whose move failed back*, where the first move fails and nothing settles |
| A year before the start not refused, or refused after writing | the two refusal cases in `StatusTransitionTests` |
| The order read from a start day in UTC | *a start day is in the year it is here*, alone |
| A column out of sight, collapsed, or under a new year or sort left selecting | each its own case in *what ends it* |

### The board is one year at a time

One `Year` control above the board, **opening on the latest year there is** rather than on all of
them. A board is a record of a year, and one that opened on everything would be a wall of history for
anybody who logs more than one year of it; *All years* is one choice away. It replaced a picker inside
the Completed column's header, which was right while `completed_at` was the only date the year meant
— **a control living inside one column while narrowing three would be claiming to be about that
column.**

**The year means a different date per column, and it has to.** One predicate for all five is
unusable: Backlog and InProgress have their completion cleared by the very rules that put a title in
them, so `completed_at` board-wide leaves three columns permanently empty and reads as a broken
filter rather than a strict one.

| Column | Answers with |
|---|---|
| Backlog | **Nothing — it is exempt.** Both timestamps are cleared by the rule that puts a title there, so it belongs to no year; and it is what you drag out of while reading a past one |
| Playing | `started_at`, or a start kept as the year. The transition into this column clears the finish |
| On Hold | **Nothing — exempt too**, for the second half of Backlog's reason alone. It carries a start, so the data could answer "paused in 2019", but it is a list you come back to — narrowed on its start, everything paused since last year would leave the board the first time anything was logged in a new one, because the board opens on the latest year there is |
| Completed | `completed_at`, or a finish kept as the year, pointedly **not** the start. A game begun in 2019 and finished in 2021 is a 2021 completion |
| Dropped | **Either, of either kind.** A drop stamps a start when the pass has none and leaves a completion alone, so an abandoned title carries a start, an earlier completion, or both. Only a pass written straight through `POST /api/log-entries` carries neither |
| *no column named* | Either, for Dropped's reason: with no column named there is no one date to prefer |

`LibraryService.InYear` holds the server's half and `yearFor` in `frontend/src/board/keys.ts` the
client's, which is only the two exemptions. Both halves are named in each other's comments, because
a column filtering on a date the client did not expect is invisible rather than loud. **Each half is
pinned on its own** — that no year is sent, in `BoardPage.test.tsx`; that one sent is ignored, in
`LibraryOrderingTests` — because `board.spec.ts`'s year case passes if *either* half exempts On
Hold, and so cannot tell you they agree.

**`GET /api/library/years` answers with any activity, not completions.** It had to move with the
filter: a year you began something in and finished nothing in is a year the Playing column handles
perfectly well, and while the list was completions alone the picker had no way to ask for it.

**A date kept as a year is compared with the year asked for as the number it is** (#24). Each of
`InYear`'s dated arms has a second half beside its range of instants, `StartedYear == year` for
Playing, `CompletedYear == year` for Completed and either for Dropped, and the list of years takes
kept years through `IJournalClock.YearsOf`'s second overload, unconverted, so the places the zone
is applied stay four. A reader that forgets the
year shows the pass under All years and nowhere else, which is the trap *as a year* was picked
for: less than the truth, never something untrue. A card carries `lastActivityYear` and
`completedYear` beside its two instants, each null wherever its date is a day, from both terminal
projections, and prints a year alone, *2019*, as the calendar prints one: round three's pick.

**A move invalidates the years as well as the two columns, and that is easy to miss.** A transition
stamps `started_at` or `completed_at`, so a drag is one of only two things that can bring a year into
existence — and the column keys cannot cover it, because `'years'` is not a status and no prefix of
theirs reaches it. Without that line the first title finished in a new year vanishes from the board it
was on and the year that would show it is not offered until a reload.

**The board follows that list both ways, and holds only when it empties.** A move writes a
timestamp *and clears* one, so the list moves in both directions and the board has to go with it:
replaying a game finished in 2024 starts a pass dated now, and deleting that pass takes the year
away again — a board that would not follow either way answers the gesture by putting the card it
is about off screen. Both directions are pinned in `BoardPage.test.tsx`, and both were found by
`board.spec.ts` and `journal.spec.ts` going red rather than by argument.

**An empty list is the exception, and that is the bug this rule exists for.** No year at all means
nothing anywhere carries a timestamp, so every logged title is in Backlog — which is exempt from
the year — and the board reads identically under 2026 and under *All years*. The only thing that
changes is what the control claims. It used to flip: drag the only title from Backlog to Completed
and the picker went to 2026, drag it back and it went to *All years*, with nobody having asked.
That moves three columns onto a different cache entry for no visible gain, and see **A card
mounted twice** below for what it cost. `followed` in `BoardPage` holds the last year there was;
**`YearPicker` keeps it on offer**, on the platform select's rule, because a `<select>` holding a
value it has no option for renders blank — so the control would report no year at all. Put in
its place rather than appended, and the list is not re-sorted: the API hands these over newest
first and knows things the picker does not.

**The year's row also holds the way to the Stats page**, on the games board: "Stats for 2026 →" at
its left, carrying the year the board is showing, or every year under All years. Picked from
renders on 2 October 2026 over a link in the header and a button beside the picker. A hobby with
no `HobbyDefinition.stats` has no link, and the row keeps the picker alone at its right. See
`docs/stats.md`.

**The board renders nothing until the years arrive.** Deliberate rather than a missing loading state:
it opens on the latest year, so painting before they are known is a board showing every year — briefly
— with every column refetched on the way to the one it was always going to be. `YearPicker` is
presentational, because the page has to hold that query to have anything to default to.

**`?year=` has no bound, and `0` or `9999` is a 500.** A year becomes its span through
`IJournalClock.SpanOf`, and `DateTime` cannot hold year 0, or the year after 9999. Found on
2 October 2026 when the Stats page's route was given `[Range(1, 9998)]` and its test was checked by
taking the attribute away, which answered 500 for both. Only a hand-typed address reaches it, so it
was noted rather than fixed; the fix is the same attribute on `LibraryController`'s `year`. **A
share's column route has it**, because there the hand-typing is a stranger's, so the hole is the
signed-in route's alone.

**One consequence worth knowing rather than fixing:** completing a game while reading a past year
makes its card leave the board, since the completion is stamped *now*. That is the filter being honest.

**A second, which On Hold makes common rather than rare:** resuming a title started last year puts it
in Playing under *last* year, off the board that opens on this one — Playing filters on `started_at`
and resuming keeps it. Un-dropping has always done the same. It was accepted when On Hold was agreed;
if it ever bothers anybody, the thing to change is Playing's year rule, not On Hold's.

### Columns taken off in Settings

**Any column but Backlog can be left off a board, from a Columns group of checkboxes in Settings** —
built on 17 September 2026, and the answer to *Hiding the Dropped column, per board*, which had sat
in the brief's small things since the 7th with two open questions. *Per board* turned out to mean a
preference a browser remembers, like the theme, rather than a fact about the hobby: kept per board
because a film is seldom put on hold and a game often is, and per browser because nothing about it
belongs on the server.

- **It is the first preference that is not CSS, so it is a store rather than an attribute.** A theme
  is stamped on the root and nothing in React hears it change. A column taken off has to leave the
  grid, stop fetching, stop being a drop target and leave every card's menu — all in the board, a
  sibling of the header the menu is in. `board/hiddenColumns.ts` is a `useSyncExternalStore` store
  both subscribe to, with no provider, so a component test still renders without a wrapper — its
  machinery in `lib/preferenceStore.ts` since 2 October 2026, when the pace you play at needed the
  same and it was moved rather than copied. Its
  snapshot is the **raw stored string**, parsed after, because a fresh `Set` per read would re-render
  forever. Another tab's change arrives through the `storage` event.
- **A hidden column is not rendered at all** — no request, no droppable, no track. `BoardPage` reads
  the hobby's columns less the hidden ones **once**, and that one list feeds the grid, the calendar's
  width and `CardMenu.columns`, which is where a card's moves come from. A card worked out its moves
  from the hobby before; left that way it would offer *Move to Dropped* on a board with no Dropped.
- **Backlog cannot be hidden, and the menu says so in words** rather than offering a disabled box —
  the nav's rule for unbuilt hobbies. A tile's + adds there, and a title that is not out can be
  added nowhere else, so a board without it would swallow those adds; the calendar is a view of it;
  and it guarantees one column is always on screen. The tiles offer only the columns the board is
  drawing, by the card menu's rule, so Backlog is also what guarantees a tile always has an add.
- **Titles in a hidden column stay exactly where they are.** Nothing is written. The one place they
  show through is a tile naming the column a title is in, which reads the unfiltered library — true,
  so left alone.
- **What is stored is what is hidden, not what is shown**, under `hobbytracker.hidden-columns.<hobby>`
  beside the calendar's `hobbytracker.coming-soon.<hobby>`. A shown-list would have taken On Hold off
  every board whose owner had ever touched the setting, on the day it arrived. Anything unrecognised
  falls back to hiding nothing.
- **When storage refuses a write, the page keeps the choice anyway**, in a map that empties the first
  time a write succeeds. Without it the checkbox is a control that does nothing in exactly the
  browsers set to block site data. Its test is worth reading before writing another like it:
  it passed with the map deleted, the first time — see **The things that fail quietly** in
  `docs/design.md`.
- **The word *hide* is not used in Settings.** On the board it meant *fold*, for Dropped and for the
  calendar, and a third meaning in the header would have been one too many. Since #29 every fold on
  the board is an arrow named *Collapse* and *Expand*, so the board no longer says *hide* for one;
  Settings still says nothing but *shown*. Ticked means shown.

**Checked by reintroducing each fault.** The menu working its moves out from the hobby again fails
`Card.test.tsx` and `BoardPage.test.tsx`; one storage key for every board fails the store's test and
the board's; Backlog made hideable fails four; the refusal map deleted fails one; and the calendar
handed the unfiltered count fails `layout.spec.ts` by 141px.

**The group is in the board's half of the Settings dialog since #27**, first, and #27 added four
more settings the board hears, each a `lib/preferenceStore.ts` store per browser that its reader
subscribes to, never read once at mount. The look is `docs/design.md`'s, under **Settings and the
palette**.

- **What a card shows** (`board/cardShows.ts`): two boxes per board, *The last note*, its words and
  its picture together, the user's pick over a box for the picture apart, and the length in the
  board's word, *Time to beat* or *Runtime*. Kept as what is left off, so a part added later starts
  shown. **`CardFace` takes it as a required prop**, so none of the three places a card is drawn can
  forget it: the board's own card and the drag preview read the store, and **a share draws every card
  whole**, because the server never knows a browser's choice and a visitor's is about their own board.
  `SharedBoardPage.test.tsx` holds that half.
- **Boards in the header** (`shell/headerBoards.ts`): any of the six but the one you are on, kept as
  what is taken off. The nav always names the board you are on, so a board taken off still opens at
  its address and still says where you are; see **The hobby nav** in `docs/design.md`.
- **Which board opens first** (`shell/openingBoard.ts`): `/`, `/board` and `/search` go to it through
  `ToOpeningBoard` in `App.tsx`, the four built boards, Games until another is chosen. A board's own
  address still opens that board, and an unbuilt board or anything else storage holds opens Games.
- **The wheel** (`pick/wheelSpin.ts`): *Spin* or *Skip the spin*, per board where the board has a
  picker. Skipping takes the path reduced motion already takes, so the pick is the same either way:
  it is made before anything moves.

### Collapsing a column

**An arrow before every column's heading, side by side, draws the column as its header with none
of its cards.** Built on 22 November 2026 for #29 in `docs/plans/games-board-next.md`, which has
the workshop and every pick; the look is `docs/design.md`'s, under **Collapsing a column**. It is
Dropped's fold, which was the only one, for every column: in the user's words, *"to just quickly
collapse the column and not hide it like my option in Settings"*, because a Completed that grows
with every finish had made the page long to scroll past.

- **Not the column taken off in Settings.** That one is not drawn, not fetched and not a drop
  target. A collapsed column is all three: only its cards go. The heading and its count, the hours
  line with #20's counts that open their lists, and the sort control stay, so the switcher's counts
  and the hours still come from the column's own request. The section stays `min-h-24` and keeps
  the droppable's ref collapsed or open, the fix Dropped's fold once needed (`Column.tsx` says
  why), so a card let go on a collapsed column lands last in it, and one leaving Completed for it
  still asks *Did you finish it?* (#14).
- **A store beside the hidden columns', `board/collapsedColumns.ts`**, per board and per browser
  under `hobbytracker.collapsed-columns.<hobby>`, through `lib/preferenceStore.ts`: collapsing
  Completed on Games leaves Watched open on Films. **Nothing stored is Dropped collapsed, and a
  stored empty list is every column open**, so Dropped starts out of the way as it always has and,
  once opened, stays open, where it used to fold itself again on every load. What is stored is the
  whole list, written on every press from what the board was showing, in board order, so the
  first press anywhere also writes Dropped down as it was. Anything that is not a list reads as
  nothing stored; a list keeps the columns there are.
- **Side by side only.** `BoardPage` hands a column its collapse and its arrow only while the
  columns are side by side, two across included, where a long Completed pushes Dropped's row and
  the calendar down. On a phone, choosing a column in the switcher is asking to see it: there is no
  arrow, and what is stored does not apply.
- **Every column, Backlog too.** Its header keeps *Pick*, and the picker reads the whole column for
  itself. A title a tile adds to a collapsed Backlog lands out of sight: the count goes up, and the
  tile names Backlog.
- **A share collapses every column for the visit**, Dropped to start, as page state that reads and
  writes no store: what this browser keeps collapsed is the visitor's view of their own board, and
  a share's fold kept under the board's key would fold that board too.
- **The calendar folds by the same arrow**, `board/CollapseArrow.tsx`, in place of the word
  *Hide*, named *Collapse Coming soon* and *Expand Coming soon*: still remembered per board under
  `hobbytracker.coming-soon.<hobby>`, still at every width, and still forgotten on a share.
- **And its view is kept beside its fold** (#33): the agenda or the month, from the switch at the
  heading's end, which goes with the well, so a folded calendar draws none. Per board and per
  browser under `hobbytracker.coming-soon-view.<hobby>`, nothing stored and anything unrecognised
  the agenda. **Not read once into state as the fold is**, but through `lib/preferenceStore.ts` as
  the collapsed columns are (`board/calendarView.ts`), because `Board` is not remounted from one
  hobby to the next, so a view read once would carry one board's into another's. The month shown
  is page state: a reload opens on the first month holding a title again. What the month draws is
  `docs/games-igdb.md`'s, under **A month at a time**.
- **Nothing in Settings.** #27 left *Collapsed columns* to #29, which answered it: the arrow is on
  the column it folds, where a column taken off can only come back from Settings.
- **A collapsed column draws no *Load more*, and keeps the pages it had loaded** (#35): the
  column's query is the frame's, and the frame is there collapsed or open, so opening it again
  shows the cards it had and the button under them.

**Checked by putting each fault back**, one at a time against the finished feature, by the
gitignored `workshop.local/collapsing-a-column/faults.mjs`, which restores each file after its run:

| Fault | What goes red |
|---|---|
| Nothing stored collapses nothing, Dropped included | every case of the store's that reads Dropped's default, *collapses Dropped until asked*, and the board's two cases after it |
| The press written alone, not the whole list | *stores the whole list*, *opens a column again*, *for that board and no other*, the refusal case and the board's remembering case; and *hears a choice made in another tab*, through the page's copy the refusal case leaves behind when it fails |
| One key for every board | the store's per-board case, and the board's, at films |
| A stored empty list read as nothing stored | *keeps Dropped open once it is opened* |
| What is stored applied on a phone | both phone cases |
| The arrow drawn on a phone | both phone cases |
| Dropped alone with an arrow, as before | *puts an arrow on every column side by side, Backlog too*, and the remembering case |
| The arrow after the heading | *puts its arrow before the heading* |
| A collapsed column without its hours | *keeps its heading, count, hours and sort control while collapsed* |
| The words *Show* and *Hide* again | five cases in the column's file and the calendar's |
| A share starting from this browser's own collapses | *never folds a column because this browser folded its own* |
| A share writing its collapses down | *folds every column … and remembers none of it* |
| The calendar's arrow after its heading | its *before its heading* case |
| A collapsed section without the droppable's ref | `board.spec.ts`'s two drops: the card landed in Completed beside a collapsed Dropped, and in On Hold beside a collapsed Completed |
| The arrow remounted by a press | the keyboard case, with the keyboard on nothing after Enter |

The plan named a section not rendered at all while collapsed; the fault put back keeps the section
and drops its ref, because a section not rendered would also take the region the specs find a
column by, and go red for that instead of for the drop.

### A column past a page

**A column shows its first 100 titles and, while there are more, *Load more* under them, which
brings the next 100**, on your board and on a share. Built on 28 November 2026 for #35 in
`docs/plans/games-board-next.md`, which has the workshop and every pick; the look is
`docs/design.md`'s, under **A column's Load more**. Until then a column past 100 said *Showing 100
of N* with no way to the rest, and #32's queue, the first thing here that imports, would take
Completed past it under All years.

- **A column's answer is an infinite query, pages of 100 by number, under the same
  `columnKey`.** `board/columnPages.ts` holds `ColumnRequest`, whose function takes the page;
  `columnPages`, the one options builder the column and a phone's segments share; and the helpers
  every reader and writer of the cache goes through, `cardsOf`, `totalOf`, `withoutCard`,
  `withCard` and `reordered`. The next page is found from the number this side asked with, never
  the one an answer echoes, so a page that misnumbers itself cannot keep a column asking.
- **A refetch asks for every page loaded, and stops early where the column has shrunk**:
  TanStack's own way, and the workshop's pick. A move, an add, a removal, a write in the journal
  and the estimates' poll keep a reader's place; a reload, a new sort or a new year is a new key,
  and starts at the first 100, as Discover's loaded pages are not in the address.
- **A title a later page repeats is drawn once**, Discover's rule. Pages are asked for one at a
  time, so a title added on top between two of them pushes the last card of one page onto the
  next, which carries it again; see **A card mounted twice** for what two of one id do.
- **Every read of a column goes through its pages.** A move takes the card off whichever page
  holds it and puts it among the cards the column it went to has loaded, where it was let go or at
  their foot; the order a move writes, and a drag within a column, send every page loaded; the
  picker's *Start playing* finds a pick on any of them. A write puts the cards back over the pages
  in order, each page keeping its length and the last taking the rest: where a page ends is the
  server's on the next refetch, which asks by number and not by what the cache holds.
- **The server numbers what a drag did not send after what it did.** `PUT /api/library/order`
  reads the whole column in My order, every year of it, and numbers it from 0: the ids sent first,
  in the order sent, then every other title, in the order it had. A board sends what it draws,
  which is its loaded pages, or under a year that year's titles alone. Before #35 only the ids sent
  were numbered and the rest kept their old numbers among the new ones, so 40 titles never loaded
  rose over the hundred just dragged, and every year's drag numbered that year from 0: the user's
  Completed under All years alternated 2025 and 2026 card by card from the top. **A drag under a
  year now puts that year's titles above every other year's, as a block**, and a card moved in by
  its menu, a phone's segment or the column's empty space lands at the foot of what is loaded,
  with what was never loaded below it. The request is unchanged.
- **Every sort ends on the newest pass first**, the current pass's id descending, My order's own
  tie-break and the whole of Added, so a second page cannot draw a tied card the first showed and
  skip another. *Title*, *Rating* and *Length* stopped at values two titles share until #35. On a
  fresh table Postgres gave 140 ties back in insertion order on both pages, so the theory that
  holds it went red on the order rather than on a repeat; the rule it holds is the tie-break's.
- **The heading's count, the hours and a phone's segment are the whole column's**, read off the
  first page, as they were off the one there was. Each segment observes its column's pages
  itself, so a column a phone is not showing keeps the pages it had for when it is chosen again.
- **The keyboard goes to the first card a press added**, found by its place among the cards'
  `data-card-name` headings: its title, which opens its journal, or on a share, where a card has
  nothing to press, its name, which `CardFace` makes focusable from script wherever it has no
  handlers, as a Discover tile's name is. The user's pick at the build, the recommendation. Only
  while the keyboard is where the press left it, on the button or nowhere, so somebody who moved
  on while the page came keeps their place.
- **A failed page says so by the button and hands the keyboard back to it**, since a press again
  is the retry. Chromium blurs a button as it is disabled, so without it a reader on the keyboard
  is left on nothing, and Tab from there skips the button. jsdom never blurs a disabled button, so
  this one is `board.spec.ts`'s alone. The app's own retries stand, three with backoff for a 5xx,
  about seven seconds of *Loading…* before a failure says so.
- **A share's columns have the same button**, a visitor having no other way past a share's first
  100; its route took a page already, and nothing on a share drags.

**Checked by putting each fault back**, one at a time against the finished feature, the server's
in the backend suite and the e2e suite alike:

| Fault | What goes red |
|---|---|
| Only the ids sent numbered | `LibraryOrderingTests`' *first hundred … leaves the rest below* and *under a year puts that year's titles above*, and `board.spec.ts`'s drag with 100 of 140 loaded, where the 40 never loaded sat above the hundred after a reload |
| The ids sent read wherever they are, and only they numbered | those two, and *a title that has left the column is still ignored where it went* |
| The tie-break off *Rating*, *Title* or *Length* | that sort's case of *Every_sort_breaks_a_tie_newest_pass_first*, alone |
| A title a later page repeats drawn again | *draws a title a later page repeats once* |
| A move out taking the card off the first page alone | *draws a card moved out of a column with two pages loaded once*, read while the move is held, and the picker's *starts playing a pick on a later page* |
| The card a move takes looked for on the first page alone | the same two |
| The order after a move written from the first page alone | *writes the order of every page it has loaded after a move into it* |
| A move resetting the column it went to | the same case, at its pages asked again |
| One page kept at most | that case, and the column's three about pages |
| A segment counting the cards loaded | *counts a column past a page whole* |
| A share's column asking for no page | the share's *offers a column past a page the same Load more* |
| *Loading…* never said, the button pressable | *says Loading… on a button that takes no press* |
| A later page's failure said at the top of the column | *says why a page did not come over its button* |
| The keyboard left on the button | *hands the keyboard to the first card a press added*, and the share's case |
| The keyboard taken from wherever a reader went | *leaves the keyboard where a reader took it* |
| A share's card name not focusable | the share's *to the first new card's name* |
| The foot drawn while collapsed | *shows no Load more collapsed* |
| A line where the button was, at the end; the line under the button | *says how much of it is showing … and nothing once every page is in* |
| No hand-back after a failed page | **nothing in Vitest**; `board.spec.ts`'s keyboard case in Chromium, *Load more* not focused after the failure |

**Seeding a column past a page end to end** is `seedColumn` in `e2e/support/board.ts`: 140 of the
IGDB stub's *Pagefiller* games, put in the catalogue by one search and logged last to first so the
column is numbered as adds number one. **The HowLongToBeat stub answers them at once**, a miss
each: at the 600ms it holds every other search, their lookups held the worker 84 seconds a spec,
and a queue outlives the truncation between specs, so the next spec's own lookups waited behind
them.

### A second thing that narrows a column

**The Backlog column answers without the titles that are not out yet.** They are not gone: they are
on the release calendar under the board, which is the same rows read the other way round. The whole
of that feature is in `docs/games-igdb.md` under **The release calendar**; what belongs here is the
three things it does to the board.

**It applies only where a status is named, and only to Backlog.** `Filtered` also runs with no
status — `ActivityYearsAsync`, `ReorderAsync`, and the un-statused `GET /api/library` that
`libraryStatuses()` pages through to learn what is on the board and where. Narrow that and an
unreleased title drops out of it, and the strip offers to add a title you already have — a press the
add now refuses with a 409, where it used to write a Backlog entry the card rendered as a replay
that never happened. It sits in the status
switch beside `InYear` for exactly that reason. Every other column holds titles you have already
started, and whether those are out is not a question worth asking — it would hide an early build
somebody is deliberately recording.

**The other three hobbies need no flag, and that is the non-obvious half.** The predicate carries no
hobby condition at all. A film's `release_precision` is null for ever, because TMDB is not asked for
one, so the first clause leaves the movies board exactly as it was. Whether a hobby has a calendar is
decided by whether anything fills its columns — not by a list of slugs — which is what makes "no
branch on the hobby slug" true on the server by construction rather than by discipline.
`HobbyDefinition.releases` decides only whether the *section renders*. **Filling a hobby's release
columns and setting that flag are one commit**, or its unreleased titles leave Backlog with nowhere
to be shown.

**The column and the calendar are one expression, negated.** `ReleaseWindow.NotOutOn` is the single
definition of "not out yet" in the app, and the two halves are literally `p` and `Not(p)` rather than
two predicates that look alike. Two hand-written ones would drift, and the drift is invisible: a
title in both places or in neither, with nothing erroring. `A board row is on exactly one side of the
release line` seeds one title of every shape and asserts the partition — which is the test that
catches a three-valued-logic hole, the kind that got into `ck_media_release_window`'s first draft.

**The section renders outside `data-board`**, and that is not cosmetic: `card()` in
`e2e/support/board.ts` is scoped there precisely so a search result cannot answer to it, and a
calendar row must not either. It also sits outside the `years !== undefined` gate, because everything
on it is in the future and Backlog is exempt from the year anyway.

**Two things stay in the column that are not out.** A title nobody has asked a provider about is the
deploy-day clause and is the reason the predicate leads with `ReleasePrecision != null`. A title the
provider calls a *rumour* is the second, added on 12 September 2026: it was never announced, so a
list of what is coming is the wrong place for it, and Backlog is where an ordinary queued title
lives. Both make the predicate answer *out* about something that is not, which is why its real
question is "does this belong on the calendar" — `docs/games-igdb.md`, **A rumour is not an
announcement**.

**The section is two of the board's tracks wide**, so its right edge lands on the grid line under
Playing rather than running the whole board. It shipped full width, which put a row's date a foot
from its title. It is laid out on the board's own tracks rather than computed, so it follows the
column count — five, or fewer with columns taken off. `docs/design.md`, **The board at every width**.

### Hours in the column headers

**Every column says how long its titles take, and Completed sets your hours against that.**
Built on 1 October 2026, on the games board only. A muted line under each heading:

| Column | Says |
|---|---|
| Backlog, Playing, On Hold, Dropped | `~1,034 h to beat · 1 with no estimate` |
| Completed | `90 h played vs ~94 h to beat`, then `over 7 games · 2 without your hours` |

Where the line sits, and why Playing says *to beat* rather than what is left, were picked from
renders: **Hours in the column headers** in `docs/design.md`.

**The figures are the whole column's, and the cards are the pages of it loaded.** `GET /api/library`
answers with a `LibraryPage`, which is `PagedResult<LibraryItemDto>` plus `ColumnHours`, added up
over the filtered column before the page is cut, exactly as `Total` is. A column of 140 has a
header about 140. Backlog's leaves out the titles on the release calendar and Completed's follows
the year, 8pm on New Year's Eve included, because the sum runs over the query the cards come
from rather than a second one.

**On the column's response rather than a route of its own**, as the plan recommended. Every move,
add, remove and drawer write already settles the column's key, so a `'totals'` key would have been
one more thing a move had to name. The phone's switcher reads every column's answer to count
them, so it has the hours without asking again.

**A title with no figure is left out and counted, never added as nought.** Each sum comes with
how many titles it is over, and is null rather than zero over none. So a column where nothing has
an estimate prints nothing rather than `0 h`, which is Dropped in the workshop's shots.
**Completed compares only the titles that have both figures**: the two sides have to be about the
same games, or a game with no hours logged reads as you having been quick. Your hours are the
current pass's, the one the card shows, and they come through `Latest`, which is already yours.

**Added up in C#, not SQL**, for the years list's reason: a column is a few hundred rows at
most, and `HoursOfAsync` reads two numbers a title and hands them to `HoursTally.Of`, which states
the rules above as what they are. A SQL `SUM` answers nought for nothing, which breaks the first of
them. **`HoursTally` is shared with the Stats page**, which adds up a year's finishes by the same
rules and says it in the same words — `columnHoursLines` with `'Completed'` — so the two cannot
read differently about one comparison. See `docs/stats.md`.

**The sum is a fourth copy of the `LengthHours` coalesce**, after the two terminal projections
and `Sorted`'s Length arm. The Stats page's finishes are a fifth, held to the cards the same way
by `A_finish_carries_the_name_and_the_length_its_card_prints_for_every_hobby`. The plan offered a shared expression instead, and it would have saved
one copy of four, because the projections cannot reuse one without an `Invoke`. So a test holds
the copies together, as each hobby's length-sort test holds `Sorted`'s:
`The_total_is_the_sum_of_what_the_cards_print_for_every_hobby`. **The sum rounds each title as
the cards do.** 116 minutes is a card's 1.93 h, and a total of unrounded runtimes drifts from the
cards above it by a fraction of a minute a title. The test's runtimes are chosen not to divide
into hundredths for that reason.

**After a move the count changes at once and the hours follow the refetch.** The optimistic write
could patch the total with the card's length, and does not. A card carries its length and not
your hours, so for that moment the total and Completed's comparison would be about different
games.

**Backlog says how long the whole queue would take at your pace**, as a second line, once
"How long will it take me?" has been told how much you play: `about 17 months at 2 h a day`, read
aloud as *About 17 months at 2 hours a day*. Added on 2 October 2026 for #4, and picked at its
workshop. Three things about it:

- **It divides the line above it**, `hours.length`, the All Styles total that leaves out the titles
  on the release calendar. It does not use the play style the quiz remembers, because the server
  adds up one figure and that is the one the cards print.
- **Backlog alone.** Playing's total at your pace would be a claim about hours you have already
  spent, and the other columns are not a queue to work through.
- **The pace comes from a store, not from the column's response.** It is told in the drawer, over
  the board, and the line has to hear it then rather than at the next mount. `Column` reads
  `usePace(hobby)` and hands it to `columnHoursLines`, which stays a function of what it is given.
  The store is `lib/preferenceStore.ts`, the one hidden columns already used.

**Games only, as a choice in the hobby files rather than a branch.** The API adds up every
hobby's columns and has no idea which board is asking. The client prints a line only where
`HobbyDefinition.columnHours` gives it the words. Films, TV and anime set it to `null`, and the
wording proposed for them is under **Noted for the other hobbies** in
`docs/plans/games-board-next.md`. Completed's comparison also needs `PassFields.hoursPlayed`, so
a hobby whose pass records no hours never compares, whatever words it has.

**Checked by putting each fault back**, one at a time, against the finished feature:

| Fault | What goes red |
|---|---|
| A missing figure added as nought | the three cases that have a title with no estimate |
| Your hours against every estimate, rather than the titles with both | the two comparison cases |
| The sum's copy unrounded | *the total is the sum of what the cards print*, at films |
| Anime's arm left out of the sum | the same case, at anime |
| The page added up instead of the column | *the total covers the whole column* |
| The sum over a query of its own, by hobby and status alone | the year case and the calendar case |
| Hours from whoever's pass is newest | *somebody else's hours never count* |
| Every pass of yours added up | *your hours are the current pass's*, and the two comparison cases, because EF's `Sum` also turns no hours into nought |
| On a phone, the line under the row, as side by side | the phone case in `BoardPage.test.tsx` |
| Side by side, the line in the heading's row | the placement case in `Column.test.tsx` |
| The comparison without `PassFields.hoursPlayed` | *never compares for a hobby whose pass records no hours* |
| The comparison on every column | *compares on Completed alone* |
| The games words on every board | the films case in `Column.test.tsx` |
| No line at all | the case in `hltb.spec.ts`, end to end |
| Backlog's pace line on every column | *is Backlog's alone* |
| The pace read once rather than subscribed to | `Column.test.tsx`'s *hears a new one* |

### The titles a header's count leaves out

**On your board, each count after a figure opens the titles it counts**: *1 with no estimate*, and
Completed's *2 without your hours*. A title in the list opens its journal. Built on 4 November
2026 for #20 in `docs/plans/games-board-next.md`, which has the picks and the workshop; the look is
`docs/design.md`'s, under **The titles a header leaves out**.

- **The lists come with the column, from the rows its sums read.** `ColumnHours.WithoutLength` and
  `WithoutPlayed`, each title a media id, the card's name and its cover. `HoursTally.Of` makes
  them from the two partitions it adds up, so a list is exactly the titles its count is over: no
  figure, or a figure and none of your hours, and a title with neither in the first alone, as
  the counts have it. So they are the whole column before the page is cut, in the year it shows,
  without the calendar's titles, and **in the column's own order**, whichever sort it is in,
  because `HoursOfAsync` reads `Ordered(query, sort, partition)`.
- **The name is one more copy of the anime coalesce**, terminal like the others and nowhere near
  `BoardQuery`. `A_title_in_a_list_is_named_and_covered_as_its_card_is_for_every_hobby` holds it
  to the cards, as the total's test holds the length's copy.
- **A share names nothing.** `ISharedLibrary.ColumnAsync` is the board's own read with the two
  lists taken off: which of the owner's games have no hours logged, title by title, is more than a
  share shows. Taken off rather than never read, because the names come off rows the sums read
  anyway; unlike the note, nothing in them is anywhere a share's SQL must not reach. **Nor does the
  Stats page**, whose comparison is over passes and goes through `HoursTally.Of`'s tuple overload,
  which has no names to give. A share's Stats answer is the owner's page, so that is a share's
  rule too, and `A_share_counts_what_a_header_leaves_out_and_names_none_of_it` reads both.
- **On your board a count is the length of the list it opens**, not the figures' difference.
  `columnHoursLines` reads `withoutLength.length` where a list was sent. A move writes a column's
  total at once and leaves its hours to the refetch, so `total - lengthTitles` sat a title away
  from its list until the answer came: a timed game carried out of Playing took the count to
  nought while the list still named Phantom Blade Zero. A share and the Stats page are sent no
  lists, and nothing moves on either, so the difference is exact there.
- **The line is its pieces, not one image.** A button cannot live inside a `role="img"`, so each
  piece that does not read aloud as it prints keeps its spoken form, and a count is words or a
  button. `HoursLine.parts` carries them, a count saying which list it counts
  (`HoursPart.counts`); `text` and `spoken` are still the line read whole, which the Stats page
  prints as it did.
- **A count is a button only where there is a list to open and a way to open it.** `ColumnFrame`
  is handed `onOpenLeftOut` by your board's `Column` and nothing by a share's `SharedColumn`, so a
  share's counts stay words even handed the names, as a note that arrived would still not be
  drawn. A list whose titles all go while it is open, given estimates by a poll, closes, and stays
  closed when its count comes back.
- **One list open at a time, from each column's own state.** A press anywhere else closes it, the
  card menu's `pointerdown`; Escape closes it and hands the keyboard back to the count, caught on
  the line's container as the card menu's is, because the journal listens at the document; and the
  keyboard leaving for anywhere else closes it, which is what keeps another column's list from
  being open beside it. It opens with the keyboard on its first title.
- **A title opens its journal, the board's sixth door**, after the card, the calendar row, the
  search result's name, the note a search found and the pick's name. `onOpenLeftOut` is a prop of
  its own rather than `OpenJournal`, because the keyboard goes back to the count by
  `leftOutCountId` and not to a card: the list has closed, and the card can be a page away. **From
  the list without your hours it opens at Hours played**; see **Opening the journal at Hours
  played** in `docs/journal.md`.

**Checked by putting each fault back**, one at a time, against the finished feature:

| Fault | What goes red |
|---|---|
| The list worked out from the page of cards, on the server | *each list is the titles its count is over across the whole column* |
| The lists over a query of their own, by hobby and column alone | the year case, the calendar case and the order case |
| A title with neither figure in both lists | the whole-column case, the year case, and the share's |
| The name off `media.title` | *named and covered as its card is*, at anime |
| No cover | the same case |
| The lists in an order of their own | *in the order the column shows them* |
| A share handed the board's lists | *the owner's column less the note and the titles left out*, *counts … and names none of it* |
| The Stats page's tally naming its finishes | *counts … and names none of it*, on its Stats half |
| A count worked out from the figures, the list ignored | *is the length of the list it opens*, *names the titles the server named, off this page*, and the share's words case |
| The line one image again, its pieces inside | *makes the count a button in a line that is pieces now*, and five older cases that found two images of one name |
| The list worked out from the page of cards, on the client | *off this page*, *stays words when the server named no titles*, and *opens a list … with the keyboard in it* |
| The list opening with the keyboard left on the count | *with the keyboard in it*, and *closes when the keyboard leaves it* |
| Escape leaving the keyboard nowhere | *closes on Escape and hands the keyboard back* |
| No press outside heard | *closes on a press anywhere else* |
| The keyboard leaving not heard | *closes when the keyboard leaves it* |
| A count that only toggles, so the other count shuts a list rather than opening its own | *opens one list at a time* |
| The list sorted on the client | *in the order the server sent them* |
| A count a button wherever titles were named, opener or none | the share's *counts what a header leaves out in words* |
| The phone's line handed nothing to open a title with | *opens a count's list from beside the sort control*, at 390px |
| The Stats page's counts made something to press | its two *you and HowLongToBeat* cases |
| The picker's count made something to press | *counts each band* |
| The list's door handing the keyboard back to a card | *hands the keyboard back to the count* |

### What should I play next?

**A panel over the board that picks from the Backlog column**, opened by *Pick* in Backlog's
header. Built on 25 October 2026 for #16 in `docs/plans/games-board-next.md`, which has every
choice and the workshop that made them. Its look is `docs/design.md`'s, under **What should I play
next?**. What belongs here is how it reads the board and what it does to it.

- **It draws from the whole column, never a page.** A column on the board loads 100 cards a press.
  `wholeColumn` in `api/library.ts` pages `listColumn` to the end, as `libraryStatuses()` pages
  the library, so a backlog of 101 can land on the 101st. No backend change: the Backlog request
  already leaves the calendar's titles out, so a game that is not out yet is never offered.
- **Its key is under the column's own prefix**, `['library', hobby, 'Backlog', 'whole']`, so a
  move, an add, a remove and a drawer write all reach it without naming it. That matters in one
  place: a pick's name opens its journal over the panel, the journal's heading can move the title,
  and the panel it goes back to has already lost it. It is asked for only while the panel is open,
  and afresh each time.
- **The draw is `pick/draw.ts`, and the panel only says it.** A band of the length a card prints,
  genres left out by the one the card is painted as (`resolveGenre`, so a genre chosen in the
  journal wins), and the titles said no to. A title with no length is in no band. It is under *Any*
  alone, and the line under the chips counts how many a band left out, by the column header's rule.
- **The rim's colours are `RIM` in `Wheel.tsx`**, whole class names because Tailwind reads source
  text, so a genre the games list paints and `RIM` forgets spins with no arc and no error.
  `Wheel.test.ts` holds the two together; it named Music first when eight genres were added on 28
  October 2026.
- **The pick is made before anything moves.** `spinFor` names the slice and the wheel is told where
  to land, so a test names the pick with a random value, and reduced motion shows the same pick
  with no spin. It is the first thing in the app to read `prefers-reduced-motion`, so
  `windowOfWidth` in `src/test/media.ts` answers that query now as well as `min-width`.
- **Every title has the same chance.** A wheel holds at most eight (`WHEEL_SLICES`), drawn
  uniformly from the draw, and the spin lands uniformly on one: eight in n, then one in eight.
  *Not this one* takes the title out of the draw until the panel closes and fills its slot from
  the rest, which keeps the wheel fair. `draw.test.ts` counts it over 12,000 wheels.
- **Its openness is a history entry, as the journal's is** (`useOverlayHistory('pick')`), so a
  phone's Back closes it. A pick's name pushes the journal as a second entry over it, and Back from
  the journal comes back to the pick where it was. While covered the panel stays mounted and takes
  no keys, through `useModalPanel`'s `active`: listening, it would close itself on the Escape meant
  for the journal, and Back would go two steps.
- ***Start playing* is the board's own move**, `board.move(id, 'Backlog', 'InProgress')`, so the
  start is stamped as a drag into Playing stamps it, and the panel closes. On a phone the switcher
  goes to Playing, or the pick only seems to vanish from Backlog. It is offered only while the
  board draws Playing, by the card menu's rule.
- **Not on a share.** `Column` hands the frame an `action` beside its sort control, and
  `SharedColumn` hands it nothing, so its words need no `Voiced` pair.
- **Games only, as a choice in the hobby files rather than a branch.** `HobbyDefinition.picker`
  holds the question, *Start playing* and the bands, because a length is the hobby's: a film's
  would be a runtime nobody counts in weekends.

**One consequence worth knowing rather than fixing, which #35 narrowed:** a pick on a page the
board has not loaded has no card in the cache, so *Start playing* moves it without the optimistic
write. A pick on any page loaded moves as a drag would. One past them still reaches Playing, and
the order that follows sends Playing's loaded cards without it, which the server answers by
numbering it after them: it lands at the foot of what Playing has loaded, where it used to land
wherever its old place number put it.

**Checked by putting each fault back**, one at a time, against the finished feature:

| Fault | What goes red |
|---|---|
| The first page only | `wholeColumn`'s test, and *draws from the whole Backlog, so the 101st title can be picked* |
| Reduced motion ignored | *shows the pick at once under reduced motion*, and the nine cases that land through it |
| The way in drawn by the frame, on a share too | *offers no way to pick what to play* in `SharedBoardPage.test.tsx` |
| *Not this one* leaving the title in the draw | *takes a game said no to out of the draw* |
| A genre by IGDB's first rather than the one painted | four cases in `draw.test.ts` and two in the panel's |
| No estimate read as nought | *never hold a title with no estimate*, and the panel's band counts |
| The covered panel still listening | *keeps Escape in the journal a pick opened for the journal* |
| The whole column under a key of its own | *takes a title moved from the journal a pick opened out of the draw* |
| *Start playing* offered without Playing on the board | *offers no Start playing while Playing is taken off the board* |
| The wheel always the first eight | *gives every title in a big draw the same chance of a slice* |
| The keyboard not handed back to *Pick* | *closes on Escape and hands the keyboard back to Pick* |
| The keyboard left where it was on landing | the three cases that land |
| *Start playing* closing without moving | `pick.spec.ts`'s reload case and its phone case |
| A phone left on Backlog after *Start playing* | `pick.spec.ts`'s phone case |
| A genre given a colour and no arc on the rim | *draws every genre the games board paints as an arc on its rim*, added with the eight new genres |
| A films board given a picker | *is not offered on a board whose hobby has no picker yet* |

### A share of the board

**A share is the board, read-only, by somebody holding its link:** `/share/:token`, outside the
session gate. Built on 5 October 2026 for #9 in `docs/plans/games-board-next.md`. What a share
is, its routes and why the anonymous half is safe are `docs/auth.md`'s, under **Sharing a board**;
its look and its words are `docs/design.md`'s. What belongs here is what it does to the board.

**Backlog always, and each other column only when its owner ticked it.** The columns are the
hobby's, in the board's order, less any that are not shown (`sharedColumns` in `share/paths.ts`).
**Nothing of this browser's own Settings applies**: columns taken off there are the visitor's view
of their own board, and what a share shows is its owner's to say, stored with the share.

**A shared column is the board's frame around faces with nothing in their hands.**
`board/Column.tsx` is split in two since then. `Column` is yours: a drop target and a stack of
`Card`s to carry and open. `ColumnFrame` is everything a column is apart from its cards (the well,
the arrow that collapses it, the heading and count, the hours, the sort control, the empty and
loading states), and
both wear it, so they cannot drift. `SharedColumn` hands it `CardFace` with no handlers, exactly as
the drag preview draws a card, and with `latestNotePreview` set to null, and since #18 the picture
and its count too: the server sends no note on a share, and a note or a picture that ever arrived
would still not be drawn. The picture route would answer a visitor 401 anyway, which would draw a
broken picture where the note was. Nothing is registered with
dnd-kit, so nothing can be pressed, carried or dropped onto.

- **Where a column's answer comes from is a `ColumnRequest`**, a key and a function. `columnQuery`
  is the board's and `sharedColumnQuery` the share's. It is a plain object rather than
  `queryOptions` because TanStack types `queryFn` against the exact key, and a result of
  `queryOptions` will not widen to a type two sources share. Since #35 the function takes a page
  and the type lives in `board/columnPages.ts`, whose `columnPages` makes either request the
  infinite query the column and the switcher read, so a share pages as your board does.
- **The sort control stays, and the hand-made order is *Board order*** there, since it is the
  owner's and not the reader's. The visitor's sorts are page state, never written anywhere.
- **Every column collapses side by side, as on yours, for the visit** (#29), Dropped to start, and
  none on a phone, where choosing one in the switcher is already asking to see it. Page state, never
  stored, for the calendar's reason below.
- **Backlog's *at your pace* line is left off**: a share's frame is handed no pace, because the
  pace in this browser is the visitor's, about their own board.
- **On a phone it is one column at a time under `ColumnSwitcher`, outside any `DndContext`.** Its
  segments register on dnd-kit's defaults and reach nothing, which answered the plan's open
  question. Its counts come from the share's own column requests.

**A share's years come from the columns it shows, and no others.** A year only Dropped has
anything in would otherwise be offered on a share without Dropped, and open on a board with nothing
to show for it. `ISharedLibrary.YearsAsync` filters the board's own rows to the shown columns by the
current pass before reading the dates, as the columns are drawn by it, and with every column shown
it answers exactly the board's list. The control opens on the latest year, and the share renders no
board until the years arrive, for the board's reason. Backlog and On Hold are exempt, as on yours.

**The calendar is under it when ticked, and does not remember being folded.** Your board keeps the
fold in this browser under the board's key, and a share's fold remembered there would fold the
visitor's own calendar too, so `ComingSoon` takes `remembers={false}` from a share.

**Nor which view it shows** (#33): a share opens on the agenda whatever this browser keeps for its
own board, and a switch to the month there is for the visit, written nowhere, for the fold's
reason. On the month a share's cover is a named picture, *Ananta, Jan 15, 2027*, and opens
nothing, as a share's row is its title as text. `SharedBoardPage.test.tsx` reads the whole page
for words addressed to the owner with the month shown too.

### Query keys, ordering, and the traps

**`frontend/src/board/keys.ts` owns every board query key**, and its comments carry the reasoning.
What a caller has to know:

- The column key is `['library', hobby, status, { sort, year }]`. **The sort and the year belong in
  the key, not just in the request** — leaving them out serves the previous ordering from cache and
  corrects itself only on the next refetch, which is a board showing one order while claiming another.
- **Its entry is every page of the view loaded since #35**, an infinite query's `{ pages,
  pageParams }`, so anything that reads or writes it goes through `board/columnPages.ts`. Read the
  way a single page was, `.items` is undefined, and the `?? []` every reader writes makes that an
  empty column with no error: a drag that finds no card to move, a move with no optimistic write.
  `getQueryData<LibraryPage>` will not say so, because the type parameter is a promise rather than
  a check.
- **A move invalidates the column *prefix* `['library', hobby, status]`, not the fully-qualified
  key**, because a column has one cache entry per sort and year and the exact key only reaches
  whichever one is on screen. **A reorder keeps the exact key on purpose**: it writes `position`, and
  `manual` is the only ordering that reads it.
- **A move also *removes* those two prefixes' inactive entries, and invalidating is not enough on
  its own.** `invalidateQueries` refetches only the entry with an observer; the rest are marked
  stale, and a stale entry is still **rendered** the moment something switches onto it. So
  changing a sort or a year after a move puts the card back in the column it left while it also
  sits in the one it went to. Dropping them is honest as well as cheap: their ordering is the
  server's to decide and there is no knowing where the card would have landed in it. See **A card
  mounted twice**.
- **`upcomingKey(hobby)` is `['library', hobby, 'upcoming']`, and it sits where a status sits** —
  beside `'years'` and the tiles' `'statuses'`. That placement is what makes it reachable from the
  `['library', hobby]` prefix an add, a remove and a drawer write all settle on, and unreachable from
  the narrower `['library', hobby, from]` a move uses. **So a move has to name it, exactly as it has
  to name `'years'`.** The calendar is the other half of the Backlog column, and a card's menu can
  move a title out of it and back; settle only the two column keys and the section goes on showing a
  title that is no longer waiting, until something unrelated happens to refetch.
- **`libraryStatusesKey(hobby)` is `['library', hobby, 'statuses']`**: every title on the board and
  the column it is in, which is how a tile says *Completed* instead of offering its add. It sits
  beside `'upcoming'`, so **a move has to name it too** — and did not have to while it held ids
  alone, because a move never changes whether a title is on the board and does change which column.
  Left out, the strip above the board goes on naming the column a card was just dragged out of.
  `BoardPage.test.tsx` catches it.
- `mediaKey(hobby, mediaId)` is `['media', hobby, mediaId]` — one title's journal. The drawer reads
  it; **the board writes to it**, because a transition stamps `started_at` and can insert a whole new
  entry. **And a move waits for it**: `onSettled` returns that one invalidation, so the mutation is
  not over until a journal open on the title has refetched the moved pass. Since 7 October 2026 the
  journal's heading moves the title (`moveAndWait`, a third caller of the one mutation after the
  drag and the menu), and its form holds still until the moved pass is under it. Turn the `return`
  back into a `void` and the hold ends with the move's answer, before the refetch: the heading
  goes back to the column the title left, writable over the pass as it was. *Holds the pass still
  until the journal has the moved pass under it* in `BoardPage.test.tsx` goes red. A drag or the
  menu has no journal open, since the drawer covers the board, so nothing observes the key then
  and the wait costs nothing. It was `gameKey(mediaId)`, keyed on the id alone: media ids are unique across hobbies, so
  that was not wrong, but two hobbies' detail endpoints answer different shapes and sharing a cache
  entry between them is a thing that goes wrong once and is very hard to see afterwards. **The
  drawer is handed its hobby by the board** rather than working it out, which it needs anyway to
  know which fields a pass of that kind has.
- **What a move refreshes is `settleMove` in `board/settle.ts`**, since #25, when a second caller
  needed it: `useBoard`'s move, and `useOffBoardMoves`, the Stats page's journal's, which moves a
  title with no board on screen. The same route and the same refreshing, every key above, and
  then the column read whole and written with the title last, which is where a move from the
  board's own journal lands. **The Stats page's answers (`allStatsKey`) are settled by every write
  that can change a finish** through `settleStats` beside it: a move, a title taken off, an add
  and a write in the journal. They are dropped where nothing shows them, because the app keeps an
  answer 30 seconds, which left a move missing from the page on the way back. See **The journal
  from the page** in `docs/stats.md`.
- **A share's answers are under `['shared', token, …]`, never under `['library', …]`**, the shape
  after the token being the board's. An owner who opens their own link and follows *Make your
  own* lands on their board in the same app, holding the same cache, and a share's columns leave
  the note out: kept under the board's keys, they would be what the board draws until something
  refetched it. So nothing on the board settles a share, and nothing a share reads can land in the
  board's cache. *Keeps what it reads under its token* in `SharedBoardPage.test.tsx` reads the
  cache itself, and was written when planting the fault turned nothing red. **Your own link, in
  Settings, is `['share', hobby]`**, outside `'library'` too, because nothing on the board changes
  it and it changes nothing there.
- **`queueKey(hobby)` is `['queue', hobby]`, outside `'library'` too** (#32), as Discover's
  `hiddenKey` is: nothing on the board changes the queue, since a title that reaches the board some
  other way stays queued until its add from the queue answers 409. The queue's page and
  `queue/useQueued`, which the strip and the wall read to say *In your queue*, share it, and a put
  from a tile is written into it at once and asked again. What the queue's adds change on the board
  they settle under `['library', hobby]`, as a tile's add does.

**Manual ranking** lives in `log_entries.position`, ordered `position ASC, id DESC`. New entries take
`min(position) - 1` for their column (`BoardPositions.TopOfColumnAsync`) so a title just added appears
on top and nothing gets renumbered. **`TopOfColumnAsync` is scoped to `(status, user)` and not to
hobby**, and that is worth not rediscovering: a film taking `min(position) - 1` lowers a floor the
games board shares, and moves nothing, because only the relative order inside a column is ever
read. Its own comment says so. Do not change it. `PUT /api/library/order` takes the column as the board draws it,
top first, rather than a move-and-index: idempotent, no off-by-one arithmetic, and ids that have since
left the column are ignored rather than rejected, because a loaded board can legitimately be one drag
out of date. **What it was not sent goes after what it was, in the order it had**, since #35: a board
draws its loaded pages, or one year, and the rest of the column is numbered below them rather than
left at numbers that land among them. See **A column past a page**.

**Sorting never writes.** `sort` ∈ `manual` (default) · `added` · `title` · `rating` · `length` are
read-only views that leave `position` untouched, which is what lets the UI enable dragging only in
manual mode and still guarantee the ranking survives a look at the alphabetical order. **Each ends
on the newest pass first**, so two titles that tie keep one order from page to page (#35).

`sort=length` is **how long the title takes**, shortest first, with titles that have no figure last —
the same treatment an unrated title gets under `sort=rating`, rather than sorting as though nobody
having timed a game meant it took no time. **It is the same field the card prints, and that is not a
convention either of them has to remember**: both read `LibraryItemDto.LengthHours`, so there is
nothing for them to drift apart over. A column ordered shortest-first on a number none of its cards
show reads as broken.

**What that field means is the hobby's, and the name stopped saying "games" deliberately.** For a
game it is HowLongToBeat's headline figure; for a film it is the runtime. It is **not**
`log_entries.hours_played`, which is how long you took on one pass. The label is the hobby's too —
games call it **Time to beat**, because "Hours" alone reads as the hours you have put in.

Traps, all of which have bitten already:

- **Project board rows with member-init, not a constructor.** EF Core can decompose
  `new BoardRow { A = ..., B = ... }` and push later `Where`/`OrderBy` into SQL; a positional record
  is opaque to it and every filter on the projected latest entry fails to translate. **It surfaces as
  an empty library, not an obvious error.**
- **TPT downcasts live in terminal projections only, never in `BoardQuery`.** `BoardQuery`
  is what every `Where` and `OrderBy` is pushed through, so a downcast that stops translating there
  empties the whole board with no error; confined to one place the worst case is that one thing
  breaks. The terminal ones are the two DTO projections, the Stats page's backlog in
  `LibraryService.BacklogAsync`, the spreadsheet's titles in `LibraryService.ExportAsync`, and the
  Stats page's finishes in `StatsService`, which reads passes rather than board rows and so is
  nowhere near `BoardQuery` at all. `sort=length` keeps its downcast **inside
  that one switch arm** in `LibraryService.Sorted`, and `LibraryOrderingTests` asserts the column
  comes back **non-empty**, because emptiness is the symptom.
- **Validation attributes go on record primary-constructor parameters**, not `[property:]` targets.
  MVC throws `InvalidOperationException` rather than skipping them.
- **`LogStatus` needs `JsonStringEnumConverter`** (registered in `Program.cs`) to travel as
  `"Completed"` rather than `2`.
- The three timestamp traps are in **Time** in `docs/data-model.md`, and all fail quietly or as
  a 500.


### A card mounted twice

**One media id is one dnd-kit registration, and the second mount is the one that ends up in the
map.** `useDraggable` writes `draggableNodes.set(id, { id, key, node })` in a layout effect whose
deps are `[draggableNodes, id]` — so a second card with the same id overwrites the first, and
neither of them ever re-registers while it stays mounted. Its cleanup is guarded on the *key*:

```js
return () => {
  const node = draggableNodes.get(id);
  if (node && node.key === key) {
    draggableNodes.delete(id);
  }
};
```

That guard is right for a remount and wrong for a duplicate. The second card holds the entry, so
when it unmounts the guard passes and the entry is deleted — and the entry it deletes now belongs
to the card still on screen. `bindActivatorToSensorInstantiator` then reads
`draggableNodes.get(active)`, finds nothing, and returns before any sensor is instantiated.

**The card is visible, in the right column, and cannot be dragged. Nothing errors, nothing logs,
and only a reload fixes it** — because only a reload remounts it.

**How two of them got on screen.** Reported as: drag the only title from Backlog to Completed on a
board with nothing else logged, drag it back, and it is stuck. The year picker went to 2026 on the
way out and to *All years* on the way back, which moved three columns onto a different cache entry
— and one of those entries had been left holding the card where it used to be. The board rendered
it in two places for as long as the refetch took. **Both halves are fixed and both were worth
fixing**: the board no longer flips to *All years* when the list of years empties, and a move now
drops the inactive views of the two columns it touched rather than merely marking them stale. The
second is the one that matters, because the year was only the path somebody happened to find —
switching a column's sort back to one it had before a move reaches the same stale entry.

**A third path went through Remove from board**, found while planning adding straight to a
column. A remove invalidated every column but left the views not on screen holding the card. Take
a title off, add it back from the strip, switch one of those views on, and it is mounted twice
again. That was always reachable — re-adding into Backlog was enough — and adding into any of three
columns made it an ordinary thing to do rather than an unlikely one. A remove now drops the hobby's
inactive views as a move drops its two columns'. *Does not bring a removed card back in an
ordering it left behind, once it is added again*, in `BoardPage.test.tsx`, reproduces it — two
cards named Celeste on the unfixed board.

**A column past a page is a fourth way to get two of one card**, closed as it was built (#35).
A move takes the card off whichever page of its column holds it, since one left on the second page
would be drawn in both columns until the refetch, and a title a later page repeats is drawn once.
*Draws a card moved out of a column with two pages loaded once* holds the first with the move's
request held open, which is the only moment the evidence is on screen, and *draws a title a later
page repeats once* holds the second.

**Two things about testing it, and the first cost an hour.**

- **`renderWithProviders` sets `gcTime: 0`, which makes this class of bug unreproducible in
  jsdom.** A query is collected the instant its last observer goes, so a board can never be handed
  an entry it left behind. The first version of the regression test passed against the unfixed
  code and said nothing. `keepsCache: true` is the opt-in, and the two tests about this card are
  the only ones that ask for it — everything else is better off without a query outliving its test.
- **The assertion has to be the next thing after the render.** `userEvent` awaits a macrotask on
  its way out, which is long enough for the refetch to land and tidy the evidence away; a
  `waitFor` would happily wait out the moment the board held two of it. `fireEvent.change` on the
  sort select, then `getAllByRole` immediately. The damage is a mount and an unmount, however
  briefly the second card is on screen.

**The e2e spec is the one that proves the symptom.** *A card dragged out of Backlog and back can be
dragged again* in `board.spec.ts` drags it a third time, with no reload anywhere in it. Checked
red: with both fixes reverted, that third drag leaves the card exactly where it was.
