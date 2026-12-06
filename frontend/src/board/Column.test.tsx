import { describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Column } from './Column';
import { columnsFor } from '../hobbies';
import { setPace } from '../lib/pace';
import { server } from '../test/server';
import { NO_HOURS, boardServer, libraryItem, libraryPage, manyGames } from '../test/library';

/**
 * The estimate poll, with its two durations compressed.
 *
 * Real timers, because MSW answers through real async: under a global fake clock the column
 * never receives the data whose arrival is the whole thing being tested, and the test hangs
 * rather than failing. Only the durations are stubbed — the wiring under test is the real
 * `refetchInterval`, the real budget and the real `waitingOn`.
 */
vi.mock('./estimates', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./estimates')>()),
  ESTIMATE_POLL_MS: 20,
  ESTIMATE_POLL_BUDGET_MS: 300,
}));

/** Long enough for several polls to have happened, had any been scheduled. */
const settle = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
import { renderWithProviders } from '../test/render';
import type { LibrarySort, LogStatus } from '../api/types';

type ColumnUnderTest = Partial<Parameters<typeof Column>[0]> & { status: LogStatus; label: string };

function columnElement(props: ColumnUnderTest) {
  return (
    <Column
      hobby="games"
      sort="manual"
      onSortChange={vi.fn()}
      onMove={vi.fn()}
      removal={{ mediaId: null, onAsk: vi.fn(), onCancel: vi.fn(), onConfirm: vi.fn() }}
      leaving={{
        mediaId: null,
        to: null,
        onReplay: vi.fn(),
        onPutBack: vi.fn(),
        onStay: vi.fn(),
      }}
      menu={{ mediaId: null, onOpen: vi.fn(), onClose: vi.fn(), columns: columnsFor('games') }}
      onOpen={vi.fn()}
      onOpenLeftOut={vi.fn()}
      // Not selecting: the mode itself is SelectMode.test.tsx's, through the board that holds it.
      select={{
        on: false,
        ticked: new Set(),
        busy: false,
        moved: null,
        onStart: vi.fn(),
        onDone: vi.fn(),
        onPress: vi.fn(),
        onAll: vi.fn(),
        onKeyDown: vi.fn(),
      }}
      {...props}
    />
  );
}

function renderColumn(props: ColumnUnderTest) {
  return renderWithProviders(columnElement(props), { dnd: true });
}

/** A title a header leaves out, as the server names it. */
const leftOut = (mediaId: number, title: string, coverUrl: string | null = null) => ({
  mediaId,
  title,
  coverUrl,
});

/**
 * Playing as it was on the user's board on 3 November 2026: one game with an estimate, and
 * Phantom Blade Zero, out five days and not yet timed.
 */
function playingWithOneUntimed() {
  boardServer({
    columns: {
      InProgress: [
        libraryItem({ title: 'Castlevania: Order of Ecclesia', currentStatus: 'InProgress', lengthHours: 12.74 }),
        libraryItem({ mediaId: 911, title: 'Phantom Blade Zero', currentStatus: 'InProgress' }),
      ],
    },
    hours: {
      InProgress: {
        ...NO_HOURS,
        length: 12.74,
        lengthTitles: 1,
        withoutLength: [leftOut(911, 'Phantom Blade Zero', 'https://images.igdb.com/pbz.jpg')],
        withoutPlayed: [],
      },
    },
  });
}

/** Completed with something in both lists: a game with no estimate, and two without your hours. */
function completedWithBoth() {
  boardServer({
    columns: {
      Completed: [
        libraryItem({ mediaId: 1, title: 'Celeste', currentStatus: 'Completed' }),
        libraryItem({ mediaId: 2, title: 'Hi-Fi Rush', currentStatus: 'Completed' }),
        libraryItem({ mediaId: 3, title: 'Tunic', currentStatus: 'Completed' }),
        libraryItem({ mediaId: 4, title: 'Unheard Of', currentStatus: 'Completed' }),
      ],
    },
    hours: {
      Completed: {
        length: 54.5,
        lengthTitles: 3,
        played: 14.5,
        playedLength: 20,
        playedTitles: 1,
        withoutLength: [leftOut(4, 'Unheard Of')],
        // Not alphabetical, as a column in your own order is not.
        withoutPlayed: [leftOut(3, 'Tunic'), leftOut(2, 'Hi-Fi Rush')],
      },
    },
  });
}

