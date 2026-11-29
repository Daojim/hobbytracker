import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import type { QueryClient } from '@tanstack/react-query';
import { BoardPage } from './BoardPage';
import { hiddenColumnsKey } from './hiddenColumns';
import { collapsedColumnsKey } from './collapsedColumns';
import { calendarViewKey } from './calendarView';
import { addDays } from '../lib/release';
import { todayHere } from '../lib/time';
import { statsKey, statsYearsKey } from './keys';
import { finish, stats } from '../test/stats';
import { server } from '../test/server';
import {
  NO_HOURS,
  boardServer,
  heldMoves,
  libraryItem,
  libraryPage,
  manyGames,
} from '../test/library';
import { AUTOSAVE_MS } from '../journal/fields';
import type { LibraryItem, LogEntry, LogStatus } from '../api/types';
import { game, gameDetail, journalServer, logEntry, note, searchServer } from '../test/games';
import { noteMatch, noteSearchServer } from '../test/notes';
import { movie, movieDetail, movieJournalServer, movieSearchServer } from '../test/movies';
import { tvShowDetail, tvJournalServer } from '../test/tv';
import { BackButton, renderWithProviders } from '../test/render';
import { windowOfWidth } from '../test/media';

/**
 * Where the board lives, so `useParams` has a hobby to hand it.
 *
 * BoardPage reads its hobby out of the address; a MemoryRouter with no matching route hands it
 * an empty params object, and it redirects rather than rendering. Which route the app puts it on
 * is App.test.tsx's business, not this file's — here it just has to be *somewhere*.
 */
const BOARD_ROUTE = { route: '/board/games', path: '/board/:hobby' };

/**
 * The years endpoint as the server really behaves, rather than as a fixed list.
 *
 * A move stamps a timestamp or clears one, and these are derived from those — so the answer can
 * gain a year between two requests and lose it again. `boardServer` serves one list whatever
 * happens, which is right for every test that is not about this.
 */
function activityYears(first: number[], andThen: number[]) {
  let asked = 0;

  server.use(
    http.get('/api/library/years', () => {
      asked += 1;
      return HttpResponse.json(asked === 1 ? first : andThen);
    }),
  );

  return { asked: () => asked };
}

/**
 * One card, on a board where a move really moves it.
 *
 * `boardServer`'s columns are fixtures and answer the same rows however the board is driven,
 * which is enough until a test is about what the cache is left holding afterwards.
 */
function movingCard(item: LibraryItem) {
  // Null once it has been taken off the board, until something puts it back.
  let status: LogStatus | null = item.currentStatus;

  server.use(
    // Before the bare /api/library below, for the reason test/library.ts states about its own
    // pair: MSW matches in order, and the calendar must not be answered with a paged envelope.
    http.get('/api/library/upcoming', () => HttpResponse.json([])),

    http.get('/api/library', ({ request }) => {
      // Asked for a column, the card is there if it is in that column. Asked for none — the
      // search strip learning what is on the board, and where — it is there wherever it is.
      const asked = new URL(request.url).searchParams.get('status');
      const now = status;
      const items =
        now !== null && (asked === null || asked === now) ? [{ ...item, currentStatus: now }] : [];

      return HttpResponse.json(libraryPage(items));
    }),

    http.post('/api/library/:mediaId/status', async ({ request }) => {
      const moved = ((await request.json()) as { status: LogStatus }).status;
      status = moved;
      return HttpResponse.json({ ...item, currentStatus: moved });
    }),

    // Taken off the board and put back on — the other way a card can end up where an ordering
    // left behind still has it.
    http.delete('/api/library/:mediaId', () => {
      status = null;
      return new HttpResponse(null, { status: 204 });
    }),

    http.post('/api/library/:mediaId', async ({ request }) => {
      const added = ((await request.json()) as { status: LogStatus }).status;
      status = added;
      return HttpResponse.json({ ...item, currentStatus: added }, { status: 201 });
    }),
  );
}

/**
 * The cards on the board with this name, and nothing else on the page.
 *
 * A search result for a title on your board opens its journal from its name, so it is a button
 * named for the title as well, and counting the page's buttons would count it as a second card.
 * `data-board` is what the e2e `card()` locator is scoped by, for the same reason.
 */
function cardsNamed(title: string) {
  return within(document.querySelector<HTMLElement>('[data-board]')!).getAllByRole('button', {
    name: title,
  });
}

/**
 * Playing with one game timed and Phantom Blade Zero not, as the user's was on 3 November 2026,
 * so its header counts one with no estimate and names it. And Completed with two finishes timed
 * and your hours on one, so that header compares and counts one without your hours.
 */
function playingWithPhantomBladeZero() {
  return boardServer({
    columns: {
      InProgress: [
        libraryItem({ mediaId: 905, title: 'Castlevania', currentStatus: 'InProgress', lengthHours: 12.74 }),
        libraryItem({ mediaId: 911, title: 'Phantom Blade Zero', currentStatus: 'InProgress' }),
      ],
      Completed: [
        libraryItem({ mediaId: 919, title: 'Celeste', currentStatus: 'Completed', lengthHours: 20 }),
        libraryItem({ mediaId: 920, title: 'Split Fiction', currentStatus: 'Completed', lengthHours: 14.2 }),
      ],
    },
    hours: {
      InProgress: {
        ...NO_HOURS,
        length: 12.74,
        lengthTitles: 1,
        withoutLength: [{ mediaId: 911, title: 'Phantom Blade Zero', coverUrl: null }],
        withoutPlayed: [],
      },
      Completed: {
        length: 34.2,
        lengthTitles: 2,
        played: 14.5,
        playedLength: 20,
        playedTitles: 1,
        withoutLength: [],
        withoutPlayed: [{ mediaId: 920, title: 'Split Fiction', coverUrl: null }],
      },
    },
  });
}

// A column taken off in Settings is remembered in storage, and so is the calendar folded shut:
// neither may follow one test into the next.
afterEach(() => localStorage.clear());

/** The board, with something on it to press Back with. */
function boardWithBack() {
  return renderWithProviders(
    <>
      <BoardPage />
      <BackButton />
    </>,
    BOARD_ROUTE,
  );
}

