# Games: IGDB, search and genres

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

## Settled

Decided with the user. Each is a real decision with a cost that was accepted, not a default. How
each was decided is its feature's section of `docs/plans/games-board-next.md`.

| | |
|---|---|
| Searching notes | **A *Titles \| Notes* switch beside the search box: one box, and never both at once**, starting on Titles at every load. **Every word in any order, each matched as the characters it is by `ILIKE`** — not full-text search, because notes are written in Japanese — over one board's notes, newest first, fifty at most. A card per title with its cover, and a note found opens the journal **at that note**: scrolled to, a bar beside it, its words marked and the keyboard on it. **The words wear the accent at 25%, the user's pick over bold, which puts red behind text on Ember.** #6. `docs/journal.md`, `docs/design.md` |
| A queue | **A page of its own at `/board/:hobby/queue`, games first and kept per account**, the box a list is pasted into beside the queue at 1440 and above it on a phone. **A line is matched on the server by its name or one of IGDB's other names, then by the part after a colon only when no name is close, with `HltbMatcher`'s checks; a tie is *Which one?*, never a guess**, and a year in brackets breaks a tie and does nothing else. A line found goes in at once with *Not this one* beside it, every line stays in the box until *Paste more*, and a title on your board or not out is never queued. **A box on every row, *Select all* and Shift; the bar under the heading, pinned to a phone's foot**: one column, and for Completed a year, *Today* or *I don't remember*, the year box starting at the year added last, by the bar or the ✓. **Added a game at a time through the tile's own route, last first**, so the column reads as the queue did; a 409 kept on its row, any other failure stopping the run. One line every 700ms at most, for everybody. #32. `docs/board.md`, `docs/design.md` |
| Coming soon | **A view of Backlog, under the board — not a status and not a column of its own.** An unreleased title is a real Backlog entry, so release day needs no job: the same row starts answering the other question. Shown at the precision a publisher announced, never a day nobody named. **Only a day counts down**, in words and in a bar, and never for a cancelled title; **each title sits at the last day it could come out, with a quarter under a heading of its own**, so no heading repeats. And it is **two of the board's tracks wide** rather than the whole of it — laid out on the board's own grid, so it follows the column count. **Since #33 it shows a month at a time too, from *Agenda · Month* at its heading's end** in the journal's *Day \| Year* form, the agenda the default, kept per board and per browser and on a share for the visit: still two tracks, covers alone; a month window in its strip, and every wider window and the undated listed under every month's grid; arrows from this month to the last holding a day, opening on the first holding a title; Sunday first; on a phone a mark per title, a pressed day listing them. **No week view**: 10 of the 13 weeks on the user's calendar were empty. Games only, because IGDB is the only provider asked for a release window — and that is a fact about providers, not a branch on the slug. #11, #33. `docs/design.md` |
| What counts as coming | **Asked a provider and got no date at all is *TBA* on the calendar**, whatever shape the nothing arrived in — that is *Stellar Blade: Blood Rain*, which read as released until it was fixed. **A title the provider calls a rumour is not**, because it was never announced, and it stays in the Backlog column. Measured both ways round under **A rumour is not an announcement** |
| Discover | **A page of its own, a wall with tabs, one list at a time**, offered by a sentence under the empty search box — for finding what to add, where search is for adding what you have in mind. Four lists the same for everybody and a fifth made from your board, **48 covers a page, with a Load more that asks for the next page from the place the server said the last one stopped — never by page number**, because two lists drop titles after IGDB answers. **Browsing upserts, as search does**, and **every list carries `themes != (42)` and leaves DLC, seasons and updates off, which search deliberately does not.** Games only, and that is a fact about providers. The page's looks are under **The page, picked from renders** |
| From your ratings | **A fifth Discover tab, last, of what IGDB calls like the games whose latest finish you rated 8 or more**, ordered by how many of those name a game and then by how many people rated it. **A version asks about its original; your board and every board title's original are left out, from any column; nothing fewer than ten people rated is offered**, because the user would not rest it on IGDB's scores. **Its two IGDB questions are cached under the ids each asked about, never under the list and the day**, which would hand one person's list to the next. Each tile says *Because you rated Hollow Knight 9 and 2 more* in up to three lines, the user's pick over *Like …*, and with nothing rated 8 or more the tab says so in a line of its own. #17 |
| Hiding from Discover | **That one IGDB entry, never its series or its versions, the user's picks, off all five lists and never out of a search; kept per account.** An eye struck through on the cover's top-right corner, **the user's pick**, shown under the pointer, with the keyboard in the tile and always on a phone, **the user's pick over always**. A hide made on this visit is **a plain card with Undo in its tile's place until the page is left**; *1 hidden* by the way back to the board opens the list, newest first, *Show again* on each, **and since #27 so does a row in Settings**, which counts them. A title on your board offers no hide, and the deletion warning does not count them. **Applied after IGDB's answer is kept, never in the shared question or key**, and so **every list asks IGDB for twice the wall**, the user's pick when the build asked, so a page with hides on it still holds 48. #23. `docs/design.md` |

## IGDB and search

IGDB v4 is authenticated through Twitch's client-credentials flow. Base URL
`https://api.igdb.com/v4/`, queries are **POST bodies in APIcalypse**, not query strings. Rate limit
is 4 requests/second. Three pieces, each with one job:

1. **`TwitchTokenProvider`** — the client-credentials flow. Singleton, caches against `expires_in`
   with 60s of skew, one refresh however many callers arrive at once. **Takes `IHttpClientFactory`
   rather than an injected `HttpClient`**: as a singleton it would otherwise pin one handler forever
   and stop seeing DNS changes.
2. **`IgdbAuthHandler`** — a `DelegatingHandler` stamping `Client-ID` and `Authorization: Bearer`,
   and on a 401 invalidating the token and replaying once. Auth lives here so the client has none.
3. **`IgdbClient`** — typed client. Builds APIcalypse, deserializes, throws `IgdbException`, which
   becomes a **502** via `IgdbExceptionHandler` — "the upstream provider is unhappy" is a different
   message to a caller than "this API is broken".

Two quirks the code depends on: it requests **`cover.image_id`, not `cover.url`**, which is
protocol-relative and pinned to thumbnail size where the id composes at any size via `IgdbImage`;
and **there is no `developer` field on a game**, so the query pulls `involved_companies.developer`
alongside `involved_companies.company.name` and filters.

**Search hits IGDB on every call by design and caches nothing** — the frontend's 300ms debounce is
the only thing between typing "hollow" and six requests. It upserts every result into `media` +
`games`, so searching the same thing twice must not change `select count(*) from media`. The upsert
reads then writes, so two identical concurrent searches can race; the partial unique index turns that
into a `23505` rather than a duplicate row, and `GameCatalogService` catches it, clears the change
tracker, and re-reads.

### Game types

A search asks for everything **except Bundle and Mod** — `where game_type != (3,5);`, one line in
`IgdbClient`. Without it the first result for "Hollow Knight" is a *mod* of Hollow Knight, ranked
above the game itself.

- **`category` is not the field, and writing the filter against it would fail silently.** It is
  deprecated in favour of `game_type` and **no longer populated at all**, so `where category !=
  (3,5)` excludes nothing while looking right. The ids came from `/v4/game_types`, not the old enum.
  **The trap's third outing is #22's question for a game's slug and Steam page**: `websites` and
  `external_games` each carried a `category` before `type` and `external_game_source`, so a Steam
  page looked for by it is never found. `GetStoreLinksAsync`, in `docs/games-reviews.md`.
- **It is in the query, not over the results.** IGDB applies `where` before `limit`, so a filter
  applied afterwards would ask for ten and hand back six.
- **It deliberately does not reach `GetGamesAsync`.** Those ids are already on somebody's board, and
  a mod logged before this existed has to stay refreshable or it silently keeps whatever IGDB said
  the day it was added, with nothing reporting the skip. Pinned by
  `IgdbClientTests.Leaves_the_backfill_able_to_refresh_anything_already_logged`.
- **The e2e stub parses the clause rather than ignoring it**, so dropping it from the client goes red
  instead of passing because the stub never had one.

**Bundle is the arguable half, and is meant to stay easy to take back.** It catches things people
genuinely play — *Halo: The Master Chief Collection*, *The Witcher 3: GOTY Edition* — and is excluded
because most bundles are shovelware pairs nobody logs. The user has said to leave the door open, so
the ids are named constants (`BundleType`, `ModType`) and re-enabling is one edit plus deleting the
half of the client test and the e2e spec that name a bundle. **Do not treat this one as settled.**

`Season` is untouched here, which is a live annoyance rather than a decision: "Mario Kart" returns
ten *Mario Kart Tour: … Tour* seasons and none of the actual games. One id would fix it and has not
been asked for. **Discovery** does leave seasons off, with DLC and updates — measured not to matter
in any list's top 60, and then found from page three of New releases once Load more went further.

### Two questions, not one

`IgdbClient.SearchGamesAsync` sends **two queries in parallel** and merges them. Neither can be
dropped, and the reason is measured rather than argued:

| typed | `search` | `where slug ~ *"…"*` |
|---|---|---|
| `hollow k` | **nothing** | Hollow Knight, Silksong, Godmaster |
| `pokemon s` | Pokemon Topaz, Name That Pokemon | **Sword, Silver, Sapphire, Stadium** |
| `botw` | **Breath of the Wild** | Botworld Odyssey, RobotWar |
| `gta v` | **Grand Theft Auto V** | nothing |
| `final fantasy 7` | **Final Fantasy VII** | nothing |

**IGDB's `search` is full text over whole words and does no prefix matching whatsoever** — typing
half a title, the ordinary way to use a search box, answers with nothing at all.

**The slug is what makes the prefix half work, and `name` is not.** `name ~` is *accent-sensitive*,
so `*"pokemon"*` finds only the handful of games spelled without the é and none of Nintendo's; IGDB
writes "Pokémon Sword" as the slug `pokemon-sword`, so the accent is gone before the comparison
happens. `SlugPatternOf` builds the same shape from what was typed, which doubles as the escaping —
the pattern can only hold letters, digits and hyphens, so nothing survives that could close the
APIcalypse string early. `SanitizeSearchTerm` does that by hand because it keeps spaces.

- **The slug query carries `sort total_rating_count desc;`**, and is only allowed to because it has
  no `search` in it — IGDB refuses the two together. Without a sort, *which* ten of the hundreds of
  slug matches come back is arbitrary.
- **Parallel, not sequential**, or a keystroke costs two round trips. It also means two threads hit
  `StubHttpMessageHandler` at once, which is why that takes a lock — `List.Add` losing a request
  would read as the client never having sent it.
- **A pattern under two characters is skipped**, since `*"a"*` matches most of the catalogue.
- **`GameCatalogService.SearchAsync` ranks first and cuts second.** Trimming before ranking would
  throw away the prefix matches, which are usually the good ones. The cut happens before the upsert,
  keeping the catalogue growing at one row per result somebody could have seen.

### Ranking search results

`Services/IgdbRelevance` re-orders what those two questions found. **IGDB ranks on string relevance,
and string relevance cannot tell a game from a fan game named after it.** Searching "Hollow Knight
Silksong" returns a Game Boy Color game by one person, no ratings and one platform, *above* Team
Cherry's — because the fan game's title is that exact string and the real one has a colon in it.

1. **The game more people have played comes first.** `total_rating_count + hypes`, added rather than
   chosen between because they cover different halves of a game's life: an unreleased game has no
   ratings by definition, and Silksong sat on 220 hypes and nothing else for years, which was exactly
   when it was most searched for. A fan game has neither.
2. **How well the title matches breaks the ties** — most of what orders the long tail, where nearly
   everything has no ratings at all.
3. **IGDB's own order breaks what is left**, through a stable sort.

**Two other rules were tried against the live API and are worse.** Title first and popularity second
creates the "Zelda" case: a game called exactly `Zelda` with no ratings goes straight above *The
Legend of Zelda*. A floor under that instead — so a title not containing the search text can never
outrank one that does — loses "botw", where the slug question drags in Botworld Odyssey and buries
*Breath of the Wild*; and exempting IGDB's own first pick from the floor rescues "botw" and breaks
"gta v" and "final fantasy 7". All three are pinned by tests named after what they got wrong.
**Removing the floor cost exactly one measured thing:** "Doom 3" puts *Phantasy Star III* third where
the floor had the Xbox *Doom 3* — worth less than the first place "botw" loses, and safe because the
second question tightened the candidate set.

