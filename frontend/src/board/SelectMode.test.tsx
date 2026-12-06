import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BoardPage } from './BoardPage';
import { boardServer, libraryItem, manyGames } from '../test/library';
import { renderWithProviders } from '../test/render';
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
