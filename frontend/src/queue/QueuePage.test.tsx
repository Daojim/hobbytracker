import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { QueuePage } from './QueuePage';
import { renderWithProviders } from '../test/render';
import { authServer } from '../test/auth';
import { boardServer } from '../test/library';
import { windowOfWidth } from '../test/media';
import { pasted, queueServer, queuedGame } from '../test/queue';
import { lastYearAdded, rememberYearAdded } from '../search/lastYear';

/**
 * #32's page, `/board/:hobby/queue`: the paste box beside the queue, the boxes, the bar, and the
 * adds one game at a time, last first. Workshopped on 27 November 2026 and asked again at the build
 * on the 28th, for five states round two did not draw; see #32 in docs/plans/games-board-next.md.
 * The look is `QueueProto.tsx` in the gitignored workshop folder.
 */

const mgsv = queuedGame(101, 'Metal Gear Solid V: The Phantom Pain', 2015, ['PS3', 'PS4', 'PC', 'X360']);
const celeste = queuedGame(102, 'Celeste', 2018, ['Stadia', 'PS4', 'Linux']);
const sekiro = queuedGame(103, 'Sekiro: Shadows Die Twice', 2019, ['Stadia', 'PS4', 'PC']);
const lttp1991 = queuedGame(201, 'The Legend of Zelda: A Link to the Past', 1991, ['SNES', 'Wii', 'WiiU']);
const lttp2002 = queuedGame(202, 'The Legend of Zelda: A Link to the Past', 2002, ['GBA']);
const hollow = queuedGame(301, 'Hollow Knight', 2017, ['PC', 'Switch']);
const sentinel = queuedGame(302, 'The Elder Scrolls VI: Sentinel', null, ['Series X|S', 'PC'], {
  released: false,
});
const melee = queuedGame(401, 'Super Smash Bros. Melee', 2001, ['NGC']);

function renderPage() {
  authServer();
  return renderWithProviders(<QueuePage />, { route: '/board/games/queue', path: '/board/:hobby/queue' });
}

/** Pastes lines into the empty box and asks about them. */
async function paste(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(await screen.findByRole('textbox', { name: 'Paste a list of games' }), text);
  await user.click(screen.getByRole('button', { name: 'Find them' }));
}

/** A pasted line's row in the box, found by the line as it was typed. */
const lineRow = (typed: string) => {
  const quote = screen.getByText(`“${typed}”`);
  return quote.closest('li') as HTMLElement;
};

const queueRegion = () => screen.getByRole('region', { name: 'Your queue' });
const bar = () => screen.getByRole('group', { name: 'Add the games selected' });