describe("the titles a header's count leaves out", () => {
  it('makes the count a button in a line that is pieces now, rather than one image', async () => {
    playingWithOneUntimed();

    renderColumn({ status: 'InProgress', label: 'Playing' });

    // A button cannot live inside an image, so the total keeps its spoken form on its own and
    // the count beside it is the button. jsdom still finds a button inside an image by its role,
    // where a screen reader would not, so the rule is asserted as what it is.
    const count = await screen.findByRole('button', { name: '1 with no estimate' });
    expect(count.closest('[role="img"]')).toBeNull();
    expect(count).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('img', { name: 'About 13 hours to beat' })).toHaveTextContent(
      '~13 h to beat',
    );
    expect(count.parentElement).toHaveTextContent('~13 h to beat · 1 with no estimate');
  });

  it('opens a list of the titles it counts, each a cover and a name, with the keyboard in it', async () => {
    playingWithOneUntimed();
    renderColumn({ status: 'InProgress', label: 'Playing' });

    const count = await screen.findByRole('button', { name: '1 with no estimate' });
    await userEvent.click(count);

    expect(count).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('group', { name: '1 with no estimate' });
    const rows = within(list).getAllByRole('button');
    expect(rows.map((row) => row.textContent)).toEqual(['Phantom Blade Zero']);
    expect(rows[0]?.querySelector('img')).toHaveAttribute('src', 'https://images.igdb.com/pbz.jpg');
    // The cover says nothing the name beside it does not.
    expect(rows[0]?.querySelector('img')).toHaveAttribute('alt', '');

    // Put in it as it opens: the count has done its job, and the titles are what is next.
    expect(rows[0]).toHaveFocus();
  });

  it('opens a title from its list, saying which list it was in, and closes', async () => {
    completedWithBoth();
    const onOpenLeftOut = vi.fn();
    renderColumn({ status: 'Completed', label: 'Completed', onOpenLeftOut });

    await userEvent.click(await screen.findByRole('button', { name: '2 without your hours' }));
    await userEvent.click(
      within(screen.getByRole('group', { name: '2 without your hours' })).getByRole('button', {
        name: 'Tunic',
      }),
    );

    expect(onOpenLeftOut).toHaveBeenCalledExactlyOnceWith(3, 'withoutPlayed');
    expect(screen.queryByRole('group', { name: '2 without your hours' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '1 with no estimate' }));
    await userEvent.click(
      within(screen.getByRole('group', { name: '1 with no estimate' })).getByRole('button', {
        name: 'Unheard Of',
      }),
    );
    expect(onOpenLeftOut).toHaveBeenLastCalledWith(4, 'withoutLength');
  });

  it('names its titles in the order the server sent them, which is the column’s', async () => {
    completedWithBoth();
    renderColumn({ status: 'Completed', label: 'Completed' });

    await userEvent.click(await screen.findByRole('button', { name: '2 without your hours' }));

    const list = screen.getByRole('group', { name: '2 without your hours' });
    expect(within(list).getAllByRole('button').map((row) => row.textContent)).toEqual([
      'Tunic',
      'Hi-Fi Rush',
    ]);
  });

  it('names the titles the server named, off this page of cards too', async () => {
    // A column draws a hundred cards and its header is about all of them, so the list is the
    // server's. Worked out from the cards, it would miss the 101st, which is here the only one.
    boardServer({
      columns: {
        InProgress: [
          libraryItem({ title: 'Castlevania', currentStatus: 'InProgress', lengthHours: 12.74 }),
        ],
      },
      hours: {
        InProgress: {
          ...NO_HOURS,
          length: 12.74,
          lengthTitles: 1,
          withoutLength: [leftOut(911, 'Phantom Blade Zero')],
          withoutPlayed: [],
        },
      },
    });
    renderColumn({ status: 'InProgress', label: 'Playing' });

    await userEvent.click(await screen.findByRole('button', { name: '1 with no estimate' }));

    expect(
      within(screen.getByRole('group', { name: '1 with no estimate' })).getByRole('button', {
        name: 'Phantom Blade Zero',
      }),
    ).toBeInTheDocument();
  });

  it('opens one list at a time', async () => {
    completedWithBoth();
    renderColumn({ status: 'Completed', label: 'Completed' });

    const hours = await screen.findByRole('button', { name: '2 without your hours' });
    const estimate = screen.getByRole('button', { name: '1 with no estimate' });

    await userEvent.click(hours);
    await userEvent.click(estimate);

    expect(screen.queryByRole('group', { name: '2 without your hours' })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: '1 with no estimate' })).toBeInTheDocument();
    expect(hours).toHaveAttribute('aria-expanded', 'false');
    expect(estimate).toHaveAttribute('aria-expanded', 'true');

    // And the count of an open list closes it again.
    await userEvent.click(estimate);
    expect(screen.queryByRole('group', { name: '1 with no estimate' })).not.toBeInTheDocument();
  });

  it('closes on Escape and hands the keyboard back to the count', async () => {
    playingWithOneUntimed();
    renderColumn({ status: 'InProgress', label: 'Playing' });

    const count = await screen.findByRole('button', { name: '1 with no estimate' });
    await userEvent.click(count);
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('group', { name: '1 with no estimate' })).not.toBeInTheDocument();
    expect(count).toHaveFocus();
    expect(count).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on a press anywhere else', async () => {
    playingWithOneUntimed();
    renderColumn({ status: 'InProgress', label: 'Playing' });

    await userEvent.click(await screen.findByRole('button', { name: '1 with no estimate' }));
    await userEvent.click(screen.getByRole('heading', { name: 'Playing 2' }));

    expect(screen.queryByRole('group', { name: '1 with no estimate' })).not.toBeInTheDocument();
  });

  it('closes when the keyboard leaves it, so a list in another column cannot be open beside it', async () => {
    // Each column keeps its own list, and a press on another column's count is a press outside
    // this one. The keyboard has no press, so leaving is what closes it.
    playingWithOneUntimed();
    renderColumn({ status: 'InProgress', label: 'Playing' });

    await userEvent.click(await screen.findByRole('button', { name: '1 with no estimate' }));
    await userEvent.tab();

    expect(screen.queryByRole('group', { name: '1 with no estimate' })).not.toBeInTheDocument();
    // On to the first card, which the keyboard sensor makes a stop of its own.
    expect(screen.getAllByRole('listitem')[0]).toHaveFocus();
  });

  it('stays words when the server named no titles', async () => {
    // A share's header, or an answer from before the lists: a count with nothing behind it to
    // open is not offered as something to press.
    boardServer({
      columns: {
        InProgress: [
          libraryItem({ title: 'Castlevania', currentStatus: 'InProgress', lengthHours: 12.74 }),
          libraryItem({ title: 'Phantom Blade Zero', currentStatus: 'InProgress' }),
        ],
      },
      hours: { InProgress: { ...NO_HOURS, length: 12.74, lengthTitles: 1 } },
    });
    renderColumn({ status: 'InProgress', label: 'Playing' });

    expect(await screen.findByText(/1 with no estimate/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '1 with no estimate' })).not.toBeInTheDocument();
  });
});

