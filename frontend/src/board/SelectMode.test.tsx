import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { BoardPage } from './BoardPage';
import { hiddenColumnsKey, setColumnHidden } from './hiddenColumns';
import { boardServer, libraryItem, manyGames } from '../test/library';
import { renderWithProviders } from '../test/render';
import { server } from '../test/server';
import { windowOfWidth } from '../test/media';
import { lastYearAdded, rememberYearAdded } from '../search/lastYear';
import type { LibraryItem, LogStatus } from '../api/types';

/**
 * #37, moving several cards at once: a column's Select mode, its bar at the window's foot, and the
 * moves, a card at a time through the route a drag uses. Workshopped in two rounds on 5 and 6
 * December 2026, every pick the recommendation; see #37 in docs/plans/games-board-next.md. The
 * look is `ColumnProto.tsx` in the gitignored workshop folder.
 */

const BOARD_ROUTE = { route: '/board/games', path: '/board/:hobby' };

const onHold = (mediaId: number, title: string, overrides: Partial<LibraryItem> = {}) =>
  libraryItem({
    mediaId,
    title,
    currentStatus: 'OnHold',
    lastActivity: '2026-08-26T16:00:00+00:00',
    ...overrides,
  });

/** On Hold as round two drew it: three games paused this year, each with a start. */
const WITCH = onHold(701, 'Witch on the Holy Night');
const ZELDA = onHold(702, 'The Legend of Zelda: Echoes of Wisdom');
const ASTLIBRA = onHold(703, 'Astlibra Revision');

function board(columns: Partial<Record<LogStatus, LibraryItem[]>> = {}) {
  return boardServer({
    columns: {
      Backlog: [libraryItem({ mediaId: 901, title: 'Tunic' })],
      InProgress: [libraryItem({ mediaId: 801, title: 'Hades', currentStatus: 'InProgress' })],
      OnHold: [WITCH, ZELDA, ASTLIBRA],
      ...columns,
    },
    years: [2026],
  });
}

const column = (name: RegExp) => screen.getByRole('region', { name });

/** Presses a column's Select, once its cards are in. */
async function select(name: RegExp, firstCard: string) {
  const region = await screen.findByRole('region', { name });
  await within(region).findByText(firstCard);
  await userEvent.click(within(region).getByRole('button', { name: 'Select' }));
  return region;
}

const box = (title: string) => screen.getByRole('checkbox', { name: `Select ${title}` });

/** A card in the mode, found by its box. */
const cardOf = (title: string) => box(title).closest('li')!;