describe('the paste box', () => {
  it('asks about each line once, one after another, in the order pasted', async () => {
    const user = userEvent.setup();
    const api = queueServer({
      lines: { MGSV: pasted('Found', mgsv), Celeste: pasted('Found', celeste), sekiro: pasted('Found', sekiro) },
    });
    renderPage();

    // A blank line and a line pasted twice are skipped, and spaces round a line are not part of it.
    await paste(user, 'MGSV{enter}{enter}Celeste{enter}MGSV{enter}  sekiro  ');

    await waitFor(() => expect(api.asked).toEqual(['MGSV', 'Celeste', 'sekiro']));
    expect(api.flight.mostLines).toBe(1);
  });

  it('asks about a line once while the box changes under its question', async () => {
    // A line is asked about while another is dropped: the box's lines change under the question,
    // and the line being asked must not be asked again beside it.
    const user = userEvent.setup();
    let answer: (value: ReturnType<typeof pasted>) => void = () => {};
    const api = queueServer({
      lines: {
        'witcher 3': 502,
        MGSV: new Promise((resolve) => (answer = resolve)),
        Celeste: pasted('Found', celeste),
      },
    });
    renderPage();

    await paste(user, 'witcher 3{enter}MGSV{enter}Celeste');
    const failed = await waitFor(() => lineRow('witcher 3'));
    await user.click(await within(failed).findByRole('button', { name: 'Drop it' }));

    answer(pasted('Found', mgsv));
    await within(await waitFor(() => lineRow('Celeste'))).findByText('In your queue');

    expect(api.asked).toEqual(['witcher 3', 'MGSV', 'Celeste']);
    expect(api.flight.mostLines).toBe(1);
  });

  it('puts a line that finds its game in the queue at once, and says so', async () => {
    const user = userEvent.setup();
    const api = queueServer({ lines: { MGSV: pasted('Found', mgsv) } });
    renderPage();

    await paste(user, 'MGSV');

    const line = await waitFor(() => lineRow('MGSV'));
    await within(line).findByText('In your queue');
    expect(within(line).getByText('Metal Gear Solid V: The Phantom Pain')).toBeInTheDocument();
    expect(within(line).getByText('2015 · PS3, PS4, PC')).toBeInTheDocument();
    expect(api.puts).toEqual([101]);
    expect(await within(queueRegion()).findByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' })).toBeInTheDocument();
  });

  it('says how many are left while it looks, one line at a time', async () => {
    const user = userEvent.setup();
    let answer: (value: ReturnType<typeof pasted>) => void = () => {};
    queueServer({
      lines: {
        MGSV: pasted('Found', mgsv),
        Celeste: new Promise((resolve) => (answer = resolve)),
      },
    });
    renderPage();

    await paste(user, 'MGSV{enter}Celeste');

    expect(await screen.findByText('Looking for 1 more, one at a time…')).toBeInTheDocument();
    expect(within(lineRow('Celeste')).getByText('Looking…')).toBeInTheDocument();

    answer(pasted('Found', celeste));
    expect(await screen.findByText('2 lines: 2 found, 0 to settle.')).toBeInTheDocument();
  });

  it('asks which one for a tie, and queues the one pressed', async () => {
    const user = userEvent.setup();
    const api = queueServer({ lines: { 'Link to the Past': pasted('Tie', null, [lttp1991, lttp2002]) } });
    renderPage();

    await paste(user, 'Link to the Past');

    const line = await waitFor(() => lineRow('Link to the Past'));
    expect(await within(line).findByText('Which one?')).toBeInTheDocument();
    expect(api.puts).toEqual([]);

    await user.click(within(line).getByRole('button', { name: /A Link to the Past 1991 · SNES, Wii, WiiU/ }));

    await within(lineRow('Link to the Past')).findByText('In your queue');
    expect(api.puts).toEqual([201]);
  });

  it('says nothing is an exact match when nothing is close', async () => {
    const user = userEvent.setup();
    queueServer({ lines: { 'smash bros': pasted('NothingClose', null, [melee]) } });
    renderPage();

    await paste(user, 'smash bros');

    expect(await within(await waitFor(() => lineRow('smash bros'))).findByText('Which one? Nothing is an exact match')).toBeInTheDocument();
  });

  it('keeps a line nothing was found for to edit and search again, or drop', async () => {
    const user = userEvent.setup();
    const api = queueServer({ lines: { sekiro: pasted('Found', sekiro) } });
    renderPage();

    await paste(user, 'sekrio{enter}zzz');

    const box = await screen.findByRole('textbox', { name: 'The line sekrio, to edit' });
    await user.clear(box);
    await user.type(box, 'sekiro');
    await user.click(within(box.closest('li') as HTMLElement).getByRole('button', { name: 'Search again' }));

    await within(await waitFor(() => lineRow('sekiro'))).findByText('In your queue');
    expect(api.asked).toEqual(['sekrio', 'zzz', 'sekiro']);

    const other = screen.getByRole('textbox', { name: 'The line zzz, to edit' }).closest('li') as HTMLElement;
    await user.click(within(other).getByRole('button', { name: 'Drop it' }));
    expect(screen.queryByRole('textbox', { name: 'The line zzz, to edit' })).not.toBeInTheDocument();
  });

  it('says a title on your board is there, and leaves it out of the queue', async () => {
    const user = userEvent.setup();
    const api = queueServer({ lines: { 'Hollow Knight': pasted('Found', hollow) }, library: [{ mediaId: 301, status: 'Completed' }] });
    renderPage();

    await paste(user, 'Hollow Knight');

    expect(await within(await waitFor(() => lineRow('Hollow Knight'))).findByText('On your board · Completed')).toBeInTheDocument();
    expect(api.puts).toEqual([]);
  });

  it('asks about nothing until it knows what is on your board', async () => {
    // A line that finds a title on your board says so rather than queuing it, so a list pasted
    // before the board's titles are read waits for them.
    const user = userEvent.setup();
    let release: () => void = () => {};
    const api = queueServer({
      lines: { 'Hollow Knight': pasted('Found', hollow) },
      library: [{ mediaId: 301, status: 'Completed' }],
      holdLibrary: new Promise((resolve) => (release = resolve)),
    });
    renderPage();

    await paste(user, 'Hollow Knight');
    expect(await screen.findByText('Looking for 1 more, one at a time…')).toBeInTheDocument();
    expect(api.asked).toEqual([]);

    release();
    expect(await within(await waitFor(() => lineRow('Hollow Knight'))).findByText('On your board · Completed')).toBeInTheDocument();
    expect(api.puts).toEqual([]);
  });

  it('says a title not out yet is not queued', async () => {
    const user = userEvent.setup();
    const api = queueServer({ lines: { 'The Elder Scrolls VI': pasted('Found', sentinel) } });
    renderPage();

    await paste(user, 'The Elder Scrolls VI');

    const line = await waitFor(() => lineRow('The Elder Scrolls VI'));
    expect(await within(line).findByText('Not out yet, so not queued')).toBeInTheDocument();
    expect(within(line).getByText('No date · Series X|S, PC')).toBeInTheDocument();
    expect(api.puts).toEqual([]);
  });

  it('says a match already in your queue is there, and queues it once', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [celeste], lines: { celeste: pasted('Found', celeste) } });
    renderPage();
    await within(queueRegion()).findByText('Celeste');

    await paste(user, 'celeste');

    const line = await waitFor(() => lineRow('celeste'));
    expect(await within(line).findByText('Already in your queue')).toBeInTheDocument();
    expect(within(line).queryByRole('button', { name: 'Not this one' })).not.toBeInTheDocument();
    expect(api.puts).toEqual([]);
  });

  it('takes a game back out on Not this one, and offers the search’s next best', async () => {
    const user = userEvent.setup();
    const api = queueServer({ lines: { 'persona 4': pasted('Found', celeste, [sekiro]) } });
    renderPage();

    await paste(user, 'persona 4');
    const line = await waitFor(() => lineRow('persona 4'));
    await within(line).findByText('In your queue');

    await user.click(within(line).getByRole('button', { name: 'Not this one' }));

    expect(await within(lineRow('persona 4')).findByText('Which one?')).toBeInTheDocument();
    expect(within(lineRow('persona 4')).getByRole('button', { name: /Sekiro/ })).toBeInTheDocument();
    await waitFor(() => expect(api.takeOuts).toEqual([102]));
  });

  it('offers the line to edit on Not this one where the search found nothing else', async () => {
    const user = userEvent.setup();
    queueServer({ lines: { MGSV: pasted('Found', mgsv) } });
    renderPage();

    await paste(user, 'MGSV');
    const line = await waitFor(() => lineRow('MGSV'));
    await within(line).findByText('In your queue');
    await user.click(within(line).getByRole('button', { name: 'Not this one' }));

    expect(await screen.findByText('Nothing else found')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'The line MGSV, to edit' })).toHaveValue('MGSV');
  });

  it('says why a question failed, carries on with the next line, and asks it again', async () => {
    const user = userEvent.setup();
    const answers: Record<string, ReturnType<typeof pasted> | number> = {
      'witcher 3': 502,
      Celeste: pasted('Found', celeste),
    };
    const api = queueServer({ lines: answers });
    renderPage();

    await paste(user, 'witcher 3{enter}Celeste');

    const line = await waitFor(() => lineRow('witcher 3'));
    expect(
      await within(line).findByText('IGDB could not be reached or rejected the request. Please try again shortly.'),
    ).toBeInTheDocument();
    await within(lineRow('Celeste')).findByText('In your queue');

    answers['witcher 3'] = pasted('Found', sekiro);
    await user.click(within(lineRow('witcher 3')).getByRole('button', { name: 'Search again' }));
    await within(lineRow('witcher 3')).findByText('In your queue');
    expect(api.asked).toEqual(['witcher 3', 'Celeste', 'witcher 3']);
  });

  it('puts a Which one? line in a box to edit, its choices still there, and Cancel puts it back', async () => {
    const user = userEvent.setup();
    queueServer({ lines: { totk: pasted('Tie', null, [lttp1991, lttp2002]) } });
    renderPage();

    await paste(user, 'totk');
    const line = await waitFor(() => lineRow('totk'));
    await within(line).findByText('Which one?');

    await user.click(within(line).getByRole('button', { name: 'Edit the line' }));

    const box = screen.getByRole('textbox', { name: 'The line totk, to edit' });
    const row = box.closest('li') as HTMLElement;
    expect(within(row).getByRole('button', { name: /1991 · SNES, Wii, WiiU/ })).toBeInTheDocument();

    await user.click(within(row).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('“totk”')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'The line totk, to edit' })).not.toBeInTheDocument();
  });

  it('counts every state a line is in once it has looked', async () => {
    const user = userEvent.setup();
    queueServer({
      queue: [celeste],
      library: [{ mediaId: 301, status: 'Completed' }],
      lines: {
        'Hollow Knight': pasted('Found', hollow),
        'The Elder Scrolls VI': pasted('Found', sentinel),
        'witcher 3': 502,
        'smash bros': pasted('NothingClose', null, [melee]),
        celeste: pasted('Found', celeste),
        MGSV: pasted('Found', mgsv),
      },
    });
    renderPage();
    await within(queueRegion()).findByText('Celeste');

    await paste(user, 'Hollow Knight{enter}The Elder Scrolls VI{enter}sekrio{enter}witcher 3{enter}smash bros{enter}celeste{enter}MGSV');

    expect(
      await screen.findByText(
        '7 lines: 1 found, 2 to settle, 1 on your board, 1 not out yet, 1 already in your queue, 1 not looked up.',
      ),
    ).toBeInTheDocument();
  });

  it('puts the lines still to settle back in the box as text on Paste more', async () => {
    const user = userEvent.setup();
    queueServer({ lines: { MGSV: pasted('Found', mgsv), totk: pasted('Tie', null, [lttp1991, lttp2002]) } });
    renderPage();

    await paste(user, 'MGSV{enter}totk{enter}sekrio');
    await screen.findByText('3 lines: 1 found, 2 to settle.');

    await user.click(screen.getByRole('button', { name: 'Paste more' }));

    expect(screen.getByRole('textbox', { name: 'Paste a list of games' })).toHaveValue('totk\nsekrio');
  });
});

