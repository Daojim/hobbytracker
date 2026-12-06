import { http, HttpResponse } from 'msw';
import { server } from './server';
import { authServer } from './auth';
import type { ColumnHours, LibraryItem, LibraryPage, LogStatus } from '../api/types';

/**
 * A board's worth of fixtures, and the handlers that serve them.
 *
 * The MSW server registers nothing by default and errors on an unhandled request, so a board
 * test would otherwise have to stub four column requests plus the year list before it could
 * assert anything at all. This puts that in one call and hands back what the board asked for,
 * so a test can say "Backlog was fetched once, and without a year".
 */

let nextMediaId = 1;

/** Ids auto-increment so two cards in a column cannot collide; pass one when the test cares. */
export function libraryItem(overrides: Partial<LibraryItem> = {}): LibraryItem {
  return {
    mediaId: nextMediaId++,
    title: 'Celeste',
    subtitle: null,
    coverUrl: null,
    hobby: 'games',
    currentStatus: 'Backlog',
    entryCount: 1,
    latestRating: null,
    lastActivity: null,
    lastActivityYear: null,
    completedAt: null,
    completedYear: null,
    genres: [],
    primaryGenre: null,
    lengthHours: null,
    hltbPending: false,
    seasonNumber: null,
    episodeNumber: null,

    // Nobody has asked a provider about this title, which is what a null precision means and
    // what every row that predates the release calendar carries. It reads as *released*, so a
    // fixture that says nothing about release dates stays in Backlog — which is the whole reason
    // none of the existing board specs had to learn about any of this.
    releaseDate: null,
    releaseEnd: null,
    releasePrecision: null,
    releaseStatus: null,

    latestNotePreview: null,
    latestNotePicture: null,
    latestNotePictures: 0,
    ...overrides,
  };
}

/**
 * A column with no figure to add up, which is what a header with nothing to say is handed.
 *
 * The default for every fixture, so a test that is not about hours renders a header with none —
 * exactly as it rendered before columns carried any. It names no titles, as a share's header
 * does, so a count in a test that is not about the lists stays words.
 */
export const NO_HOURS: ColumnHours = {
  length: null,
  lengthTitles: 0,
  played: null,
  playedLength: null,
  playedTitles: 0,
  withoutLength: null,
  withoutPlayed: null,
};

/**
 * A column's answer: a page of titles, and the hours its header says over the whole column.
 *
 * One builder for every handler that serves a column, because a column's answer that leaves the
 * hours out is a shape the API never sends, and a board handed one fails on the header rather
 * than on whatever the test was about.
 */
export function libraryPage(
  items: LibraryItem[],
  { total = items.length, hours = NO_HOURS }: { total?: number; hours?: ColumnHours } = {},
): LibraryPage {
  return { items, total, page: 1, pageSize: 100, hours };
}

/**
 * A column past a page (#35): `count` games named `Game 1` to `Game {count}`, top first, which a
 * board shows 100 at a time. Ids count up from `firstId` when a test names the cards it sends.
 */
export function manyGames(
  count: number,
  { firstId, status = 'Backlog' }: { firstId?: number; status?: LogStatus } = {},
): LibraryItem[] {
  return Array.from({ length: count }, (_, index) =>
    libraryItem({
      title: `Game ${index + 1}`,
      currentStatus: status,
      ...(firstId === undefined ? {} : { mediaId: firstId + index }),
    }),
  );
}

/**
 * Every move's request held until it is released, so a test reads the board the moment a move
 * is written to the cache. The answer and the refetch after it would otherwise tidy away a card
 * left where it was, which is the very thing being looked for. Call after `boardServer`, whose
 * own handler this goes in front of.
 */
export function heldMoves() {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  server.use(
    http.post('/api/library/:mediaId/status', async ({ params, request }) => {
      const { status } = (await request.json()) as { status: LogStatus };
      await released;
      return HttpResponse.json(
        libraryItem({ mediaId: Number(params['mediaId']), currentStatus: status }),
      );
    }),
  );

  return { release: () => release() };
}

export interface BoardFixture {
  columns?: Partial<Record<LogStatus, LibraryItem[]>>;

  /** What each column's header adds up. A column not named here has nothing to add up. */
  hours?: Partial<Record<LogStatus, ColumnHours>>;

  years?: number[];

  /**
   * The release calendar under the board. Empty unless a test is about it.
   *
   * Served whether or not a test asks, and that is the point of it living here: MSW registers
   * nothing by default and errors on an unhandled request, so the moment the board renders this
   * section every board test would fail — with an unhandled-request error naming a URL, rather
   * than with anything about release dates.
   */
  upcoming?: LibraryItem[];