const ticked = (titles: string[]) =>
  titles.filter((title) => (box(title) as HTMLInputElement).checked);

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('the Select mode', () => {
  it('offers Select in the header of every column with cards, after Pick and before the sort control', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    const backlog = await screen.findByRole('region', { name: /^Backlog/ });
    await within(backlog).findByText('Tunic');

    const pick = within(backlog).getByRole('button', { name: 'Pick' });
    const selectButton = within(backlog).getByRole('button', { name: 'Select' });
    const sort = within(backlog).getByRole('combobox', { name: 'Backlog order' });
    expect(pick.compareDocumentPosition(selectButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(selectButton.compareDocumentPosition(sort) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(within(column(/^Playing/)).getByRole('button', { name: 'Select' })).toBeInTheDocument();
    expect(within(column(/^On Hold/)).getByRole('button', { name: 'Select' })).toBeInTheDocument();

    // Nothing to tick in a column with no cards.
    expect(within(column(/^Completed/)).queryByRole('button', { name: 'Select' })).not.toBeInTheDocument();
  });

  it('offers no Select on a collapsed column, which has no cards to tick', async () => {
    // Dropped is collapsed until it is opened (#29), and it stays a place to move cards into.
    board({ Dropped: [libraryItem({ mediaId: 1101, title: 'Fire Emblem Engage', currentStatus: 'Dropped' })] });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await screen.findByText('Tunic');
    expect(within(column(/^Dropped/)).queryByRole('button', { name: 'Select' })).not.toBeInTheDocument();
  });

  it('puts a box on every card of its column and on no other, with Done in Select’s place', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    const region = await select(/^On Hold/, 'Astlibra Revision');

    expect(
      within(region)
        .getAllByRole('checkbox')
        .map((checkbox) => checkbox.getAttribute('aria-label')),
    ).toEqual([
      // Select all is a box too, named by its words.
      null,
      'Select Witch on the Holy Night',
      'Select The Legend of Zelda: Echoes of Wisdom',
      'Select Astlibra Revision',
    ]);
    expect(within(region).getByRole('checkbox', { name: 'Select all' })).toBeInTheDocument();
    expect(within(column(/^Playing/)).queryByRole('checkbox')).not.toBeInTheDocument();

    expect(within(region).queryByRole('button', { name: 'Select' })).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Done' })).toHaveClass('text-accent');
  });

  it('ticks a card pressed anywhere on it, and opens no journal', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');

    // The name is no way into the journal in the mode, as a share's card has none.
    expect(within(cardOf('Astlibra Revision')).queryByRole('button', { name: 'Astlibra Revision' })).toBeNull();

    await userEvent.click(within(cardOf('Astlibra Revision')).getByText('Astlibra Revision'));
    expect(ticked(['Witch on the Holy Night', 'Astlibra Revision'])).toEqual(['Astlibra Revision']);

    await userEvent.click(cardOf('Astlibra Revision'));
    expect(ticked(['Astlibra Revision'])).toEqual([]);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('takes the keyboard to a card’s box when the card is pressed', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');

    await userEvent.click(within(cardOf('Witch on the Holy Night')).getByText('Witch on the Holy Night'));

    expect(box('Witch on the Holy Night')).toHaveFocus();
  });

  it('draws a card in the mode with no options corner and nothing to carry it by', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');

    expect(within(region).queryByRole('button', { name: /^Options for/ })).not.toBeInTheDocument();

    // dnd-kit marks a sortable with a role description and a place in the tab order; a card in the
    // mode is no sortable, so nothing starts a drag from it, pointer or keyboard.
    const card = cardOf('Witch on the Holy Night');
    expect(card).not.toHaveAttribute('aria-roledescription');
    expect(card).not.toHaveAttribute('tabindex');
    expect(card).toHaveClass('cursor-pointer');
  });

  it('wears the accent’s edge on a ticked card, and the card’s own edge otherwise', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');

    await userEvent.click(box('Witch on the Holy Night'));

    expect(cardOf('Witch on the Holy Night')).toHaveClass('border-accent');
    expect(cardOf('Witch on the Holy Night')).not.toHaveClass('border-card-line');
    expect(cardOf('Astlibra Revision')).toHaveClass('border-card-line');
    expect(cardOf('Astlibra Revision')).not.toHaveClass('border-accent');
  });

  it('ticks the run from the last card pressed with Shift', async () => {
    // One instance, so the Shift held is the Shift the click carries.
    const user = userEvent.setup();
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');

    await user.click(cardOf('Witch on the Holy Night'));
    await user.keyboard('{Shift>}');
    await user.click(cardOf('Astlibra Revision'));
    await user.keyboard('{/Shift}');

    expect(ticked([WITCH.title, ZELDA.title, ASTLIBRA.title])).toEqual([WITCH.title, ZELDA.title, ASTLIBRA.title]);
  });

  it('ticks a box with Space, and a run with Shift and Space when the click carries no Shift', async () => {
    // Firefox's click from Shift+Space carries no Shift, measured at #32's build: the key says so.
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');

    box(WITCH.title).focus();
    await userEvent.keyboard(' ');
    expect(ticked([WITCH.title])).toEqual([WITCH.title]);

    fireEvent.keyDown(box(ASTLIBRA.title), { key: ' ', shiftKey: true });
    fireEvent.click(box(ASTLIBRA.title), { shiftKey: false });

    expect(ticked([WITCH.title, ZELDA.title, ASTLIBRA.title])).toEqual([WITCH.title, ZELDA.title, ASTLIBRA.title]);
  });

  it('ticks every card shown with Select all, and unticks them again', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');

    await userEvent.click(within(region).getByRole('checkbox', { name: 'Select all' }));
    expect(ticked([WITCH.title, ZELDA.title, ASTLIBRA.title])).toHaveLength(3);
    expect(within(region).getByRole('checkbox', { name: 'Select all' })).toBeChecked();

    await userEvent.click(within(region).getByRole('checkbox', { name: 'Select all' }));
    expect(ticked([WITCH.title, ZELDA.title, ASTLIBRA.title])).toEqual([]);
  });

  it('says Select the 100 shown in a column past a page, and ticks the cards loaded', async () => {
    // A selection is what is on screen: the rest of the column is a Load more away.
    board({ Backlog: manyGames(140) });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^Backlog/, 'Game 1');

    await userEvent.click(within(region).getByRole('checkbox', { name: 'Select the 100 shown' }));

    const boxes = within(region)
      .getAllByRole('checkbox')
      .filter((checkbox) => checkbox.getAttribute('aria-label')?.startsWith('Select Game'));
    expect(boxes).toHaveLength(100);
    expect(boxes.every((checkbox) => (checkbox as HTMLInputElement).checked)).toBe(true);
  });

  it('leaves with Done, nothing ticked, and the column as it was', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await userEvent.click(box(WITCH.title));

    await userEvent.click(within(region).getByRole('button', { name: 'Done' }));

    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Select' })).toHaveFocus();
    expect(within(region).getByRole('button', { name: `Options for ${WITCH.title}` })).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: WITCH.title })).toBeInTheDocument();

    // And nothing kept for the next time.
    await userEvent.click(within(region).getByRole('button', { name: 'Select' }));
    expect(ticked([WITCH.title])).toEqual([]);
  });

  it('leaves on Escape, and hands the keyboard back to Select', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');

    await userEvent.click(cardOf(ZELDA.title));
    await userEvent.keyboard('{Escape}');

    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Select' })).toHaveFocus();
  });

  it('selects in one column at a time', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const held = await select(/^On Hold/, 'Astlibra Revision');
    await userEvent.click(box(WITCH.title));

    await userEvent.click(within(column(/^Playing/)).getByRole('button', { name: 'Select' }));

    expect(within(held).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(column(/^Playing/)).getByRole('checkbox', { name: 'Select Hades' })).not.toBeChecked();

    // And back: a column selecting again starts from nothing ticked.
    await userEvent.click(within(held).getByRole('button', { name: 'Select' }));
    expect(ticked([WITCH.title, ZELDA.title, ASTLIBRA.title])).toEqual([]);
  });

  it('leaves the rest of the board as it is while a column selects', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');

    const playing = column(/^Playing/);
    expect(within(playing).getByRole('button', { name: 'Hades' })).toBeInTheDocument();
    expect(within(playing).getByRole('button', { name: 'Options for Hades' })).toBeInTheDocument();
  });

  it('keeps what is ticked when the column is asked again', async () => {
    // Held above the cards, as the card asking whether it was finished is: a refetch remounts them.
    board();
    const { queryClient } = renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await userEvent.click(box(ZELDA.title));

    await queryClient.refetchQueries({ queryKey: ['library', 'games', 'OnHold'] });

    await waitFor(() => expect(ticked([WITCH.title, ZELDA.title, ASTLIBRA.title])).toEqual([ZELDA.title]));
  });

  it('is on every board, in that board’s columns', async () => {
    boardServer({
      hobby: 'movies',
      columns: { InProgress: [libraryItem({ mediaId: 1201, title: 'Dune: Part Two', hobby: 'movies', currentStatus: 'InProgress' })] },
      years: [2026],
    });
    renderWithProviders(<BoardPage />, { route: '/board/movies', path: '/board/:hobby' });

    const region = await select(/^Watching/, 'Dune: Part Two');
    expect(within(region).getByRole('checkbox', { name: 'Select Dune: Part Two' })).toBeInTheDocument();
  });
});