describe('the queue', () => {
  it('lists what is queued in its order, each with its year and the first three platforms IGDB shortens', async () => {
    queueServer({ queue: [mgsv, celeste, sentinel] });
    renderPage();

    const rows = await within(queueRegion()).findAllByRole('listitem');
    expect(rows.map((row) => within(row).getByRole('checkbox').getAttribute('aria-label'))).toEqual([
      'Select Metal Gear Solid V: The Phantom Pain',
      'Select Celeste',
      'Select The Elder Scrolls VI: Sentinel',
    ]);
    expect(within(rows[0]!).getByText('2015 · PS3, PS4, PC')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('No date · Series X|S, PC')).toBeInTheDocument();
    expect(within(queueRegion()).getByRole('heading', { name: 'In your queue · 3' })).toBeInTheDocument();
  });

  it('names the platforms in full for a game kept before IGDB’s short names were', async () => {
    const kept = queuedGame(104, 'Devil May Cry 4', 2008, [], { platforms: ['PC (Microsoft Windows)', 'PlayStation 3'] });
    queueServer({ queue: [kept] });
    renderPage();

    expect(await within(queueRegion()).findByText('2008 · PC (Microsoft Windows), PlayStation 3')).toBeInTheDocument();
  });

  it('says what to do when nothing is queued', async () => {
    queueServer();
    renderPage();

    expect(
      await within(queueRegion()).findByText('Nothing yet. Paste a list, or press the queue’s button on a search result.'),
    ).toBeInTheDocument();
  });

  it('takes a game out from its ×, and leaves the board alone', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [mgsv, celeste] });
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Take Celeste out of the queue' }));

    await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Select Celeste' })).not.toBeInTheDocument());
    expect(api.takeOuts).toEqual([102]);
    expect(api.adds).toEqual([]);
  });

  it('selects with a box on every row, a run with Shift, and Select all', async () => {
    const user = userEvent.setup();
    queueServer({ queue: [mgsv, celeste, sekiro] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('checkbox', { name: 'Select Sekiro: Shadows Die Twice' }));
    await user.keyboard('{/Shift}');

    expect(screen.getByRole('checkbox', { name: 'Select Celeste' })).toBeChecked();
    expect(within(bar()).getByText('3 selected')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    expect(screen.queryByRole('group', { name: 'Add the games selected' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    expect(within(bar()).getByText('3 selected')).toBeInTheDocument();
  });

  it('offers the bar only while something is selected, with the columns a tile adds to', async () => {
    const user = userEvent.setup();
    queueServer({ queue: [mgsv] });
    renderPage();

    await screen.findByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' });
    expect(screen.queryByRole('group', { name: 'Add the games selected' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));

    const column = within(bar()).getByRole('combobox', { name: 'Add to' });
    expect(within(column).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Backlog',
      'Playing',
      'Completed',
    ]);
    // Completed, as drawn: a history is what the queue is for.
    expect(column).toHaveValue('Completed');
    expect(within(bar()).getByRole('textbox', { name: 'Year finished' })).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: 'Today' })).toBeInTheDocument();
    expect(within(bar()).getByRole('button', { name: "I don't remember" })).toBeInTheDocument();

    await user.selectOptions(column, 'InProgress');
    expect(within(bar()).queryByRole('textbox', { name: 'Year finished' })).not.toBeInTheDocument();
  });

  it('adds a selection one game at a time, last first, so the column reads as the queue did', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [mgsv, celeste, sekiro] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select all' }));
    await user.selectOptions(within(bar()).getByRole('combobox', { name: 'Add to' }), 'Backlog');
    await user.click(within(bar()).getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(api.adds.map((add) => add.mediaId)).toEqual([103, 102, 101]));
    expect(api.flight.mostAdds).toBe(1);
    expect(api.adds.map((add) => add.body)).toEqual([
      { status: 'Backlog' },
      { status: 'Backlog' },
      { status: 'Backlog' },
    ]);
    await waitFor(() => expect(api.takeOuts).toEqual([103, 102, 101]));
  });

  it('names the finish the bar was told, for every game in it', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [mgsv, celeste, sekiro] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Sekiro: Shadows Die Twice' }));
    const year = within(bar()).getByRole('textbox', { name: 'Year finished' });
    await user.clear(year);
    await user.type(year, '2019');
    await user.click(within(bar()).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(api.adds).toHaveLength(1));

    await user.click(screen.getByRole('checkbox', { name: 'Select Celeste' }));
    await user.click(within(bar()).getByRole('button', { name: 'Today' }));
    await waitFor(() => expect(api.adds).toHaveLength(2));

    await user.click(screen.getByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));
    await user.click(within(bar()).getByRole('button', { name: "I don't remember" }));
    await waitFor(() => expect(api.adds).toHaveLength(3));

    expect(api.adds.map((add) => add.body)).toEqual([
      { status: 'Completed', completedYear: 2019 },
      { status: 'Completed' },
      { status: 'Completed', undated: true },
    ]);
  });

  it('starts the year at the year added last, and keeps the year it adds in', async () => {
    const user = userEvent.setup();
    rememberYearAdded('games', 2019);
    queueServer({ queue: [mgsv] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));
    const year = within(bar()).getByRole('textbox', { name: 'Year finished' });
    expect(year).toHaveValue('2019');

    await user.clear(year);
    await user.type(year, '2017{enter}');

    await waitFor(() => expect(lastYearAdded('games')).toBe(2017));
  });

  it('refuses a year it cannot take, and sends nothing', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [mgsv] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));
    await user.type(within(bar()).getByRole('textbox', { name: 'Year finished' }), '20190');
    await user.click(within(bar()).getByRole('button', { name: 'Add' }));

    expect(within(bar()).getByText(/^A year from 1900 to \d{4}\.$/)).toBeInTheDocument();
    expect(api.adds).toEqual([]);
  });

  it('says how far it has got while it adds, with nothing to press', async () => {
    const user = userEvent.setup();
    let release: () => void = () => {};
    queueServer({ queue: [mgsv, celeste, sekiro], holdAdds: { 102: new Promise((resolve) => (release = resolve)) } });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select all' }));
    await user.click(within(bar()).getByRole('button', { name: 'Today' }));

    expect(await within(bar()).findByText('Adding 2 of 3…')).toBeInTheDocument();
    expect(within(bar()).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select Celeste' })).toBeDisabled();

    release();
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Add the games selected' })).not.toBeInTheDocument());
  });

  it('says what went in once it is done, until something else is selected', async () => {
    const user = userEvent.setup();
    queueServer({ queue: [mgsv, celeste, sekiro] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Celeste' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Sekiro: Shadows Die Twice' }));
    const year = within(bar()).getByRole('textbox', { name: 'Year finished' });
    await user.clear(year);
    await user.type(year, '2019');
    await user.click(within(bar()).getByRole('button', { name: 'Add' }));

    expect(await within(queueRegion()).findByText('2 added to Completed, in 2019.')).toBeInTheDocument();
    expect(within(queueRegion()).getByRole('heading', { name: 'In your queue · 1' })).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));
    expect(within(queueRegion()).queryByText('2 added to Completed, in 2019.')).not.toBeInTheDocument();
  });

  it('reports a title the board had already on its row, and takes it out of the queue', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [mgsv, celeste, sekiro], onBoardMeanwhile: { 102: 'InProgress' } });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select all' }));
    await user.click(within(bar()).getByRole('button', { name: 'Today' }));

    expect(await within(queueRegion()).findByText('Already on your board · Playing')).toBeInTheDocument();
    expect(within(queueRegion()).getByText('2 added to Completed, today.')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Select Celeste' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Take Celeste out of the queue' })).not.toBeInTheDocument();
    await waitFor(() => expect(api.takeOuts).toEqual([103, 102, 101]));
  });

  it('stops at an add that fails, says why in the bar, and carries on from there when asked again', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [mgsv, celeste, sekiro], failsOnce: [102] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select all' }));
    await user.click(within(bar()).getByRole('button', { name: 'Today' }));

    expect(
      await within(bar()).findByText('Celeste was not added: An error occurred while processing your request.'),
    ).toBeInTheDocument();
    expect(within(bar()).getByText('2 selected')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' })).toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'Select Sekiro: Shadows Die Twice' })).not.toBeInTheDocument();

    await user.click(within(bar()).getByRole('button', { name: 'Today' }));

    await waitFor(() => expect(api.adds.map((add) => add.mediaId)).toEqual([103, 102, 102, 101]));
    expect(await within(queueRegion()).findByText('2 added to Completed, today.')).toBeInTheDocument();
  });

  it('takes a selection out of the queue without touching the board', async () => {
    const user = userEvent.setup();
    const api = queueServer({ queue: [mgsv, celeste, sekiro] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Celeste' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Sekiro: Shadows Die Twice' }));
    await user.click(within(bar()).getByRole('button', { name: 'Take out of the queue' }));

    await waitFor(() => expect(api.takeOuts.sort()).toEqual([102, 103]));
    expect(api.adds).toEqual([]);
    await waitFor(() => expect(within(queueRegion()).getByRole('heading', { name: 'In your queue · 1' })).toBeInTheDocument());
  });
});

