# Adding a hobby

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

Books are on hold and whether music is built at all is undecided, so neither is picked up until
the user says (decided 1 November 2026). Either would be a sibling detail table deriving from
`Media`, plus its source integration: the `source_lu` row with the client, and a file in
`frontend/src/hobbies/`. This is the checklist. **Every word a hobby owns lives in its one file in
`frontend/src/hobbies/`, and nothing ever branches on the slug** — CLAUDE.md's **Settled**.

## What a fifth hobby has to do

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

**A second provider for an existing hobby needs a source row of its own**, as a new hobby does:
TMDB numbers films and shows separately, so one shared row made film 1396 and show 1396 the same
row. See `docs/tv-tmdb.md`.

**Two things about the platform are worth not rediscovering**, and they are in `docs/board.md`:
`BoardPositions.TopOfColumnAsync` is scoped to `(status, user)` and not to hobby, and a title's
entries are ordered `logged_at DESC, id DESC` at ten call sites with no shared helper.