**It cannot be done in the query** — IGDB rejects a search carrying a sort outright with a
`406 "Search is sorting on relevancy…"`. And **`total_rating_count` and `hypes` are asked for and
never stored**: they are facts about how many people have played a game today rather than facts about
the game, so a copy would go stale while answering for a ranking nobody would think to re-run.

All of it was measured against the live API rather than reasoned about — some two dozen terms,
correct as of August 2026, each case pinned by a test named after what it got wrong.

**The e2e stub is as limited as the real endpoint, deliberately.** Its `matchesTerm` requires every
token to match a **whole word**, so "hollow k" finds nothing there either and only the slug question
can answer `half a title is enough to find a game`; and it flattens punctuation on both sides,
because a raw substring test would never match "Hollow Knight: Silksong" against "Hollow Knight
Silksong". One trap the suite caught: the stub's game-type filter anchored on `where game_type` while
the slug query writes `& game_type`, so mods sailed through the second question.

### Search on the board

`BoardSearch` is a bar above the board, with results as a **horizontal strip** over it, so the column
a title will land in is on screen while you decide. A result already in your library says which
column it is in rather than offering the add, because a second pass is not a replay but the card
would render it as one — and knowing that needs the *whole* library, which is why
`libraryStatuses()` pages to the end rather than stopping at the API's maximum page size. Capping it
would offer to add your hundred-and-first title twice. How a title is added is **Adding straight to
a column**, below.

**A result on your board opens its journal from its name**, as a card's name does. It is the third
door into the drawer, beside a card and a calendar row, built on 7 October 2026 (#12 in
`docs/plans/games-board-next.md`) so that a title just found can be written about without going to
find its card. A name not on your board stays text, because there is no pass to open. The strip
learns that a title is on the board from the list that names its column, and only once the server
has answered an add, so a name cannot open a journal before its pass exists. The Discover wall does
not do this: its page has no drawer, and it was left for later the same day.

- **The name that opens is in the accent**, where a card's name is plain until the pointer is on
  it. The strip mixes names that open with names that do not, and the accent is what the board's
  links wear. Picked from renders over the card's look, which was the recommendation, and over a
  dotted underline. Ember's accent is red, and that was on the renders. Its contrast is
  `index.css.test.ts`'s `accent` on `surface`, the tile's ground.
- **The two-line clamp is inside the button**, on a span, and never on the heading around it. A
  button lays out as an inline-block, which the heading's clamp cannot reach into. Measured in
  Chromium, *The Legend of Zelda: Breath of the Wild* ran to three lines with the clamp left on the
  heading. A clamp on the button itself also measured two lines, but only because Chromium turns
  the button into `flow-root`.
- **Escape is handled on the search, not on `document`** — the journal drawer already listens there,
  and two listeners for one key is how they start disagreeing about which of them a press was for.
- **`/` takes the keyboard to the box from anywhere on the board, and is never typed into it.**
  Unlike Escape, it listens on the `document`, because the press it answers is made while the
  keyboard is somewhere else. Escape's rule is about two listeners for one key, and nothing else
  listens for this one. Without `preventDefault()` the keypress follows focus into the box. It
  does nothing:
  - **with Ctrl, Alt or Meta held.** Shift is allowed. `key` is already the character typed, and
    German and French keyboards type `/` with Shift.
  - **in a field**, the box included, so *Fate/stay night* can be searched for.
  - **while anything is `aria-modal`**, which means the journal. This is asked of the document,
    because focus can fall out of an open drawer onto the body.
  - **while a card is being carried**, which the plan missed. A keyboard drag listens for Space,
    Enter and the arrows at the document, wherever focus has gone. So typing "a b" after `/` left
    "a": the space dropped the card, dnd-kit gave focus back to it, and the "b" went nowhere.
    dnd-kit marks the sortable in hand `aria-pressed`, and that mark is what the bar reads.

  An open menu stays open when `/` leaves it, as it does when Tab leaves it. One consequence:
  with Settings open, an Escape pressed in the box clears the search **and** closes Settings,
  because Settings catches Escape at the document. That was measured and is not fixed here. #10 in
  `docs/plans/games-board-next.md` lists the faults planted and the cases left out. It reached
  production on 4 October 2026, in #58.
- **The clear × is a sibling of the `<label>`, never a child of it.** A wrapping label takes its text
  content as the input's accessible name, so a button inside makes the box announce itself as *Search
  games Clear search*, and the specs that locate it by name stop finding it.
- **It hides WebKit's own cancel button** (`[&::-webkit-search-cancel-button]:appearance-none`), or
  there are two × in the corner, one unstyled, unlabelled and invisible to every locator. jsdom
  renders neither, which is why `the box clears from its own corner` is a Playwright spec.
- **The × is present only when there is something to clear, and hands focus back to the box on its
  way out** — it unmounts the moment it works, so otherwise the keyboard is left on the document
  body. Escape deliberately does *not* move focus: it is handled on the container and can be pressed
  from a control in the strip.
- **The strip is only there when there is something to show**, and is `aria-label`led rather than
  headed — `BoardPage.test.tsx` asserts the board's column `<h2>`s as an exhaustive list.
- **The bar is remounted when the nav changes hobby, and the remount is the whole of what empties
  it.** `BoardPage` keys `BoardSearch` on the hobby. Without that key a term stays in the box across
  the nav and is then sent to the *other* provider, because the search is dispatched and keyed by
  hobby — measured, not argued: typing "hollow" on games and clicking Movies asks TMDB about Hollow
  Knight. **Clearing the term from inside would not have been enough.** `useDebounced` has already
  settled by the time the prop changes, so the first render under the new hobby is away to the new
  provider with the old word before any effect could run. Remounting starts the term and its
  debounced copy empty together, which is the honest description of what a hobby change means to
  this component.
- **`BoardSearch` is tested on its own, never through `BoardPage`**, because a result's title and a
  card's title are both an `<h3>`, and for a title on your board both a button with its name.
  **The exceptions are the cases only the page can produce, and none of them asserts an `<h3>`.**
  Opening the journal from the strip is one of them, since the drawer is the page's. The button is
  why `BoardPage.test.tsx` counts cards with `cardsNamed`, inside `[data-board]`. Its two
  mounted-twice cases counted every button on the page with the title's name, which found the
  strip's tile as a second card. One is the box emptying on a hobby change: the bar outliving
  the board it belongs to, asserted through a box's value and what each provider was asked. The
  other is `/` meeting the open journal, which is the page's drawer over the page's bar. For the
  same reason `e2e/support/board.ts`'s `card()` is scoped to `[data-board]` — it was a bare
  `getByRole('listitem')`, which a search result tile answers to. Searching your notes adds three:
  a note opening its journal at the note, the keyboard coming back to that note's button, and a
  note rewritten in the journal reading the new way in the results behind it.

**The bar searches your notes too**, from a *Titles | Notes* switch beside the box: what you
wrote on this board rather than what there is to add. Built on 9 October 2026 for #6 in
`docs/plans/games-board-next.md`. The server's half, and the journal opening at the note, are
**Searching your notes** in `docs/journal.md`.

- **One box with a switch, and never both at once.** Picked at the #6 workshop over a box of its
  own and over one box searching both, which sends a phrase from a note to IGDB and answers it
  with a strip of games nobody asked about. The words stay when the switch flips, so a search that
  found nothing on one side is one press from the other. Every board has it, because `BoardSearch`
  is every hobby's.
- **The switch sits beside the box**, a radio group named *Search in*, in the column switcher's
  look in small: the same well, the chosen half raised, 60 × 28. Picked from renders over tabs
  above the box, 30px taller everywhere and reading as a second row of hobbies, and over the switch
  inside the box, whose halves were 24px tall in 12px type. **Its cost is the box's width**: 530px
  at 1440 where it was 576, and 216 at 390, where the placeholder's examples are cut short. The
  row is `max-w-2xl`, and `e2e/search.spec.ts` holds it inside the phone's gutter.
- **It starts on Titles every time the board loads**, and is not remembered. The bar's first job
  is adding titles, and a board that opened on Notes would send the next game's name to your
  notes. The page's key on the hobby starts each board there.
- **In Notes the box is named *Search your notes***, with *Search your notes…* inside it, the same
  on every board, so a screen reader hears the switch flip. Discover's line hides, because it
  offers titles, and since #32 so does the queue's, *Adding a lot at once? Open your queue*. A search that finds nothing says *Nothing in your notes matched “x”.*, the strip's
  own sentence.
- **The two searches are two queries, and only the switch's is enabled**, so a search of your
  notes never reaches IGDB's quota. The strip is shown for whichever is.
- **The results are a card per title, with its cover, in a grid**: three across at 1440, two from
  768, one on a phone. `NoteResults` groups the server's flat, newest-first list, so a title sits
  where its newest match is. Each note is a button with its date and then the note from shortly
  before the first word found, two lines at most: `snippetOf` in `lib/match.ts` keeps a note whole
  when the first match is within sixty characters and starts at a word about forty before it when
  it is further in, never between the two halves of an emoji. Past fifty: *The 50 most recent.
  Another word narrows it.* Picked from renders over one column of text with no covers, and over
  the title strip's sideways cards, which gave a note about thirty-two characters a line.
- **The words found are marked with the accent at 25% behind them**, in the results and in the
  note the journal opens at: `MATCH_MARK` in `lib/Marked.tsx`. The user's pick over bold, which
  was the recommendation, with its cost on the page: on Ember that is red behind text. See
  **Searching your notes** in `docs/design.md` for the numbers, and for the tint that failed first.
  `lib/match.ts` finds the words by the server's rules, case ignored and every word read as the
  characters it is, and shows a note it cannot find a word in from its start with nothing marked.
- **Its cache key is under `['library', hobby]`** (`noteSearchKey`), so everything that changes a
  note settles the results without naming them: a note written, rewritten or deleted, any write in
  the drawer, and a title taken off the board. A move does not need to, unlike the strip's
  statuses, because nothing a result shows is a column.

`/search` redirects to the games board rather than being dropped — the address outlived the page, and
so did the bare `/board` it used to redirect to, which now redirects in turn.

### Adding straight to a column

**Built 24 September 2026**, the other half of the feedback the Discover page answered: a friend
filling a board wanted a game to go somewhere other than Backlog. Every tile — the strip's and the
wall's, and every hobby's — carries one control in three equal thirds: **+** for Backlog, **▶** for
Playing, **✓** for Completed. What the server does with the press, and why it is a route of its
own, is **Adding straight to a column** in `docs/board.md`; this is the tile.

- **Three columns, and never On Hold or Dropped.** Those are places a title goes *after* it has
  been started. `ADD_STATUSES` in `hobbies/index.ts` is the list, typed so a fourth is a compile
  error in `AddControl` until it has a symbol. The API would take any of the five.
- **A column taken off in Settings is not offered**, by the card menu's rule: `useAddToBoard` reads
  the same store the board does, which needs no provider, so the Discover page — which draws no
  board — offers exactly what the board would accept.
- **A title that is not out offers *Add to calendar* alone**, in words. There is nothing to be
  playing or to have finished, and it is the one add whose destination is not a column.
- **The words are the buttons' names.** `Add Hollow Knight to playing` aloud, and *Add to Playing*
  as a title under a resting pointer, in the hobby's own labels — a film is Watching and Watched.
  The Backlog button kept the exact name the old one had, `Add … to backlog`, lower case and all,
  which is why every spec that ever added a title still finds it.

**Picked from rendered comparisons**, on one private Artifact made the way the Discover page's was:
the app's real `index.css` through Tailwind's compiler, the tiles copied class for class, real
covers from the dev catalogue, light and dark at 1440, 1280 and 390, plus Ember and Blood Red for
the hover.

