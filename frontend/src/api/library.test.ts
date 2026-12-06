import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../test/server';
import {
  activityYears,
  addToBoard,
  libraryStatuses,
  listColumn,
  reorderColumn,
  transition,
  wholeColumn,
} from './library';
import type { LibraryItem, PagedResult } from './types';

const item: LibraryItem = {
  mediaId: 14,
  title: 'Celeste',
  subtitle: null,
  coverUrl: null,
  hobby: 'games',
  currentStatus: 'InProgress',
  entryCount: 2,
  latestRating: null,
  lastActivity: '2026-08-21T01:30:00+00:00',
  lastActivityYear: null,
  completedAt: null,
  completedYear: null,
  genres: [],
  primaryGenre: null,
  lengthHours: null,
  hltbPending: false,
  seasonNumber: null,
  episodeNumber: null,
  releaseDate: null,
  releaseEnd: null,
  releasePrecision: null,
  releaseStatus: null,
  latestNotePreview: null,
  latestNotePicture: null,
  latestNotePictures: 0,
};

const page: PagedResult<LibraryItem> = { items: [item], total: 1, page: 1, pageSize: 25 };

/** Captures the URL the client actually asked for. */
function capture(
  method: 'get' | 'post' | 'put',
  path: string,
  body: Parameters<typeof HttpResponse.json>[0],
  status = 200,
) {
  const seen: { url?: string; body?: unknown } = {};
  server.use(
    http[method](path, async ({ request }) => {
      seen.url = new URL(request.url).search;
      if (method !== 'get') {
        seen.body = await request.json();
      }
      return status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json(body);
    }),
  );
  return seen;
}

describe('listColumn', () => {
  it('asks for one column of one hobby', async () => {
    const seen = capture('get', '/api/library', page);

    await expect(listColumn({ hobby: 'games', status: 'InProgress' })).resolves.toEqual(page);

    const query = new URLSearchParams(seen.url);
    expect(query.get('hobby')).toBe('games');
    expect(query.get('status')).toBe('InProgress');
  });

  it('sends a year only when one is given', async () => {
    // The year picker sits above the Completed column alone; Backlog and Playing ignore it, and
    // they do that by simply not asking.
    const withoutYear = capture('get', '/api/library', page);
    await listColumn({ hobby: 'games', status: 'Backlog' });
    expect(new URLSearchParams(withoutYear.url).has('year')).toBe(false);

    const withYear = capture('get', '/api/library', page);
    await listColumn({ hobby: 'games', status: 'Completed', year: 2026 });
    expect(new URLSearchParams(withYear.url).get('year')).toBe('2026');
  });

  it('passes the sort through', async () => {
    const seen = capture('get', '/api/library', page);

    await listColumn({ hobby: 'games', status: 'Backlog', sort: 'title' });

    expect(new URLSearchParams(seen.url).get('sort')).toBe('title');
  });
});

describe('activityYears', () => {
  it('returns the years, newest first, as the API ordered them', async () => {
    const seen = capture('get', '/api/library/years', [2026, 2024]);

    await expect(activityYears('games')).resolves.toEqual([2026, 2024]);
    expect(new URLSearchParams(seen.url).get('hobby')).toBe('games');
  });
});

describe('transition', () => {
  it('names the target column and nothing else', async () => {
    // Which entry moves, and which timestamps get set, is the server's decision. A client that
    // sent dates would be guessing at rules it does not own.
    const seen = capture('post', '/api/library/14/status', item);

    await expect(transition(14, 'Completed')).resolves.toEqual(item);
    expect(seen.body).toEqual({ status: 'Completed' });
  });

  it('says a finish never happened only when it is told so', async () => {
    // One thing more a move can say, and only about a finished pass. Every other move is the
    // request it always was, so the flag is left off rather than sent false.
    const seen = capture('post', '/api/library/14/status', item);

    await transition(14, 'InProgress', { notFinished: true });
    expect(seen.body).toEqual({ status: 'InProgress', notFinished: true });
  });

  it('names the finish a move into Completed was told, as an add names one', async () => {
    // #37: the board's bar asks #24's question once for a selection. A year is sent as the year it
    // is, and saying nothing is today, so the first body above is still what Today sends.
    const seen = capture('post', '/api/library/14/status', item);

    await transition(14, 'Completed', { finish: { completedYear: 2019 } });
    expect(seen.body).toEqual({ status: 'Completed', completedYear: 2019 });
  });

  it('says when a move into Completed has no date to name', async () => {
    const seen = capture('post', '/api/library/14/status', item);

    await transition(14, 'Completed', { finish: { undated: true } });
    expect(seen.body).toEqual({ status: 'Completed', undated: true });
  });
});

