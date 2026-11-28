import type { LibrarySort, LogStatus } from '../api/types';

/**
 * The API caps a page at 100. A column asks for pages that long, so it is not silently cut off at
 * 25, and for the next one a press of Load more (#35).
 */
export const COLUMN_PAGE_SIZE = 100;

/**
 * Every column in the order it was put in by hand, which is how a board opens — yours, and a
 * share of somebody's, where the same order is called Board order.
 */
export const ALL_MANUAL: Readonly<Record<LogStatus, LibrarySort>> = {
  Backlog: 'manual',
  InProgress: 'manual',
  OnHold: 'manual',
  Completed: 'manual',
  Dropped: 'manual',
};

/**
 * One cache entry per column *view*.
 *
 * The sort and the year are part of the key, not just of the request. Leaving them out was fine
 * while nothing varied, but with a per-column sort it would serve the previous ordering from
 * cache and only correct itself on the next refetch — a board that shows one order and claims
 * another.
 *
 * The entry holds every page of the view loaded so far since #35, an infinite query's pages
 * rather than one answer; `board/columnPages.ts` is how every reader and writer reaches them.
 */
export const columnKey = (
  hobby: string,
  status: LogStatus,
  sort: LibrarySort,
  year: number | undefined,
) => ['library', hobby, status, { sort, year }] as const;

/**
 * One column's every title, for the picker — a column on the board is the pages of it a reader
 * has loaded.
 *
 * **Under the column's own prefix on purpose.** A move settles `['library', hobby, from]` and
 * `['library', hobby, to]`, and an add, a remove or a drawer write settles `['library', hobby]`, so
 * every one of them reaches this without naming it, where a key of its own would have been one
 * more thing each of them had to remember. A move also *removes* the column's views nobody is
 * looking at, which takes this with them while the picker is shut: it is read afresh each time it
 * opens.
 */
export const wholeColumnKey = (hobby: string, status: LogStatus) =>
  ['library', hobby, status, 'whole'] as const;

/**
 * The year applies to every column except Backlog and On Hold.
 *
 * Kept in one place because the column's request and the drag's cache key must agree about it:
 * if they drift, a drag writes into a cache entry the column is not reading.
 *
 * Backlog is exempt rather than filtered. Both of its timestamps are cleared by the rule that
 * puts a title there, so it belongs to no year and a year would empty it on every choice — and
 * the queue is what you drag out of while reading a past year.
 *
 * On Hold is exempt for the second half of that reason alone. A paused title does carry a start,
 * so the data could answer "paused in 2019" — but the column is a list you come back to, and
 * narrowed on its start it would lose everything paused since last year the first time anything
 * was logged in a new one, because the board opens on the latest year there is.
 *
 * The server holds the other half of this rule, deciding which date each column answers with;
 * see `LibraryService.InYear`, whose default arm would answer "either date" for a status left
 * out of it.
 */
export const yearFor = (status: LogStatus, year: number | undefined) =>
  status === 'Backlog' || status === 'OnHold' ? undefined : year;

/**
 * The years the picker offers.
 *
 * Spelled here with the others because it is written to as well as read: a transition stamps
 * started_at or completed_at, which is what this list is derived from, so a drag can bring a
 * year into existence that the picker does not yet know about.
 */
export const yearsKey = (hobby: string) => ['library', hobby, 'years'] as const;

/**
 * One title's journal: the title and every pass logged against it, as its hobby's detail
 * endpoint answers it.
 *
 * Here rather than in `journal/` because the board writes to it as well as reads it — a drag
 * stamps `started_at` and can insert a whole new entry, so the drawer's copy has to be dropped
 * when one lands. Spelled in one place for the same reason `columnKey` is: two hooks holding
 * the same key by hand is how one of them quietly stops matching.
 *
 * Keyed on the hobby as well as the id, because the id alone is not unique across them: media
 * ids are handed out by one sequence, so `media` 14 is a game or a film but never both — yet
 * the *responses* differ in shape, and two hobbies' detail endpoints sharing a cache entry is
 * the kind of thing that goes wrong once and is then very hard to see. It also lets a hobby's
 * whole journal cache be dropped with the `['media', hobby]` prefix.
 */
export const mediaKey = (hobby: string, mediaId: number) => ['media', hobby, mediaId] as const;

/**
 * What OpenCritic and Steam say about one title, asked for the two pages the journal holds.
 *
 * **The pages are in the key**, so a pin, or a first look finding them, is a new question rather
 * than an answer to invalidate: the drawer reads the title again, the key moves, and the rows say
 * `…` until the new answer comes. An answer is only ever drawn beside the pages it was asked for.
 *
 * **Not under `['media', ...]` and not under `['library', ...]`**, though it is about the title the
 * journal holds: every write of a pass settles {@link mediaKey}, and under it each autosave would ask
 * OpenCritic and Steam again about a game whose pages it did not touch. Nothing on a board shows a
 * review, so nothing on a board settles this.
 */
export const reviewsKey = (
  hobby: string,
  mediaId: number,
  pages: { openCriticId: number | null; steamAppId: number | null },
) => ['reviews', hobby, mediaId, { openCriticId: pages.openCriticId, steamAppId: pages.steamAppId }] as const;

/**
 * The release calendar under the board — the Backlog entries whose title is not out yet.
 *
 * `'upcoming'` sits where a `LogStatus` sits, beside `'years'` and the tiles' `'statuses'`.
 * That placement is what makes it reachable from the `['library', hobby]` prefix, which is the
 * invalidation an add, a remove and a drawer write all use — and unreachable from
 * `['library', hobby, from]`, the narrower one a move settles with.
 *
 * **So a move has to name it, and that is easy to miss.** A card's menu can move a title out of
 * Backlog and back, and the calendar is the other half of that column: settle only the two
 * column keys and the section goes on showing a title that is no longer waiting, until
 * something unrelated happens to refetch. `'years'` needs naming for the same reason and for
 * the same lack of a shared prefix.
 */