const bar = () => screen.getByRole('group', { name: 'Move the cards selected' });
const noBar = () => screen.queryByRole('group', { name: 'Move the cards selected' });

/** Ticks titles in a column already selecting. */
async function tick(...titles: string[]) {
  for (const title of titles) {
    await userEvent.click(box(title));
  }
}

/**
 * Every move answered after a moment, so a run's moves could overlap if they were sent at once,
 * recording how many were ever on their way together. A title in `refuse` is answered once with
 * the server's refusal of a year before its start, in the journal's words; a title in `hold` waits
 * for its promise. Call after `boardServer`, whose own handler this goes in front of.
 */
function movesServer({
  refuse = [],
  hold = {},
}: { refuse?: number[]; hold?: Record<number, Promise<void>> } = {}) {
  const flight = { now: 0, most: 0 };
  const moves: { mediaId: number; body: Record<string, unknown> }[] = [];
  const refusing = new Set(refuse);

  server.use(
    http.post('/api/library/:mediaId/status', async ({ params, request }) => {
      const mediaId = Number(params['mediaId']);
      const body = (await request.json()) as Record<string, unknown>;
      moves.push({ mediaId, body });
      flight.now += 1;
      flight.most = Math.max(flight.most, flight.now);

      try {
        await (hold[mediaId] ?? delay(15));

        if (refusing.delete(mediaId)) {
          return HttpResponse.json(
            {
              title: 'One or more validation errors occurred.',
              status: 400,
              errors: { CompletedYear: ['Cannot be earlier than Started.'] },
            },
            { status: 400 },
          );
        }

        return HttpResponse.json(libraryItem({ mediaId, currentStatus: body['status'] as LogStatus }));
      } finally {
        flight.now -= 1;
      }
    }),
  );

  return { moves, flight };
}

