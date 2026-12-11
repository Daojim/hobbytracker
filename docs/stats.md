# Stats

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

**What a year of a hobby added up to**, on a page of its own under the board:
`/board/:hobby/stats/:year`, or `/all` for every year. Built on 2 October 2026 for #5 in
`docs/plans/games-board-next.md`, on the games board only, and deployed on the 3rd (PR #52). **It is
the year in review as well**: on 1 November 2026 the user chose it for that role over a page of
its own.

| | |
|---|---|
| Where | `/board/games/stats/2026`. The bare `/board/games/stats` opens on the latest year there is; an address naming something that is not a year goes there too, replaced rather than pushed |
| The way in | **"Stats for 2026 →" on the board's year row**, carrying the year the board is showing, or `/all` under All years. On a phone too, where the row already is |
| The tiles | Finished · Completion · Vs HowLongToBeat · Rating, four across from 1280px |
| The panels | Finished each month (covers) · Ratings (a column per point, **each opening the finishes rated there**) · You and HowLongToBeat (a bar per game) · Backlog (oldest first), two across from 1024px, in the board's wells |
| A rating's finishes | **Each rated column of the Ratings chart is a button**, its count in the accent and a tab under it when open, **opening the finishes rated at that point in the panel, two across**: a cover, a name and the exact rating a row, the user's pick, highest first. A game finished twice at the point is two rows, each with its day, the user's pick. **One filing for a column and its list**, so a count is its list's length. A press elsewhere leaves it open, since closing it would move what is under the pointer. **A share's chart is the picture it was.** #21. See **The finishes behind a rating** |
| A finish's journal | **Its cover and its row in a rating's list open its game's journal, current pass first, over the page: the board's drawer, whole, moves included**, which reversed #21's *nothing opened from a row*. A move made there lands last in its new column, where the board's own journal lands it. **Every write that can change a finish settles the page**, from the drawer over it and from the board, because the app keeps an answer 30 seconds and a move was missing from the page on the way back. A cover rings in the accent under the pointer, a row is a button with its name in the accent, and a phone keeps its 32px covers. **Not on a share**, which `Dashboard`'s type holds. The hours chart's rows and the backlog's were offered and left alone. #25. See **The journal from the page** |
| Hobbies | **Games only**, from `HobbyDefinition.stats`. The API answers for every hobby |
| On a share | **The owner's page, whole**, when the share shows Stats: `/share/:token/stats/:year?`, under the share's banner, in words written to nobody. See **On a share** |

Every row of that table was decided with the user on 2 October 2026: the first four questions
before anything was drawn, the rest from a private page of renders,
https://claude.ai/artifact/Cb1T1pYGFvdi35ULXn3Pq2. All twelve recommendations were taken.
`docs/design.md`, **Stats**, has what each looks like and what it was picked over.

## The two routes

| Route | |
|---|---|
| `GET /api/stats?hobby=&year=` | a year of one hobby: every finish in it, the hours compared over them, what became of what was started, and the Backlog column. No `year` is every year. **400** for an unknown hobby, and for a year outside 1–9998 |
| `GET /api/stats/years?hobby=` | the years the page can show, newest first |

`StatsDto` carries four things, and its doc comment says why each is the shape it is:

- **`finished`**: every pass in Completed whose finish is in the year, oldest first, each with its
  title, cover, the instant it was finished, its rating, your hours and the title's length. With
  no year, every pass in Completed, a finish with its date cleared included and sorted last. Since
  #24 a finish can be kept as a year, `completedYear` beside a null `completedAt`, and it is in its
  year as it is, after the year's dated finishes.
- **`hours`**: a `ColumnHours`, over those finishes, by the column header's rules.
- **`completion`**: `{ finished, going, dropped }` over the passes started in the year.
- **`backlog`**: the Backlog column as the board draws it, oldest first, each with when its pass was
  made and when it last arrived in Backlog, if the history says.

## Every playthrough, not every title

**The board is about where things are now, so it shows a title once, by its latest pass. Stats
are about what happened, so every pass counts for what it did.** Decided with the user before
anything was drawn. A game finished in March and replayed in June is still a March finish, and
a game finished twice is two finishes. A year's numbers never change because of something done
later, which is what a year in review needs.

**The cost, accepted when it was chosen: the Completed column and the Stats page can disagree
about the same year.** The column counts titles whose latest pass is a finish in that year, so a
title replayed since is not in it. The stats count it. `A_finish_still_counts_in_its_year_after_the_game_is_replayed`
asserts both answers in one test, so the difference is a stated behaviour rather than a bug
somebody finds.

**The years are the page's own for the same reason.** `GET /api/library/years` is the board's,
read off current passes, so a game finished in 2024 and replayed now leaves 2024 off it.
`GET /api/stats/years` reads every pass. A pass in Backlog offers no year, because a date on one
was left there by an edit and its year would open on a page with nothing in it. A date kept as a
year (#24) offers its year as it is, through `IJournalClock.YearsOf`'s second overload.

## What each number means

**Finished** is every pass in Completed with a finish in the year. Completed and nothing else: a
dropped pass can carry a finish date, since dropping leaves a completion alone, and it is not a
game you finished. A finish put back (#14) leaves its pass in another column with no finish, so it
stops counting in every year by the same write, with nothing here to change;
`A_finish_put_back_is_not_a_finish` says so.

**Completion** is the share of the passes *started* in the year that are finished, beside how many
are still going (Playing and On Hold) and how many were dropped. Decided with the user over the
share of what was settled in the year, which would have needed a drop date that has only been
recorded since 1 October 2026, and over an all-time share with the backlog in it. Three rules sit
under it:

- **Started is the start, or the finish when there is no start.** Adding a title straight to
  Completed stamps a finish and nothing else, and a finish began no later than it ended. **Each
  of either kind** (#24): a start kept as 2018 beside a finish on a day in 2019 is a 2018 start,
  and a finish kept as a year with no start of either kind starts in that year.
- **A pass in Backlog has not started**, whatever date it carries: the move into Backlog clears
  both, so a date there is left over from an edit. It is in none of the three counts. That is
  the one place this is decided. The query used to filter Backlog out *as well*, and the
  test could not tell which of the two held the rule. See **Checked by putting each fault back**.
- **With nothing started there is no rate**, and the tile says *Nothing started in 2026* rather
  than 0%, which would say you finished none of it. The client works the share out, because it
  is the one that has to say that.

A year's completion can still move after the year ends: a game started in December and finished
in January raises December's year when it is finished. "Of what you started, the share finished
so far" is what the number means, and that is not a replay changing history.

**Vs HowLongToBeat** is your hours against the title's length over the finishes that have both, by
the rules Completed's header uses (see **One set of rules for hours**). The percentage is the
total of your hours over the total of theirs, as the header compares, so it agrees with it about
the same games. The chart under it is a bar per finish with both figures, sorted on the exact
ratio.

**Rating** is the mean of the ratings the year's finishes have, to the tenth, with the unrated
left out rather than counted as nought. The chart counts them at each whole point: a 9.9 is a 9,
and a 10 is its own.

**Backlog** is the Backlog column exactly as the board draws it, through the board's own query —
the current pass decides the column, and the titles waiting on the release calendar are not in it.
It is the same whatever year is asked for, because Backlog belongs to no year on the board either.

## How long a title has waited

**"In your backlog N days" when the column history says when it arrived, "added N days ago" when
it does not.** The user's own words for the ask were *"X was added to your backlog Y days ago"*.

- **The arrival is the pass's latest row in `status_changes`, if that row says Backlog.** The
  latest row, and not the latest row into Backlog: when the last move the history knows of went
  somewhere else, a write around the recorder brought the title back, and an older arrival would
  claim a wait that was interrupted. `A_title_whose_last_recorded_move_was_elsewhere_has_no_arrival_to_claim`
  holds it.
- **A mistaken finish does not interrupt a wait.** A Backlog title finished by mistake and put back
  (#14) is still waiting from when it arrived, because the history erases a finish put back rather
  than recording it and its undoing; see **A pass's history** in `docs/data-model.md`. Two rows
  would have read *0 days*. `A_title_finished_by_mistake_and_put_back_has_waited_all_along`.
- **Otherwise the pass's `logged_at`, labelled *added***. A pass with no rows was made before
  recording began on 1 October 2026 and has not moved since. When it was made is when it went on
  your board, which for a title moved back since is *earlier* than its wait began. So the word
  claims only that.
- **A note under the list says what *added* means, and only while a title says it.** On the day it
  shipped that was nearly every title, and in time it will be none.
- **The days are counted here**, from the instant's day in the journal zone to `todayHere()`, so
  11:30pm yesterday is one day ago rather than today.

No age on Backlog cards, for now. It was rendered and not picked: at 1440 it added a line to every
Backlog card, and a card would need a date the board row does not carry.

## The server sends facts, and the client files them

**Which month a finish falls in is the journal zone's question, and the server does not ask it.**
`finished` arrives as instants, and `byMonth` in `stats/stats.ts` files them with `journalMonth`
from `lib/time.ts`, a sibling of `journalYear`. That is the UI, one of the places
`docs/data-model.md` counts, rather than a new one. Under All years, `byYear` files them by year
instead, oldest first, with the undated last.

**A finish kept as a year is filed as the year it is, and never in a month** (#24). `noMonth` in
`stats/stats.ts` takes a year's kept finishes, and `byYear` files each under its kept year with no
zone involved. **The server orders them**, after every instant in their year and before every
instant that is not: `StatsService` files a kept year at `IJournalClock.SpanOf(year).To`, the end
of its year, sorting in C# over an id order from SQL, with a kept year first at a tie, since a day
exactly at that end is the next year's first instant. So a year's undated finishes come after its
dated ones in this list and in every list the page makes of it, and under All years each sits with
its own year. The year's span is the first place the zone is applied, so this adds none.

**The year meets an instant on the clock, in both directions.** `IJournalClock.SpanOf(year)`
turns a year asked for into the instants it covers, and `IJournalClock.YearsOf(instants)` turns
stored instants into years. Both moved there from `LibraryService` when a second service needed
them, so the board's `?year=` and the Stats page's, and the board's years and the Stats page's,
are each one implementation rather than two. That is what keeps the two pages agreeing about which
year 8pm on New Year's Eve belongs to. `JournalClockTests` holds both.

**Two things do come added up**, each because it has a home on the server already: `hours`, by
the column header's rules, and `completion`, which is over passes that are mostly not finishes and
so cannot be worked out from `finished`. Everything else — the count, the months, the ratings and
the chart — the client derives from `finished`, so a headline and the chart under it are one list
counted twice, and they cannot disagree.

## One set of rules for hours

**`HoursTally.Of` is where the rules for adding up hours live**, moved out of
`LibraryService.HoursOfAsync` when the Stats page needed them too: a title with no figure is left
out and counted, never added as nought, and the comparison is over the titles that have both. The
board's headers call it over a column's titles, and the Stats page over a year's finishes.
**Since #20 it can name what each count leaves out**, which a board column asks it to and the
Stats page does not: a year's finishes are passes, so a game finished twice would be named twice,
and a share's Stats page is the owner's, where which finishes have no hours logged, title by title,
is more than a share shows. The page's comparison is in words, as it was.

**And the words are the header's too.** The panel's two lines are `columnHoursLines(definition,
'Completed', …)` handed the year's finishes, so *221 h played vs ~212 h to beat · over 8 games ·
1 without your hours · 7 with no estimate* is the same sentence in both places, from the same
function. A test renders both and compares them.

**A finish's length is the fifth copy of the `LengthHours` coalesce**, after the board's two
projections, `Sorted`'s Length arm and the header's sum, for the reason the fourth was a copy: a
shared expression cannot be invoked inside another in a query EF can translate.
`A_finish_carries_the_name_and_the_length_its_card_prints_for_every_hobby` holds it to the cards
for all four hobbies, and holds the name a finish carries — the one a card leads with, MAL's English
title for an anime — the same way. The backlog's name is a third copy of that coalesce, held by
`A_title_in_the_backlog_is_named_as_its_card_is`.

**The percentage is worked in hundredths**, the unit both figures are stored in: 2.01 hours against
2 is half a percent exactly, which floating point makes 0.4999999999999893 and rounds to nought.
And the size is rounded before it is given a direction, because `Math.round` takes -4.5 to -4 and
4.5 to 5. Under half a percent either way reads *The same*, never *0% longer*. The chart's order
compares two ratios as cross-products of whole hundredths, so equal ratios tie exactly and a tie
goes by title.

## On the page

- **Nothing is fetched until the year is known.** The bare address waits for the years and then
  replaces itself with the latest, so the whole history is never fetched and painted on the way.
  There is no year control while it waits, for the board's reason: it would say *All years* about
  a page that is about to open on this one. The first version had one, and the component test
  that waits for the control caught it reading *All years*.
- **The year control is the board's own `YearPicker`**, so a year it keeps on offer when the list
  has not got it — an address naming a year before the list arrives — is kept here too. Changing
  it replaces the address, so Back returns to the board rather than through every year tried.
- **Every finish is a cover, however busy the month.** A month stopped at six covers and said
  "+2" until 29 October 2026. A stack starts with the month's first finish, so the cap kept the
  oldest six and hid the newest, and October 2026's "+1" was a game finished the night before.
  The tile took the slot the seventh cover fills, so showing all seven cost the panel nothing.
  Picked from renders over four ways of opening the rest; see **Stats** in `docs/design.md`.
  A busy year's chart still shows the six quickest and six slowest with *Show all*, and the
  backlog six with *Show all 14*, the wording the renders had.
- **The months reflow rather than swap.** One list: across on a wide screen, a stack per month
  with the first finish at the bottom; a row per month on a phone, where the months still to come
  are left off. A screen reader and a test meet one of each.
- **A year's kept finishes are a group after December** (#24), set apart by a rule and labelled
  with the year, and named *2024, no month* aloud: round three's picks over a group before
  January, no rule, and *No month*, which took two lines even at 1440 and lifted its stack. On a
  phone the group is a row after December's with no rule. **A year with no day in it at all is
  that group alone**, piled four across, rather than twelve empty months beside it: 199px tall at
  1440 where the months made it 255.
- **Under All years each year is a row, at every width** (#24), the phone's layout: round three's
  pick, once a board filled backwards has many years. Ten year piles side by side made each one
  cover wide and 2025's 28 finishes a tower, the panel 1,755px tall at 1440; a row a year is 660px.
  **The covers keep the phone's `w-8` at every width**: given a stack's `sm:w-full`, a cover in a
  row is as wide as the panel, and the renders measured that page 15,764px tall. It replaced a pile
  four covers across per year.
- **The months still to come are not dimmed**, which the renders showed with an opacity. A month's
  label is `text-muted`, held at 4.5:1 on every theme, and an opacity takes it under — the rule
  the hobby nav's *Soon* is written down for in `docs/design.md`.
- **Every chart is drawn for the eye and said in full to a screen reader.** The covers are images
  named for their titles in a list named for its month, and on your page each is a button named
  by its cover, since #25. Each bar of the comparison is a list item
  that says *18% quicker: 10.5 hours played against about 12.76 hours to beat*, and shows the hours
  on hover and on keyboard focus. The ratings are a button for each point that has any, *22 rated
  8*, and on a share, where nothing opens, a list of the same words. See **The finishes behind a
  rating**.
- **A hobby with no `stats` block has no page and no way in.** Its address goes to its board, as
  Discover's does. Turning it on for another hobby is that block in its file, and the comparison
  also needs the pass to record hours and the hobby's `columnHours` words, so films would get
  every panel but that one.

## The finishes behind a rating

**On your page, each rated column of the Ratings chart opens the finishes rated at that point.**
Built on 7 November 2026 for #21 in `docs/plans/games-board-next.md`, which has both rounds of
choices, from renders of the user's own finishes; the look is `docs/design.md`'s, under **Stats**.

- **One filing for a column and its list.** `ratingLists` in `stats/stats.ts` files every rated
  finish under the whole point below its rating to the tenth, so a 9.5 is a 9 and only a 10.0 is a
  10, and `ratingCounts` is those lists' lengths. A count cannot disagree with the list it opens,
  at a boundary or anywhere else, because there is one rule to disagree with. A rating is between
  1 and 10, which `ck_log_entries_rating_range` holds, so every one has a point.
- **Every playthrough is a row**, as every playthrough is a finish: a list is as long as the count
  over its column. A game finished twice at one point is two rows, and **only those two say which
  finish each is**, *finished Sep 15, 2025*, by the day `formatJournalDate` writes rather than the
  month, which would read the same for two finishes in one month. The user picked dated rows over
  two plain ones. None of their 61 finishes was a replay when it was built. A finish kept as a year
  says *finished in 2019* (#24), round three's pick, through `passDateAfterWord` in
  `lib/passDate.ts`.
- **Highest first, then the order sent**, which is the order finished: under 8, the 8.5s lead and
  the 8.0s follow oldest first. `Array.prototype.sort` is stable, which is what keeps the second
  half of that.
- **A row is a cover, a name and the exact rating**, `★ 8.5`, coloured and read aloud as a card's
  is, because a point holds a 9.0 and a 9.5 alike. **It opened nothing until #25**, because the
  journal was the board's, and opening it here would have mounted the drawer on a page with none
  of the board's moves. Since 20 November 2026 the whole row is a button that opens that game's
  journal, its name in the accent: see **The journal from the page**.
- **The list is part of the panel, two across from `sm`**, down the first column and then the
  second. It covers nothing, so nothing pressed elsewhere closes it: shutting it on such a press,
  as #20's list over the cards shuts, would move whatever is under the pointer. **The column again,
  another column, or Escape** closes or swaps it, one list at a time.
- **A change of year closes it**, because `Dashboard` keys the chart by the year. Without the key a
  year fetched before comes from the cache, the page is not rebuilt on the way there, and the list
  would stay open on the new year's finishes when a year that had to load closed it.
- **The column is the button**, its bar, count and number together, about 66×117px at 1440 and
  33×117px on a phone. It is named as the list a screen reader was given before it, *22 rated 8*,
  which it replaces; it says whether its list is open and which list that is; and the list is
  named by it. Nothing in the list takes the keyboard, so it stays on the column, where Escape
  finds it. A point with nothing rated is not a button.

**On a share the chart is the picture it always was.** A share's Stats page names no rating
title by title, and a list per point would name every one. So its columns press nothing, its
counts stay muted, and a screen reader is given the counts as a list. **The voice is what tells
the two apart**: `RatingSpread` opens lists exactly when its words are said to the owner, which
is what `voice="own"` means, so a share cannot be handed lists by a second flag left set.

**Checked by putting each fault back**, one at a time, against the finished feature, with a
script that restored the file after each run:

| Fault | What goes red |
|---|---|
| A finish filed under the nearest point rather than the one below | three unit cases, the page's counts and opening cases, and the share's list |
| The counts filed by a rule of their own | *is what the counts count*, and the counts' unit case |
| The lists in the order sent, not highest first | the unit filing and order cases, and *opens the finishes … highest first* |
| Two of one rating in the order opposite the one sent | the unit order case, and the dated replay's rows |
| A share's columns pressable | *names no game behind a rating* |
| A press elsewhere closes it | *stays open when something else is pressed* |
| The keyboard leaving closes it, as #20's list | the same case, once its test went back to the year control rather than forward to nothing |
| No key on the year | *closes when the year changes, even to a year already fetched* |
| Escape not heard | *opens one list at a time, and closes it …* |
| Every row dated, and no row dated | *dates the finishes of a game finished twice at one point, and no others*, each |
| The open column pressed again opens it again | *opens one list at a time, and closes it …* |
| A button at every point, rated or not | *a button for each point rated* |
| The screen reader's list kept on your page as well | the counts case and four others that find one list, the share's among them |
| The exact rating not read as one | *opens the finishes … each with its rating* |
| A column named in words of its own | every page case, and the share's |
| The list laid over the page, as #20's is | both end-to-end cases |
| One column at every width | the desktop end-to-end case |
| Two across on a phone too | the phone end-to-end case |

**The keyboard fault went red on nothing the first time.** Its test tabbed onward from the only
rated column, where nothing on the page could take the keyboard, so focus went nowhere and #20's
rule, which closes only when the keyboard lands somewhere else, never fired. The test goes back
to the year control now. **And one plant was wrong**: two across on a phone, first planted with
`flex` beside `columns-2`, was one column everywhere, because a flex box has no columns, and
turned the desktop case red rather than the phone's.

## The journal from the page

**On your page a finish opens its game's journal**: every cover in Finished each month, and under
All years in Finished each year, and every row in a rating's list. Built on 20 November 2026 for
#25 in `docs/plans/games-board-next.md`, which has both rounds of choices, every one the
recommendation; the look is `docs/design.md`'s, under **Stats**. Each game's row in the hours chart
and each title in the Backlog panel were offered too, and stay as they are.

- **The drawer is the board's, whole.** The same `EntryDrawer`, opened and closed by `useJournal`,
  which was lifted out of `BoardPage` for it, so Back closes it, the keyboard goes back to the
  cover or row that opened it, and a reload comes back to it. The year and an open rating list are
  as they were when it closes, because the history entry carries the same path and the page is not
  rebuilt.
- **It opens the title, current pass first**, as every other door does, so a game finished in 2023
  and replayed since opens on the replay, the finish under Earlier passes. Opening at the finish
  pressed was offered and not picked; none of the user's 61 finishes was a replay when it was.
- **Moves included, and they land where the board's journal lands them.** The pass's heading
  offers the columns the board draws, less any taken off in Settings, and a move goes through
  `useOffBoardMoves`: the board's route and the board's `settleMove`, then the new column read
  whole and its order written with the title last. Left to the server, a replay would land on top
  of its column and a finish put back would keep the place number it had in Completed.
- **Every write the drawer makes settles the page behind it**: a move, a rating, a date, your
  hours, a HowLongToBeat figure, a pass deleted. The plan named moves alone; a finish's rating or
  day is as much the page's as its column is. `useJournalEntry`'s `refresh` calls `settleStats`
  beside the board's keys, so a rating changed moves the game between the chart's columns while
  the drawer is still open.
- **And every write anywhere that can change a finish settles it too**, which fixed a bug found at
  pickup. `statsKey`'s comment said a page mounting refetches anything stale, *at the default stale
  time of nought*, so nothing on the board need settle it. The app's stale time is 30 seconds: a
  move or a rating made within 30 seconds of leaving the page was missing from it on the way back,
  until a reload, and for the five minutes an unwatched answer is kept, the old numbers were drawn
  first. `settleStats` drops the page's answers where nothing shows them and asks again where
  something does, from a move, a title taken off, an add and a write in the journal. **The test
  client's stale time is nought**, so no page test could see the first half of that; the board's
  four cases read what the cache is left holding instead.
- **Never on a share.** A share shows the Stats page and never a note, so its covers stay pictures
  and it has no lists to open. `Dashboard` takes the way in only with the owner's voice, by its
  type, as #21 tied the lists to the voice so that no second flag left set could hand a share
  them.

**Checked by putting each fault back**, one at a time, against the Stats, share and board tests,
with a script that restored the file after each run. Every fault turned red exactly these:

| Fault | What goes red |
|---|---|
| A move settles nothing on the Stats page | the board's *drops them when a card moves*, and the page's finish put back |
| A write in the journal settles nothing on it | *drops them when the journal writes a pass*, and the page's rating changed |
| Taking a title off settles nothing on it | *drops them when a card is taken off the board* |
| An add settles nothing on it | *drops them when a title is added from the search strip* |
| Its answers made stale where nothing shows them, not dropped | all four of the board's |
| The page behind the drawer never asked again | the page's finish put back, and its rating changed |
| A move off the board left where the server puts it | the finish put back, on the order it writes |
| The title written first rather than last | the same |
| Covers that open nothing on your page | five of the page's seven, and #21's keyboard case, which now tabs onto a cover |
| Rows that open nothing | the row's case, and Back with the list open |
| A share's covers pressable | the share's *opens no journal* |
| The keyboard not handed back, in `useJournal` | eight: every door's on the board and both of this page's |
| Every column offered on the Stats page | *offers the columns the board draws* |

## On a share

**A share that shows Stats shows the owner's page, whole.** Decided at the #9 workshop on 4 October
2026: every finish, and what was dropped counted as a number with no titles, whichever columns the
share shows. So the only thing a share decides about Stats is whether they are on it. The page is
`/share/:token/stats/:year?`, reached by *Stats for 2026 →* on the share's year row, and a share
without Stats sends that address to the share's board, as a hobby with no Stats page sends its own
to its board. What a share is, and why its anonymous routes are safe, are `docs/auth.md`'s, under
**Sharing a board**.

- **`GET /api/shared/{token}/stats?year=` and `…/stats/years`** answer through `ISharedStats`,
  `StatsService`'s second face, which takes its owner from the caller. Every query here starts from
  `Passes(ownerId, hobby)`, so your own page passes `user.Id` and a share passes its token's owner,
  and the backlog comes from `LibraryService.BacklogAsync(ownerId, hobby)` the same way. *Stats on
  a share is the owner's page whichever columns are shown* compares the two answers byte for byte,
  with Stats the only part ticked.
- **The years are the Stats page's own**, as on yours, not the share's board's, which come from
  the columns it shows.
- **It is the board's own `Dashboard` and `StatsHeading`, handed `voice="shared"`.** The phrases
  this page writes to its owner, *of the games you started*, *You and HowLongToBeat*, *in your
  backlog*, *Back to your board* and the rest, the column header's *without your hours* among
  them, each have a second form side by side with the first. The table of all twelve, on the
  board and this page, is in `docs/design.md`, under **Sharing a board**.
- **The note on *added* is the twelfth phrase**, which the workshop's table of eleven missed and
  the renders of the built page found. On a share it reads *"Added" is the day a title went on the
  board…* and *"in the backlog"*, picked on 5 October 2026 over leaving the note off a share.

## Checked by putting each fault back

Every guard was checked by planting its fault, one at a time, against the finished feature. Each
fault turned red exactly the tests named. The share's faults, its Stats among them, are in
`docs/auth.md`, under **Sharing a board**.

**Backend**, `StatsEndpointTests` (28) and the two new `JournalClockTests`:

| Fault planted | Red |
|---|---|
| A dropped pass with a finish date counted as a finish | *only a pass in Completed is a finish* |
| Only each title's latest pass counted, as the board does | the replay case, *finished twice is two finishes*, *both playthroughs' hours* |
| A year's span in UTC | the clock's span test, and both New Year's Eve cases |
| Years read in UTC | the clock's years test, *a year is the one it was evening in* |
| A missing figure added as nought | the two hours cases |
| A finish with no start not counted as started | *a finish with no start counts as started when it finished* |
| A pass in Backlog counted as still going | *a pass in Backlog has not started*, *all years counts every pass that has left the backlog* |
| A Backlog pass's date offering a year | *a date left on a Backlog pass offers no year* |
| The latest Backlog row rather than the latest row | *a title whose last recorded move was elsewhere* |
| The release calendar's titles in the backlog | *the backlog is the column, oldest first* |
| Passes not scoped to you | *somebody else's passes never reach your stats* |
| A film's runtime unrounded | *the length its card prints, for every hobby* |
| Anime's arm left out of the length | the same case |
| A finish named by `media.title` | the same case |
| A backlog title named by `media.title` | *a title in the backlog is named as its card is* |
| The board's years | *the years include one only a replayed finish was in*, and the Backlog-date case |
| No bound on the year | both of *a year with no calendar span is refused* |
| Finishes newest first | *finishes come oldest first* |
| The backlog newest first | *the backlog is the column, oldest first* |

**The one that went red on nothing, the first time**, was *a pass in Backlog counted as still
going*. The completion query filtered Backlog out before counting, *and* the counts left it out,
so taking either away changed nothing and the test could not say which held the rule. The filter
went, and the counts are the rule.

**Frontend**: `stats/stats.test.ts` (20), `stats/StatsPage.test.tsx` (26), one each in
`lib/time.test.ts` and `lib/rating.test.ts`, and three in `board/BoardPage.test.tsx`. End to end,
`e2e/stats.spec.ts` has 4, one of them at 390px. The last five rows were planted on 29 October
2026, when the cap went.

| Fault planted | Red |
|---|---|
| No completion rate as nought | *is nothing at all when nothing was started*, and the tile's *no completion rate … rather than 0%* |
| The percentage divided in floating point | *is exact where floating point is not*, *rounds a half the same way in both directions* |
| The signed difference rounded rather than its size | the same two |
| "0% longer" rather than *The same* | *calls it the same when it rounds to nought*, *signs the figure a bar is labelled with* |
| Timed games ordered by a floating ratio with no tie-break | *orders by the exact ratio, and by title when two are the same* |
| Months read in UTC | the arithmetic's month case and the page's |
| The month helper in UTC | the time helper's month case, and both of the above |
| The undated filed first under All years | *files every finish under its year here … with the undated last* |
| The unrated counted as nought | *leaves the unrated out*, *is nothing when nothing is rated* |
| A 10 counted with the 9s | *counts the ratings at each whole point* |
| Days waited counted in UTC | *counts the days here, so 11:30pm yesterday is yesterday* |
| "Added" said of a title the history knows | the three `waited` cases and the page's backlog wording |
| Every timed game shown in a busy year | *shows six of each in a busy year* |
| The whole history fetched before the latest year | both *opens on the latest year* cases |
| A year control while the years load | the same two |
| A hobby with no Stats page kept on the page | *goes to the board itself for a hobby with no Stats page* |
| The comparison in words of its own | *compares your hours in the words Completed's header uses* |
| The note on "added" always shown | *explains "added" only when a title says it* |
| The way in on every board | *offers no stats on a board whose hobby has no Stats page yet* |
| The way in without the year | both of the board's *offers the stats* cases |
| A month capped at six again | *shows every cover a busy month has, the newest included* |
| A year capped at six under All years | *shows every finish of a busy year under All years* |
| A year stacked rather than piled | end to end, *piles a year at most four covers across under All years* |
| A pile with no ceiling of four | the same, where a year on its own put all five in one row |
| A pile filled from the top | the same, with the fifth below the first four rather than above |

**One fault was planted badly and is worth knowing about.** *The month helper in UTC* was first
written as formatting the instant's UTC date in the journal zone, which happens to give the right
month for an evening at the end of a month — so it turned only one test red. Planted as what it
claims to be, a UTC month, it turns three.

## What the plan got wrong, or left out

- **"Aggregates scoped to the user."** Two are; the rest are facts the client counts. The months
  forced it — the server would have had to ask the journal zone which month an instant is in —
  and once the finishes are on the wire, counting them there too would be the same list in two
  shapes that could disagree.
- **"Use completed passes that have both figures."** Every *finished* pass, which with *every
  playthrough* decided is not the header's set. The two agree on the rules and not on the passes,
  and that is the difference *every playthrough* was chosen for.
- **"Older passes fall back to the pass's `logged_at`."** Right, and it is not a lower bound on
  the wait but the day the title went on your board, which is why it is worded *added*. And the
  arrival is the latest row only if that row is into Backlog, which the plan did not consider.
- **The years.** The plan's endpoint had no years of its own. The board's would have left a year
  whose only finish has been replayed off the page entirely.
- **The year's span on the clock.** `LibraryService.SpanOf` was private; a second caller moved it,
  and the list of years with it, rather than copying either.
- **The year out of range.** `?year=0` would have been a 500 from `DateTime`'s constructor. The
  Stats route is bounded. The board's `?year=` is not, and has the same hole — measured by taking
  the attribute off this route, which answered 500 for both. Noted in `docs/board.md` rather than
  fixed here.