  /**
   * Whose board this is. The handler answers with nothing for any other hobby, rather than
   * serving these rows to whoever asks: a movies board handed the games fixtures would pass a
   * test that proves nothing, and it would pass it silently.
   */
  hobby?: string;
}

export function boardServer(
  { columns = {}, hours = {}, years = [], upcoming = [], hobby = 'games' }: BoardFixture = {},
) {
  // The shell asks who is signed in the moment it mounts, and MSW refuses a request no test
  // stated. Answered here so every board test does not have to say so; call authServer(...)
  // afterwards to override it, since a later server.use wins.
  authServer();

  const listed: URL[] = [];
  // `notFinished` only when a move says so, which is a finish put back, and a finish only when a
  // move into Completed names one (#37). Every other move is recorded as it always was.
  const transitions: {
    mediaId: number;
    status: LogStatus;
    notFinished?: true;
    completedYear?: number;
    undated?: true;
  }[] = [];
  const reorders: { hobby: string; status: LogStatus; mediaIds: number[] }[] = [];

  server.use(
    http.get('/api/library/years', () => HttpResponse.json(years)),

    // The board's share link, which Settings asks after when its panel opens on a board that can
    // be shared. None, unless a test says otherwise with shareServer from test/share.ts.
    http.get('/api/share', () => HttpResponse.json(null)),

    // The games hidden from Discover, which Settings counts on a board with Discover since #27.
    // None, unless a test says otherwise with hiddenServer from test/games.ts.
    http.get('/api/games/discover/hidden', () => HttpResponse.json([])),

    // The queue (#32), which the search bar's tiles read to say *In your queue*. Empty, unless a
    // test says otherwise with queueServer from test/queue.ts or searchServer's `queue`.
    http.get('/api/games/queue', () => HttpResponse.json([])),

    // Before the bare /api/library handler, because MSW matches in order and that one would
    // otherwise swallow this path and answer a paged envelope where the calendar expects a list.
    http.get('/api/library/upcoming', ({ request }) => {
      const asked = new URL(request.url).searchParams.get('hobby');

      // Another hobby's calendar is empty rather than this one's, for the reason the column
      // handler below says: fixtures served to whoever asks make a test pass on nothing.
      return HttpResponse.json(asked !== null && asked !== hobby ? [] : upcoming);
    }),

    http.get('/api/library', ({ request }) => {
      const url = new URL(request.url);
      listed.push(url);

      const status = url.searchParams.get('status') as LogStatus | null;
      const asked = url.searchParams.get('hobby');

      // A board other than this fixture's is empty, not unhandled. The API really would answer
      // an empty page for a hobby you have logged nothing in, and answering these rows instead
      // would let a movies test assert its way to green on games fixtures.
      const theirs = asked !== null && asked !== hobby;
      const items = theirs ? [] : ((status === null ? undefined : columns[status]) ?? []);

      // Paged as the API pages, when a page size is asked for: a column of 101 answers 100 and
      // says there are 101, and the 101st is on page 2. Without this a fixture over a page long
      // hands the whole column to a reader that only asked for one page, and a reader that never
      // asks for the second passes.
      const pageSize = Number(url.searchParams.get('pageSize') ?? items.length);
      const page = Number(url.searchParams.get('page') ?? 1);
      const shown = pageSize > 0 ? items.slice((page - 1) * pageSize, page * pageSize) : items;

      return HttpResponse.json({
        ...libraryPage(shown, {
          total: items.length,
          hours: theirs || status === null ? NO_HOURS : (hours[status] ?? NO_HOURS),
        }),
        page,
        pageSize: pageSize > 0 ? pageSize : 100,
      });
    }),

    http.post('/api/library/:mediaId/status', async ({ params, request }) => {
      const { status, notFinished, completedYear, undated } = (await request.json()) as {
        status: LogStatus;
        notFinished?: boolean;
        completedYear?: number;
        undated?: boolean;
      };
      const mediaId = Number(params['mediaId']);
      transitions.push({
        mediaId,
        status,
        ...(notFinished === true ? { notFinished } : {}),
        ...(completedYear !== undefined ? { completedYear } : {}),
        ...(undated === true ? { undated } : {}),
      });

      return HttpResponse.json(libraryItem({ mediaId, currentStatus: status }));
    }),

    http.put('/api/library/order', async ({ request }) => {
      reorders.push((await request.json()) as (typeof reorders)[number]);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return {
    listed,
    transitions,
    reorders,
    /** Every request made for one column, in order, as query strings. */
    queriesFor: (status: LogStatus) =>
      listed.filter((url) => url.searchParams.get('status') === status).map((url) => url.searchParams),
  };
}