| choice | picked | against |
|---|---|---|
| shape | one bordered control, split by hairlines | three bordered buttons with a gap, which read as three buttons — the thing this was asked not to be |
| symbols | drawn, as inline SVG in `currentColor` | the font's ▶ and ✓, which Windows draws from a fallback font as a heavy triangle and a thin √ that do not match |
| the Backlog third | a drawn **+**, the user's own change | the word *Add*, which was the recommendation |
| widths | equal thirds: 42px on the strip, 46 to 54px on the wall | *Add* wide with 28px or 36px symbols — at 36px the strip's *Add* was 52px and cut *Adding…* off |
| ink | muted at rest, the theme's accent on hover | muted then body text (the recommendation, and what the ⋯ corner does); body text throughout |
| on your board | the column, *✓ Completed* | *On your board*, which with three ways on no longer said which one a title took |

**The chip names the column**, on the wall's cover and in the strip where the control was. A
screen reader hears *On your board: Completed*, because *Completed* alone under a game's name could
mean the game. A title waiting on the calendar says the calendar's heading, **Coming soon**, not
Backlog — it is in Backlog by status and not in the Backlog column — decided by the server's
`released`, as the calendar's own partition is. The column costs no request: `libraryStatuses()`
reads every row of the library anyway and used to throw the column away.

- **An add writes the new column into that list's cache at once**, then invalidates. It used to
  keep a `justAdded` list of its own laid over the library's, so the button went dead before the
  refetch; nothing ever emptied it, and a title added and then removed went on saying *On your
  board* until the strip or the wall was remounted. In the cache, the next refetch corrects it.
- **Mid-add, the control dims and says nothing.** *Adding…* went with the word *Add*, and what
  replaces it is still to be designed.
- **No `overflow-hidden`**, the usual way to round the end thirds' hover fill. It clips a focused
  button's outline at the control's edge, leaving the keyboard two short bars; the end thirds round
  their own inner corners instead, the border's 4px less its 1px width.
- **Since #32 a board with a queue has quarters for thirds**: the queue's mark
  (`queue/QueueSymbol`, three lines of a list and a plus, drawn as the others are) after + ▶ ✓, on
  every search result and Discover tile, putting the title in your queue and not on the board. Named
  *Put Hollow Knight in your queue* aloud and *Put in your queue* under a resting pointer; 31px on
  the strip where a third is 42, and 40 on the wall at 1440, round two's pick over a button of its
  own beside the control. **A title queued says *In your queue* in the control's place**, with the
  mark, as a title on your board says its column, and it comes back out on the queue's page. **Never
  on a title not out**, which offers the calendar alone, since a history is of games that are out;
  and a board with no queue in its definition keeps its thirds. The queue is not a column, so it is
  not in `ADD_STATUSES`. The strip and the wall share `queue/useQueued`, which reads the queue under
  the page's own `queueKey`, writes a put into it at once and asks again, and asks nothing on a
  board with no queue. The page is **A pasted list**, below, and `docs/design.md`'s.

#### The ✓ asks when it was finished

**Since #24, the ✓ asks *When did you finish it?* before anything is added**, in a panel over the
tile: built on 14 November 2026, the day it was workshopped in three rounds, for a game finished
long ago that somebody remembers by its year. Three answers, round one's picks. **A year**, typed
after *In*, kept as the year it is. ***Today***, the drag's own stamp and what the ✓ did before.
***I don't remember***, a finish with no date, which belongs to no year. Beside the year, an
optional ***Hours played*** box where a pass keeps hours, from `PassFields.hoursPlayed`, sent with
whichever answer is given. The question is the hobby's, `HobbyDefinition.whenFinished`, and a film
is watched: *When did you watch it?* + and ▶ add at a press as they always did, since a title
arriving in Backlog or Playing has no finish to be wrong about. `useAddToBoard.add` passes the
answer on, and the server's half is **Adding straight to a column** in `docs/board.md`.
`search/WhenFinished.tsx` is the panel; the look and its measurements are `docs/design.md`'s.

- **The year added last is already in the box, and selected**, so filling a board backwards is a
  press and an Enter a game, and typing replaces it: round two's pick over a button beside an
  empty box. **Per board, for the visit**: a map in memory, `search/lastYear.ts`, which the strip
  and the Discover wall share and a reload empties. Set only by an *Add* the year rule takes, so
  a year typed and not added, a refused year, *Today* and *I don't remember* leave it as it was.
  `src/test/setup.ts` empties it after every test, since a test is a visit.
- **Enter in either box is *Add***, except the Enter that ends an input method's composition,
  `NoteList`'s rule. *Add* with an empty box, or a year it cannot take, says the year rule under
  the boxes, *A year from 1900 to 2026.*, and hours it cannot take say the journal's
  `HOURS_RULE`. A refusal goes once its box is typed in again, the user's pick, and the next press
  checks again. *Today* and *I don't remember* name no year, so whatever the year box holds is not
  theirs to refuse.
- **The keyboard goes to the year box once the panel is placed, and never before.** The panel is
  drawn hidden to be measured, and a hidden box cannot be focused, which round two's first shots
  showed. Focused in the same pass as the measuring, the year box stayed unfocused in a browser and
  ten specs went red, while Vitest stayed green, since jsdom has no idea of visibility.
- **Tab goes round inside it**, the user's pick at the build: the panel is at the end of the page,
  where Tab past either end would walk the page from its bottom. `keepTabIn`, lifted out of
  `useModalPanel`, is the dialogs' copy and its. **Escape and the × close it and give the keyboard
  back to the ✓**, and so does an answer, before the ✓ goes the way + and ▶ always have. **A press
  anywhere else closes it**, the card menu's `pointerdown`, and a year typed and not added goes
  with it, the user's pick at the build; + or ▶ pressed meanwhile is a press elsewhere, which then
  adds. **The ✓ pressed again closes it**, as the ⋯ menu's button does. It says it asks with
  `aria-expanded`, and holds its hover fill while open, so the panel is seen to be its.
- **An Escape in the panel stops there.** The panel is the strip's in React's tree though not in
  the page's, because React bubbles through a portal by its own tree, and the strip clears its
  search at an Escape caught on its container: let past, Escape would empty the box and drop the
  strip. *Keeps an Escape in the question from clearing the search* in `BoardSearch.test.tsx`
  holds it.
- **In a portal on `<body>`, `position: fixed`, placed from the control's box** by `placePanel`:
  above the control by 6px with its right edge on the ✓'s, held 8px inside the window, and 6px
  below the control when above would leave less than 8px over it, the user's pick at the build.
  **Placed again whenever anything scrolls or the window changes size**, so it follows its ✓, also
  the user's pick: a phone scrolls the page itself to lift the focused year box above its keyboard.
  The listener is a capture listener on the window, because a scroll does not bubble, and that is
  how the strip's sideways scroll reaches it. The window's width is `clientWidth`, where the
  prototype read `innerWidth`, so a panel held at the right edge never sits under a desktop's
  scrollbar.
- **The panel lands a frame or more behind its ✓**, since the browser calls the listener at its
  next frame and React renders after that, where the ✓ moves the moment the scroll does. So
  `search.spec.ts`'s *follows its ✓ as the strip and the page scroll* tries each check after a
  scroll until it holds: measured once, it went red three times deep in a full run, never alone.
- **`position: fixed` is what keeps the strip from cutting the panel off, and the portal is what
  keeps that true.** Round two's renders found the strip clipping whatever hung over its edge,
  and the portal was the answer then. Moved back into the tile, the fixed panel was still whole
  and no spec went red, because nothing between it and the window makes a containing block. A
  card's `@container` would, and so would a transform, so the portal stays, with no test of where
  it sits in the page.

### A pasted list, matched