describe('BoardPage', () => {
  it('opens with the columns a title moves through, On Hold beside Playing, then Dropped', async () => {
    // On Hold sits straight after Playing, because it is Playing with the controller put down:
    // pausing and resuming are a drag to the next column, and left to right still reads as the
    // life of a title. Dropped stays last, at the far right — where it sat for most of this
    // board's life. It spent nine days ahead of Backlog on the argument that a title in it
    // *left* the progression rather than finished it: sound on paper, and answered by using it.
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('heading', { name: 'Backlog 0' });

    // Exhaustive on purpose, so a section arriving on this page has to come here and say so.
    // The last heading is the release calendar, which is *not* a sixth column: it sits under
    // the grid and holds the Backlog entries that are not out yet.
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      'Backlog 0',
      'Playing 0',
      'On Hold 0',
      'Completed 0',
      'Dropped 0',
      'Coming soon 0',
    ]);
  });

  it('puts one year control above the board rather than one in a column', async () => {
    // It used to sit in the Completed column's header, because completed_at was the only date
    // the year meant. Now that it narrows three of the four columns, a control living inside
    // one of them would be claiming to be about that column alone.
    boardServer({ years: [2026] });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    const picker = await screen.findByRole('combobox', { name: 'Year' });
    expect(screen.getAllByRole('combobox', { name: 'Year' })).toHaveLength(1);
    expect(
      within(screen.getByRole('region', { name: 'Completed 0' })).queryByRole('combobox', {
        name: 'Year',
      }),
    ).not.toBeInTheDocument();
    expect(picker).toHaveValue('2026');
  });

  it('opens on the latest year there is, not on all of them', async () => {
    // The board is a record of a year, and the year you are in is the one you are adding to.
    // "All years" is still there and is one choice away; it is just not where you start.
    const board = boardServer({ years: [2026, 2024, 2019] });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('combobox', { name: 'Year' });

    await waitFor(() => expect(board.queriesFor('Completed')[0]?.get('year')).toBe('2026'));
  });

  it('narrows three columns by the year and leaves Backlog and On Hold out of it', async () => {
    // A Backlog entry has both timestamps cleared by the rule that puts it there, so it belongs
    // to no year at all — and a Backlog narrowed by one would be an empty well on every year
    // rather than the queue you drag out of while reading a past one.
    //
    // On Hold does carry a start, and is exempt anyway: it is a list you come back to, and
    // narrowed on its start it would lose everything paused since last year the first time
    // anything was logged in a new one. The server holds the other half — LibraryService.InYear
    // — and the two must agree, or a drag writes into a cache entry the column is not reading.
    const board = boardServer({ years: [2026] });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('combobox', { name: 'Year' });

    await waitFor(() => expect(board.queriesFor('Completed')[0]?.get('year')).toBe('2026'));
    expect(board.queriesFor('InProgress')[0]?.get('year')).toBe('2026');
    expect(board.queriesFor('Dropped')[0]?.get('year')).toBe('2026');
    expect(board.queriesFor('Backlog')[0]?.has('year')).toBe(false);
    expect(board.queriesFor('OnHold')[0]?.has('year')).toBe(false);
  });

  it('offers the stats of the year it is showing, on the year\'s own row', async () => {
    // Picked from renders on 2 October 2026: beside the year it is about, carrying that year to
    // the page, and on a phone too, where the row already is.
    boardServer({ years: [2026, 2024] });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    expect(await screen.findByRole('link', { name: 'Stats for 2026' })).toHaveAttribute(
      'href',
      '/board/games/stats/2026',
    );

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Year' }), '2024');

    expect(screen.getByRole('link', { name: 'Stats for 2024' })).toHaveAttribute(
      'href',
      '/board/games/stats/2024',
    );
  });

  it('offers every year\'s stats under All years', async () => {
    boardServer({ years: [2026] });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Year' }),
      'All years',
    );

    expect(screen.getByRole('link', { name: 'Stats for all years' })).toHaveAttribute(
      'href',
      '/board/games/stats/all',
    );
  });

  it('offers no stats on a board whose hobby has no Stats page yet', async () => {
    // HobbyDefinition.stats decides it, rather than a branch on the slug.
    boardServer({ hobby: 'movies', years: [2026] });

    renderWithProviders(<BoardPage />, { route: '/board/movies', path: '/board/:hobby' });
    await screen.findByRole('combobox', { name: 'Year' });

    expect(screen.queryByRole('link', { name: /^Stats/ })).not.toBeInTheDocument();
  });

  it('takes the year off every request when All years is chosen', async () => {
    const board = boardServer({ years: [2026, 2024] });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Year' }),
      'All years',
    );

    await waitFor(() => expect(board.queriesFor('Completed').at(-1)?.has('year')).toBe(false));
  });

  it('adopts the latest year the moment there is one, on a board that had none', async () => {
    // An empty board belongs to no year, so the picker opens on All years — and the first thing
    // finished is what brings a year into existence. Adopting it is not overriding a choice:
    // there was nothing there to override.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3001, title: 'Celeste' })] } });
    activityYears([], [2026]);

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Completed' }));

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2026'),
    );
  });

  it('follows a newer year into existence, so a replay does not leave the board', async () => {
    // The other direction, and it has to keep working. Replaying a game finished in 2024 starts
    // a pass dated now, which is a year the board was not reading and in most cases a year that
    // did not exist a moment ago — so a board that would not follow it answers the press by
    // taking the card off screen.
    boardServer({
      columns: { Completed: [libraryItem({ mediaId: 3001, title: 'Hollow Knight' })] },
    });
    activityYears([2024], [2026, 2024]);

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2024'),
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Options for Hollow Knight' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Playing' }));
    // Leaving Completed asks first, since #14. A replay is the answer that it was finished.
    await userEvent.click(screen.getByRole('button', { name: 'Yes — start a new pass' }));

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2026'),
    );
  });

  it('follows the list back down when the year it was reading is undone', async () => {
    // The replay above, taken back. Deleting the pass a mistaken drag added leaves 2024 as the
    // only year again, and the card with it — so a board that would not follow downwards would
    // be left reading a year nothing is in, with the title it is about off screen.
    boardServer({
      columns: { Completed: [libraryItem({ mediaId: 3001, title: 'Hollow Knight' })] },
    });
    activityYears([2026, 2024], [2024]);

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2026'),
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Options for Hollow Knight' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Playing' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes — start a new pass' }));

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2024'),
    );
  });

  it('holds the year it was reading when the list of years empties underneath it', async () => {
    // The bug this rule exists for. Dragging the only 2026 title back to Backlog clears both
    // its timestamps, so the API stops listing 2026 — and a year re-derived from that list
    // reverted to All years on its own, three columns switching cache entry as it went.
    // The control moves when somebody moves it, and otherwise not at all.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3001, title: 'Celeste' })] } });
    const years = activityYears([2026], []);

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2026'),
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Dropped' }));

    await waitFor(() => expect(years.asked()).toBeGreaterThan(1));
    expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2026');
  });

  it('does not bring a moved card back in an ordering it left behind', async () => {
    // A column has one cache entry per sort and per year, and a move invalidates every one of
    // them while refetching only the entry on screen. Switch to one of the others and its stale
    // copy is rendered while it refetches — so the moved card is mounted in two columns at once.
    //
    // That is not a flicker. One media id is one dnd-kit registration: the second mount
    // overwrites the first, and when it unmounts it takes the survivor's registration with it.
    // The card left behind is still on screen and can no longer be dragged at all, until
    // something remounts it — which in practice means reloading the page.
    boardServer();
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste' }));

    // The one test that needs the cache to outlive its observer, which is what the app's client
    // does and what the harness otherwise switches off. Without it the ordering left behind is
    // collected the moment it leaves the screen and there is nothing stale to come back.
    renderWithProviders(<BoardPage />, { ...BOARD_ROUTE, keepsCache: true });
    await screen.findByRole('button', { name: 'Celeste' });

    // Look at Backlog another way, so the manual ordering is left in the cache holding this card.
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Backlog order' }),
      'title',
    );
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Backlog 1' })).toBeVisible());

    await userEvent.click(screen.getByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Completed' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Completed 1' })).toBeVisible());

    // And back to the ordering that was left behind. fireEvent rather than userEvent, and not
    // for convenience: userEvent awaits a macrotask on its way out, which here is long enough
    // for the refetch to land and tidy the evidence away. The damage is done by then — a mount
    // and an unmount are all it takes, however briefly the second card is on screen — so the
    // assertion has to be the next thing that happens after the render.
    fireEvent.change(screen.getByRole('combobox', { name: 'Backlog order' }), {
      target: { value: 'manual' },
    });

    expect(cardsNamed('Celeste')).toHaveLength(1);
  });

  it('does not bring a removed card back in an ordering it left behind, once it is added again', async () => {
    // The test above, for the one gesture its fix did not cover. Remove from board invalidates
    // every column but used to leave their views that are not on screen in the cache, still
    // holding the card. Put it back from the strip into another column, switch one of those
    // views on, and the card is mounted twice — where it is now, and where it was. Adding
    // straight to any column makes that gesture ordinary rather than rare.
    searchServer({ results: [game({ id: 3001, title: 'Celeste' })] });
    boardServer();
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste', currentStatus: 'Completed' }));

    renderWithProviders(<BoardPage />, { ...BOARD_ROUTE, keepsCache: true });
    await screen.findByRole('button', { name: 'Celeste' });

    // Look at Completed another way, so its manual ordering is left in the cache holding the card.
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Completed order' }),
      'title',
    );
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Completed 1' })).toBeVisible());

    await userEvent.click(screen.getByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove from board' }));
    await userEvent.click(screen.getByRole('button', { name: 'Really remove?' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Completed 0' })).toBeVisible());

    // Back on, from the strip, into Backlog.
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search games' }), 'celeste');
    await userEvent.click(await screen.findByRole('button', { name: 'Add Celeste to backlog' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Backlog 1' })).toBeVisible());

    // And back to the ordering left behind — asserted as the very next thing after the render,
    // for the reason the test above gives.
    fireEvent.change(screen.getByRole('combobox', { name: 'Completed order' }), {
      target: { value: 'manual' },
    });

    expect(cardsNamed('Celeste')).toHaveLength(1);
  });

  it('leaves a column taken off in Settings off the board, and never asks for it', async () => {
    // Not drawn, and not fetched either: a column nobody can see answering four requests per
    // year and sort would be a cost with nothing on screen to show for it. The grid closes up
    // behind it, which is layout.spec.ts's to measure.
    localStorage.setItem(hiddenColumnsKey('games'), JSON.stringify(['Dropped']));
    const board = boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('heading', { name: 'Backlog 0' });

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Backlog 0', 'Playing 0', 'On Hold 0', 'Completed 0', 'Coming soon 0']);
    await waitFor(() => expect(board.queriesFor('Completed')).not.toHaveLength(0));
    expect(board.queriesFor('Dropped')).toHaveLength(0);
  });

  it('takes a column off the board the moment it is unticked in Settings', async () => {
    // The reason this is a store rather than an attribute on the root, the way a theme is: the
    // header and the board are siblings, and a hidden column has to leave the grid, the drop
    // targets and the card menus at once — none of which CSS can do.
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('heading', { name: 'Dropped 0' });

    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'On Hold' }));

    expect(screen.queryByRole('heading', { name: 'On Hold 0' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dropped 0' })).toBeInTheDocument();
  });

  it('takes the last note off every card the moment it is unticked in Settings', async () => {
    // What a card shows (#27), a store for the Columns group's reason: Settings and the cards
    // are siblings, and the board has to hear the box rather than wait for a reload.
    boardServer({
      columns: {
        Backlog: [
          libraryItem({ mediaId: 3001, title: 'Celeste', latestNotePreview: 'Chapter 7 at last.' }),
        ],
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    expect(await screen.findByText('Chapter 7 at last.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'The last note' }));

    expect(screen.queryByText('Chapter 7 at last.')).not.toBeInTheDocument();
    expect(screen.getByText('Celeste')).toBeInTheDocument();
  });

  it('offers no move to a column the board is not drawing', async () => {
    // Otherwise *Move to Dropped* sends the card somewhere off screen, which reads as the menu
    // losing it. The menu's moves come from the same list the board draws, so the two cannot
    // disagree about which columns there are.
    localStorage.setItem(hiddenColumnsKey('games'), JSON.stringify(['Dropped']));
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3001, title: 'Celeste' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Celeste' }));

    const options = screen.getByRole('group', { name: 'Options for Celeste' });
    expect(within(options).getByRole('button', { name: 'Move to Completed' })).toBeInTheDocument();
    expect(within(options).queryByRole('button', { name: 'Move to Dropped' })).not.toBeInTheDocument();
  });

  it('hides a column on one board without touching another', async () => {
    // Per board, because the boards are for different things: a film is seldom put on hold and
    // a game often is.
    localStorage.setItem(hiddenColumnsKey('movies'), JSON.stringify(['OnHold']));
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    expect(await screen.findByRole('heading', { name: 'On Hold 0' })).toBeInTheDocument();
  });

  it('collapses Dropped until asked, and still says how much is in it', async () => {
    boardServer({ columns: { Dropped: [libraryItem({ title: 'Anthem' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    expect(await screen.findByRole('heading', { name: 'Dropped 1' })).toBeInTheDocument();
    expect(screen.queryByText('Anthem')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Expand Dropped' }));

    expect(await screen.findByText('Anthem')).toBeInTheDocument();
  });

  it('puts an arrow on every column side by side, Backlog too', async () => {
    // #29: Dropped's fold, for every column. Collapsing hides nothing for good, and Backlog's
    // header keeps Pick.
    boardServer({});

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    for (const label of ['Backlog', 'Playing', 'On Hold', 'Completed']) {
      expect(await screen.findByRole('button', { name: `Collapse ${label}` })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Expand Dropped' })).toBeInTheDocument();
  });

  it('remembers a collapsed column for the board it was collapsed on', async () => {
    // Per board and per browser, as the columns taken off in Settings are: a collapse that forgot
    // itself on a reload would be a press every visit.
    boardServer({ columns: { Completed: [libraryItem({ title: 'Celeste', currentStatus: 'Completed' })] } });

    const first = renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByText('Celeste');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse Completed' }));

    expect(screen.queryByText('Celeste')).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(collapsedColumnsKey('games'))!)).toEqual([
      'Completed',
      'Dropped',
    ]);
    first.unmount();

    // The next visit holds nothing but what storage kept.
    const second = renderWithProviders(<BoardPage />, BOARD_ROUTE);
    expect(await screen.findByRole('button', { name: 'Expand Completed' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Completed 1' })).toBeInTheDocument();
    expect(screen.queryByText('Celeste')).not.toBeInTheDocument();
    second.unmount();

    // And another board is its own: Watched is open on the films board.
    boardServer({
      hobby: 'movies',
      columns: { Completed: [libraryItem({ title: 'Arrival', hobby: 'movies', currentStatus: 'Completed' })] },
    });
    renderWithProviders(<BoardPage />, { route: '/board/movies', path: '/board/:hobby' });
    expect(await screen.findByRole('button', { name: 'Collapse Watched' })).toBeInTheDocument();
    expect(await screen.findByText('Arrival')).toBeInTheDocument();
  });

  it('opens the journal for the card you asked about', async () => {
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] } });
    journalServer({
      detail: gameDetail({ title: 'Celeste', logEntries: [logEntry({ id: 7, rating: 8.5 })] }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));

    // The drawer sits over the board rather than replacing it — the columns are still there.
    expect(await screen.findByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(await screen.findByRole('spinbutton', { name: 'Exact rating' })).toHaveValue(8.5);
    expect(screen.getByRole('heading', { name: 'Backlog 1' })).toBeInTheDocument();
  });

  it('puts the figure a check in the journal found on the card behind it', async () => {
    // The card carries the headline estimate and Time to beat orders on it, so a check is a
    // write the board has to hear about, as a pin is. The column answers with the figure only
    // once the check has been made, so a board that was not told would go on showing none.
    const blade = gameDetail({
      id: 3003,
      title: 'Phantom Blade Zero',
      hltbId: 129235,
      logEntries: [logEntry({ id: 7, status: 'InProgress' })],
    });
    const journal = journalServer({ detail: blade, refreshed: { ...blade, hltbAllStylesHours: 28 } });
    const card = libraryItem({ mediaId: 3003, title: 'Phantom Blade Zero', currentStatus: 'InProgress' });
    boardServer({
      columns: {
        get InProgress() {
          return [journal.refreshes.length === 0 ? card : { ...card, lengthHours: 28 }];
        },
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Phantom Blade Zero' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Check HowLongToBeat again' }),
    );

    const board = document.querySelector<HTMLElement>('[data-board]')!;
    expect(
      await within(board).findByRole('img', { name: 'About 28 hours to finish' }),
    ).toBeInTheDocument();
  });

  it('opens the journal at the question when a card is asked how long', async () => {
    boardServer({
      columns: {
        InProgress: [
          libraryItem({
            mediaId: 3003,
            title: 'Hollow Knight',
            currentStatus: 'InProgress',
            lengthHours: 41.8,
          }),
        ],
      },
    });
    journalServer({
      detail: gameDetail({
        hltbAllStylesHours: 41.8,
        hltbMainStoryHours: 27,
        logEntries: [logEntry({ id: 7, status: 'InProgress', hoursPlayed: 14 })],
      }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Options for Hollow Knight' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'How long for me?' }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(await screen.findByText('How much do you play?')).toBeInTheDocument();
  });

  it('opens the journal shut on the question from the title, after asking from the menu', async () => {
    // Which door the drawer came through is said on every opening, not left over from the last.
    boardServer({
      columns: {
        InProgress: [
          libraryItem({
            mediaId: 3003,
            title: 'Hollow Knight',
            currentStatus: 'InProgress',
            lengthHours: 41.8,
          }),
        ],
      },
    });
    journalServer({
      detail: gameDetail({
        hltbAllStylesHours: 41.8,
        hltbMainStoryHours: 27,
        logEntries: [logEntry({ id: 7, status: 'InProgress', hoursPlayed: 14 })],
      }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Options for Hollow Knight' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'How long for me?' }));
    await screen.findByText('How much do you play?');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    await userEvent.click(await screen.findByRole('button', { name: 'Hollow Knight' }));

    expect(
      await screen.findByRole('button', { name: 'How long will it take me?' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('How much do you play?')).not.toBeInTheDocument();
  });

  it('refetches only the column whose sort changed', async () => {
    // Each column is its own request, which is the whole reason a sort or a year on one of them
    // costs nothing on the other three.
    const board = boardServer({ columns: { Backlog: [libraryItem({ title: 'Celeste' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByText('Celeste');
    const playingBefore = board.queriesFor('InProgress').length;

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Backlog order' }),
      'title',
    );

    await expect
      .poll(() => board.queriesFor('Backlog').map((query) => query.get('sort')))
      .toEqual(['manual', 'title']);
    expect(board.queriesFor('InProgress')).toHaveLength(playingBefore);
  });

  it('hands focus back to the card when the drawer closes', async () => {
    // Storing the id rather than the element, because refetches remount the card while the
    // drawer is open and the node captured at open time is usually detached by now.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] } });
    journalServer({ detail: gameDetail({ title: 'Celeste' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Celeste' })).toHaveFocus(),
    );
  });

  it('opens the journal from the name of a search result on your board', async () => {
    // The third way into the drawer, beside a card and a calendar row, and the one for a title
    // just found: nobody has to go and look for its card. Through the page because the drawer is
    // the page's. Nothing here asserts an h3, which is what BoardSearch's own file guards.
    searchServer({ results: [game({ id: 3001, title: 'Celeste' })] });
    boardServer();
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste' }));
    journalServer({
      detail: gameDetail({ title: 'Celeste', logEntries: [logEntry({ id: 7, rating: 8.5 })] }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search games' }), 'celeste');
    const results = await screen.findByRole('region', { name: 'Search results' });
    await userEvent.click(await within(results).findByRole('button', { name: 'Celeste' }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(await screen.findByRole('spinbutton', { name: 'Exact rating' })).toHaveValue(8.5);
  });

  it('hands focus back to the search result, not the card, when the drawer it opened closes', async () => {
    // One title, a card and a result at once, and the keyboard goes back to whichever it left.
    // So each door says where that is, rather than the board assuming every opening was a card.
    searchServer({ results: [game({ id: 3001, title: 'Celeste' })] });
    boardServer();
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste' }));
    journalServer({ detail: gameDetail({ title: 'Celeste' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search games' }), 'celeste');
    const results = await screen.findByRole('region', { name: 'Search results' });
    await userEvent.click(await within(results).findByRole('button', { name: 'Celeste' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }));

    await waitFor(() =>
      expect(within(results).getByRole('button', { name: 'Celeste' })).toHaveFocus(),
    );
  });

  it("opens a title's journal from the list under a header's count, and hands the keyboard back to the count", async () => {
    // The sixth door into the drawer. The list has closed by the time the journal does, and the
    // title's card can be a page away, so the keyboard goes back to the count that opened it.
    playingWithPhantomBladeZero();
    journalServer({ detail: gameDetail({ id: 911, title: 'Phantom Blade Zero' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: '1 with no estimate' }));
    await userEvent.click(
      within(screen.getByRole('group', { name: '1 with no estimate' })).getByRole('button', {
        name: 'Phantom Blade Zero',
      }),
    );

    const drawer = await screen.findByRole('dialog', { name: 'Phantom Blade Zero' });
    await userEvent.click(within(drawer).getByRole('button', { name: 'Close' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: '1 with no estimate' })).toHaveFocus(),
    );
  });

  it('opens the journal at Hours played for a title from the list of those without your hours', async () => {
    // Logging them is what that list is for. The keyboard goes to the box, past the panel that
    // takes it as the drawer opens.
    playingWithPhantomBladeZero();
    journalServer({ detail: gameDetail({ id: 920, title: 'Split Fiction' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: '1 without your hours' }));
    await userEvent.click(
      within(screen.getByRole('group', { name: '1 without your hours' })).getByRole('button', {
        name: 'Split Fiction',
      }),
    );

    const drawer = await screen.findByRole('dialog', { name: 'Split Fiction' });
    await waitFor(() =>
      expect(within(drawer).getByRole('spinbutton', { name: 'Hours played' })).toHaveFocus(),
    );
  });

  it('opens every other door at the top of the journal, the other list included, after one that opened at Hours played', async () => {
    // Said on every opening, as "How long for me?" is, so the box is never still waiting for the
    // keyboard in the next journal opened.
    playingWithPhantomBladeZero();
    journalServer({ detail: gameDetail({ title: 'Split Fiction' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: '1 without your hours' }));
    await userEvent.click(
      within(screen.getByRole('group', { name: '1 without your hours' })).getByRole('button', {
        name: 'Split Fiction',
      }),
    );
    const first = await screen.findByRole('dialog');
    await waitFor(() =>
      expect(within(first).getByRole('spinbutton', { name: 'Hours played' })).toHaveFocus(),
    );
    await userEvent.click(within(first).getByRole('button', { name: 'Close' }));

    for (const open of [
      async () => {
        await userEvent.click(screen.getByRole('button', { name: '1 with no estimate' }));
        await userEvent.click(
          within(screen.getByRole('group', { name: '1 with no estimate' })).getByRole('button', {
            name: 'Phantom Blade Zero',
          }),
        );
      },
      () => userEvent.click(cardsNamed('Castlevania')[0]!),
    ]) {
      await open();

      const drawer = await screen.findByRole('dialog');
      await within(drawer).findByRole('spinbutton', { name: 'Hours played' });
      expect(drawer).toHaveFocus();

      await userEvent.click(within(drawer).getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    }
  });

  it('hands focus back to the calendar row when the drawer it opened closes', async () => {
    // A title waiting on the calendar has no card, so looking for a card's name found nothing
    // and the keyboard was left on the page.
    boardServer({
      upcoming: [
        libraryItem({
          mediaId: 4004,
          title: 'Hades III',
          releaseDate: '2027-03-12',
          releaseEnd: '2027-03-12',
          releasePrecision: 'Day',
        }),
      ],
    });
    journalServer({ detail: gameDetail({ title: 'Hades III' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Hades III' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Hades III' })).toHaveFocus(),
    );
  });

  it('hands focus back to the cover on the calendar’s month when the drawer it opened closes', async () => {
    // #33: on the month a title is its cover on its day, and the cover wears the row's id, so
    // the keyboard comes back to it as it comes back to a row. Dated from today, so the title is
    // always on a month the arrows reach.
    const day = addDays(todayHere(), 40);
    localStorage.setItem(calendarViewKey('games'), 'month');
    boardServer({
      upcoming: [
        libraryItem({
          mediaId: 4004,
          title: 'Hades III',
          releaseDate: day,
          releaseEnd: day,
          releasePrecision: 'Day',
        }),
      ],
    });
    journalServer({ detail: gameDetail({ title: 'Hades III' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: /^Hades III, / }));
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Hades III, / })).toHaveFocus(),
    );
  });

  it('closes the journal when the browser goes back, rather than leaving the board', async () => {
    // On a phone, Back is the gesture for "out of this", and an open drawer is the innermost
    // this. Its openness is a history entry precisely so that press has something of its own to
    // pop — without one it pops the board, which on Android is the whole app going away.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] } });
    journalServer({ detail: gameDetail({ title: 'Celeste' }) });

    boardWithBack();
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'go back' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // And what is behind it is the board that was there, still showing its one card.
    expect(screen.getByRole('heading', { name: 'Backlog 1' })).toBeInTheDocument();
  });

  it('keeps one card asking at a time, however many are on the board', async () => {
    // Which card has its options open lives here rather than in the card, so opening a second
    // one closes the first without either of them knowing about the other. Two open menus on
    // one board would be two questions nobody asked.
    boardServer({
      columns: {
        Backlog: [
          libraryItem({ mediaId: 3001, title: 'Celeste' }),
          libraryItem({ mediaId: 3002, title: 'Hollow Knight' }),
        ],
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Celeste' }));
    expect(screen.getByRole('group', { name: 'Options for Celeste' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Options for Hollow Knight' }));

    expect(screen.getByRole('group', { name: 'Options for Hollow Knight' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Options for Celeste' })).not.toBeInTheDocument();
  });

  it('moves a title to the column it was told, without a drag', async () => {
    // The whole point. jsdom has no layout and no pointer events, so this is the only layer
    // that can say a move happened without one — the drag itself belongs to Playwright.
    const board = boardServer({
      columns: { Backlog: [libraryItem({ mediaId: 3001, title: 'Celeste' })] },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Completed' }));

    await waitFor(() =>
      expect(board.transitions).toContainEqual({ mediaId: 3001, status: 'Completed' }),
    );
  });

  it('keeps the search strip saying where a title is when its card moves under it', async () => {
    // The strip names the column a title is in, and a move changes that column — so a move has
    // to refresh what the strip read, as it refreshes the years and the calendar. The strip's
    // list sits where a status sits, beside those two, and neither column's key reaches it.
    searchServer({ results: [game({ id: 3001, title: 'Celeste' })] });
    boardServer();
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste' }));

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search games' }), 'celeste');
    const results = await screen.findByRole('region', { name: 'Search results' });
    await waitFor(() => expect(results).toHaveTextContent('On your board: Backlog'));

    await userEvent.click(screen.getByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Completed' }));

    await waitFor(() => expect(results).toHaveTextContent('On your board: Completed'));
  });

  it('closes the options on Escape and hands the keyboard back to the corner', async () => {
    // Focus goes back by id rather than to a stored element, for the reason the drawer does:
    // a refetch remounts the card, and the node the menu was opened from is then detached.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3001, title: 'Celeste' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const corner = await screen.findByRole('button', { name: 'Options for Celeste' });
    await userEvent.click(corner);

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('group', { name: 'Options for Celeste' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Options for Celeste' })).toHaveFocus();
  });

  it('closes the options when the press lands somewhere else', async () => {
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3001, title: 'Celeste' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Celeste' }));

    await userEvent.click(screen.getByRole('heading', { name: 'Playing 0' }));

    expect(screen.queryByRole('group', { name: 'Options for Celeste' })).not.toBeInTheDocument();
  });

  it('empties the search when the nav goes to another hobby', async () => {
    // The bar belongs to the board under it, and the nav changes that board without leaving the
    // page — so a term left in the box used to ride across and then be sent to the *other*
    // provider, because the search is dispatched by hobby. Typing "hollow" on games and
    // clicking Movies asked TMDB about Hollow Knight.
    //
    // Through BoardPage rather than in BoardSearch's own file, which is an exception to the rule
    // there: the defect is the bar outliving the hobby, and only the page can produce that.
    // Nothing here asserts an h3, which is what that rule is protecting.
    const igdb = searchServer({ results: [game({ title: 'Hollow Knight' })] });
    const tmdb = movieSearchServer({ results: [movie({ title: 'Arrival' })] });
    // Last, so the board's own /api/library answers the columns rather than the search
    // fixture's — a later server.use wins.
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search games' }), 'hollow');
    await waitFor(() => expect(igdb.searches).toEqual(['hollow']));

    await userEvent.click(screen.getByRole('link', { name: 'Movies' }));

    const films = await screen.findByRole('searchbox', { name: 'Search movies' });
    expect(films).toHaveValue('');

    // And nothing went with it on the way past. Asserted by typing a second term rather than by
    // reading the list straight away: the leaked search lands a moment later, so an empty list
    // read too early passes whether or not it was going to stay empty.
    await userEvent.type(films, 'arriv');
    await waitFor(() => expect(tmdb.searches).toEqual(['arriv']));
  });

  it('keeps / from taking the keyboard out of the journal', async () => {
    // The drawer is aria-modal and traps Tab to keep that promise, and `/` sending the keyboard
    // to the search box behind it would be a way out the trap never sees. Through BoardPage for
    // the reason the case above is: the drawer is the page's, and only the page can open one
    // over the bar. Nothing here asserts an h3 either.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] } });
    journalServer({ detail: gameDetail({ title: 'Celeste' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    const drawer = await screen.findByRole('dialog');
    await waitFor(() => expect(drawer).toHaveFocus());

    await userEvent.keyboard('/');

    expect(drawer).toHaveFocus();

    // Nor from the body, which is where the keyboard lands when the control it was on unmounts.
    // That is outside the drawer without being out of it: the drawer is still open over the
    // board, so the board is still not the key's to hand the keyboard to.
    act(() => drawer.blur());
    await userEvent.keyboard('/');

    expect(screen.getByRole('searchbox', { name: 'Search games' })).not.toHaveFocus();
  });

  it('lets a note have its slashes', async () => {
    // The case a person meets. Both of the bar's rules hold it, because the journal is modal and
    // the note is a field, so this goes red only when both go. It is here because "7/9" is about
    // the most ordinary thing anybody writes in a journal.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] } });
    journalServer({ detail: gameDetail({ title: 'Celeste' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    const note = await screen.findByRole('textbox', { name: 'New note' });

    await userEvent.type(note, 'Chapter 7/9');

    expect(note).toHaveValue('Chapter 7/9');
  });

  it('opens a note found by search in its journal, at that note, with its words marked', async () => {
    // The fourth way into the drawer, and the only one that says where in the journal to go.
    boardServer();
    searchServer();
    noteSearchServer({
      notes: [noteMatch({ id: 9, mediaId: 3003, title: 'Celeste', body: 'finally beat radiance' })],
    });
    journalServer({
      detail: gameDetail({
        title: 'Celeste',
        logEntries: [logEntry({ id: 7, notes: [note({ id: 9, body: 'finally beat radiance' })] })],
      }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: 'Notes' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search your notes' }), 'radiance');
    const results = await screen.findByRole('region', { name: 'Search results' });
    await userEvent.click(await within(results).findByRole('button', { name: /finally beat radiance/ }));

    const drawer = await screen.findByRole('dialog', { name: 'Celeste' });
    const marked = await within(drawer).findByRole('listitem', { current: true });
    expect(marked).toHaveTextContent('finally beat radiance');
    expect([...marked.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['radiance']);
  });

  it('hands focus back to the note found when the journal it opened closes', async () => {
    boardServer();
    searchServer();
    noteSearchServer({
      notes: [noteMatch({ id: 9, mediaId: 3003, title: 'Celeste', body: 'finally beat radiance' })],
    });
    journalServer({
      detail: gameDetail({
        title: 'Celeste',
        logEntries: [logEntry({ id: 7, notes: [note({ id: 9, body: 'finally beat radiance' })] })],
      }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: 'Notes' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search your notes' }), 'radiance');
    const results = await screen.findByRole('region', { name: 'Search results' });
    await userEvent.click(await within(results).findByRole('button', { name: /finally beat radiance/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }));

    await waitFor(() =>
      expect(within(results).getByRole('button', { name: /finally beat radiance/ })).toHaveFocus(),
    );
  });

  it('marks nothing in a journal opened from its card, after one opened from a note', async () => {
    // The board says which note on every opening, as it says whether to ask how long, so a
    // note found once is not marked again by the next door. The search's server first: MSW
    // answers with the handler stated last, and the board's columns have to be the board's.
    searchServer();
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] } });
    noteSearchServer({
      notes: [noteMatch({ id: 9, mediaId: 3003, title: 'Celeste', body: 'finally beat radiance' })],
    });
    journalServer({
      detail: gameDetail({
        title: 'Celeste',
        logEntries: [logEntry({ id: 7, notes: [note({ id: 9, body: 'finally beat radiance' })] })],
      }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: 'Notes' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search your notes' }), 'radiance');
    const results = await screen.findByRole('region', { name: 'Search results' });
    await userEvent.click(await within(results).findByRole('button', { name: /finally beat radiance/ }));
    expect(await screen.findByRole('listitem', { current: true })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(cardsNamed('Celeste')[0]!);

    await screen.findByText('finally beat radiance');
    expect(screen.queryByRole('listitem', { current: true })).not.toBeInTheDocument();
  });

  it('takes the keyboard to the note found when its title is already in the cache', async () => {
    // Opened a second time, the title is there on the journal's first render, so the panel and
    // the note both take the keyboard in the same commit. The note has to take it second. Every
    // other case opens on an empty cache, where the title arrives later and the order is moot.
    boardServer();
    searchServer();
    noteSearchServer({
      notes: [noteMatch({ id: 9, mediaId: 3003, title: 'Celeste', body: 'finally beat radiance' })],
    });
    journalServer({
      detail: gameDetail({
        title: 'Celeste',
        logEntries: [logEntry({ id: 7, notes: [note({ id: 9, body: 'finally beat radiance' })] })],
      }),
    });

    renderWithProviders(<BoardPage />, { ...BOARD_ROUTE, keepsCache: true });
    await userEvent.click(await screen.findByRole('radio', { name: 'Notes' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search your notes' }), 'radiance');
    const results = await screen.findByRole('region', { name: 'Search results' });
    const found = await within(results).findByRole('button', { name: /finally beat radiance/ });
    await userEvent.click(found);
    await waitFor(() => expect(screen.getByRole('listitem', { current: true })).toHaveFocus());
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(found).toHaveFocus());

    await userEvent.click(found);

    await waitFor(() => expect(screen.getByRole('listitem', { current: true })).toHaveFocus());
  });

  it('shows a note rewritten in the journal as it now reads, in the notes found behind it', async () => {
    // The search is cached under the library's prefix, which every write in the journal
    // settles, so a note corrected in the drawer is corrected in the results under it.
    boardServer();
    searchServer();
    let body = 'wathcer knights';
    server.use(
      http.get('/api/notes/search', () =>
        HttpResponse.json({
          notes: [noteMatch({ id: 9, mediaId: 3003, title: 'Celeste', body })],
          more: false,
        }),
      ),
    );
    journalServer({
      detail: gameDetail({
        title: 'Celeste',
        logEntries: [logEntry({ id: 7, notes: [note({ id: 9, body: 'wathcer knights' })] })],
      }),
    });
    server.use(
      http.put('/api/notes/9', async ({ request }) => {
        body = ((await request.json()) as { body: string }).body;
        return HttpResponse.json(note({ id: 9, logEntryId: 7, body }));
      }),
    );

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: 'Notes' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search your notes' }), 'knights');
    const results = await screen.findByRole('region', { name: 'Search results' });
    await userEvent.click(await within(results).findByRole('button', { name: /wathcer knights/ }));

    const drawer = await screen.findByRole('dialog', { name: 'Celeste' });
    await userEvent.click(
      await within(drawer).findByRole('button', { name: 'Edit the note from Aug 20, 2026, 9:30 PM' }),
    );
    const box = within(drawer).getByRole('textbox', { name: 'Note from Aug 20, 2026, 9:30 PM' });
    await userEvent.clear(box);
    await userEvent.type(box, 'watcher knights{Enter}');

    expect(
      await within(results).findByRole('button', { name: /watcher knights/ }),
    ).toBeInTheDocument();
  });
});

/** When the server's clock says a move happened: noon in New York on 7 October 2026. */
const MOVED_AT = '2026-10-07T16:00:00+00:00';

/**
 * `LibraryService.TransitionAsync`'s table, for the fake below: what a move does to the passes.
 * `notFinished` is a finish put back, which moves the finished pass itself and takes its finish.
 */
function transition(passes: LogEntry[], to: LogStatus, notFinished = false) {
  const latest = passes[0]!;
  if (latest.status === to) {
    return;
  }

  const stamp = (pass: LogEntry) => {
    switch (to) {
      case 'Backlog':
        pass.startedAt = null;
        pass.completedAt = null;
        pass.seasonNumber = null;
        pass.episodeNumber = null;
        break;
      case 'InProgress':
      case 'OnHold':
        pass.startedAt ??= MOVED_AT;
        pass.completedAt = null;
        break;
      case 'Completed':
        pass.completedAt =
          pass.startedAt !== null && pass.startedAt > MOVED_AT ? pass.startedAt : MOVED_AT;
        break;
      case 'Dropped':
        pass.startedAt ??=
          pass.completedAt !== null && pass.completedAt < MOVED_AT ? pass.completedAt : MOVED_AT;
        break;
    }
  };

  // Leaving Completed inserts rather than edits, which is what keeps the finished pass — unless
  // the finish never happened, when the pass itself moves and loses it first.
  if (latest.status === 'Completed' && notFinished) {
    latest.completedAt = null;
  } else if (latest.status === 'Completed') {
    const fresh = logEntry({
      id: Math.max(...passes.map((pass) => pass.id)) + 1,
      mediaId: latest.mediaId,
      mediaTitle: latest.mediaTitle,
      status: to,
      notes: [],
      loggedAt: MOVED_AT,
    });
    stamp(fresh);
    passes.unshift(fresh);
    return;
  }

  latest.status = to;
  stamp(latest);
}

/**
 * One title's passes as the API keeps them, so what a test reads back is what the server was
 * left holding.
 *
 * A move applies the transition table, and a save replaces the pass with what it was sent,
 * status and all, which is what the real `PUT` does. The race between the drawer's autosave and
 * a move is entirely a question of what is left at the end, and `boardServer`'s fixtures answer
 * the same rows whatever happens.
 *
 * `moveAnswersAfter` holds the move's answer back after applying it: the server has moved the
 * pass, and the page does not know yet. `titleAnswersAfterAMove` holds back the journal's
 * refetch instead, once a move has been made: the move is answered, and the drawer is still
 * holding the pass as it was.
 */
function passesOnServer(
  item: LibraryItem,
  first: LogEntry,
  { moveAnswersAfter = 0, titleAnswersAfterAMove = 0 } = {},
) {
  const passes: LogEntry[] = [{ ...first }];
  let moved = false;

  server.use(
    http.get('/api/library/upcoming', () => HttpResponse.json([])),

    http.get('/api/library', ({ request }) => {
      const asked = new URL(request.url).searchParams.get('status');
      const now = passes[0]!.status;
      const card = { ...item, currentStatus: now, entryCount: passes.length };

      return HttpResponse.json(libraryPage(asked === null || asked === now ? [card] : []));
    }),

    http.get('/api/games/:id', async () => {
      // Read now and answered later, as a slow read is: what comes back is what was there when
      // it was asked.
      const logEntries = passes.map((pass) => ({ ...pass }));

      if (moved && titleAnswersAfterAMove > 0) {
        await delay(titleAnswersAfterAMove);
      }

      return HttpResponse.json(gameDetail({ id: item.mediaId, title: item.title, logEntries }));
    }),

    http.post('/api/library/:mediaId/status', async ({ request }) => {
      const { status, notFinished } = (await request.json()) as {
        status: LogStatus;
        notFinished?: boolean;
      };
      transition(passes, status, notFinished === true);
      moved = true;

      if (moveAnswersAfter > 0) {
        await delay(moveAnswersAfter);
      }

      return HttpResponse.json({ ...item, currentStatus: status });
    }),

    http.put('/api/log-entries/:id', async ({ params, request }) => {
      const pass = passes.find((one) => one.id === Number(params['id']))!;
      Object.assign(pass, (await request.json()) as Partial<LogEntry>);
      return HttpResponse.json(pass);
    }),

    http.put('/api/library/order', () => new HttpResponse(null, { status: 204 })),
  );

  return { passes };
}

/**
 * Moving a title from its journal, through the board's own move.
 *
 * The heading's list is `EntryDrawer.test.tsx`'s business. What is here needs the board: the
 * route a move takes, the calendar's door, and what the server is left holding when a move and
 * the drawer's autosave meet.
 */
describe('BoardPage, moving a title from its journal', () => {
  /** Long enough for a save the form is holding to have been sent, and answered. */
  const autosaves = { timeout: AUTOSAVE_MS + 1000 };
  /** Long enough for a move held back by `moveAnswersAfter` as well. */
  const slow = { timeout: AUTOSAVE_MS * 2 + 2000 };

  async function moveFromJournal(from: string, to: string) {
    await userEvent.click(await screen.findByRole('button', { name: `Column: ${from}` }));
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Move to' })).getByRole('button', { name: to }),
    );
  }

  it('moves through the move route, never the PUT', async () => {
    // The route applies the server's rules about which pass a move touches and what it stamps.
    // A PUT carrying a new status would skip every one of them.
    const board = boardServer({
      columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] },
    });
    const journal = journalServer({
      detail: gameDetail({ title: 'Celeste', logEntries: [logEntry({ id: 7, status: 'Backlog' })] }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    await moveFromJournal('Backlog', 'Completed');

    await waitFor(() =>
      expect(board.transitions).toEqual([{ mediaId: 3003, status: 'Completed' }]),
    );
    expect(journal.saved).toEqual([]);
  });

  it('offers a title that is not out yet every column, from the calendar', async () => {
    // Nothing else moves one off the calendar: a tile offers it only *Add to calendar*, and a
    // calendar row has no menu. Decided at pickup: every column, as for any title, because the
    // board keeps an early build outside Backlog on purpose.
    boardServer({
      upcoming: [
        libraryItem({
          mediaId: 4004,
          title: 'Hades III',
          releaseDate: '2027-03-12',
          releaseEnd: '2027-03-12',
          releasePrecision: 'Day',
        }),
      ],
    });
    journalServer({
      detail: gameDetail({
        id: 4004,
        title: 'Hades III',
        released: false,
        logEntries: [logEntry({ id: 7, mediaId: 4004, status: 'Backlog' })],
      }),
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Hades III' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Column: Backlog' }));

    expect(
      within(screen.getByRole('group', { name: 'Move to' }))
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Backlog', 'Playing', 'On Hold', 'Completed', 'Dropped']);
  });

  it('starts a new pass from a Completed one when told, with the finished one underneath', async () => {
    boardServer();
    passesOnServer(
      libraryItem({ mediaId: 3003, title: 'Celeste', currentStatus: 'Completed' }),
      logEntry({
        id: 7,
        status: 'Completed',
        rating: 9.5,
        startedAt: '2024-10-01T16:00:00+00:00',
        completedAt: '2024-11-02T18:00:00+00:00',
      }),
    );

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    await moveFromJournal('Completed', 'Playing');
    await userEvent.click(screen.getByRole('button', { name: 'Yes — start a new pass' }));

    // The drawer is about the new pass now, which has nothing written on it yet...
    expect(await screen.findByRole('button', { name: 'Column: Playing' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('spinbutton', { name: 'Exact rating' })).toHaveValue(null),
    );

    // ...and the finished one is a record underneath it, rating and all.
    const finished = within(screen.getByRole('region', { name: 'Completed Nov 2, 2024' }));
    expect(finished.getByRole('img', { name: 'Rated 9.5 out of 10' })).toBeInTheDocument();
  });

  it('puts a mistaken finish back from its journal: one pass, in Playing, with its notes', async () => {
    // The case #14 was found from. The finish happened by mistake, so moving on from it must not
    // leave a blank pass above the real one for somebody to tidy away, notes and all.
    boardServer();
    const { passes } = passesOnServer(
      libraryItem({ mediaId: 3003, title: 'Hollow Knight: Silksong', currentStatus: 'Completed' }),
      logEntry({
        id: 7,
        status: 'Completed',
        platform: 'Switch 2',
        startedAt: '2026-09-17T23:00:00+00:00',
        completedAt: '2026-10-08T07:14:00+00:00',
        notes: [note({ id: 1, logEntryId: 7, body: 'Act 2 at last. The citadel is enormous.' })],
      }),
    );

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Hollow Knight: Silksong' }));
    await moveFromJournal('Completed', 'Playing');
    await userEvent.click(screen.getByRole('button', { name: 'No — move it to Playing' }));

    expect(await screen.findByRole('button', { name: 'Column: Playing' })).toBeInTheDocument();
    expect(passes).toHaveLength(1);
    expect(passes[0]).toMatchObject({
      id: 7,
      status: 'InProgress',
      startedAt: '2026-09-17T23:00:00+00:00',
      completedAt: null,
      platform: 'Switch 2',
    });

    // The drawer says the same: the note is on the pass in front of you, and nothing is under it.
    expect(await screen.findByText('Act 2 at last. The citadel is enormous.')).toBeInTheDocument();
    expect(screen.queryByText('Earlier passes')).not.toBeInTheDocument();
  });

  it('holds the pass still until the journal has the moved pass under it', async () => {
    // The move's own answer comes back before the journal's refetch does. Let go between the
    // two, and the form is writable over the pass as it was before the move, under a heading
    // back on the column the title has just left.
    boardServer();
    passesOnServer(
      libraryItem({ mediaId: 3003, title: 'Celeste' }),
      logEntry({ id: 7, status: 'Backlog' }),
      { titleAnswersAfterAMove: 1500 },
    );

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    await moveFromJournal('Backlog', 'Playing');

    // Long after the move itself was answered...
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(screen.getByRole('button', { name: 'Column: Playing' })).toBeInTheDocument();
    expect(screen.getByText('Moving…')).toBeInTheDocument();

    // ...and over once the moved pass is there.
    await waitFor(() => expect(screen.queryByText('Moving…')).not.toBeInTheDocument(), slow);
    expect(screen.getByLabelText('Started')).toHaveValue('2026-10-07');
  });

  it('keeps a rating typed just before a move, and the start the move stamped', async () => {
    // The race, the way round where the move's refetch lands first. The form re-seeds only
    // when nothing is owed, so it went on holding an empty Started; half a second later the
    // timer sent it, and a Playing pass with no start belongs to no year.
    boardServer();
    const title = passesOnServer(
      libraryItem({ mediaId: 3003, title: 'Celeste' }),
      logEntry({ id: 7, status: 'Backlog' }),
    );

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    await userEvent.type(await screen.findByRole('spinbutton', { name: 'Exact rating' }), '8.5');
    await moveFromJournal('Backlog', 'Playing');

    // The page catches up: the heading names the column, and Started shows the stamped day.
    expect(await screen.findByRole('button', { name: 'Column: Playing' }, slow)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Started')).toHaveValue('2026-10-07'), slow);

    // And nothing still owed lands on top of it afterwards.
    await new Promise((resolve) => setTimeout(resolve, AUTOSAVE_MS + 300));
    expect(title.passes[0]).toMatchObject({
      status: 'InProgress',
      rating: 8.5,
      startedAt: MOVED_AT,
    });
  });

  it('keeps the start a move stamped while a refused rating waits to be corrected', async () => {
    // The hole the plan's fix left. A refused value is never sent, so the form stays out of step
    // with the server on purpose — and a form that re-seeds only when nothing is owed then never
    // takes the start the move stamped. Corrected, the rating went with an empty Started.
    boardServer();
    const title = passesOnServer(
      libraryItem({ mediaId: 3003, title: 'Celeste' }),
      logEntry({ id: 7, status: 'Backlog' }),
    );

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    const rating = await screen.findByRole('spinbutton', { name: 'Exact rating' });
    await userEvent.type(rating, '8.75');
    expect(await screen.findByRole('alert', {}, autosaves)).toHaveTextContent(
      'at most one decimal place',
    );

    await moveFromJournal('Backlog', 'Playing');

    // The stamped start reaches the form, and the refused rating stays to be corrected.
    await waitFor(() => expect(screen.getByLabelText('Started')).toHaveValue('2026-10-07'), slow);
    expect(rating).toHaveValue(8.75);

    await userEvent.clear(rating);
    await userEvent.type(rating, '8.5');

    await waitFor(
      () =>
        expect(title.passes[0]).toMatchObject({
          status: 'InProgress',
          rating: 8.5,
          startedAt: MOVED_AT,
        }),
      autosaves,
    );
  });

  it('does not let a save owed from before a move put the pass back where it was', async () => {
    // The race the other way round: the move is sent, and the save the form was holding goes
    // after it while its answer is still on the way, carrying the column it was loaded with.
    // The server moved the pass and then put it back.
    boardServer();
    const title = passesOnServer(
      libraryItem({ mediaId: 3003, title: 'Celeste' }),
      logEntry({ id: 7, status: 'Backlog' }),
      { moveAnswersAfter: AUTOSAVE_MS + 500 },
    );

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    await userEvent.type(await screen.findByRole('spinbutton', { name: 'Exact rating' }), '8.5');
    await moveFromJournal('Backlog', 'Playing');

    expect(await screen.findByRole('button', { name: 'Column: Playing' }, slow)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Started')).toHaveValue('2026-10-07'), slow);

    await new Promise((resolve) => setTimeout(resolve, AUTOSAVE_MS + 300));
    expect(title.passes[0]).toMatchObject({
      status: 'InProgress',
      rating: 8.5,
      startedAt: MOVED_AT,
    });
  });
});

/**
 * The board on a phone: one column at a time, chosen from a switcher that counts all of them.
 *
 * Picked on 1 October 2026 from four layouts rendered at 390px. Below Tailwind's `md` the board
 * shows one column, and a segmented switcher pinned to the top of the screen chooses which.
 * Every other test in this file runs in jsdom's window, which has no media queries and so gets
 * the board side by side; these give it a phone's width.
 */
/**
 * A card leaving Completed, which asks first: decided at the #14 pickup over an *Undo* after
 * every move, because a mistaken finish can be noticed hours later.
 *
 * By its menu here. A drag ends in the same question, and a drag gets a real browser: see
 * `board.spec.ts`.
 */
describe('BoardPage, a card leaving Completed', () => {
  const TITLE = 'Hollow Knight: Silksong';

  /** Finished by mistake at 3:14 this morning. */
  const finished = (overrides: Partial<LibraryItem> = {}) =>
    libraryItem({
      mediaId: 3003,
      title: TITLE,
      currentStatus: 'Completed',
      lastActivity: '2026-10-08T07:14:00+00:00',
      completedAt: '2026-10-08T07:14:00+00:00',
      ...overrides,
    });

  async function moveByMenu(to: string) {
    await userEvent.click(await screen.findByRole('button', { name: `Options for ${TITLE}` }));
    await userEvent.click(screen.getByRole('button', { name: `Move to ${to}` }));
  }

  /** The card, which is where the question is asked. */
  const card = () =>
    within(
      screen.getAllByRole('listitem').find((item) => within(item).queryByText(TITLE) !== null)!,
    );

  it('asks on the card whether it was finished, and moves nothing until told', async () => {
    const board = boardServer({ columns: { Completed: [finished()] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('Playing');

    expect(card().getByText('Did you finish it on Oct 8, 2026?')).toBeInTheDocument();
    // The menu's item has gone with the menu, so the keyboard goes to the first answer.
    expect(card().getByRole('button', { name: 'Yes — start a new pass' })).toHaveFocus();
    expect(board.transitions).toEqual([]);
  });

  it('starts a new pass when it was finished', async () => {
    const board = boardServer({ columns: { Completed: [finished()] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('Playing');
    await userEvent.click(card().getByRole('button', { name: 'Yes — start a new pass' }));

    await waitFor(() =>
      expect(board.transitions).toEqual([{ mediaId: 3003, status: 'InProgress' }]),
    );
  });

  it('puts the pass back when it was never finished', async () => {
    const board = boardServer({ columns: { Completed: [finished()] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('On Hold');
    await userEvent.click(card().getByRole('button', { name: 'No — move it to On Hold' }));

    await waitFor(() =>
      expect(board.transitions).toEqual([{ mediaId: 3003, status: 'OnHold', notFinished: true }]),
    );
    expect(screen.queryByText(/Did you finish it/)).not.toBeInTheDocument();
  });

  it('leaves the card in Completed when cancelled, and hands the keyboard back to its corner', async () => {
    const board = boardServer({ columns: { Completed: [finished()] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('Dropped');
    await userEvent.click(card().getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText(/Did you finish it/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Options for ${TITLE}` })).toHaveFocus();
    expect(board.transitions).toEqual([]);
  });

  it('cancels on Escape, as the card menu closes on it', async () => {
    const board = boardServer({ columns: { Completed: [finished()] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('Playing');
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByText(/Did you finish it/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Options for ${TITLE}` })).toHaveFocus();
    expect(board.transitions).toEqual([]);
  });

  it('asks without a day when the finish has been cleared, never naming the start instead', async () => {
    // A card's own date falls back to the start when there is no finish, so the question cannot
    // read it: that would ask whether you finished it on the day you began.
    boardServer({
      columns: {
        Completed: [finished({ lastActivity: '2026-09-17T23:00:00+00:00', completedAt: null })],
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('Playing');

    expect(card().getByText('Did you finish it?')).toBeInTheDocument();
  });

  it('asks on the card that was moved and on no other', async () => {
    boardServer({
      columns: {
        Completed: [finished(), libraryItem({ mediaId: 3004, title: 'Celeste', currentStatus: 'Completed' })],
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('Playing');

    expect(screen.getAllByText(/Did you finish it/)).toHaveLength(1);
    expect(card().getByText(/Did you finish it/)).toBeInTheDocument();
  });

  it('asks nothing of a card leaving any other column', async () => {
    const board = boardServer({
      columns: { InProgress: [finished({ currentStatus: 'InProgress', completedAt: null })] },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await moveByMenu('Completed');

    await waitFor(() =>
      expect(board.transitions).toEqual([{ mediaId: 3003, status: 'Completed' }]),
    );
    expect(screen.queryByText(/Did you finish it/)).not.toBeInTheDocument();
  });
});

describe('BoardPage, a column past a page', () => {
  /** Backlog's next 100, as a reader asks for them. */
  async function loadMore(name: string, last: string) {
    const column = await screen.findByRole('region', { name });
    await userEvent.click(await within(column).findByRole('button', { name: 'Load more' }));
    await within(column).findByText(last);
    return column;
  }

  it('draws a card moved out of a column with two pages loaded once, in the column it went to', async () => {
    // A move takes the card out of whichever page it is on. Left on the second, it would be
    // drawn in the column it left as well as the one it went to: one media id mounted twice,
    // which is a card nobody can drag (see docs/board.md, A card mounted twice).
    boardServer({ columns: { Backlog: manyGames(140) } });
    const held = heldMoves();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const backlog = await loadMore('Backlog 140', 'Game 140');

    await userEvent.click(within(backlog).getByRole('button', { name: 'Options for Game 130' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Completed' }));

    // Read while the move is on its way, before an answer and a refetch can tidy the cache.
    const completed = screen.getByRole('region', { name: /^Completed/ });
    await waitFor(() =>
      expect(within(completed).getByRole('button', { name: 'Game 130' })).toBeInTheDocument(),
    );
    expect(cardsNamed('Game 130')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Backlog 139' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Completed 1' })).toBeInTheDocument();

    held.release();
  });

  it('writes the order of every page it has loaded after a move into it, and keeps them loaded', async () => {
    // A move into a column in My order stores the column as it is drawn, with the card where it
    // was let go: from a menu, at the foot of what is loaded. With two pages in that is all 140
    // and the card; the server numbers anything a board has not loaded after what it sent.
    const board = boardServer({
      columns: {
        Backlog: manyGames(140, { firstId: 5001 }),
        InProgress: [libraryItem({ mediaId: 6001, title: 'Hades', currentStatus: 'InProgress' })],
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const backlog = await loadMore('Backlog 140', 'Game 140');

    await userEvent.click(screen.getByRole('button', { name: 'Options for Hades' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Backlog' }));

    await waitFor(() => expect(board.reorders).toHaveLength(1));
    expect(board.reorders[0]).toEqual({
      hobby: 'games',
      status: 'Backlog',
      mediaIds: [...Array.from({ length: 140 }, (_, index) => 5001 + index), 6001],
    });

    // And the column the move settles asks again for both pages it had, rather than going back
    // to its first 100 under the reader's hand.
    await waitFor(() =>
      expect(board.queriesFor('Backlog').map((query) => query.get('page'))).toEqual([
        '1',
        '2',
        '1',
        '2',
      ]),
    );
    expect(within(backlog).getByText('Game 140')).toBeInTheDocument();
  });
});

describe('BoardPage, on a phone', () => {
  let phone: ReturnType<typeof windowOfWidth>;

  beforeEach(() => {
    phone = windowOfWidth(390);
  });

  afterEach(() => vi.unstubAllGlobals());

  /** What each segment says, in order: a column's name and how many titles are in it. */
  const segments = () =>
    within(screen.getByRole('radiogroup', { name: 'Columns' }))
      .getAllByRole('radio')
      .map((segment) => segment.textContent);

  it('shows one column at a time, under a switcher that counts every column', async () => {
    // The page was five columns stacked, about three screens of Backlog before Completed began.
    boardServer({
      columns: {
        Backlog: [libraryItem({ title: 'Celeste' }), libraryItem({ title: 'Hades' })],
        Completed: [libraryItem({ title: 'Outer Wilds', currentStatus: 'Completed' })],
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('radiogroup', { name: 'Columns' });

    await waitFor(() =>
      expect(segments()).toEqual([
        'Backlog 2',
        'Playing 0',
        'On Hold 0',
        'Completed 1',
        'Dropped 0',
      ]),
    );
    expect(screen.getByRole('radio', { name: 'Backlog 2' })).toBeChecked();
    expect(screen.getByRole('region', { name: 'Backlog 2' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /^Completed/ })).not.toBeInTheDocument();
  });

  it("puts a column's hours beside its sort control, where its heading would be", async () => {
    // The switcher says the column's name and count, so the column's heading leaves the screen
    // and its sort control is all that is left in the row. The workshop put the hours there,
    // rather than under each segment's count, where Completed's comparison has no room.
    boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste' }), libraryItem({ title: 'Hades' })] },
      hours: { Backlog: { ...NO_HOURS, length: 61.82, lengthTitles: 2 } },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    const line = await screen.findByRole('img', { name: 'About 62 hours to beat' });
    const sort = screen.getByRole('combobox', { name: 'Backlog order' });
    expect(line.compareDocumentPosition(sort) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // And not in the switcher, whose segments stay a name over a count.
    expect(segments()).toContain('Backlog 2');
  });

  it("opens a count's list from beside the sort control, and a title from it opens its journal", async () => {
    // The line sits where the heading was, beside the sort control, and its count with it. The
    // list opens under the whole header at the column's width, which is the layout's to show
    // and the e2e suite's to measure.
    playingWithPhantomBladeZero();
    journalServer({ detail: gameDetail({ id: 911, title: 'Phantom Blade Zero' }) });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: /^Playing/ }));

    const count = await screen.findByRole('button', { name: '1 with no estimate' });
    const sort = screen.getByRole('combobox', { name: 'Playing order' });
    expect(count.compareDocumentPosition(sort) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(segments()).toContain('Playing 2');

    await userEvent.click(count);
    await userEvent.click(
      within(screen.getByRole('group', { name: '1 with no estimate' })).getByRole('button', {
        name: 'Phantom Blade Zero',
      }),
    );

    expect(await screen.findByRole('dialog', { name: 'Phantom Blade Zero' })).toBeInTheDocument();
  });

  it('shows the column that is chosen, and only that one', async () => {
    boardServer({
      columns: {
        Backlog: [libraryItem({ title: 'Celeste' })],
        Completed: [libraryItem({ title: 'Outer Wilds', currentStatus: 'Completed' })],
      },
    });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: /^Completed/ }));

    expect(await screen.findByRole('region', { name: 'Completed 1' })).toBeInTheDocument();
    expect(screen.getByText('Outer Wilds')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /^Backlog/ })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Completed 1' })).toBeChecked();
  });

  it("counts each column from the column's own request, year and all", async () => {
    // A segment's count is the total its column would show, so it has to come from the same
    // request: the same key, so the column on screen and its segment share one fetch rather
    // than making two; and the same year, or Completed's segment would count every completion
    // there has ever been while its column showed this year's.
    const board = boardServer({ years: [2026] });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('radiogroup', { name: 'Columns' });

    await waitFor(() => expect(board.queriesFor('Completed')).toHaveLength(1));
    expect(board.queriesFor('Completed')[0]?.get('year')).toBe('2026');
    expect(board.queriesFor('Backlog')).toHaveLength(1);
  });

  it('counts a column past a page whole, from its first page, and asks for it once', async () => {
    // The segment is the heading's count on a phone, and a column of 140 shows its first 100:
    // the count is the column's, read off the first page it shares with the column (#35).
    const board = boardServer({ columns: { Backlog: manyGames(140) } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByText('Game 100');

    expect(screen.getByRole('radio', { name: 'Backlog 140' })).toBeChecked();
    expect(board.queriesFor('Backlog')).toHaveLength(1);
  });

  it('counts a card moved from its menu in the column it went to', async () => {
    // A move writes both columns' cached answers, and the switcher reads those same answers.
    boardServer({ years: [2026] });
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste' }));

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Completed' }));

    expect(await screen.findByRole('radio', { name: 'Completed 1' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Backlog 0' })).toBeInTheDocument();
  });

  it('offers only the columns the board is drawing', async () => {
    // A column taken off in Settings is not on the board, so it is not in the switcher either.
    localStorage.setItem(hiddenColumnsKey('games'), JSON.stringify(['OnHold', 'Dropped']));
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('radiogroup', { name: 'Columns' });

    expect(segments()).toEqual(['Backlog 0', 'Playing 0', 'Completed 0']);
  });

  it('goes back to Backlog when the column it is showing is taken off in Settings', async () => {
    // Otherwise the board would be showing a column it is no longer drawing. Backlog, because it
    // is the one column that cannot be taken off.
    boardServer({ columns: { Backlog: [libraryItem({ title: 'Celeste' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: /^On Hold/ }));
    expect(await screen.findByRole('region', { name: /^On Hold/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'On Hold' }));

    expect(await screen.findByRole('region', { name: 'Backlog 1' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Backlog 1' })).toBeChecked();
  });

  it('opens Dropped when it is the column chosen, rather than folding it', async () => {
    // Side by side, Dropped starts folded so it stays out of the way. On a phone, choosing it in
    // the switcher is already asking to see it, and a folded column would need a second tap.
    boardServer({ columns: { Dropped: [libraryItem({ title: 'Anthem', currentStatus: 'Dropped' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: /^Dropped/ }));

    expect(await screen.findByText('Anthem')).toBeInTheDocument();
    // In the column: the calendar under it keeps its own arrow at every width.
    expect(
      within(screen.getByRole('region', { name: /^Dropped/ })).queryByRole('button', {
        name: /^(Collapse|Expand) /,
      }),
    ).not.toBeInTheDocument();
  });

  it('shows a column collapsed side by side whole, with no arrow', async () => {
    // A collapse is a way of looking at the board side by side. On a phone, choosing a column in
    // the switcher is asking to see it, so what is stored does not apply here.
    localStorage.setItem(collapsedColumnsKey('games'), JSON.stringify(['Completed']));
    boardServer({ columns: { Completed: [libraryItem({ title: 'Celeste', currentStatus: 'Completed' })] } });

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.click(await screen.findByRole('radio', { name: /^Completed/ }));

    expect(await screen.findByText('Celeste')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: /^Completed/ })).queryByRole('button', {
        name: /^(Collapse|Expand) /,
      }),
    ).not.toBeInTheDocument();
  });

  it('has nothing to switch between when Backlog is the only column drawn', async () => {
    localStorage.setItem(
      hiddenColumnsKey('games'),
      JSON.stringify(['InProgress', 'OnHold', 'Completed', 'Dropped']),
    );
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    expect(await screen.findByRole('region', { name: 'Backlog 0' })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Columns' })).not.toBeInTheDocument();
  });

  it("says a column's name once, in the switcher, and still names the column to a screen reader", async () => {
    // The switcher already reads "Backlog 2" directly above the column, so the column's own
    // heading would say it again. Hidden from sight rather than removed, because it is what the
    // column region is named by.
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    expect(await screen.findByRole('heading', { name: 'Backlog 0' })).toHaveClass('sr-only');
    expect(screen.getByRole('region', { name: 'Backlog 0' })).toBeInTheDocument();
  });

  it('puts every column side by side again when the window widens', async () => {
    // A phone turned sideways past the line, or a desktop window dragged wide.
    boardServer();

    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await screen.findByRole('radiogroup', { name: 'Columns' });

    act(() => phone.resize(1024));

    expect(await screen.findByRole('region', { name: 'Completed 0' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Backlog 0' })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Columns' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Backlog 0' })).not.toHaveClass('sr-only');
  });
});

/**
 * The same page, at `/board/movies`.
 *
 * A handful of cases rather than the whole file over again: what is worth pinning is that the
 * slug in the address reaches every word on the board, and that the board asks the API for the
 * hobby it is showing. Everything else here is the platform, and the platform is already held
 * by the games cases above.
 */
describe('BoardPage, on films', () => {
  const FILMS = { route: '/board/movies', path: '/board/:hobby' };

  it('calls the columns what a film in them is called', async () => {
    // The wire is unchanged — InProgress is still InProgress — and only the label moves. Three
    // of the five columns keep their word, which is what makes the other two easy to miss.
    boardServer({ hobby: 'movies' });

    renderWithProviders(<BoardPage />, FILMS);
    await screen.findByRole('heading', { name: 'Backlog 0' });

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Backlog 0', 'Watching 0', 'On Hold 0', 'Watched 0', 'Dropped 0']);
  });

  it('asks the API for the hobby in the address', async () => {
    // `boardServer` answers with nothing for any other hobby, deliberately: a films board handed
    // the games fixtures would pass a test that proves nothing, and it would pass it silently.
    const board = boardServer({
      hobby: 'movies',
      columns: { Backlog: [libraryItem({ hobby: 'movies', title: 'Arrival' })] },
    });

    renderWithProviders(<BoardPage />, FILMS);

    expect(await screen.findByText('Arrival')).toBeInTheDocument();
    expect(board.queriesFor('Backlog')[0]?.get('hobby')).toBe('movies');
  });

  it('orders a column by runtime, under that name', async () => {
    // One field and one sort value serve both hobbies — `sort=length` — so a column always
    // agrees with the cards in it. Only the word changes: Time to beat, or Runtime.
    const board = boardServer({ hobby: 'movies' });

    renderWithProviders(<BoardPage />, FILMS);
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Watched order' }),
      'length',
    );

    await waitFor(() =>
      expect(board.queriesFor('Completed').at(-1)?.get('sort')).toBe('length'),
    );
    expect(
      within(screen.getByRole('combobox', { name: 'Watched order' })).getByRole('option', {
        name: 'Runtime',
      }),
    ).toBeInTheDocument();
  });

  it('opens a film’s journal, with a film’s fields', async () => {
    boardServer({
      hobby: 'movies',
      columns: { Backlog: [libraryItem({ mediaId: 4004, hobby: 'movies', title: 'Arrival' })] },
    });
    movieJournalServer({ detail: movieDetail({ title: 'Arrival' }) });

    renderWithProviders(<BoardPage />, FILMS);
    await userEvent.click(await screen.findByRole('button', { name: 'Arrival' }));

    expect(await screen.findByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.getByLabelText('Watched')).toBeInTheDocument();
    expect(screen.queryByLabelText('Hours played')).not.toBeInTheDocument();
  });
});

/**
 * The same page again, at `/board/tv`.
 *
 * Fewer cases than films, because films already proved that the slug reaches every word. What
 * is here is the two things only a show has: a length label that had to be a different word,
 * and a card that says where you are.
 */
describe('BoardPage, on TV', () => {
  const TV = { route: '/board/tv', path: '/board/:hobby' };

  it('calls the columns what a show in them is called', async () => {
    boardServer({ hobby: 'tv' });

    renderWithProviders(<BoardPage />, TV);
    await screen.findByRole('heading', { name: 'Backlog 0' });

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Backlog 0', 'Watching 0', 'On Hold 0', 'Watched 0', 'Dropped 0']);
  });

  it('asks the API for the hobby in the address', async () => {
    const board = boardServer({
      hobby: 'tv',
      columns: { Backlog: [libraryItem({ hobby: 'tv', title: 'Severance' })] },
    });

    renderWithProviders(<BoardPage />, TV);

    expect(await screen.findByText('Severance')).toBeInTheDocument();
    expect(board.queriesFor('Backlog')[0]?.get('hobby')).toBe('tv');
  });

  it('orders a column by the whole run, under a name Runtime is not free to take', async () => {
    // `sort=length` again, and the third word for it. Runtime is spoken for on this board — the
    // drawer's facts band calls one episode that — so the sort has to say Time to watch or two
    // controls a few inches apart would name numbers that differ by a factor of nineteen.
    const board = boardServer({ hobby: 'tv' });

    renderWithProviders(<BoardPage />, TV);
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Watched order' }),
      'length',
    );

    await waitFor(() => expect(board.queriesFor('Completed').at(-1)?.get('sort')).toBe('length'));
    expect(
      within(screen.getByRole('combobox', { name: 'Watched order' })).getByRole('option', {
        name: 'Time to watch',
      }),
    ).toBeInTheDocument();
  });

  it('says on the card which episode you are up to', async () => {
    boardServer({
      hobby: 'tv',
      columns: {
        InProgress: [
          libraryItem({ hobby: 'tv', title: 'Severance', seasonNumber: 2, episodeNumber: 4 }),
        ],
      },
    });

    renderWithProviders(<BoardPage />, TV);

    expect(await screen.findByText('S2 E4')).toBeInTheDocument();
  });

  it("opens a show's journal, with a show's fields", async () => {
    boardServer({
      hobby: 'tv',
      columns: { Backlog: [libraryItem({ mediaId: 5005, hobby: 'tv', title: 'Severance' })] },
    });
    tvJournalServer({ detail: tvShowDetail({ title: 'Severance' }) });

    renderWithProviders(<BoardPage />, TV);
    await userEvent.click(await screen.findByRole('button', { name: 'Severance' }));

    expect(await screen.findByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.getByLabelText('Season')).toBeInTheDocument();
    expect(screen.getByLabelText('Episode')).toBeInTheDocument();
    expect(screen.queryByLabelText('Hours played')).not.toBeInTheDocument();
  });
});

/**
 * Found at #25's pickup: the Stats page's answer is kept 30 seconds by the app's stale time, and
 * nothing on the board told it a finish had changed. So a move, a rating or an add made within 30
 * seconds of leaving the page was missing from it on the way back, and for the five minutes an
 * unwatched answer is kept, the old numbers were drawn first.
 *
 * Each write that can change a finish now drops what the page was given, so it asks afresh. Tested
 * on what the cache is left holding, because the test client's stale time is nought and would never
 * show the first half of that.
 */
describe('BoardPage, and the Stats page’s saved numbers', () => {
  /** A board whose client is holding the Stats page's year and its years, as a visit leaves them. */
  async function afterAVisitToStats() {
    const rendered = renderWithProviders(<BoardPage />, { ...BOARD_ROUTE, keepsCache: true });
    rendered.queryClient.setQueryData(statsKey('games', 2026), stats({ finished: [finish({ title: 'Celeste' })] }));
    rendered.queryClient.setQueryData(statsYearsKey('games'), [2026]);
    await screen.findByRole('button', { name: 'Celeste' });
    return rendered.queryClient;
  }

  const dropped = (queryClient: QueryClient) => () => {
    expect(queryClient.getQueryState(statsKey('games', 2026))).toBeUndefined();
    expect(queryClient.getQueryState(statsYearsKey('games'))).toBeUndefined();
  };

  it('drops them when a card moves', async () => {
    boardServer();
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste', currentStatus: 'Backlog' }));

    const queryClient = await afterAVisitToStats();
    await userEvent.click(screen.getByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Playing' }));

    await waitFor(dropped(queryClient));
  });

  it('drops them when a card is taken off the board', async () => {
    boardServer();
    movingCard(libraryItem({ mediaId: 3001, title: 'Celeste', currentStatus: 'Completed' }));

    const queryClient = await afterAVisitToStats();
    await userEvent.click(screen.getByRole('button', { name: 'Options for Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove from board' }));
    await userEvent.click(screen.getByRole('button', { name: 'Really remove?' }));

    await waitFor(dropped(queryClient));
  });

  it('drops them when the journal writes a pass', async () => {
    boardServer({ columns: { Completed: [libraryItem({ mediaId: 3001, title: 'Celeste', currentStatus: 'Completed' })] } });
    const journal = journalServer({
      detail: gameDetail({ id: 3001, title: 'Celeste', logEntries: [logEntry({ id: 7, status: 'Completed', rating: 9 })] }),
    });

    const queryClient = await afterAVisitToStats();
    await userEvent.click(screen.getByRole('button', { name: 'Celeste' }));
    const rating = await screen.findByRole('spinbutton', { name: 'Exact rating' });
    await userEvent.clear(rating);
    await userEvent.type(rating, '7');

    await waitFor(() => expect(journal.saved).toHaveLength(1));
    await waitFor(dropped(queryClient));
  });

  it('drops them when a title is added from the search strip', async () => {
    searchServer({ results: [game({ id: 3002, title: 'Hollow Knight' })] });
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3001, title: 'Celeste' })] } });

    const queryClient = await afterAVisitToStats();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search games' }), 'hollow');
    await userEvent.click(await screen.findByRole('button', { name: 'Add Hollow Knight to playing' }));

    await waitFor(dropped(queryClient));
  });
});
