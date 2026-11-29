import { http, HttpResponse } from 'msw';
import { server } from './server';
import { game } from './games';
import { libraryItem, libraryPage } from './library';
import type { Game, LogStatus, PasteOutcome, PastedLineDto } from '../api/types';

/** A line's answer: what the server matched, a status to fail with, or a promise to hold it on. */
type LineAnswer = PastedLineDto<Game> | number | Promise<PastedLineDto<Game> | number>;

export interface QueueFixture {
  /** The games queued already, in the queue's order. */
  queue?: Game[];
  /** What each pasted line matches, by the line as it is sent. A line not named finds nothing. */
  lines?: Record<string, LineAnswer>;
  /** Titles on your board already, and their columns. */
  library?: { mediaId: number; status: LogStatus }[];
  /** Every game a line or a tile can name, so a put can answer with it. */
  games?: Game[];
  /** Media ids whose add answers that the title is on your board already, and in which column. */
  onBoardMeanwhile?: Record<number, LogStatus>;
  /** Media ids whose add fails with a 500 the first time it is sent. */
  failsOnce?: number[];
  /** Media ids whose add is held until the promise settles. */
  holdAdds?: Record<number, Promise<void>>;
  /** Holds the board's titles until the promise settles. */
  holdLibrary?: Promise<void>;
}

/** A pasted line's answer, as `GET /api/games/match` sends it. */
export function pasted(outcome: PasteOutcome, found: Game | null, choices: Game[] = []): PastedLineDto<Game> {
  return { outcome, found, choices };
}

/** A queued game with a year and IGDB's short names, as the queue's rows read them. */
export function queuedGame(
  id: number,
  title: string,
  year: number | null,
  platformShortNames: string[],
  overrides: Partial<Game> = {},
): Game {
  return game({
    id,
    title,
    externalId: String(id),
    releaseDate: year === null ? null : `${year}-06-01`,
    releasePrecision: year === null ? null : 'Day',
    // The full names a search sends beside them, which the queue shows only where there are no
    // short ones: a line that printed these would read wrongly.
    platforms: ['A platform IGDB names in full'],
    platformShortNames,
    ...overrides,
  });
}

/**
 * The queue's page as the API behaves (#32): the queue kept in its order, a put at the bottom and
 * a second put where it was, a take-out by id; the paste's question a line at a time; the library
 * the page reads to say where a title is; and the board's add, which a title already there answers
 * with a 409, joining the library as an add does.
 *
 * Records what was asked in order, and the most requests of a kind ever in flight at once, which is
 * how a test says "one after another" rather than trusting the order alone.
 */
export function queueServer({
  queue = [],
  lines = {},
  library = [],
  games = [],
  onBoardMeanwhile = {},
  failsOnce = [],
  holdAdds = {},
  holdLibrary,
}: QueueFixture = {}) {
  const queued = [...queue];
  const onBoard = [...library];
  const known = new Map([...queue, ...games].map((title) => [title.id, title]));
  const failing = new Set(failsOnce);

  const asked: string[] = [];
  const puts: number[] = [];
  const takeOuts: number[] = [];
  const adds: { mediaId: number; body: Record<string, unknown> }[] = [];
  const flight = { lines: 0, mostLines: 0, adds: 0, mostAdds: 0 };

  for (const answer of Object.values(lines)) {
    if (typeof answer === 'object' && answer !== null && 'outcome' in answer) {
      for (const title of [answer.found, ...answer.choices]) {
        if (title !== null) known.set(title.id, title);
      }
    }
  }

  const problem = (status: number, detail: string) =>
    HttpResponse.json({ title: 'Problem', detail, status }, { status });

  server.use(
    http.get('/api/games/queue', () => HttpResponse.json(queued)),

    http.put('/api/games/queue/:mediaId', ({ params }) => {
      const mediaId = Number(params['mediaId']);
      puts.push(mediaId);
      const title = known.get(mediaId);
      if (title === undefined) return problem(404, 'Not found.');
      if (!queued.some((entry) => entry.id === mediaId)) queued.push(title);
      return new HttpResponse(null, { status: 204 });
    }),

    http.delete('/api/games/queue/:mediaId', ({ params }) => {
      const mediaId = Number(params['mediaId']);
      takeOuts.push(mediaId);
      const at = queued.findIndex((entry) => entry.id === mediaId);
      if (at >= 0) queued.splice(at, 1);
      return new HttpResponse(null, { status: 204 });
    }),

    http.get('/api/games/match', async ({ request }) => {
      const line = new URL(request.url).searchParams.get('line') ?? '';
      asked.push(line);
      flight.lines += 1;
      flight.mostLines = Math.max(flight.mostLines, flight.lines);

      try {
        const answer = await (lines[line] ?? pasted('NotFound', null));
        if (typeof answer === 'number') {
          return problem(answer, 'IGDB could not be reached or rejected the request. Please try again shortly.');
        }
        // What a held or later answer names is a title a put can name, as a search upserts it.
        for (const title of [answer.found, ...answer.choices]) {
          if (title !== null) known.set(title.id, title);
        }
        return HttpResponse.json(answer);
      } finally {
        flight.lines -= 1;
      }
    }),

    http.get('/api/library', async () => {
      await holdLibrary;
      return HttpResponse.json(
        libraryPage(onBoard.map(({ mediaId, status }) => libraryItem({ mediaId, currentStatus: status }))),
      );
    }),

    http.post('/api/library/:mediaId', async ({ params, request }) => {
      const mediaId = Number(params['mediaId']);
      const body = (await request.json()) as { status: LogStatus } & Record<string, unknown>;
      adds.push({ mediaId, body });
      flight.adds += 1;
      flight.mostAdds = Math.max(flight.mostAdds, flight.adds);

      try {
        await holdAdds[mediaId];

        if (failing.has(mediaId)) {
          failing.delete(mediaId);
          return problem(500, 'An error occurred while processing your request.');
        }

        const meanwhile = onBoardMeanwhile[mediaId];
        if (meanwhile !== undefined && !onBoard.some((title) => title.mediaId === mediaId)) {
          onBoard.push({ mediaId, status: meanwhile });
        }

        if (onBoard.some((title) => title.mediaId === mediaId)) {
          return problem(409, 'That title is already on your board.');
        }

        onBoard.push({ mediaId, status: body.status });
        return HttpResponse.json(libraryItem({ mediaId, currentStatus: body.status }), { status: 201 });
      } finally {
        flight.adds -= 1;
      }
    }),
  );

  return { asked, puts, takeOuts, adds, flight, queued };
}