describe('the bar', () => {
  it('is up while anything is ticked, at the window’s foot, saying how many and from where', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');

    expect(noBar()).not.toBeInTheDocument();
    await tick(WITCH.title, ASTLIBRA.title);

    expect(within(bar()).getByText('2 selected in On Hold')).toBeInTheDocument();
    // Floating at the window's foot, centred, from md: nothing on the board moves when it comes.
    const foot = bar().closest('[data-bar-foot]');
    expect(foot).toHaveClass('fixed', 'inset-x-0', 'bottom-4');
    expect(bar().closest('[data-pinned]')).toBeNull();

    await tick(WITCH.title, ASTLIBRA.title);
    expect(noBar()).not.toBeInTheDocument();
  });

  it('offers every other column the board draws, opening on the first', async () => {
    // A column taken off in Settings is not drawn, so the bar offers no move to it: the card
    // menu's rule (#27).
    localStorage.setItem(hiddenColumnsKey('games'), JSON.stringify(['Dropped']));
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    const to = within(bar()).getByRole('combobox', { name: 'Move to' });
    expect(within(to).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Backlog',
      'Playing',
      'Completed',
    ]);
    expect(to).toHaveValue('Backlog');
    expect(within(bar()).getByRole('button', { name: 'Move' })).toBeInTheDocument();
  });

  it('asks the queue’s year for Completed, the box starting at the year added last', async () => {
    rememberYearAdded('games', 2019);
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');

    expect(within(bar()).getByRole('textbox', { name: 'Year finished' })).toHaveValue('2019');
    expect(within(bar()).getByRole('button', { name: 'Move' })).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: 'Today' })).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: "I don't remember" })).toBeInTheDocument();
  });

  it('says a move into Backlog clears the start dates, counting the cards that have one', async () => {
    board({
      InProgress: [
        libraryItem({ mediaId: 801, title: 'Hades', currentStatus: 'InProgress', lastActivity: '2026-11-27T16:00:00+00:00' }),
        libraryItem({ mediaId: 802, title: 'Celeste', currentStatus: 'InProgress', lastActivityYear: 2019 }),
        libraryItem({ mediaId: 803, title: 'Tunic', currentStatus: 'InProgress' }),
      ],
    });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^Playing/, 'Hades');

    await tick('Hades', 'Celeste', 'Tunic');
    expect(within(bar()).getByText('Backlog clears their 2 start dates.')).toBeInTheDocument();

    await tick('Celeste');
    expect(within(bar()).getByText('Backlog clears its start date.')).toBeInTheDocument();

    await tick('Hades');
    expect(within(bar()).queryByText(/clears/)).not.toBeInTheDocument();

    await tick('Hades');
    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'OnHold');
    expect(within(bar()).queryByText(/clears/)).not.toBeInTheDocument();
  });

  it('leaves with Done in the bar, the keyboard on Select', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.click(within(bar()).getByRole('button', { name: 'Done' }));

    expect(noBar()).not.toBeInTheDocument();
    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Select' })).toHaveFocus();
  });

  it('leaves on Escape from the bar, as from a box', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    within(bar()).getByRole('button', { name: 'Move' }).focus();
    await userEvent.keyboard('{Escape}');

    expect(noBar()).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Select' })).toHaveFocus();
  });
});