describe('on a phone', () => {
  it('pins the bar to the foot of the screen', async () => {
    windowOfWidth(390);
    const user = userEvent.setup();
    queueServer({ queue: [mgsv] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));

    const pinned = bar().closest('[data-pinned]');
    expect(pinned).not.toBeNull();
    expect(pinned).toHaveClass('fixed', 'bottom-0');
  });

  it('keeps the bar under the heading on a desktop', async () => {
    windowOfWidth(1440);
    const user = userEvent.setup();
    queueServer({ queue: [mgsv] });
    renderPage();

    await user.click(await screen.findByRole('checkbox', { name: 'Select Metal Gear Solid V: The Phantom Pain' }));

    expect(bar().closest('[data-pinned]')).toBeNull();
  });
});

describe('the address', () => {
  it('is the games board’s queue, with the way back to the board', async () => {
    queueServer();
    authServer();
    boardServer();
    renderWithProviders(<App />, { route: '/board/games/queue' });

    expect(await screen.findByRole('heading', { name: 'Your queue' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to your board/ })).toHaveAttribute('href', '/board/games');
  });

  it('goes to the board on a board with no queue', async () => {
    authServer();
    boardServer({ hobby: 'movies' });
    renderWithProviders(<App />, { route: '/board/movies/queue' });

    expect(await screen.findByRole('searchbox', { name: 'Search movies' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Your queue' })).not.toBeInTheDocument();
  });
});
