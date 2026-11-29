import { apiJson, apiVoid } from './client';
import type { DiscoverListPage, Game, GameDetail, GameReviews, HiddenTitle, PastedLineDto } from './types';

/**
 * Searching hits IGDB on every call by design — the debounce lives here, in the client, not in a
 * cache on the server. Every result is upserted into the catalog as a side effect, which is how a
 * game gets an id that `POST /api/log-entries` can point at.
 */
export function searchGames(search: string, limit?: number): Promise<Game[]> {
  // A bare array, not a PagedResult: the order is IGDB's relevance ranking, which the database
  // cannot reproduce. Do not sort what comes back.
  return apiJson<Game[]>('/api/games', { query: { search, limit } });
}

/**
 * A page of one of the Discover page's lists: what IGDB would show somebody who has not typed
 * anything, from a place in it — `0`, then whatever `next` the page before said.
 *
 * Like a search, every title comes back already in the catalogue, so its id is one a log entry
 * can point at — and like a search, the order is IGDB's and must not be re-sorted.
 */
export function discoverGames(list: string, from: number): Promise<DiscoverListPage<Game>> {
  return apiJson<DiscoverListPage<Game>>(`/api/games/discover/${encodeURIComponent(list)}`, {
    query: { from },
  });
}

/**
 * The games you hid from Discover, the newest hide first: what the page's *1 hidden* counts and
 * the list it opens draws. Every list already leaves these out on the server.
 */
export function hiddenFromDiscover(): Promise<HiddenTitle[]> {
  return apiJson<HiddenTitle[]>('/api/games/discover/hidden');
}

/**
 * Hides a game from every Discover list, for you, until you take it back: that one entry, never
 * its series or its versions, and never out of a search. A second hide is the first, so this
 * answers the same whether or not the game was hidden already.
 */
export function hideFromDiscover(mediaId: number): Promise<void> {
  return apiVoid(`/api/games/discover/hidden/${mediaId}`, { method: 'PUT' });
}

/** Takes a hide back: a hidden tile's *Undo*, and *Show again* in the list. */
export function showOnDiscover(mediaId: number): Promise<void> {
  return apiVoid(`/api/games/discover/hidden/${mediaId}`, { method: 'DELETE' });
}

/**
 * The games in your queue (#32), in the order they went in, each as a search answers it.
 */
export function queuedGames(): Promise<Game[]> {
  return apiJson<Game[]>('/api/games/queue');
}

/**
 * Puts a game at the bottom of your queue, and not on your board. A second put is the first and
 * keeps its place, so this answers the same whether or not it was queued already.
 */
export function putInQueue(mediaId: number): Promise<void> {
  return apiVoid(`/api/games/queue/${mediaId}`, { method: 'PUT' });
}

/** Takes a game out of your queue, whether or not it was in it. */
export function takeOutOfQueue(mediaId: number): Promise<void> {
  return apiVoid(`/api/games/queue/${mediaId}`, { method: 'DELETE' });
}

/**
 * What a line pasted into the queue's box matches: its words searched as the strip searches them,
 * with IGDB's other names, the answers kept as a search keeps them, and the line held against them
 * on the server. One line a request; the box sends them one after another.
 */
export function matchGameLine(line: string): Promise<PastedLineDto<Game>> {
  return apiJson<PastedLineDto<Game>>('/api/games/match', { query: { line } });
}

/** One stored game plus everything logged against it, in a single request. */
export function getGame(id: number): Promise<GameDetail> {
  return apiJson<GameDetail>(`/api/games/${id}`);
}

/**
 * Chooses which genre stands for a game on the board, or clears the choice with a null.
 *
 * Against the game, not against a pass: what kind of game something is does not change between
 * playthroughs the way the platform you played it on does. The server accepts any string, so a
 * genre stays valid after IGDB stops listing it — the platform rule, for the platform reason.
 */
export function setGameGenre(mediaId: number, genre: string | null): Promise<GameDetail> {
  return apiJson<GameDetail>(`/api/games/${mediaId}/genre`, {
    method: 'PUT',
    body: { genre },
  });
}

/**
 * Names the HowLongToBeat entry for a title by hand, or takes the pin back with a null.
 *
 * The only correction the feature offers, and enough for both ways of being wrong: a match that
 * found the wrong game and one that found nothing are both fixed by saying which id is right.
 * Unlike typed-in hours it survives the next backfill, because a stored id is what every later
 * refresh fetches instead of matching again.
 *
 * Unusually for this client, the request is worth waiting on: the server fetches HowLongToBeat
 * there and then, so an id it does not know comes back as a 400 naming it rather than as a pin
 * that quietly answers nothing. The game that comes back already carries the new numbers.
 */
export function setGameHltbId(mediaId: number, hltbId: number | null): Promise<GameDetail> {
  return apiJson<GameDetail>(`/api/games/${mediaId}/hltb`, {
    method: 'PUT',
    body: { hltbId },
  });
}

/**
 * Asks HowLongToBeat about a title again, there and then: its stored id fetched, or its name
 * searched for and matched when it has none — the lookup the worker runs.
 *
 * For a game matched before it came out, which HowLongToBeat listed with no times and nothing
 * asked about again. Worth waiting on, as the pin is, and it answers the same way: the game as
 * it now reads. An id HowLongToBeat no longer has is a 409 naming it, because the figures it had
 * are kept and a success would claim a check that found nothing of the sort.
 */
export function refreshGameHltb(mediaId: number): Promise<GameDetail> {
  return apiJson<GameDetail>(`/api/games/${mediaId}/hltb/refresh`, { method: 'POST' });
}

/**
 * What OpenCritic's critics and Steam's players say about a game, and which page each was read
 * from. The first time any journal asks, this is what finds the two pages; after that it is the
 * verdicts, kept a day by the server under each provider's own id.
 *
 * A 200 whichever provider is unhappy: one that cannot be read leaves its half empty, and its row
 * is the link alone.
 */
export function getGameReviews(mediaId: number): Promise<GameReviews> {
  return apiJson<GameReviews>(`/api/games/${mediaId}/reviews`);
}

/**
 * Pins OpenCritic's number for a game by hand, or takes the pin back with a null — which sends the
 * game to be looked for again.
 *
 * Worth waiting on, as the HowLongToBeat pin is: with a key on the server the number is checked
 * against OpenCritic there and then, and one it does not know is a 400 naming it. Without one it
 * is kept as typed.
 */
export function setGameOpenCriticId(mediaId: number, openCriticId: number | null): Promise<GameDetail> {
  return apiJson<GameDetail>(`/api/games/${mediaId}/opencritic`, {
    method: 'PUT',
    body: { openCriticId },
  });
}