describe('the moves', () => {
  it('moves the lot a card at a time through a drag’s route, top first, never two at once', async () => {
    board();
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(ASTLIBRA.title, WITCH.title, ZELDA.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Dropped');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    await waitFor(() => expect(api.moves.map((move) => move.mediaId)).toEqual([701, 702, 703]));
    expect(api.moves.map((move) => move.body)).toEqual([
      { status: 'Dropped' },
      { status: 'Dropped' },
      { status: 'Dropped' },
    ]);
    expect(api.flight.most).toBe(1);

    // And done, so its order and its settling are not still on their way into the next case.
    await screen.findByText('3 moved to Dropped.');
  });

  it('writes the order once, after the moves, with the lot at the foot of what is loaded', async () => {
    // Into a column showing 100 of 140: under the 100th and over the 40 never loaded, which the
    // server numbers after what it was sent, in the order they had (#35).
    const api = board({ Backlog: manyGames(140, { firstId: 5001 }) });
    movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await userEvent.click(within(column(/^On Hold/)).getByRole('checkbox', { name: 'Select all' }));

    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    await waitFor(() => expect(api.reorders).toHaveLength(1));
    expect(api.reorders[0]).toEqual({
      hobby: 'games',
      status: 'Backlog',
      mediaIds: [...Array.from({ length: 100 }, (_, index) => 5001 + index), 701, 702, 703],
    });
    await screen.findByText('3 moved to Backlog.');
  });

  it('writes no order into a column sorted any other way', async () => {
    // Where they land there is the sort's: only My order is written.
    const api = board();
    movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Playing order' }),
      'title',
    );
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'InProgress');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    await screen.findByText('1 moved to Playing.');
    expect(api.reorders).toEqual([]);
  });

  it('names the finish the bar was told, for every card, and keeps the year it moved in', async () => {
    board();
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title, ZELDA.title);
    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');
    const year = within(bar()).getByRole('textbox', { name: 'Year finished' });
    await userEvent.clear(year);
    await userEvent.type(year, '2019');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));
    await screen.findByText('2 moved to Completed, in 2019.');

    await select(/^On Hold/, 'Astlibra Revision');
    await tick(ASTLIBRA.title);
    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');
    await userEvent.click(within(bar()).getByRole('button', { name: "I don't remember" }));
    await screen.findByText('1 moved to Completed.');

    expect(api.moves.map((move) => move.body)).toEqual([
      { status: 'Completed', completedYear: 2019 },
      { status: 'Completed', completedYear: 2019 },
      { status: 'Completed', undated: true },
    ]);
    expect(lastYearAdded('games')).toBe(2019);
  });

  it('moves into Completed today when told Today, and says so', async () => {
    board();
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Today' }));

    expect(await screen.findByText('1 moved to Completed, today.')).toBeInTheDocument();
    expect(api.moves.map((move) => move.body)).toEqual([{ status: 'Completed' }]);
  });

  it('refuses a year it cannot take, and moves nothing', async () => {
    board();
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');
    await userEvent.type(within(bar()).getByRole('textbox', { name: 'Year finished' }), '20190');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    expect(within(bar()).getByText(/^A year from 1900 to \d{4}\.$/)).toBeInTheDocument();
    expect(api.moves).toEqual([]);
  });

  it('says how far it has got while the moves go, with nothing to press', async () => {
    let release: () => void = () => {};
    board();
    movesServer({ hold: { 702: new Promise((resolve) => (release = resolve)) } });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await userEvent.click(within(column(/^On Hold/)).getByRole('checkbox', { name: 'Select all' }));

    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    await within(bar()).findByText('Moving 2 of 3…');
    expect(within(bar()).getByRole('status')).toHaveTextContent('Moving 2 of 3…');
    expect(within(bar()).getByText('3 selected in On Hold')).toBeInTheDocument();
    expect(within(bar()).queryByRole('button')).not.toBeInTheDocument();
    // Zelda is on its way, already off the column; Astlibra waits its turn and takes no press.
    expect(box(ASTLIBRA.title)).toBeDisabled();
    expect(screen.queryByRole('checkbox', { name: `Select ${ZELDA.title}` })).not.toBeInTheDocument();

    release();
    await waitFor(() => expect(noBar()).not.toBeInTheDocument());
  });

  it('ends the mode once the lot has moved, says so under the heading, and hands the keyboard to Select', async () => {
    board();
    movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title, ZELDA.title, ASTLIBRA.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Dropped');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    expect(await within(region).findByText('3 moved to Dropped.')).toBeInTheDocument();
    expect(noBar()).not.toBeInTheDocument();
    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Select' })).toHaveFocus();

    // Until selecting begins again, anywhere.
    await userEvent.click(within(column(/^Playing/)).getByRole('button', { name: 'Select' }));
    expect(within(region).queryByText('3 moved to Dropped.')).not.toBeInTheDocument();
  });

  it('hands the keyboard to the column’s sort control when the lot was every card, and Select has gone', async () => {
    // Select is offered while a column has cards, so a column emptied by its own selection has
    // none to go back to: the control beside where it was takes the keyboard instead.
    let moved = false;
    board();
    server.use(
      http.get('/api/library', ({ request }) => {
        const status = new URL(request.url).searchParams.get('status');
        const items = status === 'OnHold' && !moved ? [WITCH, ZELDA, ASTLIBRA] : [];
        return HttpResponse.json({
          items,
          total: items.length,
          page: 1,
          pageSize: 100,
          hours: { length: null, lengthTitles: 0, played: null, playedLength: null, playedTitles: 0, withoutLength: null, withoutPlayed: null },
        });
      }),
      http.post('/api/library/:mediaId/status', async ({ params }) => {
        moved = true;
        return HttpResponse.json(libraryItem({ mediaId: Number(params['mediaId']), currentStatus: 'Dropped' }));
      }),
    );
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await userEvent.click(within(region).getByRole('checkbox', { name: 'Select all' }));

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Dropped');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    expect(await within(region).findByText('3 moved to Dropped.')).toBeInTheDocument();
    await waitFor(() => expect(within(region).getByRole('combobox', { name: 'On Hold order' })).toHaveFocus());
    expect(within(region).queryByRole('button', { name: 'Select' })).not.toBeInTheDocument();
  });

  it('takes each card off the column it left and draws it once, at the foot of the one it went to', async () => {
    board({ InProgress: [libraryItem({ mediaId: 801, title: 'Hades', currentStatus: 'InProgress' })] });
    let release: () => void = () => {};
    movesServer({ hold: { 703: new Promise((resolve) => (release = resolve)) } });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title, ASTLIBRA.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'InProgress');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    // Read while the last move is held: Witch has gone and landed, Astlibra is on its way.
    const playing = column(/^Playing/);
    await waitFor(() =>
      expect(within(playing).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
        'Hades',
        WITCH.title,
        ASTLIBRA.title,
      ]),
    );
    expect(screen.getAllByRole('heading', { level: 3, name: WITCH.title })).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 3, name: ASTLIBRA.title })).toHaveLength(1);

    release();
    await screen.findByText('2 moved to Playing.');
  });

  it('settles the board once for the lot, not once a card', async () => {
    const api = board();
    movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    const asked = api.queriesFor('OnHold').length;
    await tick(WITCH.title, ZELDA.title, ASTLIBRA.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Dropped');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));
    await screen.findByText('3 moved to Dropped.');

    await waitFor(() => expect(api.queriesFor('OnHold')).toHaveLength(asked + 1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(api.queriesFor('OnHold')).toHaveLength(asked + 1);
  });

  it('stops at a move that fails, says why, and leaves the rest ticked, what moved staying moved', async () => {
    board();
    const api = movesServer({ refuse: [702] });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title, ZELDA.title, ASTLIBRA.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Today' }));

    expect(
      await within(bar()).findByText(
        'The Legend of Zelda: Echoes of Wisdom was not moved: Cannot be earlier than Started.',
      ),
    ).toBeInTheDocument();
    expect(api.moves.map((move) => move.mediaId)).toEqual([701, 702]);
    expect(within(bar()).getByText('2 selected in On Hold')).toBeInTheDocument();
    expect(box(ZELDA.title)).toBeChecked();
    expect(box(ASTLIBRA.title)).toBeChecked();
    expect(within(region).getByText('1 moved to Completed, today.')).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: 'Move' })).toHaveFocus();

    // Move again is the retry, from where it stopped.
    await userEvent.click(within(bar()).getByRole('button', { name: 'Today' }));

    await waitFor(() => expect(api.moves.map((move) => move.mediaId)).toEqual([701, 702, 702, 703]));
    expect(await within(region).findByText('2 moved to Completed, today.')).toBeInTheDocument();
  });

  it('puts a card whose move failed back where it was, still ticked', async () => {
    // The first move fails, so nothing moved and nothing is asked again: what the board shows is
    // the cache, and the card's place in it has to be put back.
    board();
    movesServer({ refuse: [701] });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title, ZELDA.title);

    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Today' }));

    expect(
      await within(bar()).findByText('Witch on the Holy Night was not moved: Cannot be earlier than Started.'),
    ).toBeInTheDocument();
    expect(box(WITCH.title)).toBeChecked();
    expect(within(column(/^Completed/)).queryByText(WITCH.title)).not.toBeInTheDocument();
    expect(within(bar()).getByText('2 selected in On Hold')).toBeInTheDocument();
  });

  it('counts and moves only the ticked cards still in the column', async () => {
    // A card moved another way meanwhile, from the journal or another device, leaves the selection.
    let onHold = [WITCH, ZELDA, ASTLIBRA];
    board();
    server.use(
      http.get('/api/library', ({ request }) => {
        const url = new URL(request.url);
        const status = url.searchParams.get('status');
        const items = status === 'OnHold' ? onHold : [];
        return HttpResponse.json({ items, total: items.length, page: 1, pageSize: 100, hours: { length: null, lengthTitles: 0, played: null, playedLength: null, playedTitles: 0, withoutLength: null, withoutPlayed: null } });
      }),
    );
    const api = movesServer();
    const { queryClient } = renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title, ZELDA.title, ASTLIBRA.title);

    onHold = [WITCH, ASTLIBRA];
    await queryClient.refetchQueries({ queryKey: ['library', 'games', 'OnHold'] });

    expect(await within(bar()).findByText('2 selected in On Hold')).toBeInTheDocument();
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));

    await waitFor(() => expect(api.moves.map((move) => move.mediaId)).toEqual([701, 703]));
    await screen.findByText('2 moved to Backlog.');
  });
});