describe('addToBoard', () => {
  it('names the column and nothing else', async () => {
    // A move's rule, for the same reason: which dates the first pass carries is the server's to
    // decide, and a client that sent a start would be guessing at a rule it does not own.
    const seen: { url?: string; body?: unknown } = {};
    server.use(
      http.post('/api/library/:mediaId', async ({ request }) => {
        seen.url = new URL(request.url).pathname;
        seen.body = await request.json();
        return HttpResponse.json({ ...item, currentStatus: 'Completed' }, { status: 201 });
      }),
    );

    await expect(addToBoard(14, 'Completed')).resolves.toEqual({
      ...item,
      currentStatus: 'Completed',
    });
    expect(seen.url).toBe('/api/library/14');
    expect(seen.body).toEqual({ status: 'Completed' });
  });

  it('names the finish the check mark was told, and the hours it took', async () => {
    // #24: the ✓ asks when. A year is sent as the year it is, and saying nothing is today, by the
    // drag's rule, so the body above is still what an answer of Today sends.
    const seen = capture('post', '/api/library/14', { ...item, currentStatus: 'Completed' }, 201);

    await addToBoard(14, 'Completed', { completedYear: 2019, hoursPlayed: 42.5 });

    expect(seen.body).toEqual({ status: 'Completed', completedYear: 2019, hoursPlayed: 42.5 });
  });

  it('says when there is no date to name', async () => {
    // I don't remember: a finish with no date at all, which is not today and not a year.
    const seen = capture('post', '/api/library/14', { ...item, currentStatus: 'Completed' }, 201);

    await addToBoard(14, 'Completed', { undated: true });

    expect(seen.body).toEqual({ status: 'Completed', undated: true });
  });
});

describe('reorderColumn', () => {
  it('sends the whole column, top first', async () => {
    // Not a move-and-index: sending the full order is idempotent and has no off-by-one to get
    // wrong, and ids that have since left the column are ignored rather than rejected.
    const seen = capture('put', '/api/library/order', null, 204);

    await expect(
      reorderColumn({ hobby: 'games', status: 'Backlog', mediaIds: [3, 1, 2] }),
    ).resolves.toBeUndefined();

    expect(seen.body).toEqual({ hobby: 'games', status: 'Backlog', mediaIds: [3, 1, 2] });
  });
});

describe('libraryStatuses', () => {
  it('walks every page, because a capped answer would offer to add a title twice', async () => {
    const pages: URLSearchParams[] = [];
    server.use(
      http.get('/api/library', ({ request }) => {
        const query = new URL(request.url).searchParams;
        pages.push(query);

        const items =
          query.get('page') === '1'
            ? Array.from({ length: 100 }, (_, index) => ({ ...item, mediaId: index + 1 }))
            : [{ ...item, mediaId: 101 }];

        return HttpResponse.json({ items, total: 101, page: 1, pageSize: 100 });
      }),
    );

    await expect(libraryStatuses('games')).resolves.toHaveLength(101);
    expect(pages.map((query) => query.get('page'))).toEqual(['1', '2']);
  });

  it('stops as soon as it has them all', async () => {
    const seen = capture('get', '/api/library', page);

    await expect(libraryStatuses('games')).resolves.toEqual([
      { mediaId: 14, status: 'InProgress' },
    ]);
    expect(new URLSearchParams(seen.url).get('hobby')).toBe('games');
  });

  it('keeps which column each title is in, which the rows carry anyway', async () => {
    // What lets a tile say "Completed" rather than "On your board". No request of its own:
    // every row the walk already reads has its column on it.
    server.use(
      http.get('/api/library', () =>
        HttpResponse.json({
          items: [
            { ...item, mediaId: 1, currentStatus: 'Backlog' },
            { ...item, mediaId: 2, currentStatus: 'Dropped' },
          ],
          total: 2,
          page: 1,
          pageSize: 100,
        }),
      ),
    );

    await expect(libraryStatuses('games')).resolves.toEqual([
      { mediaId: 1, status: 'Backlog' },
      { mediaId: 2, status: 'Dropped' },
    ]);
  });
});

describe('wholeColumn', () => {
  it('walks one column to its end, because the picker must be able to land on the 101st', async () => {
    const pages: URLSearchParams[] = [];
    server.use(
      http.get('/api/library', ({ request }) => {
        const query = new URL(request.url).searchParams;
        pages.push(query);

        const items =
          query.get('page') === '1'
            ? Array.from({ length: 100 }, (_, index) => ({ ...item, mediaId: index + 1 }))
            : [{ ...item, mediaId: 101, title: 'The last one' }];

        return HttpResponse.json({ ...page, items, total: 101, pageSize: 100, hours: null });
      }),
    );

    const titles = await wholeColumn('games', 'Backlog');

    expect(titles).toHaveLength(101);
    expect(titles.at(-1)?.title).toBe('The last one');
    expect(pages.map((query) => query.get('page'))).toEqual(['1', '2']);
    // One column, of one board, in the order you put it in.
    expect(pages[0]?.get('status')).toBe('Backlog');
    expect(pages[0]?.get('hobby')).toBe('games');
    expect(pages[0]?.get('pageSize')).toBe('100');
    expect(pages[0]?.get('sort')).toBe('manual');
  });

  it('asks once for a column that fits on a page', async () => {
    const seen = capture('get', '/api/library', page);

    await expect(wholeColumn('games', 'Backlog')).resolves.toEqual([item]);
    expect(new URLSearchParams(seen.url).get('page')).toBe('1');
  });
});