export const upcomingKey = (hobby: string) => ['library', hobby, 'upcoming'] as const;

/**
 * Every title on a hobby's board and the column each is in — how a tile knows whether to offer
 * its add, and what to say instead: *Completed*, *Playing*, *Coming soon*.
 *
 * Under `['library', hobby]`, so an add, a remove and a drawer write — which all invalidate that
 * prefix — keep it true. Spelled here because two surfaces read it, the search strip and the
 * Discover page: two hooks holding the same key by hand is how one of them quietly stops matching.
 *
 * **A move has to name it**, and it did not have to while this held ids alone: a move never
 * changes whether a title is on the board, and it does change which column it is in. It sits
 * where a status sits, beside `'years'` and `'upcoming'`, so the two column prefixes a move
 * settles with do not reach it — and the strip above the board would go on naming the column a
 * card had just left.
 */
export const libraryStatusesKey = (hobby: string) => ['library', hobby, 'statuses'] as const;

/**
 * The notes on a hobby's board that a search found.
 *
 * Under `['library', hobby]`, so everything that changes what a note says or whether it is there
 * settles it without naming it: writing, rewriting or deleting a note, a write in the drawer, and
 * a title taken off the board with its notes. All of them invalidate that prefix. The results sit
 * under the journal while it is open, so a note corrected there is corrected in them.
 *
 * **A move does not need to name it**, unlike `'statuses'`: a result shows a note, its date and
 * its title, and moving a title to another column changes none of them.
 */
export const noteSearchKey = (hobby: string, query: string) =>
  ['library', hobby, 'notes', query] as const;

/**
 * One of the Discover page's lists.
 *
 * Not under `['library', ...]`, because it is the provider's catalogue rather than anybody's
 * board: adding a title changes nothing in the list itself. Whether a tile says it is on your
 * board, and where, comes from {@link libraryStatusesKey}.
 */
export const discoverKey = (hobby: string, list: string) => ['discover', hobby, list] as const;

/**
 * The games you hid from a hobby's Discover page: what *1 hidden* counts, and the list it opens.
 *
 * **Not under `['discover', hobby, …]`**, where the walls are, so nothing that settles it can set a
 * wall asking again: a card left by a hide stays where its tile was only while the wall under it
 * is the one that was loaded. And not under `['library', …]`, because a hide is not on the board,
 * and nothing that changes the board changes what is hidden.
 */
export const hiddenKey = (hobby: string) => ['hidden', hobby] as const;

/**
 * A board's queue (#32): the titles waiting to go on it, in the order they went in. Outside
 * `'library'`, as Discover's hides are, because nothing on the board changes it — a title added
 * from a tile stays queued until its add from the queue answers that it is on the board already —
 * and a search's tile reads it to say *In your queue*. What the queue's adds change on the board
 * they settle under `['library', hobby]`, as a tile's add does.
 */
export const queueKey = (hobby: string) => ['queue', hobby] as const;

/**
 * A year of one hobby on the Stats page, `undefined` for every year.
 *
 * **Not under `['library', ...]`, and every write that can change a finish settles it by name**,
 * through `settleStats` in `board/settle.ts`: a move, a pass written in the journal, an add and a
 * title taken off the board. Until #25 this said nothing on the board need settle it, because a
 * page mounting refetches anything stale — "at the default stale time of nought". The app's stale
 * time is 30 seconds, so a move made within 30 seconds of leaving the page was missing from it on
 * the way back. And since #25 the journal opens over the page itself.
 */
export const statsKey = (hobby: string, year: number | undefined) =>
  ['stats', hobby, { year }] as const;

/** Every answer the Stats page holds for one hobby: each year's, and the years. */
export const allStatsKey = (hobby: string) => ['stats', hobby] as const;

/** The years the Stats page offers. See `statsYears` for why they are not the board's. */
export const statsYearsKey = (hobby: string) => ['stats', hobby, 'years'] as const;

/**
 * Your board's share link, as Settings shows it — or null, which is "No link yet".
 *
 * Not under `['library', ...]`: nothing on the board changes it, and it changes nothing on the
 * board. The dialog's writes settle it themselves.
 */
export const shareKey = (hobby: string) => ['share', hobby] as const;

/**
 * Everything a share answers, under its token, and nothing under `['library', ...]`.
 *
 * A share is somebody else's board read by its link, so nothing you do on your own board settles
 * it, and nothing it reads can land in your board's cache: an owner opening their own link in the
 * tab they work in reads the share's answers, which leave out the note your cards carry, and
 * those must never be what your board draws. The shape after the token is the board's, so each
 * reads as its counterpart does.
 */
export const sharedKey = (token: string) => ['shared', token] as const;

export const sharedColumnKey = (
  token: string,
  status: LogStatus,
  sort: LibrarySort,
  year: number | undefined,
) => ['shared', token, status, { sort, year }] as const;

export const sharedYearsKey = (token: string) => ['shared', token, 'years'] as const;

export const sharedUpcomingKey = (token: string) => ['shared', token, 'upcoming'] as const;

export const sharedStatsKey = (token: string, year: number | undefined) =>
  ['shared', token, 'stats', { year }] as const;

export const sharedStatsYearsKey = (token: string) => ['shared', token, 'stats', 'years'] as const;