describe('Column', () => {

  it('asks for its own column of its own hobby, and makes one request to do it', async () => {
    const board = boardServer({ columns: { InProgress: [libraryItem({ title: 'Hades' })] } });

    renderColumn({ status: 'InProgress', label: 'Playing' });
    await screen.findByText('Hades');

    const [query, ...rest] = board.queriesFor('InProgress');
    expect(rest).toHaveLength(0);
    expect(query?.get('hobby')).toBe('games');
    expect(query?.get('status')).toBe('InProgress');
  });

  it('sends no year unless it has been given one', async () => {
    // A column narrows itself by simply not asking. Which columns are given a year is the
    // board's decision — see `yearFor` — and this is the half of that which lives here.
    const board = boardServer({ columns: { Backlog: [libraryItem({ title: 'Celeste' })] } });

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    await screen.findByText('Celeste');

    expect(board.queriesFor('Backlog')[0]?.has('year')).toBe(false);
  });

  it('narrows to a year when one is chosen', async () => {
    const board = boardServer({ columns: { Completed: [libraryItem({ title: 'Outer Wilds' })] } });

    renderColumn({ status: 'Completed', label: 'Completed', year: 2026 });
    await screen.findByText('Outer Wilds');

    expect(board.queriesFor('Completed')[0]?.get('year')).toBe('2026');
  });

  it.each<LibrarySort>(['manual', 'added', 'title', 'rating'])('passes the %s sort through', async (sort) => {
    const board = boardServer({ columns: { Backlog: [libraryItem({ title: 'Celeste' })] } });

    renderColumn({ status: 'Backlog', label: 'Backlog', sort });
    await screen.findByText('Celeste');

    expect(board.queriesFor('Backlog')[0]?.get('sort')).toBe(sort);
  });

  it('counts what the collection holds, not what fits on the page', async () => {
    boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste' }), libraryItem({ title: 'Hades' })] },
    });

    renderColumn({ status: 'Backlog', label: 'Backlog' });

    expect(await screen.findByRole('heading', { name: 'Backlog 2' })).toBeInTheDocument();
  });

  it('says so when the page does not hold the whole column', async () => {
    boardServer();
    server.use(
      http.get('/api/library', () =>
        HttpResponse.json(libraryPage([libraryItem({ title: 'Celeste' })], { total: 140 })),
      ),
    );

    renderColumn({ status: 'Backlog', label: 'Backlog' });

    expect(await screen.findByText('Showing 1 of 140')).toBeInTheDocument();
  });

  it('shows its first 100 and a Load more, and the rest of the column when it is pressed', async () => {
    // A column past a page was "Showing 100 of 140" with no way to the rest (#35). The next 100
    // a press, of the same column in the same order, and no button once every page is in.
    const board = boardServer({ columns: { Backlog: manyGames(140) } });

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: 'Backlog 140' });
    await within(column).findByText('Game 100');
    expect(within(column).queryByText('Game 101')).not.toBeInTheDocument();

    await userEvent.click(within(column).getByRole('button', { name: 'Load more' }));

    expect(await within(column).findByText('Game 140')).toBeInTheDocument();
    expect(within(column).getAllByRole('button', { name: /^Options for/ })).toHaveLength(140);
    expect(within(column).queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    expect(within(column).getByRole('heading', { name: 'Backlog 140' })).toBeInTheDocument();
    expect(
      board
        .queriesFor('Backlog')
        .map((query) => [query.get('page'), query.get('pageSize'), query.get('sort')]),
    ).toEqual([
      ['1', '100', 'manual'],
      ['2', '100', 'manual'],
    ]);
  });

  it('draws a title a later page repeats once', async () => {
    // Pages are asked for one at a time, so a title added on top between two of them pushes the
    // last card of the first page onto the second, which then carries it again. Drawn twice, it
    // would be one media id mounted twice: a card that cannot be dragged (see docs/board.md).
    const titles = manyGames(140);
    boardServer();
    server.use(
      http.get('/api/library', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page') ?? 1);
        const shown = page === 1 ? titles.slice(0, 100) : titles.slice(99);
        return HttpResponse.json({ ...libraryPage(shown, { total: 141 }), page });
      }),
    );

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: /^Backlog/ });
    await userEvent.click(await within(column).findByRole('button', { name: 'Load more' }));
    await within(column).findByText('Game 140');

    expect(within(column).getAllByRole('button', { name: 'Game 100' })).toHaveLength(1);
    expect(within(column).getAllByRole('button', { name: /^Options for/ })).toHaveLength(140);
  });

  it('asks again for every page it has loaded, and keeps them', async () => {
    // A move, an add, a removal, a write in the journal and the estimates' poll each ask a
    // column again. One that went back to its first 100 on each would lose the reader's place.
    const board = boardServer({ columns: { Backlog: manyGames(140) } });

    const { queryClient } = renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: 'Backlog 140' });
    await userEvent.click(await within(column).findByRole('button', { name: 'Load more' }));
    await within(column).findByText('Game 140');

    await act(() => queryClient.invalidateQueries({ queryKey: ['library', 'games', 'Backlog'] }));

    expect(board.queriesFor('Backlog').map((query) => query.get('page'))).toEqual([
      '1',
      '2',
      '1',
      '2',
    ]);
    expect(within(column).getAllByRole('button', { name: /^Options for/ })).toHaveLength(140);
  });

  it('says how much of it is showing over its Load more, and nothing once every page is in', async () => {
    // Today's line kept over Discover's button, the workshop's pick: the one foot that says how
    // many are left when the heading is far up the page. And the column ends as every column
    // ends once the last page is in, with no line where the button was.
    boardServer({ columns: { Backlog: manyGames(140) } });

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: 'Backlog 140' });
    const line = await within(column).findByText('Showing 100 of 140');
    const button = within(column).getByRole('button', { name: 'Load more' });
    expect(line.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await userEvent.click(button);
    await within(column).findByText('Game 140');

    expect(within(column).queryByText(/^Showing/)).not.toBeInTheDocument();
    expect(within(column).queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    expect(within(column).queryByText(/everything/)).not.toBeInTheDocument();
  });

  it('says Loading… on a button that takes no press while the next page comes', async () => {
    const board = boardServer({ columns: { Backlog: manyGames(140) } });
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    // Holds the second page, then hands it on to the board's own answer.
    server.use(
      http.get('/api/library', async ({ request }) => {
        if (new URL(request.url).searchParams.get('page') === '2') {
          await released;
        }
      }),
    );

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: 'Backlog 140' });
    await userEvent.click(await within(column).findByRole('button', { name: 'Load more' }));

    expect(within(column).getByRole('button', { name: 'Loading…' })).toBeDisabled();

    release();
    expect(await within(column).findByText('Game 140')).toBeInTheDocument();
    expect(board.queriesFor('Backlog').filter((query) => query.get('page') === '2')).toHaveLength(1);
  });

  it('says why a page did not come over its button, keeps its cards, and asks again on a press', async () => {
    // The API's words, by the button rather than at the top of the column, since the cards
    // there are still good: Discover's rule. The press is the retry, so the button stays.
    boardServer({ columns: { Backlog: manyGames(140) } });
    let fails = true;
    server.use(
      http.get('/api/library', ({ request }) => {
        if (fails && new URL(request.url).searchParams.get('page') === '2') {
          return HttpResponse.json(
            { title: 'An error occurred while processing your request.', status: 500 },
            { status: 500 },
          );
        }
      }),
    );

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: 'Backlog 140' });
    const button = await within(column).findByRole('button', { name: 'Load more' });
    await userEvent.click(button);

    const alert = await within(column).findByRole('alert');
    expect(alert).toHaveTextContent('An error occurred while processing your request.');
    expect(alert.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      within(column).getByText('Game 100').compareDocumentPosition(alert) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(column).getAllByRole('button', { name: /^Options for/ })).toHaveLength(100);
    expect(button).toHaveFocus();

    fails = false;
    await userEvent.click(button);

    expect(await within(column).findByText('Game 140')).toBeInTheDocument();
    expect(within(column).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hands the keyboard to the first card a press added', async () => {
    // The new cards arrive above the button, so left on it a reader on a keyboard would have to
    // go back up through all of them to reach the first: Discover's rule, on a card's name.
    boardServer({ columns: { Backlog: manyGames(140) } });

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: 'Backlog 140' });
    (await within(column).findByRole('button', { name: 'Load more' })).focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(within(column).getByRole('button', { name: 'Game 101' })).toHaveFocus(),
    );
  });

  it('leaves the keyboard where a reader took it while the page came', async () => {
    // Somebody who pressed and moved on before the answer keeps their place: Discover's rule
    // for its tiles. Here the sort control, a Tab away from nothing in particular.
    boardServer({ columns: { Backlog: manyGames(140) } });
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.get('/api/library', async ({ request }) => {
        if (new URL(request.url).searchParams.get('page') === '2') {
          await released;
        }
      }),
    );

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    const column = await screen.findByRole('region', { name: 'Backlog 140' });
    await userEvent.click(await within(column).findByRole('button', { name: 'Load more' }));
    const sort = within(column).getByRole('combobox', { name: 'Backlog order' });
    sort.focus();

    release();
    await within(column).findByText('Game 140');

    expect(sort).toHaveFocus();
  });

  it('shows no Load more collapsed, and the pages it had with it when opened again', async () => {
    // Collapsed is no cards, so no button, and the heading still counts the column. Opened
    // again, it is where it was: the cards it had loaded, and the button under them.
    boardServer({ columns: { Backlog: manyGames(240) } });
    const props = { status: 'Backlog', label: 'Backlog', onToggleCollapse: vi.fn() } as const;

    const { rerender } = renderColumn(props);
    const column = await screen.findByRole('region', { name: 'Backlog 240' });
    await userEvent.click(await within(column).findByRole('button', { name: 'Load more' }));
    await within(column).findByText('Game 200');

    rerender(columnElement({ ...props, collapsed: true }));
    expect(within(column).queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    expect(within(column).queryByText(/^Showing/)).not.toBeInTheDocument();
    expect(within(column).getByRole('heading', { name: 'Backlog 240' })).toBeInTheDocument();

    rerender(columnElement({ ...props, collapsed: false }));
    expect(within(column).getByText('Game 200')).toBeInTheDocument();
    expect(within(column).getByText('Showing 200 of 240')).toBeInTheDocument();
    expect(within(column).getByRole('button', { name: 'Load more' })).toBeInTheDocument();
  });

  it('says under its heading how long its titles take, in words that read aloud', async () => {
    boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste' }), libraryItem({ title: 'Hades' })] },
      hours: { Backlog: { ...NO_HOURS, length: 61.82, lengthTitles: 2 } },
    });

    renderColumn({ status: 'Backlog', label: 'Backlog' });

    // "~62 h" read aloud is a tilde and a letter. The line says it in words, as a card's own
    // length badge does.
    const line = await screen.findByRole('img', { name: 'About 62 hours to beat' });
    expect(line).toHaveTextContent('~62 h to beat');

    // Under the heading's row rather than in it: the heading and its sort control stay exactly
    // where they were, which is why this placement was picked over the two that shared the row.
    const sort = screen.getByRole('combobox', { name: 'Backlog order' });
    expect(sort.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // And it is not part of the heading, which is what names the column's region.
    expect(screen.getByRole('heading', { name: 'Backlog 2' })).toBeInTheDocument();
  });

  it('compares your hours with the estimate on Completed, over two lines', async () => {
    boardServer({
      columns: {
        Completed: [
          libraryItem({ title: 'Celeste', currentStatus: 'Completed' }),
          libraryItem({ title: 'Outer Wilds', currentStatus: 'Completed' }),
          libraryItem({ title: 'Hi-Fi Rush', currentStatus: 'Completed' }),
        ],
      },
      hours: {
        Completed: {
          ...NO_HOURS,
          length: 50,
          lengthTitles: 3,
          played: 35.5,
          playedLength: 37,
          playedTitles: 2,
        },
      },
    });

    renderColumn({ status: 'Completed', label: 'Completed' });

    expect(
      await screen.findByRole('img', {
        name: 'You played 36 hours, against about 37 hours to beat',
      }),
    ).toHaveTextContent('36 h played vs ~37 h to beat');
    // The second line is counts and words, which read aloud as they print, so it is words
    // rather than an image: on your board a count in it is a button, which no image can hold.
    expect(screen.getByText('over 2 games · 1 without your hours')).toBeInTheDocument();
  });

  it('says how long the backlog would take at your pace, and hears a new one', async () => {
    // The pace is given in a drawer, over the board, so the column has to hear it change rather
    // than read it once: answering the question is what makes the line appear.
    boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste' }), libraryItem({ title: 'Hades' })] },
      hours: { Backlog: { ...NO_HOURS, length: 61.82, lengthTitles: 2 } },
    });

    try {
      renderColumn({ status: 'Backlog', label: 'Backlog' });
      await screen.findByRole('img', { name: 'About 62 hours to beat' });
      expect(screen.queryByRole('img', { name: /a day/ })).not.toBeInTheDocument();

      act(() => setPace('games', { hours: 2, per: 'day' }));

      expect(
        await screen.findByRole('img', { name: '31 days at 2 hours a day' }),
      ).toHaveTextContent('31 days at 2 h a day');
    } finally {
      localStorage.clear();
    }
  });

  it('says nothing about hours on a board whose hobby has no words for them yet', async () => {
    // Games only, by the user's choice. A films column handed the same answer prints no line,
    // where a fallback to the games words would print one about beating a film.
    boardServer({
      hobby: 'movies',
      columns: { Backlog: [libraryItem({ title: 'Arrival', hobby: 'movies' })] },
      hours: { Backlog: { ...NO_HOURS, length: 1.93, lengthTitles: 1 } },
    });

    renderColumn({ hobby: 'movies', status: 'Backlog', label: 'Backlog' });
    await screen.findByText('Arrival');

    expect(screen.queryByRole('img', { name: /hours/ })).not.toBeInTheDocument();
  });

  it('says the column is empty rather than showing nothing at all', async () => {
    boardServer();

    renderColumn({ status: 'Backlog', label: 'Backlog' });

    expect(await screen.findByText('Nothing here yet.')).toBeInTheDocument();
  });

  it('renders a card per title', async () => {
    boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste' }), libraryItem({ title: 'Hades' })] },
    });

    renderColumn({ status: 'Backlog', label: 'Backlog' });

    expect(await screen.findByText('Celeste')).toBeInTheDocument();
    expect(screen.getByText('Hades')).toBeInTheDocument();
  });

  it('asks again while a title is still waiting on HowLongToBeat', async () => {
    // Adding a title replies before the lookup has begun, so the hours land on the row seconds
    // after the card is already on screen. Without this the card stays blank until a drag, a
    // note or a reload happens to refetch the column — which is to say, until you go and do
    // something unrelated.
    const board = boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste', hltbPending: true })] },
    });

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    await screen.findByText('Celeste');

    await waitFor(() => expect(board.queriesFor('Backlog').length).toBeGreaterThan(1));
  });

  it('does not ask again when nothing is waiting', async () => {
    // The half that keeps this from being a permanent poll. Most of the board is settled most of
    // the time, and a column that asked anyway would be asking for the life of the session.
    const board = boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste', hltbPending: false })] },
    });

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    await screen.findByText('Celeste');

    await settle(150);

    expect(board.queriesFor('Backlog')).toHaveLength(1);
  });

  it('gives up on a title no answer is ever coming for', async () => {
    // hltb_checked_at stays null when the worker is switched off or the site is refusing us, so
    // "still pending" is not by itself a promise that the waiting ends. The budget is what stops
    // a board asking for the rest of the session about an answer nobody is bringing.
    const board = boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste', hltbPending: true })] },
    });

    renderColumn({ status: 'Backlog', label: 'Backlog' });
    await waitFor(() => expect(board.queriesFor('Backlog').length).toBeGreaterThan(1));

    // Past the budget, and then a good while longer with nothing further asked.
    await settle(500);
    const asked = board.queriesFor('Backlog').length;
    await settle(200);

    expect(board.queriesFor('Backlog')).toHaveLength(asked);
  });

  it('has no year control of its own, because the board owns the one there is', async () => {
    // One control over every column, so it cannot live inside one of them. What a column still
    // owns is its sort, which genuinely is per column.
    boardServer({ years: [2026] });

    renderColumn({ status: 'Completed', label: 'Completed', year: 2026 });
    await screen.findByText('Nothing here yet.');

    expect(screen.queryByRole('combobox', { name: 'Year' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Completed order' })).toBeInTheDocument();
  });

  it('keeps its heading, count, hours and sort control while collapsed, and hides only the cards', async () => {
    // #29: a collapse takes the cards away and nothing that says what is in the column. That is
    // what makes it a collapse rather than the column taken off in Settings.
    boardServer({
      columns: { Backlog: [libraryItem({ title: 'Celeste', lengthHours: 62 })] },
      hours: { Backlog: { ...NO_HOURS, length: 62, lengthTitles: 1 } },
    });

    renderColumn({ status: 'Backlog', label: 'Backlog', collapsed: true, onToggleCollapse: vi.fn() });

    expect(await screen.findByRole('heading', { name: 'Backlog 1' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'About 62 hours to beat' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Backlog order' })).toBeInTheDocument();
    expect(screen.queryByText('Celeste')).not.toBeInTheDocument();
  });

  it('puts its arrow before the heading, named for what a press does', async () => {
    boardServer({ columns: { Completed: [libraryItem({ title: 'Celeste', currentStatus: 'Completed' })] } });
    const onToggleCollapse = vi.fn();

    renderColumn({ status: 'Completed', label: 'Completed', onToggleCollapse });

    const arrow = await screen.findByRole('button', { name: 'Collapse Completed' });
    // Before the heading, so it stays on the heading's row whatever else in the row wraps: picked
    // from renders on 22 November 2026 over after the count and past the sort control.
    expect(
      arrow.compareDocumentPosition(screen.getByRole('heading', { name: /^Completed/ })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await userEvent.click(arrow);
    expect(onToggleCollapse).toHaveBeenCalledOnce();
  });

  it('says Expand once collapsed, and never Show or Hide', async () => {
    // Dropped's fold used to say *Show Dropped* in words. Every column says it one way now, and
    // *hide* is left to what Settings does.
    boardServer({ columns: { Dropped: [libraryItem({ title: 'Anthem' })] } });

    const { container } = renderColumn({
      status: 'Dropped',
      label: 'Dropped',
      collapsed: true,
      onToggleCollapse: vi.fn(),
    });

    expect(await within(container).findByRole('button', { name: 'Expand Dropped' })).toBeInTheDocument();
    expect(within(container).queryByRole('button', { name: /^(Show|Hide) / })).not.toBeInTheDocument();
  });

  it('has no arrow when it is handed no way to fold', async () => {
    // A phone's column, where choosing it in the switcher is asking to see it.
    boardServer({ columns: { Completed: [libraryItem({ title: 'Celeste', currentStatus: 'Completed' })] } });

    renderColumn({ status: 'Completed', label: 'Completed' });

    expect(await screen.findByText('Celeste')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(Collapse|Expand) / })).not.toBeInTheDocument();
  });
});