describe('leaving Completed, for the lot', () => {
  const finished = (mediaId: number, title: string) =>
    libraryItem({
      mediaId,
      title,
      currentStatus: 'Completed',
      lastActivity: '2026-10-08T07:14:00+00:00',
      completedAt: '2026-10-08T07:14:00+00:00',
    });

  const THREE = [
    finished(1001, 'The Legend of Heroes: Trails Through Daybreak II'),
    finished(1002, 'The Legend of Heroes: Trails Beyond the Horizon'),
    finished(1003, 'Final Fantasy VII Rebirth'),
  ];

  async function moveOutOfCompleted(titles: string[], to: string) {
    await select(/^Completed/, titles[0]!);
    await tick(...titles);
    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), to);
    await userEvent.click(within(bar()).getByRole('button', { name: 'Move' }));
  }

  it('asks once whether they were finished, saying how many, and moves nothing until told', async () => {
    board({ Completed: THREE });
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await moveOutOfCompleted(THREE.map((item) => item.title), 'Backlog');

    expect(within(bar()).getByText('Did you finish these 3?')).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: 'Yes — start a new pass for each' })).toHaveFocus();
    expect(within(bar()).getByRole('button', { name: 'No — move them to Backlog' })).toBeInTheDocument();
    expect(within(bar()).getByText('No takes back their 3 finishes.')).toBeInTheDocument();
    // Nor does the Backlog line say anything over the question.
    expect(within(bar()).queryByText(/clears/)).not.toBeInTheDocument();
    expect(api.moves).toEqual([]);
  });

  it('starts a new pass for each on Yes', async () => {
    board({ Completed: THREE });
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await moveOutOfCompleted(THREE.map((item) => item.title), 'InProgress');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Yes — start a new pass for each' }));

    await waitFor(() => expect(api.moves.map((move) => move.mediaId)).toEqual([1001, 1002, 1003]));
    expect(api.moves.map((move) => move.body)).toEqual([
      { status: 'InProgress' },
      { status: 'InProgress' },
      { status: 'InProgress' },
    ]);
    expect(await screen.findByText('3 moved to Playing.')).toBeInTheDocument();
  });

  it('moves every pass itself and takes its finish back on No', async () => {
    board({ Completed: THREE });
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await moveOutOfCompleted(THREE.map((item) => item.title), 'OnHold');
    await userEvent.click(within(bar()).getByRole('button', { name: 'No — move them to On Hold' }));

    await waitFor(() => expect(api.moves).toHaveLength(3));
    expect(api.moves.map((move) => move.body)).toEqual([
      { status: 'OnHold', notFinished: true },
      { status: 'OnHold', notFinished: true },
      { status: 'OnHold', notFinished: true },
    ]);
    await screen.findByText('3 moved to On Hold.');
  });

  it('moves nothing on Cancel, and hands the keyboard back to Move', async () => {
    board({ Completed: THREE });
    const api = movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await moveOutOfCompleted(THREE.map((item) => item.title), 'Dropped');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Cancel' }));

    expect(within(bar()).queryByText('Did you finish these 3?')).not.toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: 'Move' })).toHaveFocus();
    expect(api.moves).toEqual([]);
  });

  it('cancels the question on Escape, leaving the cards ticked', async () => {
    board({ Completed: THREE });
    movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await moveOutOfCompleted(THREE.map((item) => item.title), 'Dropped');
    await userEvent.keyboard('{Escape}');

    expect(within(bar()).queryByText('Did you finish these 3?')).not.toBeInTheDocument();
    expect(within(bar()).getByText('3 selected in Completed')).toBeInTheDocument();
  });

  it('asks one card as a card is asked, with its own day', async () => {
    // #14's question, in #14's words: one card is exactly the case it was written for.
    board({ Completed: THREE });
    movesServer();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await moveOutOfCompleted([THREE[2]!.title], 'InProgress');

    expect(within(bar()).getByText('Did you finish it on Oct 8, 2026?')).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: 'Yes — start a new pass' })).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: 'No — move it to Playing' })).toBeInTheDocument();
    expect(within(bar()).getByText('No takes back its finish.')).toBeInTheDocument();
  });
});

