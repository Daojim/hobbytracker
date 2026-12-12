# Data model and time

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

## Settled

Decided with the user. Each is a real decision with a cost that was accepted, not a default.
CLAUDE.md keeps a line for each, because every area reads a date.

| | |
|---|---|
| Timezone | `America/New_York`, server-configured, DST-following |
| Timestamps | `started_at` / `completed_at` / `logged_at` are instants, not dates |
| A date kept as a year | **`started_year` and `completed_year` beside the two instants, read where the instant is empty, and never both for one date**: the user's pick over a precision beside the instant, because a reader that forgets a year shows less than the truth, where one that forgets a precision prints *Dec 31, 2019*. **Years only, on every pass in every column, on every board.** The ✓ on a tile asks *When did you finish it?* (*watch* on a film) in a panel over the tile, a year, *Today* or *I don't remember*, with optional hours, its box starting at the year added last on that board for the visit; the journal's dates each take a Day \| Year switch. A card prints *2019*, a word runs on *in 2019*, the Stats page files a year's undated finishes after December behind a rule and draws All years a row per year, and the spreadsheet has *Started in* and *Finished in*. **No fifth place for the zone.** Its workshop is #24 in `docs/plans/games-board-next.md`. `docs/games-igdb.md`, `docs/journal.md`, `docs/stats.md`, `docs/design.md` |

## Schema