**Built 28 November 2026** (#32), the day after its workshop, for the queue: a list kept apart from
the board, filled from a tile's quarter (above) or from a list of names pasted into a box on the
queue's page, `/board/:hobby/queue`. The page is `docs/design.md`'s and its adds are
`docs/board.md`'s; this is how a line becomes a title. The plan's section holds the workshop's
measurements and every fault table.

- **One line a request, `GET /api/games/match?line=`**, and the box sends them one after another,
  the next only once the last has answered, and nothing until your board and your queue are read,
  since what a found line does depends on both. The answer is `PastedLineDto`: the outcome, the
  title found, and the choices, three at most.
- **The paste's own question asks for other names.** `IgdbClient.SearchGamesWithOtherNamesAsync` is
  the strip's two questions with `alternative_names.name` in both halves' fields, and the strip's
  limit of 20, so a line's choices are the search somebody typing those words would have seen.
  **IGDB keeps people's shorthand there**, measured on the user's own list and the lines the
  workshop added to it: `MGSV`, `TotK`, `DMC4`, `SEKIRO` and `Origami King` from the nine, and `P5R`
  and `BotW` from the added lines. A search tile is never sent them, so a search does not
  ask, and they are never stored.
- **A year in brackets at a line's end is never searched for**, `PasteMatcher.Read`: *Resident
  Evil 4 (2005)* asks about *Resident Evil 4*, since in IGDB's full text the year would only narrow
  it to games with that number in their names.
- **Ranked, cut and kept exactly as a search is**: `IgdbRelevance`, then 20, then the upsert. A
  lookup is a search, so a paste grows the catalogue as typing those names would, and every title
  it offers has a media id the queue can keep.
- **The rule is `Services/PasteMatcher`, pure, beside `HltbMatcher`, and it refuses to guess as
  that does.** A candidate matches by its name or one of its other names; **only when none is
  close**, by the part after a colon, of its name or another, without a leading article, which is
  how people write *a link between worlds*. Mixed into one pass, *Final Fantasy VII* answered to
  *Crisis Core: Final Fantasy VII* as well as itself. `HltbMatcher`'s checks hold through
  `TitleComparison` (see `docs/games-hltb.md`): numerals agree outright, roman ones folded first,
  so *Final Fantasy VII* never matches *VIII*; a candidate 0.9 alike; and the best 0.05 ahead of
  the next, or the line is a tie. **Four outcomes**: `Found`; `Tie`, *Which one?*, the tied titles;
  `NothingClose`, the search's best three with *Nothing is an exact match*, which is *smash bros*;
  and `NotFound`, a search that found nothing.
- **A year in brackets speaks only among the tied**, decided at the build. The workshop's port
  penalised every candidate by it, as `HltbMatcher` does with IGDB's year, which answers every line
  it measured the same and would refuse the one game called Celeste over *Celeste (2010)*. A year
  that rules out the whole tie leaves it as it was. **A year narrows and may not settle**: IGDB
  files *Resident Evil 4* four times, two of them 2005, so *Resident Evil 4 (2005)* still asks.
- **Beside a title found, the choices are the search's next best**, in its order: what *Not this
  one* offers, so the page needs no second question to offer them.
- **Measured on the user's own list at the workshop**, nine lines as they would write them: the
  rule matched seven, none wrongly, and asked about *Link to the Past* (the 1991 game, the 2002 one,
  and an unrelated *Trump Anthology Episode 1: A Link to the Past*) and *totk* (2023, or the Switch
  2 Edition). IGDB's first result, the plan's named fault, matched all nine and was wrong:
  *persona 4* is Golden, and *Dawn of Sorrow* is *Aria of Sorrow*. Giving a tie to a game over its
  own port matched eight, and would take the user's 2021 *Aria of Sorrow* and *Circle of the Moon*
  and 2024 *Dawn of Sorrow*, all on the board, for the GBA and DS originals.
  `PasteMatcherCases.json` holds the search's answers to all 28 lines the workshop asked, cut to
  what the matcher reads.
- **No faster than `IgdbOptions.MinMillisecondsBetweenPasteLines`, 700ms by default.** IGDB allows
  four requests a second and a line is a search, which is two at once, so 700 keeps a paste under
  three a second with room for somebody searching meanwhile: the pace the workshop asked the live
  API at, 28 lines with no 429. A 429 is still a 502, never a back-off, and a pasted list of forty
  sent at once would be twenty times the limit. **`IgdbPasteThrottle` is `HltbThrottle`'s shape**, a
  singleton for every caller, since the limit is the app's and not a person's, whose gate is let go
  before IGDB is asked, so it spaces lines rather than queueing them behind IGDB's answers. Nought
  in both test suites stands it aside.
- **A board with a queue says so in `HobbyDefinition.queue`**, its words and its four calls, the
  match among them, so a films queue would be matched through TMDB's search by filling it in. Only
  games sets it, and the queue's routes are the games board's, under `/api/games`, as Discover's
  are.

**The stub knows other names and short names since #32.** `alternative_names` is served only to a
question whose `fields` names `alternative_names.name`, as IGDB answers only what is asked, so a
search and a refresh answer as before; and `matchesTerm` reads a game's other names as well as its
name, as IGDB's search does, so *MGSV* finds *Metal Gear Solid V: The Phantom Pain*.
`platforms.abbreviation` comes from `PLATFORM_SHORT` when asked for, and is absent for a platform
not in it, as some of IGDB's have none, so the fallback to a full name runs too. Three fixtures,
3301 to 3303, with no hype and no ratings so they are on no Discover list: *Metal Gear Solid V*,
with *MGSV* among its other names, and two games called *Resident Evil 4*, the 2005 original and
the 2023 remake.

## Genres and colour

Cards carry a colour bar down their left edge, from IGDB's genres. `frontend/src/hobbies/games.ts` is
**one ordered list doing both jobs**: the order decides which genre a game is painted as — the first
entry it has wins — and each entry carries its own colour, so adding a genre is one line there and one
token in `index.css`. **The ordering lives on the client on purpose**: a priority list on the server
plus a palette here would be two orderings that must agree, which is the failure this codebase has
already paid for once over which pass the board calls current.

Ordered **specific before generic**. **Nineteen of IGDB's twenty-three since 28 October 2026**,
picked by the user from the whole list with how common each genre is beside it. Indie,
Point-and-click, MOBA and Pinball were left out, and Indie in particular says nothing about what an
evening with the game is like. Nineteen hues is far past what anyone with common colour-vision
deficiency can separate, which is why **the card prints the genre's name as well as painting it**
and why the stripe is `aria-hidden`. Match on the trimmed, lower-cased name, so IGDB renaming a
parenthetical does not silently unpaint a genre.

**`Visual Novel` is first in the list, above even RPG**, and that placement is the one here worth
defending rather than assuming. It names the *form* rather than the subject, so a game that is one is
an evening of reading however else it is tagged; `Role-playing (RPG)` is one of IGDB's broadest words
and covers Skyrim, Diablo and Disco Elysium alike. A title carrying both is usually a visual novel
with battles in it. **One line in `GENRES` to move**, and the drawer's genre select overrides it per
title regardless.

**Where the eight added in October go was measured, not reasoned.** IGDB's 9,900 best-known main
games (ten ratings or more) were run through each candidate order, and so was every card on every
board in production, so each placement could say which cards it would change. IGDB tags noisily,
and that noise is what decided the order:

| Placement | Why | What it costs |
|---|---|---|
| Music and Card & Board Game **above RPG**, under Visual Novel | They name the form, Visual Novel's argument. The 149 well-known games that depend on it are nearly all rhythm or card games IGDB also tags RPG, Shooter or Platform: Rez, Crypt of the NecroDancer, Slay the Spire, Yu-Gi-Oh! | A few RPGs with a card or music side: Final Fantasy VIII reads Card & Board, Deltarune reads Music |
| Tactical, Turn-based strategy and Real-time strategy **just above Strategy**, in that order | IGDB's best-known Tactical games are shooters (Counter-Strike, Far Cry 4), and its Turn-based tag sits on turn-based JRPGs (Persona, Trails, Metaphor). Above RPG, Tactical would have repainted every Metal Gear Solid, and Apex Legends and The Escapists on other boards | A Fire Emblem stays an RPG until its journal picks Tactical. **The user's choice, over the recommendation** to put Tactical above RPG |
| Sport **below Racing**, above Simulator | Above Racing, 208 games move to Sport, Forza Horizon and Need for Speed among them | Rocket League reads Racing |
| Quiz/Trivia **just above Adventure** | IGDB tags Banjo-Kazooie Quiz/Trivia for its quiz, and Platform has to win that | — |
| Arcade **last** | There it colours 67 games nothing else described: Pac-Man, WarioWare, Fruit Ninja. Above Puzzle it takes Peggle and Tetris 99 | — |

On the boards as they stood, the new order changed three cards and all three became Tactical:
Radiant Dawn and Fortune's Weave, whose journals had already picked a genre with no colour, and 13
Sentinels, from Strategy.

**The journal says which genres paint nothing.** The drawer's Genre select lists a title's coloured
genres first and the rest under a *No colour* heading. Picking one is still allowed, since a value
chosen has to outlive the list (the platform select's rule), but its stripe stays empty, and that is
exactly how two Fire Emblem cards lost theirs while Tactical had no colour. The drawer is every
hobby's, so a film's Family or Fantasy sits under the heading too, which is just as true there.

**Its class name is the first with a hyphen in it, and the test that nearly refused it is the lesson.**
`genres.test.ts` asserted `/^bg-genre-[a-z]+$/` — a rule invented from ten names that happened to be
one word each, exactly the shape of the guard that refused HowLongToBeat's `search/site` for having a
slash in it. The rule that was actually meant is *whole literal, lower case*, and a hyphen never
violated it. Widened rather than worked around.

- **The stripe is a child of `CardFace`, not a class on `CARD_CLASS`** — `CardFace` is what the drag
  preview wears, so a child reaches it free. **It always renders, `bg-transparent` when there is
  nothing to paint**, or an ungenred card's contents would shift left of its neighbours'.
- **Every colour sits in `L ∈ [0.48, 0.75]`**, the band that stays visible against every theme's
  ground — which is why none needs a `dark:` counterpart. Lightness varies as well as hue, as a second
  axis of separation. **The band is not enough on its own**: every stripe also has to clear 1.48:1
  against every theme's card, because Dusk's mid-slate card made a magenta inside the band nearly
  invisible. See **A genre stripe too faint to see** in `docs/design.md`.
- **Whole literal class names.** Tailwind v4 scans source text; `` `bg-genre-${x}` `` generates nothing
  and the stripe silently renders transparent.

**The palette is settled**, repainted by the user against a live board — the set it replaced had three
pairs under 0.10 apart in OKLab, which at a 4px stripe is the same colour twice. **Measure before
changing one**: the arithmetic is written down beside the values in `index.css`, and the pair a person
notices is rarely the closest pair. The floor was Strategy against Adventure at 0.087, known and
accepted, until October 2026. **Visual Novel was measured before it was added**, as that rule asks:
`oklch(0.64 0.19 328)` sits 0.150 from Fighting and 0.152 from Racing, both in the comfortable band.
The magenta corner was the only room left — a cyan around hue 200 lands 0.091 from Shooter, which is
the same colour twice at stripe width.

**On 28 October 2026 it grew to nineteen, and two of the eleven moved a shade to make room.**
Strategy went darker and redder and Platform lighter, each by under 0.05, which ended this list's two
tightest pairs: Strategy and Adventure went from 0.087 to 0.136, and Platform and Fighting from 0.116
to 0.138. An optimiser placed the eight new colours with every pair at least 0.128 apart and no
stripe fainter than the list's own faintest, Beat 'em up on Dusk at 1.61:1. The user then picked
between two finished palettes, rendered on the real `CardFace` in all eight themes beside today's: the
three rarest new genres in colour (closest pair 0.116), or as quiet near-greys (0.128). Quiet won,
because the coloured three put two more pinks beside Visual Novel's magenta and an ochre among the
golds. **Tactical took teal** over blue-violet, as the one new colour that is not a purple, a red or a
green, and the only new one on a card that day. Both picks were the recommendation. The workshop
page is private: https://claude.ai/artifact/AQT8WQc6Nyc2mYajVDxKJR.

**`POST /api/games/refresh` is the IGDB backfill**, and it has no UI — a maintenance action of the
same tier as fixing a bad `hltb_id` in psql. It re-fetches every IGDB-sourced title **in the library**
— not the catalog — through `IIgdbClient.GetGamesAsync`, a `where id = (…)` clause batched at 500,
straight back through the same upsert a search uses; a title IGDB no longer returns is simply absent
and keeps what was last known. Two traps this cost time to find: EF scaffolds a `NOT NULL text[]` with
no default and Postgres refuses that on a table with rows in it (`23502`), hence
`defaultValueSql: "'{}'"`; and the board row reaches genres through a TPT downcast in the two terminal
DTO projections only — see **Query keys, ordering, and the traps** in `docs/board.md`.

**HowLongToBeat's backfill does not ride this rail, though it was expected to.** This one is
synchronous and reports what it changed, because IGDB answers 500 titles in one request; HLTB answers
one at a time behind a politeness floor of seconds, so its backfill queues and answers 202 with a
count of what was queued.

## The release calendar

**A "Coming soon" agenda under the board, holding the Backlog entries whose title is not out yet,
and since #33 the same titles a month at a time.** Built September 2026, and it is half of what
**Discovery** below was written to describe; the Discover page is the other half, built the same
month. The month is **A month at a time**, below.

### It is a view of Backlog, not a fifth column

An unreleased title is a real Backlog entry. *Add to calendar* and a released title's **+** write
the identical row through the identical endpoint, `POST /api/library/{mediaId}`; only the button
differs, because the game is not out. The calendar is those entries pulled out of the Backlog
column and drawn on a time axis below the board.

**Three things follow for free, and every one of them would otherwise be machinery:**

- **A title arrives in Backlog on its release day with nothing having run.** No job, no sweep, no
  scheduled transition. The day the date passes, the same row answers the other question.
  `a title arrives in the backlog on its release day, with nothing having run` proves it by moving
  the date rather than the row.
- **Backlog titles that are not out move to the calendar with no migration.** Same partition,
  applied the moment release dates exist.
- **The status vocabulary is untouched.** A fifth `LogStatus` was never on the table — it is one
  shared five-value enum across every hobby so cross-hobby views stay writable.

The cost, accepted: the Backlog column's count is no longer a count of Backlog rows, and one
expression has to own the word *released*.

### One expression owns "released"

`ReleaseWindow.NotOutOn(today)` in `Domain/`, and **three things ask it**: the Backlog column
excludes them, the calendar is exactly them, and the nightly sweep re-asks IGDB about exactly them.
`GameDto` asks a fourth time, in memory, so a search tile cannot disagree with the column a title
will land in.

**It answers "does this belong on the calendar", and `NotOutOn` is the name it wears** because the
Backlog column is its exact complement. Two of the statuses it excludes are not out — a rumour, and
a title nobody has asked a provider about — and both belong in the column anyway. See **A rumour is
not an announcement** below.

Written out three times it would drift, and **the drift is invisible** — a title in both the column
and the calendar, or in neither, with nothing erroring. So:

- The column and the calendar are literally `p` and `Not(p)`, negated as an expression rather than
  restated. `A board row is on exactly one side of the release line` seeds one title of every shape
  and asserts the two sides partition them — which is the test that would catch a three-valued-logic
  hole, the kind that bit `ck_media_release_window` during its first draft.
- `NotOutOn<T>(today, row => row.Media)` re-points the same expression at a shape that *has* a
  media rather than being one, because EF Core cannot translate an `Invoke`.
- `ReleaseWindow.IsOut(media, today)` is the in-memory form, compiled from the same expression and
  memoised per day — a search returns up to five hundred results and compiling an expression tree
  each time is real work for an answer that changes at midnight.

**The partition applies only where a status is named**, and that is load-bearing rather than tidy.
`Filtered` also runs with no status — `ActivityYearsAsync`, `ReorderAsync`, and the un-statused
`GET /api/library` that `libraryStatuses()` pages through. Narrow that last one and an unreleased
title drops out of what the tiles know is on your board, and the strip offers to add a title you
already have. The press is refused now, as a title already on the board — before that route
existed it wrote a Backlog entry the card rendered as a replay that never happened. Nobody would
trace that back to a release date.

**And it carries no hobby condition.** A film's `release_precision` is null for ever, so the first
clause leaves the movies board exactly as it was. That is what makes "no branch on the hobby slug"
true on the server *by construction*: whether a hobby has a calendar is decided by whether anything
fills its columns. The flag in `frontend/src/hobbies/` only decides whether the section renders —
and the two halves are one commit, or a hobby's unreleased titles leave Backlog with nowhere to go.

### What IGDB had to be asked for, measured

`SearchFields` gained `release_dates.date`, `release_dates.date_format.format` and
`game_status.status`. Four things about that, all measured against the live API on 11 September
2026 rather than read off a doc page.

- **`release_dates.category` is deprecated in favour of `date_format`, and `game.status` in favour
  of `game_status`. This is the `game_type` trap a second time** — see **Game types** above, which
  records the first. A deprecated twin here stops being *populated* rather than erroring, so a
  mapping written against `category` comes back absent on every row, defaults to 0, and calls every
  game day-precision while reading as perfectly correct. `Does_not_read_the_deprecated_release_date_category`
  asserts the query does not mention either.
- **Both replacements are reference endpoints whose integer ids are published nowhere**, so the
  string is what gets mapped. `/v4/date_formats` answers `YYYYMMDD`, `YYYYMM`, `YYYY`, `YYYYQ1`
  through `YYYYQ4`, `TBD` — note the spelling, which the deprecated enum documents as `YYYYMMMMDD`
  and `YYYYMMMM`. `/v4/game_statuses` answers `Released`, `Alpha`, `Beta`, **`Early Access`** with a
  space, `Offline`, `Cancelled`, `Rumored`, `Delisted`, and there is no id 1.
- **The depth-3 expansion works**, and costs: a 500-id batch grows from 549 KB to 967 KB. Accepted,
  because the alternative is a second request per game.
- **`game_status` is absent on most games.** Neither *Grand Theft Auto VI* nor *The Elder Scrolls VI*
  carries one, so null there is ordinary rather than a failure and the window is the fallback.

### The shapes a date arrives in

**A vague date is sent as the *last* day of its window.** *The Witcher IV* "2028" arrives as
2028-12-31; *007 First Light*'s "Q3 2026" row as 2026-09-30. This inverts the obvious assumption,
and reading either as a start would file the title a whole window late. `ReleaseWindow.For` derives
both ends from **the unit the day falls in**, which is right whichever end a provider chooses to
give and needs no bet on their convention.

**`release_dates` is one row per platform and per region.** *The Wolf Among Us 2* carries six rows
all reading 2027; *Inzoi* carries two real dates and two TBD ones. `release_dates[0]` is therefore a
coin flip that often lands on a Japan-only date or a re-release — the row that matters is whichever
one's `date` equals `first_release_date`. **A TBD row carries no `date` key at all**, rather than a
null or a nought, which is what lets the matching walk over them.

| what IGDB sends | what it means | where the title goes |
|---|---|---|
| a date, with a matching `date_format` row | an announced window | its month, quarter or year |
| no `first_release_date`, whatever the rows say | asked, and IGDB has no date | the *No date yet* bucket |
| a date, with no row to explain it | rows pruned from an old entry | read as a day |

**`ReleaseWindow.None` does not appear in that table, and after 12 September 2026 it cannot.** No
provider mapping produces it; it is the state a row is created in and stays in until a search or a
refresh writes over it. Null precision therefore means exactly one thing — *nobody has asked* —
which is what its own doc comment always claimed.

### The second row of that table was two rows, and the split was wrong

Worth recording, because the argument for the split was good and it took a second measurement to
see past it.

Until 12 September 2026 a game with **no `release_dates` rows at all** answered `None` and stayed
in Backlog, while one carrying explicit `TBD` rows answered `Unknown` and reached the calendar. The
reason: a query for games with no `first_release_date` comes back full of *Wubble Bubbles*, *Soccer
Cup 2022* and *Flashy Maze*, and filling the calendar with shovelware nobody is waiting for would
be worse than dropping the odd announcement.

**It was reported as a bug by the only test that counts — a person looking at their own board.**
*Stellar Blade: Blood Rain* was sitting in Backlog as though it were out. Measured again against
the live API:

| among IGDB's main games with no `release_dates` | |
|---|---|
| how many there are | 53,096 |
| …that **anyone** has ever rated | 250 |
| …rated by more than two people | **4** |
| …with a hype count, i.e. somebody is waiting | 1,578 |
| …that IGDB marks `Rumored` | **21** |

So they are not games that shipped and nobody logged; they are entries with nothing behind them.
Sorted by hype, the top of that set is *Black Myth: Zhong Kui*, *Stellar Blade: Blood Rain*,
*Okami Sequel*, *Physint* and the next *Mass Effect* — announcements, every one, and they were
what the rule was throwing away. IGDB simply had not created a `TBD` row for them, which is a fact
about an editor's afternoon rather than about the game.

**And the shovelware argument does not apply to this feature at all.** The calendar is drawn from
Backlog, so a title only reaches it if somebody put it there, and nobody puts *Wubble Bubbles* in
their Backlog. The person's own act of adding is already the filter. That argument belongs to
**Discovery** below, which draws from IGDB rather than from a board — and was answered there by
what each list is sorted by.

**The cost was measured rather than waved away**: a title that really is out but has no IGDB date
row now moves from the Backlog column onto the calendar. That is the 250 above, of which 4 have
more than two ratings — and it was accepted rather than guarded, because a guard means storing
`total_rating_count` for four titles in fifty-three thousand.

### A rumour is not an announcement

`ReleaseStatus.Rumored` sat beside `Cancelled` in `NotOnItsDate` until the same day, on the reading
that neither is arriving on the date it names. True, and not the question. **A cancelled title was
announced** — the calendar is where you find out it is dead, and the alternative is Backlog, which
claims it shipped. **A rumour was never announced by anybody who would know**, and *Half-Life 3* on
a list of what is coming makes the whole list mean less.

So `Rumored` moved into `NeverUpcoming` beside the six playable statuses, and a rumour stays in
Backlog with the ordinary titles. Two things follow that are worth stating:

- **This was already happening to ten titles**, before any of the above. IGDB marks 21 undated
  games `Rumored`, and 10 more `Rumored` games carry a `TBD` row — *Injustice 3*, *Banjo-Threeie*,
  *Ultra Donkey Kong* and their kind — which is how they reached the calendar unlabelled. Excluding
  by status rather than by shape is what makes those two groups behave alike.
- **A rumour is never swept**, because `RefreshUnreleasedAsync` draws its set from the same
  expression. That is right rather than a gap: a rumour is undated by construction, so sweeping one
  is exactly the non-termination the null-precision clause exists to avoid. If a rumour becomes a
  real announcement, a fresh search or `POST /api/games/refresh` picks it up.

### What a window says, and where it sits

**Only a day counts down.** A row says how far off a title is, *in 12 days*, and fills a bar to
match, only when a day was announced and the title is not cancelled. That is `countsDown` in
`lib/release.ts`. A window prints its label, *Q4 2026*, and nothing beside it, begun or not. A
cancelled title prints its date and *Cancelled*.

It used to count every dated row from `release_date`, which for a window is its **first** day.
Found on 4 October 2026 as *Witchbrook · 2026 · 276 days ago* with a full bar, and rendered from
the local catalogue on 23 October as four more faults of the same kind:

- *2027 · in 2 months*, on seven titles in October, about a whole year.
- *Q4 2026 · today* on 1 October, the day the window opened.
- *Nov 2026 · in 9 days* above *Nov 5, 2026 · in 13 days*, with a fuller bar.
- *Dec 9, 2026 · in 3 months · Cancelled*, counting to a date that is not coming.

The label was always right, because `formatRelease` reads the precision, and `isRecentRelease`
already kept the badge to a day. The count and the bar were the two readers that did not.

**Each title sits at the last day it could come out.** `LibraryService.ByLastPossibleDay` orders
the calendar on `release_end`, then `release_date` descending, then the title, with the undated
last. Among windows closing on one day the narrowest goes first, which is the latest first day
first: a day on 31 December, then December, then Q4, then the year. A window comes once everything
surely sooner has, and rises as it closes.

**And a quarter heads itself** while the month it closes on still has a heading of its own, twelve
months out. Further out it joins its year with the months it covers. A year was always its own
heading.

The two halves are one decision, because the order is what keeps the headings from repeating.
Ordered on the first day, as the calendar was until 23 October 2026, and with a quarter filed
under its year:

| what was on the list | what the headings read |
|---|---|
| a quarter and a month both opening on 1 October | *2026, This month, 2026, This month* |
| Q1 2027, a day in February, then Q2 2027 | *2027, Jan 2027, Feb 2027, 2027* |

**React logged both** as *Encountered two children with the same key*, because a group's key is
its heading. That console line is the only sign of it there was, and nothing in the suite was
reading it. `never repeats a heading` in `ComingSoon.test.tsx` lists the headings for a list
holding every precision, already begun and not, in the server's order.

**A month window files with that month's days, and that needed no change.** It has always headed
itself as a month, and in the new order it comes after the month's last dated title.

**The fixture is why no test caught any of this.** `upcomingItem` sent the given day as both ends
of the window, and the quarter case passed 31 March, the window's last day. The API sends the
first. So no case ever handed the calendar a first day that had already gone. It now builds the
window through `windowAround`, the test's copy of `ReleaseWindow.For`, and the existing cases had
to stay green on the corrected shape before any new one was written. They did. It is the stub
trap in `docs/games-hltb.md` arriving from a test's own fixture: a shape the API never sends
proves nothing about the shape it does.

Every choice was picked from renders of the real calendar on 23 October 2026, and every pick was
the recommendation. The choices and the page are in `docs/plans/games-board-next.md`, #11.

### A month at a time

**A switch at the end of the heading, *Agenda · Month*, draws the same titles a month at a time on
a grid.** Built on 29 November 2026 for #33 in `docs/plans/games-board-next.md`, which has both
rounds of its workshop and every pick; the look is `docs/design.md`'s, under **The calendar's
month**, and where the choice is kept is `docs/board.md`'s. **There is no week view**, and that
was measured rather than guessed: the user's calendar, read from production that morning, held 13
titles, 5 with a day, and from that week to the last of them 10 of the 13 weeks were empty.

- **Where each title goes is `board/calendarMonth.ts`, pure, and the precision decides, never the
  dates.** A day is on its square. A month window is in a strip over its month's grid, as the
  agenda's row. Everything wider, a quarter, a year and a title with no date, is in one list under
  the grid with the agenda's headings, **the same under every month**, so all of the calendar is on
  every month's page. That was round one's pick over the plan's, a quarter in the strip of the
  month it closes on and the rest left to the agenda, which showed 6 of the 13 and put *Kingdom
  Hearts IV* in December 2027's strip, thirteen months on.
- **Never a day nobody named** (#11), now on a grid: a window arrives as two real days, and a
  square that took its first would print one. *never puts a title on a square unless it was
  announced to the day* hands the month every precision with each window's first day inside the
  months shown, and the plan's fault, a window drawn on its first day, turns it and six more red.
- **A cancelled title is on its square while its month can be shown**, its word under the cover
  and in its name, and in the list once its day has gone, where the agenda says it.
- **The arrows run from this month to the last month holding a day or a month window, and the
  month opens on the first of those holding a title**: November 2026 to February 2027 on the 29th,
  opening on January. Opening on this month would have shown two empty grids first, and running on
  to where the years close, December 2028, two dozen grids with nothing on a day. The month shown
  is page state; the view is kept.
- **Today's square is `todayHere()`'s day**, the countdown's, handed down from the section so the
  two cannot disagree: at 11pm in New York on 30 November, already 1 December in UTC, it is the
  30th. It never holds a title, a cancelled one aside, because a title is in Backlog on its
  release day. A day is filed by its string's parts, never a `Date` of the string, which would put
  *Ananta*, announced for 15 January, on the 14th.
- **No new route**: the month reads the calendar's one request, `upcomingQuery`, which answers the
  whole calendar unpaged, each title with both ends of its window. The rows in the strip and the
  list are the agenda's own, `board/UpcomingRows.tsx`, so nothing in the month says a date the
  agenda would not.
- **The stub needed nothing.** `coming-soon.spec.ts` reads *Silksong II*'s day from the API, since
  the stub dates it from the day the run starts, and finds its cover on that square; *Hades III*'s
  quarter and the two undated titles are rows under the grid.

### The backfill is a thing you run, and the sweep is not

`ReleaseRefreshWorker` is the first time-driven worker in the app. It copies `HltbWorker`'s three
conventions exactly — a singleton taking `IServiceScopeFactory` and opening a scope per unit of
work, an options flag that short-circuits at startup and logs that it did, and every failure logged
and swallowed — and adds the one thing a queue-driven worker never needs: a `PeriodicTimer`.

**It sweeps the not-yet-released titles only, never the ones with no window.** That is
`games.hltb_checked_at`'s lesson exactly: without a marker saying we asked, a title IGDB has
stopped answering for is re-asked about every night, for ever. The consequence is worth stating
plainly rather than discovering: **on the day this ships the calendar is empty until
`POST /api/games/refresh` is run.** Which is what `CLAUDE.md` already tells you to do after a
migration adds a provider-owned column — this one just has a visible symptom.

**Changing what a window *means* needs the same run, and that is the less obvious half.** No
migration is involved, so nothing prompts you: the rows on the board still hold whatever the
mapping said when they were last written. The 12 September 2026 change is the standing example —
until the refresh runs, *Stellar Blade: Blood Rain* keeps the null precision it was stored with and
goes on reading as released, and the fix looks as though it did not work. A **search** for the
title fixes that one row, because a search upserts; the board's other titles need the refresh.

**It is switched off in two places and the second is easy to miss.** `ApiFactory` removes it from
the test host, through a `RemoveHostedService<T>` helper so the third worker somebody adds is one
line rather than eight nobody copies. And `playwright.config.ts` sets `ReleaseRefresh__Enabled` to
false — which `HltbWorker` has never needed, because nothing enqueues unless a spec adds a title. A
timer needs no invitation: left on, it would wake five minutes into a run and rewrite the release
windows the specs are asserting on, presenting as a flake in a spec that never mentions IGDB.

### The stub grew dates, and that was the largest single cost

`igdb-stub.mjs` sent no release data at all. The moment the client asked for some, every stub game
became *announced and undated*, left Backlog, and took most of the board and journal specs with
it — failing with nothing anywhere naming a release date. So **every catalogue entry carries a past
day-precision date**, and that is load-bearing rather than decoration.

Five upcoming fixtures, one of each shape: *Silksong II* three months out to the day, *Hades III* a
quarter eighteen months out, *Celeste 64* with explicit TBD, *Stellar Blade: Blood Rain* with
**neither key at all**, and *Half-Life 3*, which is the same nothing plus `game_status: Rumored`.
The dated ones are dated relative to the run rather than pinned, because a fixed date stops being in
the future. **The quarter fixture computes its date and its label from the same day** — written
separately, a date drifting into the next quarter went on carrying the previous quarter's label, and
the stub asserted a shape the real API never produces. It cost one round to notice.

One fixture is deliberately *without* a precision: IGDB prunes `release_dates` from older entries
while keeping `first_release_date`, and that shape has to read as a day.

**The last two were added on 12 September 2026 and the stub had been quietly missing their shape.**
A game with no `first_release_date` *and* no `release_dates` array is what the live API really sends
for an announced, undated title, and it is the shape a stub is most likely to tidy away into a TBD
row — which is the *"a stub that mirrors only today's shape"* trap in `docs/games-hltb.md`, arriving
from the direction of a shape the stub simply never had. Nothing was red while it was missing.

**A catalogue name that prefixes another is a locator hazard.** "Celeste 64" makes a search for
"Celeste" answer with two tiles, one of them unreleased, and Playwright's `hasText` is a substring
match — so a spec filtering on a title that is also a prefix will silently pick the wrong tile.
Name the tile by its heading, or search something unambiguous.

## Discovery: a wall of what is popular

**Built 23 September 2026**, because a friend using the app asked for a wall of games to add from
without having to know what to search for. It is the second half of *filling the board without
searching*; the release calendar above was the first. A search box asks you to already know what
you want, and filling a board — especially filling one backwards — is mostly the other problem.

A page of its own at `/board/:hobby/discover/:list`, offered by a line under the search box while
the box is empty: *Not sure what to add? Browse popular games*. Five lists as tabs, one list at a
time, 48 covers a page with a *Load more* under the wall — see **Load more, and how far down each
list goes**. Four are the same for everybody; the fifth, **From your ratings**, is made from your
own board, and has a section of its own below. **The page names no hobby**:
`HobbyDefinition.discover` holds the lists, their words and their slugs, and is null for films, TV
and anime. TMDB and MAL both have lists of their own and nothing asks them yet, which is the
`releases` rule again — a fact about providers.

### What IGDB has, measured

IGDB's **PopScore** is `/v4/popularity_primitives`: one row per game per kind of popularity,
carrying a game id and a score and nothing about the game. It is recalculated daily — the Playing
list changed between two queries on the evening it was measured. Eleven kinds, read off
`/v4/popularity_types`, and every one was measured against the live API on 23 September 2026
before anything was chosen:

| id | list | source | verdict |
|---|---|---|---|
| 1 | Visits | IGDB | ✗ **11 of its top 60 tagged Erotic**, and noise like *Dream League Soccer 2019* |
| 2 | Want to Play | IGDB | clean — *Cyberpunk 2077, GTA VI, RDR2, Elden Ring* — and not picked |
| 3 | Playing | IGDB | **Popular now.** Perennials — *Roblox, Minecraft, RDR2, Genshin Impact* — and all of its top 60 pass the filters |
| 4 | Played | IGDB | the same games as `sort total_rating_count desc` in 14 of the top 15, which is one request rather than two |
| 5–8 | 24hr Peak Players; Positive, Negative, Total Reviews | Steam | ✗ PC live-service games — *CS2, PUBG, Rust, Apex* |
| 9 | Global Top Sellers | Steam | ✗ sales: bundles, DLC packs and remasters at the top |
| 10 | Most Wishlisted Upcoming | Steam | clean but Steam-only; hype says the same across every platform in one request |
| 34 | 24hr Hours Watched | Twitch | ✗ last calculated 16 September, a week stale, and odd — *Warcraft III*, *Tibia* |

So three of the four tabs are plain `/games` questions rather than PopScore's:

| tab | slug | what IGDB is asked |
|---|---|---|
| New releases | `new-releases` | out in the last 60 days and `hypes != null`, `sort hypes desc`. Hype because a game out for a fortnight has hardly been rated: by ratings, Valheim's 1.0 led on 301 carried over from early access and nothing after it passed 36. Only what has any, so the list ends where its sort stops sorting — see **Load more** |
| Popular now | `popular-now` | PopScore's Playing ranking, then `/games where id = (…)`, put back in PopScore's order |
| Most anticipated | `most-anticipated` | `hypes != null & (first_release_date > now \| first_release_date = null)`, `sort hypes desc` — then the calendar's rule and nothing cancelled, in the service |
| Most played | `most-played` | `total_rating_count != null`, `sort total_rating_count desc` — the list for filling a board backwards |

**And what it has for a list made from your ratings**, measured on 7 November 2026 for #17's
look, over the 63 rated games on the user's board as production held it on 3 November:

- **`similar_games` is always ten**: never fewer on any of the 63, and every one a main game, so
  the Discover filter took nothing off the 403 they named. It is fixed for a game, where PopScore
  is recalculated daily, so a list made from it moves only when a rating does.
- **A version of a game is filed under an id of its own, naming the game it comes from as its
  `parent_game`** — ports, remasters, remakes, expansions, expanded games and standalone
  expansions alike. 30 of the 91 titles on the board were one. **`version_parent` was empty on all
  30**, so it is not the field, whatever its name suggests.
- **A version's own ten is often the worse list.** For the 19 rated versions, their own lists held
  66 games fifty or more people had rated and their originals' held 124: the remake of *Paper
  Mario: The Thousand-Year Door* went from 0 to 10 and *Symphony of the Night*'s from 0 to 9, the
  remake's ten mostly online and mobile games. Four went the other way, *Ghost Trick* 5 to 2.
- **IGDB links neither Metacritic nor OpenCritic**: its external sources are stores and sites,
  Steam, GOG, the PlayStation Store, GiantBomb and the like. Its critics' average,
  `aggregated_rating`, rested on a median of five reviews a game on that list. **PopScore's Steam
  "reviews", types 6 to 8, are popularity values and not counts**, so dividing positive by total
  gives *Hollow Knight* 84% where Steam says Overwhelmingly Positive. Which is why no list here
  rests on a score; an outside one is #22 in the plan.

### The filter every list carries, and search does not

**`themes != (42)`** — Erotic, on `/v4/themes` — beside search's own `game_type != (3,5)`, in the
`Discoverable` clause every discovery query ends with. 11 of Visits' top 60 carried it, and **one
sat in the top 40 of the plain most-hyped-not-out query**, so it is not a PopScore problem and
cannot live only on the PopScore list. It **keeps a game with no themes at all** rather than
dropping it — measured on *Graveyard Keeper II*, which has none. Across all four walls, measured
with the client's own query bodies, no Erotic-tagged title was left.

**Search deliberately does not carry it**, and `Leaves_a_search_to_find_whatever_was_asked_for`
pins that. Somebody who typed a title asked for it; a wall shows what nobody asked for, and that is
the whole difference.

**DLC, seasons and updates are off every list too** — `game_type != (1,3,5,7,14)`, where search
has `(3,5)` — and that took two measurements to earn. This section used to predict that `Season`
would bite hard here, since seasons are what a coming-soon list fills with. Measured on 23
September, it did not: no DLC, season, episode or edition in the top 40 to 60 of any list, so a
rule would have been speculative. Load more goes further than that, and on 24 September 8 of New
releases' first 500 were one of the three — *Medieval Dynasty: Hunting Pack*, *Core Keeper: Riders
of the Underground* — from page three on; none of the other lists had one in 500. Ids read off
`/v4/game_types` that day: DLC 1, Season 7, Update 14. **Search still keeps them**, because a
person searching for *Shadow of the Erdtree* wants the DLC.
`Keeps_add_ons_off_every_discover_list` and `Leaves_a_search_to_find_whatever_was_asked_for` pin
the two halves; Episode, Pack and the editions stay in, because nothing measured needed them out.

**The shovelware worry is answered by the sorts rather than by a filter.** Every list is ordered by
hype, ratings or PopScore's ranking, so the 53,096 undated main games from **The second row of
that table was two rows** — 250 of them ever rated — never reach the top 48 of anything. With Load
more the argument has to hold further down, and it does, with one exception: New releases' sort
ran out of hype at #552, and it now ends there.

### IGDB's "not out" is not the calendar's

*Most anticipated* asks IGDB for what is not out: no release date yet, or a future one. The app's
word for that is `ReleaseWindow.NotOutOn`, and the two disagree in both directions that matter:

- **A game in alpha, beta or early access** has no release date, and people are playing it. The
  board calls it out.
- **A rumour** has hype and no date — *Half-Life 3* was 32nd, on 94 — and the calendar keeps it off,
  because nobody announced it.

**9 of the live top 60 were one or the other**, and 12 of 96 when measured again. Left alone, those
tiles would say *Add to calendar* and land in Backlog. So the service keeps only what
`ReleaseWindow.IsOut` says is not out, judged before the upsert on the window and status
`IgdbRelease` maps — put on a `Game` that is never stored — and asks IGDB for twice the wall so what
is left still fills it. `Most_anticipated_holds_only_what_the_calendar_would_call_upcoming` pins it,
and dropping the filter fails it and nothing else. Popular now asks for twice as well, because its
filter can only go on the second question, after PopScore's limit — and since #23 every list does,
for your hides.

**And nothing cancelled, which is where this list and the calendar part company.** The calendar
keeps a cancelled title somebody already tracks — `NotOnItsDate` — because that is where they find
out it is dead. A list of what people are waiting for has no business offering one, and page one
never showed that it would: the live list had none in its top 48, then one or two a page from page
two on and five on page nine — *Perfect Dark*, *Everwild*, *Scalebound*, *Silent Hills*,
*Half-Life 2: Episode Three*, each with an *Add to calendar* button. `Keeps` in `GameCatalogService`
holds both rules, and `Most_anticipated_leaves_off_what_was_cancelled` pins the second.

### Browsing upserts, and the cache holds IGDB's answer

**A list upserts exactly as a search does**, which is the answer this section's first version asked
for — "the two should probably agree". A tile is a `GameDto` with a media id, adding is the same
`POST /api/library/{mediaId}` search uses, and what a tile knows is on your board is the same
`libraryStatuses()` set. Trimmed before the upsert, so the catalogue grows by one row per title a
person could have seen and never by views.

**The app's first `IMemoryCache`**, because the lists change daily and every view would otherwise
re-ask IGDB and rewrite 48 rows. Keyed on the list, the journal day and the place the page starts
at — see **Load more** for what leaving that last one out does — and expiring after
`Igdb:DiscoverCacheHours` (6). **From your ratings is the exception, and must be**: keyed that way
it would hand one person's list to the next, so its two questions are kept under the ids each
asked about — see its section. **What it holds is IGDB's answer and never the rows**: the upsert runs
on every view, idempotent and almost always writing nothing. **That is the load-bearing half.** The
e2e suite truncates `media` with `RESTART IDENTITY` between specs while the API process lives on, so
a cached media id would name a row that is gone — or, once the sequence came round, a different
title, and the wrong game would be added with no error. `A_cached_list_still_hands_out_media_ids_that_exist`
truncates mid-test; caching the DTOs instead fails it and nothing else. A failed fetch is not kept.

- **No rate limiter.** Tabs load one list at a time and Load more one page at a time, so a view or
  a click costs at most two IGDB requests — which holds only because a loaded wall is never
  refetched as a whole; see **On the page** under **Load more**. A page loading several lists at
  once — shelves, which were rendered and not picked — would burst past IGDB's 4 requests a second
  on a cold cache, and would need one in the IGDB pipeline.
- **`where id = ()` is an APIcalypse syntax error**, hit while measuring, so an empty PopScore
  ranking returns before the second question. `GetGamesAsync` already guarded the same thing.
- **Each query body was sent to the live API as the client builds it**, fields and all, because the
  stub parses loosely and a syntax error would reach production as a 502 on the page. All four
  filled their 48.

### Load more, and how far down each list goes

**Added 24 September 2026**: a *Load more* under the wall brings the next 48 of the same list. The
button was the small part. Every claim above about a list being clean was measured on its first 48
to 60 titles, and Load more is precisely a way past them — so each list was read 500 deep from the
live API, in pages of 48, with the client's own clauses, before anything was built:

| list | length | how far down it holds up | past page one |
|---|---|---|---|
| Most played | 38,360 | all 500 — *Balatro*, *Inscryption* and *Diablo IV* near #500, every one with 381 ratings or more | nothing to fix |
| Popular now | 25,423 ranked | all 500 — *Papers, Please* at about #435 | 18 of the 500 declined by the filter, as on page one |
| Most anticipated | 7,192 | recognisable titles to about page eight, hype 12 and up | **cancelled games from page two on** |
| New releases | 3,344 in the window | pages one to three — median hype 27, then 7, then 4, and 1 by page seven | **hype ran out at exactly #552**, and DLC, updates and a season from page three |

Three rules came out of it, and each is written up where its list is: New releases **ends where
its hype does** (**What IGDB has, measured**), Most anticipated **drops what was cancelled**
(**IGDB's "not out" is not the calendar's**), and **DLC, seasons and updates are off every list**
(**The filter every list carries**). **Nothing caps how far anybody can go**: every list either
ends on its own — New releases at about twelve pages today, Most anticipated at about 150 — or stays
real games further than anyone will click.

#### A page says where the next one starts

`GET /api/games/discover/{list}?from=N` answers `{ titles, next }`, and the client sends `next`
back as `from`. **Not `?page=2` and not a `PagedResult`**, because two of the four lists drop
titles after IGDB has answered: Most anticipated when the calendar's rule does, and Popular now
when the question describing PopScore's ranking declines a game. Nine of the live top 48 of Most
anticipated were in alpha, beta or early access or a rumour, so page one already reaches past
IGDB's 48th place to fill itself, and a page two starting at 48 shows titles twice. No total
either, because it would cost IGDB another question for a number nobody reads.

- **`next` is the place of the first title a page kept back** — or, with none kept back, the
  place after everything it asked about, unless the ordering ended inside that, which is
  `next: null`. `Page` in `GameCatalogService` is the whole of it.
- **A place, not a position, which is `IgdbSlice`'s reason to exist.** PopScore ranks games its
  second question then declines, so a slice has holes: the game after a declined one is still
  51st, and counting what came back would call it 50th. Put back to count titles, it fails
  `A_filtered_list_carries_on_from_the_first_title_it_did_not_show` and
  `Popular_now_carries_on_from_a_place_in_popscore_rather_than_a_count_of_titles`, and nothing
  else — the plain lists are exactly where the two agree.
- **Every list asks about twice the wall**, since #23 on 13 November 2026. Your hides are left out
  after IGDB answers, so every list can lose titles there, and two of them lose more besides. New
  releases and Most played asked about one place past the wall until then, their own filters being
  inside the question: enough to say whether there was a next page, and one hide a page could be
  absorbed, but a page with two on it came up short. The user picked twice the wall for them, as
  Popular now and Most anticipated already asked. It is still one request a page; only the answer
  kept is longer. A list that fills its last page exactly still offers no Load more, because the
  places asked about past it come back empty and the slice has ended.
- **The cache is keyed on the place as well.** Keyed on the list alone, page two is answered with
  page one — and because the wall drops a title it already shows, **that is a Load more that does
  nothing, with no error anywhere**. `Keeps_each_page_of_a_list_apart` was red for exactly that
  until the key had `from` in it.
- **`from` is `[Range(0, int.MaxValue)]` and nothing tighter.** IGDB answers an offset past the
  end of a list with nothing — measured at 50,000 on Most played — and an empty slice has ended,
  so nothing is ever added to a place that far out.

#### On the page

- **`useInfiniteQuery` under the same `discoverKey`**, which nothing else reads.
- **A title already on the wall is dropped from a later page rather than drawn twice.** IGDB's
  answer is kept for six hours and asked again at midnight, so a Load more either side of that can
  carry a title the page before showed: two tiles with one key, one offering to add what the other
  says is on the board. A title can be skipped the same way, which a list that moves is allowed to do.
- **Focus moves to the first title a page added.** The new tiles arrive above the button, so left
  on it, somebody on a keyboard has to go back through 48 of them. The tile's heading is
  `tabIndex={-1}` — focusable from script, and Tab goes from it to its own button — and a mouse
  click shows no ring. **The pending move is forgotten when the tabs change**, because one
  component serves every tab: without that, a page asked for on Most played, landing while Popular
  now was open and found in the cache on the way back, took focus when nobody had pressed anything.
  Its test was red on the first version, which had exactly that bug.
- **A page that fails says so by the button and leaves the wall alone.** Pressing the button again
  is the retry, so it stays. The error line at the top is still the first page's.
- **A loaded wall is never refreshed behind somebody's back** — `staleTime: Infinity`, where it
  was an hour while a list was one page. An infinite query refreshed asks for every page again,
  one after another: ten pages of Popular now is twenty IGDB requests in a few seconds, against
  four a second, set off by nothing more than the window coming back into focus. The server keeps
  each page for the day anyway. Its test was red on the hour.
- **Loaded pages are not in the address.** They live in the query cache, so a tab left and
  returned to keeps them for TanStack's default five minutes, and a fresh visit starts at page one.

### The page, picked from renders

One private Artifact of rendered comparisons: the app's real `index.css` through Tailwind's own
compiler, the markup copied class for class from the components it borrows from, the real covers
IGDB answered with that evening, light and dark at 1440, 768 and 390px, measured in the browser.

| choice | picked | against |
|---|---|---|
| layout | a wall with tabs, one list at a time | shelves: every list at once, in sideways rows that are clumsy with a mouse |
| tile | cover-first — the cover, the name, one button | the search strip's tile, whose platforms-and-developers line was cut off on 20 of 48 lines at wall width |
| across at 1440 | 8: sixteen covers above the fold, each 160 × 224 | 6: one row of six |
| tabs | pills | underline, as the hobby nav has it: read as a second level of that menu, and at 390px scrolled *Most played* off the screen |
| tab words | *New releases, Popular now, Most anticipated, Most played* | *Coming soon* for the third, which is already the calendar's heading |
| the way in | a sentence under the empty box, its link in the accent colour | a link beside the box, which saved 28px and read as something to miss |
| on your board | a ✓ chip on the cover | the strip's text where the button was. Picked knowing those tiles lose their bottom row |
| Load more | the tile's own Add button at its own width, centred: 119 × 36 at every width | a full-width bar, 1392px at 1440 in the fill and border of the Add buttons right above it; the same button on a rule; an accent link, 69 × 20 and the easiest to miss |
| a list's end | a muted line where the button was: *That's everything on this list right now.* | nothing, which looks the same as a page that stopped loading |

The last two were picked on 24 September 2026 from a second Artifact made the same way, laid out
by width rather than by option so four forms of one control could be compared at one scale.
Loading and a failed page were decided by what the app already does rather than rendered as
choices — *Loading…* as a tile's add then said *Adding…*, and the page's own red line — and were
shown on the same page so the pick was made seeing them.

- **Under the board's own address**, because it is a page of that board. `AppHeader`'s `NavLink`
  lost its `end` so Games stays current there — `end` came in with the nav while `/board` was the
  games address and nothing lived under it. An unready hobby goes to the default board, a hobby with
  no `discover` to its own board, and a missing or unknown list to the first — replaced rather than
  pushed, so Back never returns to an address whose only job is to leave.
- **The tabs are links**, so each list is an address and `aria-current` comes free.
- **`useAddToBoard` is the search strip's add, moved out of `BoardSearch`**, and `addWords` its
  words: one of each for both surfaces, so a title cannot read differently on the wall and in the
  strip. Adding straight to a column other than Backlog — the other half of the same friend's
  feedback — landed in that hook the next day, once; see **Adding straight to a column**.
- **The invitation is a sibling of the `<label>`**, the clear button's rule. Inside it, the box's
  accessible name becomes the whole sentence and every test finding the box by name stops finding
  it — reintroduced, that failed fourteen.
- **48 a page fills the last row at 2, 3, 4, 8 and 12 across alike, and so does every multiple of
  it**, so the wall's last row stays full however many pages are loaded. `e2e/layout.spec.ts` counts the
  grid's tracks at 1440 and 390, and checks every tab stays whole and on the screen at 390 against
  one line computed from the tab's own style — a row that neither wraps nor scrolls squeezes every
  tab alike, so comparing tabs with each other would prove nothing, and the first version of that
  check did exactly that.

### From your ratings, the list made from your board

**Built 8 November 2026** (#17), the day after a look at the user's real ratings said to build it
and a workshop picked every rule and the look from what each made on screen. The plan's section
holds both rounds' tables. A fifth tab, last, whose list is yours: what IGDB calls like the games
you finished and rated 8 or more, less what is on your board, each tile saying why it is there —
*Because you rated Hollow Knight 9 and 2 more*.

**The rule is `Services/FromYourRatings.cs`**, pure and beside `IgdbRelevance`, and
`GameCatalogService.FromYourRatingsAsync` does the reading, the asking and the storing.

- **Seeds** are the titles whose **latest finished pass is rated 8 or more**: finished meaning in
  Completed, as the Stats page counts a finish, and latest by `logged_at DESC, id DESC` — one more
  of the orderings `docs/board.md` counts. A title finished twice seeds by its latest finish, so an
  8 replayed as a 6 seeds nothing. 38 of the user's 63 rated titles.
- **A seed that is a version names its original's ten**, from the `parent_game` nested in the same
  answer; one that is nobody's version names its own.
- **Left out: every title on your board, from any column, and every board title's original** —
  the same game under another id. Ten originals came back on the user's list until that rule, and
  comparing names found none it missed. A game IGDB ties to nothing on the board is offered,
  whatever it is called: a name is not a link.
- **Nothing fewer than ten people have rated**, which judges whether a game is known rather than
  whether it is good; the user would not rest the list on IGDB's scores.
- **Ordered by how many of your seeds name a game, then by how many people rated it, then by
  IGDB's id**, so the order is the same on every page. Few games are named twice, so the second
  key orders most of the list.

**Two questions, each kept under what it asked.** `GetSimilarGamesAsync` is `fields
similar_games, parent_game, parent_game.similar_games; where id = (…)` over every board title,
with no Discover filter, because a DLC on a board still brings its original's ten. Then
`GetDiscoverableAsync` asks for the games those name, with a search's fields, `Discoverable` and
`total_rating_count >= 10` inside the question — Popular now's second question with a floor. Both
go 500 ids a request, and neither asks with nothing to ask about. **The first is cached under the
board's IGDB ids and the second under the ids it named, never under a person and never the day**:
what IGDB calls similar is fixed, so a new rating re-ranks from the first answer and asks only the
second again, and an add asks both. Like every list, what is kept is IGDB's answer, and the page
shown is upserted on every view. The whole list is worked out for every page, so `next` is a place
in it and a page further down asks IGDB nothing.

**On the wire, `DiscoverListPage` gained two members the other four lists send as null.**
`seeds` is how many of your titles the list starts from, and nought is why it is empty, which the
page says in words of its own: *Nothing here yet. Finish a game and rate it 8 or more, and games
like it will show up here.* A list with seeds and nothing left to offer says *Nothing on this list
right now.*, because telling somebody with games rated 9 to go and rate one would be wrong.
`because` maps each title's media id to the titles of yours that point at it, highest rated first
and then by name: a map beside the titles rather than a field on `GameDto`, because a title is the
same `GameDto` every list and search answers with.

**On the page**, every choice picked at the #17 workshop from renders of the real Discover page
around a prototype tile, at 1440, 768 and 390 in Shelf Light and Dark
(https://claude.ai/artifact/EFhjUeA7jfruGrjG9QxG6a):

| choice | picked | against |
|---|---|---|
| the tile | **a reason under the name**, *Because you rated* and the seed rated highest in the text colour, its rating, and *and 3 more* only past one, the user's pick | *Like Wuchang: Fallen Feathers and 3 more*, the recommendation; nothing, as today |
| how far it runs | **three lines at most**, `line-clamp-3`, a ceiling and not a target | two, which cut the rating and the count on 21 of 48 tiles at 1440 |
| the tab | ***From your ratings*, last**, so Discover still opens on New releases | *For you*, *Like your favourites*, *Because you rated* |
| the line under the tabs | ***Games like the ones you finished and rated 8 or more. Those like several of them come first.*** | the first sentence alone |
| nothing rated 8 or more | **a line of its own** | the page's *Nothing on this list right now.* |

- **A list of yours is asked for afresh each time it is opened** — `yours` on its `DiscoverList`,
  and `gcTime: 0` on its query. The other lists are kept for five minutes after they are left, and
  kept that way this one went on saying nothing was rated after a rating given in the journal.
  While it is open it is never refreshed, by the wall's `staleTime: Infinity`, so an add leaves
  the title on the wall with its column on the cover rather than taking it from under the pointer.
- **The built page differs from the picked prototype by no pixel**, measured at 1440 light and
  dark, 768, and 390 light and dark, with the same reason on all 48 tiles and none cut.
- **The tabs wrap to three rows at 390px**, the fifth alone on the third: 106px where two rows were
  68px. Nothing scrolls, and `layout.spec.ts` checks every tab is whole and on the screen.

**Measured against the live API through the client, before it shipped.** The real API, with the
real IGDB client put back in place of the fake, over the user's board as the workshop saved it:
every page of both questions answered, and the list was the workshop's — the same 220 titles, the
same 38 seeds, the same reason on every tile and the same first eight, *Horizon Zero Dawn, Scarlet
Nexus, Ravenswatch*. 187 of the 220 stood in the same place, and the rest were exact ties in both
keys, which the build breaks by IGDB's id where the workshop's staging kept the order it found.

What fails quietly here:

- **Kept as the other four lists are, under the list, the day and the place, it hands one
  person's list to the next person to open the tab**, with no error, and a new rating moves nothing
  until midnight. `Two_users_with_different_seeds_get_different_lists_on_the_same_day` and
  `A_new_rating_changes_the_list_without_waiting_for_the_cache_to_expire` are red that way.
- **It reads `log_entries` twice, and each read needs the user** — what is left out and what seeds
  it. See **Scoping** in `docs/auth.md`.
- **`parent_game` asked for bare is an id, and reads as an object only when expanded.** Asked any
  other way, `IgdbGame.ParentGame` fails to read and the list is a 502.
- **The workshop measured page one.** Its longest reason there was 66 characters, at three lines.
  The longest anywhere on the user's list is 69 — *Because you rated Like a Dragon Gaiden: The Man
  Who Erased His Name 8*, at places 101 and 193 — and it fits three lines too, which
  `layout.spec.ts` now checks. **81 characters, that seed with *and 2 more*, takes four and is
  cut**; no tile on the user's list says it, and three lines was picked as a ceiling.
- **The end-to-end API pages two at a time, so a decoy that got through would wait on page two**,
  below the two titles a spec looks at. The list's spec asserts the list ends there, and dropping
  either clause of the second question only went red once it did.

### Hiding a game

**Built 13 November 2026** (#23), the day it was workshopped over the user's own list, at their
request: *"I do not like the Horizon series, so I don't want to see it as well as do some of my own
filtering that way."* An eye struck through on
a tile's cover hides that title from every Discover list, for you, until you take it back. The plan's
section holds both rounds' tables, and the renders are https://claude.ai/artifact/Fc8pVFbsoZRm8uQ7dVwy7A.

- **That one IGDB entry, never its series and never its versions**, both the user's picks over the
  recommendation. Hiding *Horizon Zero Dawn* leaves its Remastered, and *Horizon Forbidden West*,
  where they were. A series would have had to be named, and sometimes chosen: a third of the user's
  tiles were in none, and *Paper Mario* sits in *Super Mario*, 123 games. A name would have been
  wrong twice over — *Forza Horizon* is a series of its own, and *Trails Beyond the Horizon* is on
  the user's board.
- **All five lists, and never a search**, the Discover filter's reason: somebody who typed a
  title asked for it. `A_search_still_finds_a_hidden_game` pins that half.
- **Kept per account, by media id, and applied by IGDB id.** A tile carries a media id and a list
  is IGDB's answer before anything is stored, so `HiddenFromAsync` reads a person's hides back as
  the `external_id` each title was stored under. `discover_hides` is in `docs/data-model.md`.
- **Applied after the shared cache, never in the question or the key.** The four lists keep IGDB's
  answer under the list, the day and the place for everybody, so a hide there would hand one
  person's hides to the next. `A_hide_never_reaches_the_answer_everybody_shares` has your view of a
  list asked first and somebody else's after, and counts one question to IGDB: a hide in the key
  makes it two, and a hide in the question hands them yours.
- **Left out while a page is filled, in `Page`'s `keeps`**, as each list's own rules are, so a
  hidden title is passed over rather than cut from a finished page. **Every list now asks for
  twice the wall** to leave room for it; see **Load more**. `A_page_with_hides_on_it_still_holds_48`
  hides two titles on each list's first page.
- **From your ratings leaves a hide out of its ranked list before it is cut into pages**, after
  both of IGDB's answers, so neither question changes and a hide or an Undo asks IGDB nothing.
  Left out with the board instead, in what the second question asks about, every hide would be a
  question of its own, and `From_your_ratings_leaves_a_hidden_game_out_and_asks_igdb_nothing_new`
  counts them.
- **A second hide of the same game is the first**: `PUT` answers 204 either way and the hide keeps
  its place in the list, newest first. **Show again of a game not hidden is no error** either, so
  Undo pressed twice says nothing. A media id that is not a game is a 404.
- **A hide outlives an add.** A game hidden and then added from a search stays off the four
  lists, which is what the card promised, and From your ratings leaves it out as a board title
  anyway. The list of hides still offers *Show again*.
- **Settings counts them and opens their list too, since #27**: *Hidden from Discover…* under a
  Discover heading, where the board has Discover, which reverses #23's pick of the page alone; the
  reason then, *Your data* under a 900px fold, does not hold in a dialog. It reads the list under
  the page's own `hiddenKey`, and *Show again* leaves it through `forgetHidden` in
  `discover/HiddenDialog.tsx`, which both doors call, so a hide made on the page is counted in
  Settings and a game shown again from Settings leaves the page's list.

**On the page** (the look is `docs/design.md`'s, under **Hiding a game from Discover**):

- **A hide made on this visit stays where its tile was, as a card with Undo, until the page is
  left**, the user's pick, as an add leaves its tile with its column on the cover. It is the page's
  own state over the loaded wall, which is never asked for again while it is open
  (`staleTime: Infinity`), and it holds across tabs: a list loaded before the hide shows the card
  wherever it holds the game. The next visit asks the server, which leaves the game out.
- **A game hidden on an earlier visit is dropped from a wall loaded before it was**, since
  TanStack keeps a list five minutes after it is left. The server's list of hides says which.
- **`hiddenKey` is outside the walls' `['discover', …]`**, so nothing that settles the list of
  hides can set a wall asking again, and `never asks for the wall again` is red the moment one does.
- **The keyboard follows the hide.** The control pressed goes with its tile, so the page hands the
  keyboard to Undo on the card, and back to the mark after an Undo: the first button in either.
  Only when it fell with the control, so somebody who moved on before the answer came keeps their
  place. The list of hides does the same when a row goes.
- **Nothing is disabled while a hide or a show is on its way.** A button that disables itself is
  blurred by it in Firefox alone (CLAUDE.md's **What fails silently**), and none needs to be: the
  card's Undo exists only once the hide has landed and the mark only once the Undo has, so the two
  directions cannot race, and a repeat in the same direction is what the server already answers
  as the first.

### The stub

`igdb-stub.mjs` answers `/v4/popularity_primitives` for the Playing list and the three new `/games`
shapes, **parsing each clause** — the date bounds, `hypes != null`, `total_rating_count != null`,
`themes != (…)`, the sort, the offset and the limit — rather than recognising the question as a
whole. Filters run before the offset and the limit, as IGDB applies them.

- **The e2e API pages a list two at a time**, `Igdb__DiscoverListSize=2` in `playwright.config.ts`.
  At 48 every stub list would be one page and Load more would never be offered; at two, Most
  anticipated's rumour and cancellation both sit inside page one's slice, so where page two starts
  is decided by the API's rules. With the stub's offset put back to nought, both Load more specs go
  red and the other six stay green — page two arrives as page one again and the wall drops it,
  which is the silent version of the fault.
- ***Scalebound*, cancelled, with hype and no date** — the calendar would keep it and only Most
  anticipated's own rule does not. Ranked second, so the rule has to hold on page one.

- **A decoy, *Velvet Lounge***, tagged Erotic, with more hype than anything else and first place in
  the PopScore ranking — the first tile on two lists the day the filter goes missing.
- **Hype on four upcoming fixtures, and not on *Celeste 64*.** Hype feeds `IgdbRelevance`, and
  "celeste" is typed in three specs, where any would move *Celeste 64* above *Celeste*. Its absence
  also shows `hypes != null` being honoured. The whole e2e suite was run afterwards, not only the
  new spec.
- ***Half-Life 3* has hype**, as the live one does, so it is IGDB's "not out" and only the API's
  rule keeps it off Most anticipated.

**From your ratings added three things, on 8 November 2026.** `similar_games` and `parent_game`
are served **only to a question whose `fields` names them**, as IGDB answers only what is asked,
so a search and a refresh answer exactly as before; `parent_game` comes expanded with the
original's own ten when the fields say `parent_game.similar_games`, and is absent on a game that is
nobody's version. `total_rating_count >= N` is parsed and honoured with the other filters, before
the limit. And nine fixtures, 3019 to 3027, each with ratings under *Silksong*'s 502 so Most played
still opens on it, and named nowhere a spec searches:

- ***Hollow Knight* names one game of each fate**: *Dead Cells*, offered; *Velvet Lounge*, now with
  66 ratings so only the Discover filter keeps it off, as it is for the other lists; *Pixel Hike*,
  rated by four people, kept off by the floor; and *Symphony of the Night*, kept off for being the
  original of a version on the board.
- ***Castlevania Requiem*, a port**, names *Symphony of the Night* as its `parent_game`, and its
  own list names *Idle Castle Tycoon*, which the original's does not — so only asking about the
  original keeps that off.
- ***Like a Dragon Gaiden: The Man Who Erased His Name*** is the longest seed on the user's real
  list, for the layout spec's three lines.