describe('on a phone', () => {
  it('pins the bar to the foot of the screen, saying how many', async () => {
    windowOfWidth(390);
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await userEvent.click(await screen.findByRole('radio', { name: /^On Hold/ }));
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    const pinned = bar().closest('[data-pinned]');
    expect(pinned).toHaveClass('fixed', 'inset-x-0', 'bottom-0');
    expect(within(bar()).getByText('1 selected')).toBeInTheDocument();
    expect(within(bar()).queryByText(/selected in/)).not.toBeInTheDocument();
  });
});

describe('on another board', () => {
  it('moves the films board’s cards in its own words', async () => {
    const api = boardServer({
      hobby: 'movies',
      columns: {
        InProgress: [
          libraryItem({ mediaId: 1201, title: 'Dune: Part Two', hobby: 'movies', currentStatus: 'InProgress' }),
          libraryItem({ mediaId: 1202, title: 'Arrival', hobby: 'movies', currentStatus: 'InProgress' }),
        ],
      },
      years: [2026],
    });
    renderWithProviders(<BoardPage />, { route: '/board/movies', path: '/board/:hobby' });

    await select(/^Watching/, 'Dune: Part Two');
    await tick('Dune: Part Two', 'Arrival');
    expect(within(bar()).getByText('2 selected in Watching')).toBeInTheDocument();
    await userEvent.selectOptions(within(bar()).getByRole('combobox', { name: 'Move to' }), 'Completed');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Today' }));

    expect(await screen.findByText('2 moved to Watched, today.')).toBeInTheDocument();
    expect(api.transitions).toEqual([
      { mediaId: 1201, status: 'Completed' },
      { mediaId: 1202, status: 'Completed' },
    ]);
  });
});