The tables and their columns. **Why they are shaped this way** — Table-Per-Type and the one line
that makes EF choose it, the decisions that will look arbitrary later, and the Eastern journal
clock — is the rest of this file.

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
| `users` | `id`, `display_name`, `role`, `created_at`, `seen_change` (**the newest entry of the app's changelog seen, by its slug**; null is an account shown nothing yet) |
| `auth_identities` | `id`, `user_id`, `provider`, `provider_user_id`, `email` |
| `board_shares` | `id`, `user_id` (**cascades**), `hobby_id`, `token` (**unique, plain text**), `parts` (`text[]` of **what it shows**), `shows_name`, `created_at`. One per board: unique on `(user_id, hobby_id)` |
| `discover_hides` | `user_id` (**cascades**) + `media_id` (**cascades**) (composite PK), `hidden_at`. A game you hid from Discover: one row per person per title, read by the lists as the title's IGDB id |
| `queued_titles` | `user_id` (**cascades**) + `media_id` (**cascades**) (composite PK), `position`. A title waiting in your queue to go on your board: one row per person per title, a board's queue its titles of that hobby, in `position` order |
| `sign_up_openings` | `id` (**always 1, checked**), `closes_at`. Sign-up, open for one new account: one row, or none, which is closed. Nobody's, so nothing cascades to it |

## Table-Per-Type for Media/Games

**`builder.ToTable("games", …)` in `GameConfiguration` is the entire mechanism** — mapping a
derived entity to its own table is what makes EF choose TPT. **Delete that line and EF silently
falls back to Table-Per-Hierarchy**, folding every hobby's columns into `media` behind a
discriminator. Nothing errors.

Why TPT: films, shows and anime are sibling detail tables, as books would be, each with columns
meaningless for the others. TPH would make `media` a swamp of mostly-null columns; TPC would
duplicate the shared columns and make "everything I logged this year" a `UNION` across every hobby.
The cost, stated plainly: polymorphic queries over `Media` need a LEFT JOIN per subtype, and inserts
touch two tables. Both acceptable at personal-catalogue scale. Querying `db.Games` — the derived
`DbSet` — emits an INNER JOIN and is the cheap path.

**The PK column rename goes through the table builder**
(`ToTable("games", t => t.Property(g => g.Id).HasColumnName("media_id"))`), not
`builder.Property(...)`. `Id` is declared on `Media`, so configuring the property directly renames
the column in `media` too and leaves the base table with no `id` at all.

## Decisions that will look arbitrary later

- **`media.hobby_id` is redundant under TPT** — a row in `games` is always hobby=games. Kept on
  purpose: it lets "everything in hobby X" filter on one table instead of LEFT JOINing every detail
  table. Nothing enforces the two agree; each catalog service sets it from `SeedData.Hobbies`.
- **`external_id` is `text`, not `int`.** IGDB, TMDB and MAL use numeric ids, but `media` is
  source-agnostic and another source may not. Null for `manual` rows.
- **Unique index on `(source_id, external_id) WHERE external_id IS NOT NULL`.** This is the
  natural key the IGDB upsert dedupes on — without it, searching "halo" twice inserts every
  result twice. Filtered because `manual` rows carry a null `external_id` and many must coexist.
- **`status` is one shared five-value enum for every hobby** (`Backlog`, `InProgress`, `OnHold`,
  `Completed`, `Dropped`) and is stored **as text**. Do not add per-hobby status tables or values —
  cross-hobby views depend on the vocabulary being identical, which is also why columns a person
  names themselves were ruled out when On Hold was added. Text rather than an int ordinal so
  reordering `LogStatus` can never silently reinterpret existing rows — and so a new value needs
  **no migration**: the column is `varchar(20)` with no check constraint on what it holds. What a
  new value *does* need is a decision in each place `LogStatus`'s doc comment lists, four of them,
  and every one fails silently when it is missing; see **Board semantics** in `docs/board.md`.
- **`platforms` and `developers` are Postgres `text[]`.** IGDB returns arrays for both; a single
  column would drop data. Npgsql maps `List<string>` natively — no join tables, no converter.
- **`log_entries.platform` is free text, not a foreign key to that array.** It is what you played
  *this pass* on, where `games.platforms` is what the game came out on — a replay years later is
  often somewhere else, which is the whole reason it sits on the pass. The UI offers IGDB's list
  and the server accepts anything up to 100 characters: IGDB's data changes, and a value that was
  true when it was written has to outlive the list it was chosen from.
- **Notes are rows, not a column.** `log_entries.notes` was one nullable text field, so writing a
  second thought destroyed the first — which is not a journal. `written_at` is server-stamped and
  **does not move when a note is rewritten**: the date is when you wrote it, not when you last fixed
  a typo. **Nor when it moves to another pass.** A note hangs off the pass it was written during
  until that pass is deleted while another stays, and then it goes to the current one (#15). So the
  cascade delete takes notes only when a title's whole journal goes: its last pass deleted, Remove
  from board, an account deleted. It once took them with any pass, and that is how nine notes were
  lost.
- **A note's pictures are two tables, and the split is the point** (#18). `note_pictures` holds what
  the drawer draws: `id`, `note_id`, `position`, `content_type`, `width`, `height` and `byte_count`.
  `note_picture_bytes` holds the picture's bytes and its thumbnail's, keyed by the picture. Every
  read that carries a note brings its pictures with it, and bytes in those rows would come out of
  the database every time a journal opened: slow rather than wrong, which is why nothing else would
  notice. **A picture has no navigation to its bytes**, so no `Include` can reach them, exactly as a
  pass has no collection of its `status_changes`. The two picture routes read them, each selecting
  the one column it answers with. Held twice: `SchemaTests` finds no `bytea` column on
  `note_pictures`, and `NotePicturesEndpointTests` reads every route that carries notes through
  `SqlRecorder` and finds `note_pictures` and never `note_picture_bytes`.
- **Pictures are kept in Postgres**, the user's pick over a volume and over a storage service. The
  cascades are the whole of the deleting and the nightly dump the whole of the backing up; on a
  volume each cascade becomes code that deletes files, and S3 or R2 is an outside connection with
  keys to keep. The cost is the dump, which carries every picture every night; see **Backups** in
  `docs/deploy.md`.
- **`content_type` and `thumbnail_type` are the database's to check**, against JPEG, PNG and WebP,
  because the picture routes answer with them. The service reads the type from the bytes
  (`PictureFormat`) and never from the request; the check is what keeps a mistake in that from
  storing `text/html`, which would be a page served from the app's own address. `width`, `height`
  and `byte_count` are above nought by `ck_note_pictures_size`, since each is read from the bytes
  and nought is a reading gone wrong.
- **`byte_count` is the picture and its thumbnail together**, which is what an account's 1 GB adds
  up. Kept beside what the drawer reads, so the cap is a sum over `note_pictures` and never reads a
  byte. Counting the picture alone would let a stream of tiny pictures, each with a 64 KB
  thumbnail, walk past it.
- **One picture to a place in a note**, unique on `(note_id, position)`, because the first is the
  one a card draws. A rewrite puts new pictures after the kept ones, often in the very place one is
  leaving in the same save, and EF Core sends the delete ahead of the insert. That was measured
  rather than assumed: putting new pictures after every place the note had ever used instead made no
  difference a test could see, so the simpler rule stayed, and
  `A_rewrite_that_swaps_pictures_puts_none_where_another_is_leaving` goes red with a 500 if EF ever
  stops.
- **A note with no words stores an empty body**, so `notes.body` stays `NOT NULL` and nothing that
  read a body before pictures existed meets a null. The rule that a note needs words or a picture
  is the service's, because whether no words is empty depends on the pictures a rewrite keeps.
- **Pictures go wherever their note goes.** They cascade from `notes` and their bytes from them,
  so deleting a note, a title's last pass, *Remove from board* and an account all take them with
  no code of their own. Deleting one pass of several moves its notes to the current pass, and the
  pictures go with them because they hang off the note rather than the pass.
- **`users.seen_change` is a slug of the app's changelog, and the database knows nothing of what it
  names** (#36): the newest entry the account has seen, its day and a name, `2026-12-05-whats-new`,
  and whatever comes after it in `frontend/src/news/changelog.ts` is what is new to the account.
  **Null is an account shown nothing yet**, whose first visit keeps the newest as seen, so no
  default: a default would be a slug written into the schema. **Every account there when the column
  came was set to the entry before #36's** by the migration's one hand-added `UPDATE`, so each was
  shown #36's once. A migration never reads the app, so the slug is written out, and
  `SeenChangeMigrationTests` holds it to the changelog's file. `varchar(100)`, and the route checks
  a slug's shape before it can be a 500. See **What's new, kept on the account** in `docs/auth.md`.
- **`users.role` has two readers**: the account cap on pictures, which an account whose role is
  `admin` does not have, the user's choice for their own account, and `AdminOnly`, which keeps the
  switch that opens sign-up to it. Nothing in the app grants it; it is one `UPDATE`, in
  `docs/deploy.md`.
- **`sign_up_openings` is a row and not a flag, because an opening has to be used once.** Closed is
  how it stands, so no row is closed, and the save that makes a new account deletes the row with it:
  of two people arriving at one opening, Postgres lets the first have it and the second finds
  nothing to delete. A flag set back to off by both would have let both in. **The key is a constant,
  held by `ck_sign_up_openings_only_one`**, so two tabs pressing *Open* at once are one opening and
  not two people's: the second insert is a 23505, and what the first opened is what both asked for.
- **A row whose `closes_at` has gone by is closed, and nothing comes round to delete it.** Every
  reader asks for one still to close, and opening again writes a new time on the row there is. It has
  no `user_id`, so it outlives the account that opened it, and the e2e suite's truncation names it,
  since no cascade reaches it. See **Closing sign-up** in `docs/auth.md`.
- **`log_entries.hours_played` is per pass**, `numeric(5,2)`, for every reason `platform` is.
  Same precision as `hltb_main_story_hours`, because comparing them is the point. Named "played"
  rather than "to complete" because a pass can be `InProgress` or `Dropped`.
- **The four `hltb_*_hours` columns are `numeric(5,2)`, and null never means nought.** HowLongToBeat
  answers `0` for a game nobody has submitted a time for, which is a different claim from "takes no
  time" — `ck_games_hltb_hours_positive`, the first check constraint on `games`, exists to make
  forgetting to map that fail loudly rather than store a lie. **There is no upper bound in it on
  purpose**: `numeric(5,2)` *throws* past 999.99 rather than rounding, so an over-long completionist
  time — and they exist — has to be dropped to null in the client, where a constraint could not help
  anyway. Only that tier is lost. Any one of the four can be null on its own, which is ordinary
  rather than an error.
- **`games.hltb_checked_at` separates *never asked* from *asked, nothing matched*.** Stamped on a
  miss as well as a hit, which is the entire point of it: without that, the backfill re-asks
  about every unmatchable title on every run, for ever. It is also what makes a second backfill
  answer a count of nought, and what makes the card's poll terminate. See **The card waits for
  its own estimate** in `docs/games-hltb.md`.
- **`games.steam_app_id` and `games.opencritic_id`, with a `_looked_for_at` each, are the same
  distinction twice** (#22): a game's two review pages, found the first time a journal asks and
  kept, and when each was looked for whatever came back, so a game with neither is not asked about
  on every open. **`opencritic_id` is not `open_critic_id`**: OpenCritic is one word, so the column
  is named for it by hand, beside its stamp. **A look writes either only into an empty slot, in its
  own `WHERE`** — an `ExecuteUpdate` on the TPT table, which EF takes because both columns are on
  `games` — and that is what keeps a pinned OpenCritic number from being overwritten by a look that
  read the slot before the pin landed. There is no column saying a number was pinned; the empty slot
  does that job. `ck_games_review_ids_positive` refuses nought for either. See
  `docs/games-reviews.md`.
- **`games.release_year` exists for the matcher and nothing else.** IGDB and HowLongToBeat both
  list "Resident Evil 4" twice under exactly that title, 2005 and 2023, and nothing in the
  strings can tell them apart. Read from IGDB's `first_release_date` in **UTC**, not the journal
  zone, because it is compared against HLTB's `release_world` — a bare year belonging to no
  timezone, so localising would invent a distinction the other side cannot carry.
- **`games.genres` is `text[]`, and `games.primary_genre` is the one you chose.** Null there
  means "use the automatic pick", not "no genre" — which is why the drawer's blank option reads
  *Automatic — Platform* rather than *Not recorded*. Free text up to 50 characters, on
  `log_entries.platform`'s reasoning exactly. Stored alphabetically; IGDB's ordering is not
  meaningfulness ordering, and which one wins is decided on the client. See **Genres and colour**
  in `docs/games-igdb.md`.
- **`rating` is `numeric(3,1)`, 1.0–10.0**, enforced by a check constraint. Decimal on purpose:
  8.5 and 9.6 are the point.
- **Lookup ids are fixed constants**, `ValueGeneratedNever()` + `HasData`. They are part of the
  schema contract, which is why `SeedData.Sources.Igdb` can be used directly instead of paying
  for a lookup query per request.
- **The four `media.release_*` columns are on `media` and not on `games`, and that is a deliberate
  exception to how every other provider-owned column is filed.** Two reasons, in order. The board
  *filters* on them — the Backlog column answers without the titles that are not out yet — and a
  Table-Per-Type downcast in a filter position stops translating silently and empties the whole
  board. And a release date is not hobby-specific: films, shows and cours all have one, so putting
  it on the shared table makes "every hobby could have a calendar" true by construction rather than
  by discipline. `media.hobby_id` is the standing precedent for a column kept here so that a filter
  touches one table. The dividend shows up in `LibraryService`: unlike `Genres` and `LengthHours`,
  these need no `?? (row.Media as X)!` chain extending when a fifth hobby arrives.
- **`release_precision` has three states and the third is `NULL`.** `Day`/`Month`/`Quarter`/`Year`
  is a known window; `Unknown` is *the provider was asked and had no date*; and **`NULL` is *nobody
  has asked a provider*, which reads as released.** Getting that backwards empties every existing
  board's Backlog column on deploy day with no error anywhere. It is `games.hltb_checked_at`'s
  distinction, and it also decides what the nightly sweep asks about: re-asking about titles with
  no window never terminates.

  **`NULL` once covered a second case, and no longer does.** A title IGDB had no date for at all was
  written as `NULL` too, on the measured reading that those are obscure games that shipped years
  ago. Measured again, they are not — see **The second row of that table was two rows** in
  `docs/games-igdb.md`. Such a title is `Unknown` like any other undated one, so no provider mapping
  writes `NULL`: it is only ever the state a row is created in. The two claims no longer share a
  shape, which is what the enum's own doc comment always said they did not.
- **`release_date` and `release_end` are both ends of the announced window, truncated to its unit.**
  `Q1 2027` is 1 January to 31 March, and the calendar sorts on the last while printing neither.
  Sorted on the first, it led the list with windows already open; see **What a window says, and
  where it sits** in `docs/games-igdb.md`. `release_end` exists so "is it out" is one indexable
  comparison rather than date arithmetic over an enum — and it is the *last* day that decides, or a
  title announced for "2026" would appear in Backlog on 1 January. `ck_media_release_window` makes
  every other combination unreachable, because a precision with a missing end is permanently
  unreleased with nothing to say why. **It is a `CASE`, not an `OR` of three conjunctions**: the
  first version was the latter, and a row with a null precision carrying dates made every arm false
  or NULL — and `false OR false OR NULL` is NULL, which a Postgres CHECK accepts. The hole was
  exactly the state the constraint exists to forbid.
- **A source is seeded with the integration that asks it, never ahead of one**: `igdb`, `tmdb`,
  `tmdb-tv` and `mal`, with `manual`, which needs none. A source row with no client behind it reads
  like a working feature. **TMDB is two rows** because it numbers films and shows in separate
  sequences; see `docs/tv-tmdb.md`.
- **`board_shares.parts` lists what a share shows, not what it hides**, which is the opposite of
  the hidden columns' rule, for the opposite reason. A column taken off in Settings is the owner's
  own view, so a column added later belongs on it the day it ships. A share is somebody else's view
  of the owner's board, so a part added later stays off every existing share until its owner ticks
  it, where a list of what is hidden would publish it on every share the day it shipped. It is a
  `text[]` of `SharePart` names, for `status`'s reasons, with no check constraint, for the same
  ones. Backlog is not a part, because every share shows it. `OpenShare.Shows` answers off for a
  column with no part of its own, which is the fourth place a new `LogStatus` needs a decision.
- **One share per board, and stopping deletes it.** Unique on `(user_id, hobby_id)`, and sharing
  again makes a new row with a new token, so nothing can bring an old address back. It cascades
  from `users`, so deleting an account kills its shares, and restricts to `hobby_lu`.
- **`board_shares.token` is kept in plain text**, the user's pick, so Settings can show the address
  again. Sixteen random bytes in base64url, `varchar(22)`, unique. Anyone who can read it out of the
  database can already read the board there. Encrypting it with the Data Protection keys, which the
  nightly dump does not hold, beside a hash to look it up by, was offered and not taken.
- **`discover_hides` is keyed on `(user_id, media_id)`, with no id of its own** (#23). One person
  hiding one game is one row, which makes a second hide nothing more than the first: the service
  checks before it adds, and a 23505 from two landing at once means the hide is there, which is all
  that was asked. `Rejects_a_second_hide_of_one_game_by_one_person` holds the key. `hidden_at`
  orders the list of hides newest first, never moves, and defaults to `now()` as a backstop, as
  `users.created_at` does.
- **A hide points at the shared title by media id, and the lists read it as an IGDB id.** A tile
  carries a media id and the list of hides needs a title and a cover, which the `media` row has;
  a list is IGDB's answer before anything is stored, so the hide is read back through
  `media.external_id`. Storing the IGDB id beside it would be a second copy of a fact the row
  already holds.
- **`discover_hides` cascades from `users` and from `media`.** From `users`, so deleting an account
  takes its hides, as it takes every pass; the deletion warning does not count them, the user's
  pick. From `media`, as `log_entries` does: nothing in the app deletes a title, and the e2e suite's
  truncation of `media` takes the hides with it.
- **`queued_titles` is `discover_hides`' shape** (#32): keyed on `(user_id, media_id)`, one row per
  person per title waiting to go on a board, cascading from `users` and from `media` for the same
  reasons. A second put is the first, and keeps its place: the service checks before it adds, and a
  23505 from two landing at once means the title is queued. Kept per account rather than per
  browser, the user's pick, because a history entered over several sittings, on a phone and then a
  desktop, should be one list. Deleting an account takes the queue, and the deletion warning does
  not count it, as it does not count the hides: the queue is titles on no board yet.
- **`queued_titles.position` is one past the person's last, counted over every board's queue**, as
  a column's place is counted over every hobby's, and only the order inside one board's queue is
  ever read. So a pasted list reads as it was written and a title from a tile goes to the bottom.
  Read and then written, so two puts at once can share a place, and the order falls to the media
  id. **A board's queue is its titles of that hobby**: the games board's reads `queued_titles`
  joined to `games`, an inner join under Table-Per-Type, so a film in the table is never read
  there, and a put refuses a media id that is not a game.
- **`games.platform_short_names` is IGDB's `platforms.abbreviation`, in IGDB's order** (#32): PS3,
  PS4, PC, what the queue's lines and rows name a game's platforms with, the user's pick over
  `platforms`, which is sorted by name and cut 6 of 18 lines at 1440. A platform IGDB never
  shortened keeps its full name, so a line is never a platform short. **`'{}'` for the rows there
  when it came**, hand-added to migration `AddPlatformShortNames` as genres' default was, because
  Postgres refuses a `NOT NULL` `text[]` with no default on a table with rows. A game kept before it
  shows its full names until it is next searched, seen on Discover or refreshed by
  `POST /api/games/refresh`, CLAUDE.md's rule for a column a provider owns.
- **A pass's date is a day or a year, and the year is a column of its own** (#24): `started_year`
  and `completed_year`, `int`, beside `started_at` and `completed_at`, each read only where its
  instant is empty. They are for a game finished long ago that somebody remembers by the year, kept
  as the year it is: never a day nobody named, and never this year. **The user's pick over a
  precision beside the instant**, at the edge of the year, which is the release window's shape.
  There, a reader that forgot the precision would print *Dec 31, 2019*, a day nobody named, with no
  error. Here a reader that forgets the year shows the pass under All years alone, which is less
  than the truth rather than something untrue. **Years only, never a month**: a month would be a
  third state for every place a date is shown.
- **Four checks hold the pair, and each is a 400 from `LogEntryRules` before it can be a 500.**
  `ck_log_entries_start_day_or_year` and `ck_log_entries_finish_day_or_year` mean a date is a day or
  a year and never both, since a reader shown both would have to pick one.
  `ck_log_entries_year_order` keeps a finish year no earlier than a start year, the sibling of
  `ck_log_entries_timestamp_order`. `ck_log_entries_years_range` refuses a year before 1900, the
  user's pick because it refuses only a typo. **No ceiling in the database**, which cannot ask what
  year it is here: the request's rule holds that, through `IJournalClock.Today`. **Nor a check
  across the two kinds**, because comparing a year with an instant needs the zone, which the schema
  never names. A day against a year is ordered by the request's rule alone, the day's year here
  through `SpanOf`.

**One cosmetic quirk, left alone deliberately.** The two TPT tables get `PK_media` / `PK_games`
while every other primary key is snake_case; `EFCore.NamingConventions` does not rewrite key names
for TPT tables. EF only uses constraint names when generating migrations, so renaming them behind
EF's back would make a future `DROP CONSTRAINT` fail.

## A pass's history

**`status_changes` records when a pass arrived in each column**, because nothing else does. A move
edits the pass in place, so without a row the moment of it is lost; `logged_at` says only when the
pass was made. One row per arrival, `from_status` → `to_status` at `changed_at`, and **`from_status`
is null when the pass was made**: by an add, by `POST /api/log-entries`, or by the replay a move out
of Completed starts. It was recorded before anything read it, because it is the one thing no reader
could backfill. **Its one reader is the Stats page**: how long a title has waited in Backlog is its
pass's latest row, when that row says Backlog — see **How long a title has waited** in
`docs/stats.md`.

- **Written by `StatusHistoryRecorder`, an EF `SaveChangesInterceptor`, and by no service.** It
  sees every `LogEntry` a save adds and every one whose `Status` differs from what was loaded, so
  the four places a status is written — a move, an add, logging a pass, rewriting one — carry no
  line each, and a fifth cannot forget. **This is the opposite of the trade `docs/auth.md` made
  against a query filter, and both are right.** Scoping gone wrong hides or leaks somebody's data,
  so it stays visible at every call site. A recorder that misses a write site loses that history
  for good with nothing failing, so here the risk worth minimising is the forgotten site.
- **What it cannot see is a write around the change tracker**: `ExecuteUpdate`, raw SQL, or a
  context built without it. Each moves a pass with no row and no error. The last is
  `PostgresFixture.CreateDbContext()`, on purpose — it lets the backend suite arrange passes with no
  history of their own, which is why `StatusHistoryTests` makes every row through the API.
- **A shuffle folds on the way in, inside `SettleWindow`: ten minutes.** Somebody trying the board
  out drags a card through every column, and none of that is history. A move made within the window
  of the pass's latest row rewrites that row's `to_status` and `changed_at` rather than adding one;
  a fold that lands back where the row began deletes it, so a round trip leaves nothing; and a row
  older than the window is never touched again. On the way in rather than filtered on the way out,
  so no reader has to know the window exists. **The cost, accepted when it was chosen:** a column a
  pass genuinely spent five minutes in is not in the history either. Its dates are still on the pass.
- **`ck_status_changes_is_a_change` refuses a row whose two columns agree.** The fold deletes those,
  and a recorder that asked "did the pass change" rather than "did its column change" would write
  one on the drawer's every save and on every reorder. It fails as a 500, which is the point.
- **Leaving Completed records the replay, not the finished pass.** The finished pass does not change,
  so it gets no row. "When did this title leave Completed" is the replay's made-row, read across the
  title's passes.
- **A finish put back is erased, whatever its age** (#14). The board never moves a finished pass in
  place except to take its finish back, so the recorder knows one by what it is, a pass leaving
  Completed in place, rather than by who asked, and folds it into the row that recorded the finish
  as a shuffle folds: back where that row began, the row goes. **The user's pick over keeping both
  rows**, because two rows restart a Backlog wait, which Stats reads off the latest row. A finish
  with no row of its own, because the pass predates recording or got there around the recorder, is
  put back with no row at all: a row saying it left Completed would claim the finish being taken
  back. The rewrite route can take a finish back too, and is folded the same way.
  `StatusHistoryTests` has a case for each.
- **No backfill, and a reader can tell which passes that leaves unknown.** The only row a migration
  could write for an existing pass is "made in its current column, when it was logged", which is
  false for every pass a move has edited since. Instead, **every pass made since recording began has
  exactly one made-row, and nothing deletes it**: a fold cannot, because a pass that came from
  nowhere cannot come back to where it started. So a pass with no made-row predates recording, and
  what happened to it before its first row is *unknown* rather than *nothing*. Recording began on 1
  October 2026, and the per-pass rule means a reader needs no date.
- **A fold moves a made-row's `changed_at` along with it**, so that row says where a new pass
  settled and when, which can be a few minutes after it was made. When it was made is `logged_at`.
- **It goes with its pass.** Deleting one in the drawer, *Remove from board* and an account being
  deleted all cascade to it, the last through `log_entries`. No user column, exactly as `notes` has
  none: a reader scopes through `log_entries.user_id`.
- **`changed_at` is an instant**, stamped from `IJournalClock.Now` as `logged_at` is, and nothing on
  the server turns it into a day — so the places the journal zone is applied, below, are still four.
  A reader that counts days on the server makes it five, and updates that sentence.

## Time

The app records days in **`America/New_York`**, configured as `Journal:TimeZone` in
`appsettings.json` and validated at startup the way the IGDB credentials are — an unresolvable
zone id fails the boot naming the setting, rather than silently falling back to UTC. It is an IANA
id, not a fixed offset, so Eastern is UTC-4 in summer and UTC-5 in winter without anyone having to
remember which.

**Why not UTC.** UTC rolls over at 8pm Eastern in summer and 7pm in winter, so every game finished
in the evening — which is most of them — was stamped with tomorrow's date. That was a four-to-five
hour hole in every day the app is actually used.

**The rule that keeps the rest simple: an instant is stored as an instant, a day is stored as a
day, and the zone is applied only where one of them has to be compared with the other.** The zone
is applied in exactly four places: **a year asked for** (`?year=` on the board and on the Stats
page, both through `IJournalClock.SpanOf`), **the lists of years** (`GET /api/library/years` and
`GET /api/stats/years`, both through `IJournalClock.YearsOf`), the UI, and **the release
calendar's idea of today** — `IJournalClock.Today` on the server, mirrored by `todayHere()` in
`lib/time.ts`.

**The Stats page added routes to the first two places and no fifth.** A second service needed the
year's span and the years list, so both moved onto the clock rather than being copied: each of
those places is now one method, called from two routes. The months a finish is filed under are the
UI's, through `journalMonth` in `lib/time.ts`, because the server sends instants and leaves the
filing to the client.

**The fourth is the one that is not an instant, and that is the whole of why it is worth counting
separately.** A release date is a calendar day a publisher announced. It belongs to no timezone,
is stored as `date` / `DateOnly`, and is **never** run through the zone: converting
`2026-09-26T00:00:00Z` into Eastern gives the 25th, a day nobody announced. The zone is applied
only to learn what day it is *here*, so that an announced day can be compared against it.

**A finish date from "How long will it take me?" reads the fourth place rather than adding a
fifth.** It is `todayHere()` plus a whole number of days, and the days are added to the day's
parts in UTC by `addDays` in `lib/release.ts`, so the zone is used to learn what day it is and for
nothing else, exactly as the calendar uses it.

**The spreadsheet reads the third place rather than adding a fifth.** Its dates are instants turned
into the day, or the day and the minute, they fell on here, by `journalDateInput` and
`journalMinute` in `lib/time.ts` — the UI's, as the Stats page's months are — and written into the
file as those wall-clock parts, because an Excel date has no zone. A release date goes in as the day
it is and never meets the zone, and the file is named with `todayHere()`, the fourth place. See
`docs/export.md`.

**The journal's *Last checked* reads the third place too.** `games.hltb_checked_at` is an instant,
and the line under the HowLongToBeat pin turns it into the day it fell on here with
`journalDateInput`, then writes that day with `formatDayShort` from `lib/release.ts`, whose year
shows only when it is not this one. Nothing on the server turns it into a day.

**A year kept as a year adds no fifth place** (#24), and it was built not to. A kept year was
never an instant, so it belongs to no zone: 2019 is compared with the year asked for as the number
it is, in `InYear`'s arms and the Stats page's, and joins the lists of years as it is, through
`YearsOf`'s second overload. What does meet the zone goes through a place already counted. The
order of a day and a year is the day's year here, through `SpanOf`, the first place. The newest
year a box takes is this year here: `IJournalClock.Today` on the server and `todayHere()` through
`thisYearHere` in `lib/passDate.ts`, the fourth. A day's year in the spreadsheet's *Finished in*
is `journalYear`'s, the third. The Stats page files a kept year at `SpanOf(year).To`, the end
of its year, which is how a year's undated finishes come after its dated ones in every list it
makes.

**The calendar's month adds no fifth place** (#33). Its today's square is `todayHere()`'s day,
the fourth place, handed down from the section that measures the countdown from it, so the square
and the countdown cannot disagree. Every release day is filed by its string's parts and every date
on the grid built with `Date.UTC` and read back with the UTC getters (`board/calendarMonth.ts`), so
no day meets the zone: read through it, *Ananta* on 15 January lands on the 14th, which a fault put
back in the month's tests shows.

**Dates written day first add no fifth place** (#27). Settings' *Dates* turns *Oct 8, 2026* into *8
Oct 2026*, and only the order of the day and the month changes: the formatters in `lib/time.ts` and
`lib/release.ts` read the order as they write a day they had already put through the zone, or a
release day that never meets it, and `App` hears the order so a date on screen changes at once. A
month heading such as *Jan 2027* has no day to put first. **Day first is cut from `format()`'s own
text, never rebuilt from `formatToParts()`**: the two disagree about the space before *PM*, a narrow
one in the parts and a plain one in `format()`, which V8 swaps in for compatibility, measured in
Node
25. Rebuilt from the parts, the two orders spaced the time of day differently, and `time.test.ts`
    caught it.

*The count of four above is a tripwire. A fifth place updates it rather than quietly falsifying it.*

`IJournalClock` (`Infrastructure/JournalClock.cs`) wraps `TimeProvider` plus the zone. It exists
so the date rules have something to ask and something a test can stop — `FrozenTimeProvider` is
swapped in by `ApiFactory` exactly as `FakeIgdbClient` is. The transition rules stamp
`IJournalClock.Now` and never ask what day it is.

**`logged_at` is server-stamped and absent from the request contracts.** It records that an entry
was written, which is not something a caller is in a position to assert — the same reasoning that
keeps `mediaId` off the PUT body. It has a `now()` default so a row written by hand in psql is
still valid, but `LogEntryService` sets it explicitly on every insert it makes.

### Four traps, every one of which fails as a 500 or not at all

- **Npgsql will only write a `DateTimeOffset` with offset 0 to `timestamptz`.** Anything else
  throws `ArgumentException` — not a validation error, a 500. The offset is not stored regardless,
  since the column holds an instant, so everything is normalised to UTC at the boundary. This is
  why `JournalTimestampConverter` exists and why `FirstInstantOf` and the test helper `Eastern()`
  both end in `.ToUniversalTime()`.
- **`System.Text.Json` reads a bare `"2026-03-03"` into a `DateTimeOffset` as midnight *UTC*** —
  7pm on the 2nd here, which is the original bug walking back in through the API.
  `JournalTimestampConverter` reads any value carrying neither `Z` nor `±hh:mm` as that
  wall-clock moment *here*, and passes explicit offsets through untouched.
- **The year filter is a range, not an `EXTRACT`.** `date_part('year', completed_at)` on a
  `timestamptz` reads the *session's* timezone, so the same query answers differently depending on
  how the connection was opened, and a game finished at 8pm on New Year's Eve counts toward the
  following year. `IJournalClock.SpanOf` turns a year into `[Jan 1 here, next Jan 1 here)` and
  the queries compare instants, which is both correct and index-friendly. A list of years cannot
  do that — it needs a year per row — so `IJournalClock.YearsOf` is handed the instants and files
  them in C#: Postgres can only localise a `timestamptz` through `AT TIME ZONE`, which is `STABLE`
  rather than `IMMUTABLE` and so cannot be indexed or put in a generated column. A few hundred
  rows, at this scale. Both lived in `LibraryService` until the Stats page needed them too.

- **A day written to `timestamptz` moves.** Npgsql accepts it, the journal zone renders it, and a
  26 September release becomes the 25th. The four `media.release_*` columns are `date`, and the
  column type is the enforcement: there is no validation anywhere that would catch a day stored as
  an instant, because by the time it is read it looks like a perfectly ordinary timestamp.

**And one more that fails not at all: a reader of a pass's date that takes the instant alone.** A
date kept as a year has a null instant, so a filter, a list of years or a sort that reads only
`completed_at` leaves the pass out of its year without an error, and it shows under All years and
nowhere else. Every reader takes the pair: on the server `InYear`, the two lists of years, the Stats
page's year of finishes, their order and its completion; on the client `formatPassDate` and
`passDateAfterWord` in `lib/passDate.ts`, which are handed both so that one forgetting the year
prints nothing rather than a day nobody named. Each has a case with a year-only date.

**docker-compose sets `timezone=America/New_York` on the server**, so `psql` renders timestamps in
Eastern and what you read there matches what the app shows. Convenience only — nothing is correct
because of it, and removing it breaks nothing.