describe('what ends it', () => {
  it('ends on a phone’s switch to another column, so it never acts on cards out of sight', async () => {
    windowOfWidth(390);
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);

    await userEvent.click(await screen.findByRole('radio', { name: /^On Hold/ }));
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.click(screen.getByRole('radio', { name: /^Playing/ }));
    expect(noBar()).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: /^On Hold/ }));
    const region = await screen.findByRole('region', { name: /^On Hold/ });
    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Select' })).toBeInTheDocument();
  });

  it('ends when the year changes, the keyboard staying where the reader put it', async () => {
    // On Hold reads no year, and it still ends: one rule, since the cards on screen may no longer
    // be the ones ticked.
    boardServer({
      columns: { OnHold: [WITCH, ZELDA, ASTLIBRA] },
      years: [2026, 2025],
    });
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    const year = screen.getByRole('combobox', { name: 'Year' });
    await userEvent.selectOptions(year, '2025');

    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(noBar()).not.toBeInTheDocument();
    expect(year).toHaveFocus();
  });

  it('ends when its column’s sort changes, and not when another column’s does', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Playing order' }), 'title');
    expect(box(WITCH.title)).toBeChecked();

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'On Hold order' }), 'title');
    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(noBar()).not.toBeInTheDocument();
  });

  it('ends when its column is collapsed, which leaves no cards to tick', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    const region = await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    await userEvent.click(within(region).getByRole('button', { name: 'Collapse On Hold' }));
    expect(noBar()).not.toBeInTheDocument();

    await userEvent.click(within(region).getByRole('button', { name: 'Expand On Hold' }));
    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Select' })).toBeInTheDocument();
  });

  it('ends when its column is taken off in Settings', async () => {
    board();
    renderWithProviders(<BoardPage />, BOARD_ROUTE);
    await select(/^On Hold/, 'Astlibra Revision');
    await tick(WITCH.title);

    act(() => setColumnHidden('games', 'OnHold', true));
    expect(noBar()).not.toBeInTheDocument();

    act(() => setColumnHidden('games', 'OnHold', false));
    const region = await screen.findByRole('region', { name: /^On Hold/ });
    await within(region).findByText(WITCH.title);
    expect(within(region).queryByRole('checkbox')).not.toBeInTheDocument();
  });
});
