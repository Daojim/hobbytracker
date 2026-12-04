import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComingSoon, upcomingQuery } from './ComingSoon';
import { calendarViewKey } from './calendarView';
import { boardServer } from '../test/library';
import { windowOfWidth } from '../test/media';
import { renderWithProviders } from '../test/render';
import { upcomingItem, usersCalendar } from '../test/upcoming';
import type { LibraryItem } from '../api/types';

/**
 * The release calendar a month at a time (#33), side by side: two of the board's tracks, a cover
 * on its day, a month window in the strip over the grid, and everything wider listed under it.
 *
 * Rendered through the section with the month kept, as a person's is, on the user's calendar as
 * production answered it on 29 November 2026 and with the clock at noon in New York that day, as
 * the workshop drew it.
 */

const NOON_ON_THE_29TH = new Date('2026-11-29T12:00:00-05:00');

/**
 * The user's calendar with the workshop's three staged in, in the server's order (each at the last
 * day it could come out, then the title): Metro 2039 a third title on 15 January, The Last Night
 * cancelled on the 21st, and Exodus announced only as January 2027.
 */
function stagedCalendar(): LibraryItem[] {
  const [danganronpa, ananta, stranger, ...rest] = usersCalendar();

  return [
    danganronpa!,
    ananta!,
    upcomingItem('Metro 2039', '2027-01-15'),
    stranger!,
    upcomingItem('The Last Night', '2027-01-21', { releaseStatus: 'Cancelled' }),
    upcomingItem('Exodus', '2027-01-01', { releasePrecision: 'Month' }),
    ...rest,
  ];
}

function renderMonth(upcoming: LibraryItem[], onOpen = vi.fn()) {
  localStorage.setItem(calendarViewKey('games'), 'month');
  boardServer({ upcoming });

  return renderWithProviders(
    <ComingSoon
      hobby="games"
      columns={5}
      query={upcomingQuery('games')}
      voice="own"
      remembers
      onOpen={onOpen}
    />,
    { route: '/board/games', path: '/board/:hobby' },
  );
}

/**
 * A square of the grid, by the day it is. A square has no role of its own, so it carries a
 * `data-day` hook, as a card's cover carries `data-cover`.
 */
function square(day: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-day="${day}"]`);
  if (found === null) {
    throw new Error(`no square for ${day}`);
  }
  return found;
}

/** The covers on a square, by the names they are read by. */
const coversOn = (day: string) =>
  within(square(day))
    .queryAllByRole('button')
    .map((cover) => cover.getAttribute('aria-label'));

/** Every square drawn, the other months' days with them: seven a week. */
const cellsOfTheGrid = () => square(document.querySelector('[data-day]')!.getAttribute('data-day')!).parentElement!.children;

/** The groups under the grid, by their headings, as the agenda heads them. */
const headingsUnderTheGrid = () => {
  const theSwitch = screen.queryByRole('group', { name: 'Coming soon as' });
  return screen
    .getAllByRole('group')
    .filter((group) => group !== theSwitch)
    .map((group) => group.getAttribute('aria-label'));
};

describe('ComingSoonMonth', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOON_ON_THE_29TH);
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens on January with each title announced to the day on its square, and February has the rest', async () => {
    renderMonth(usersCalendar());

    expect(await screen.findByRole('heading', { level: 3, name: 'January 2027' })).toBeInTheDocument();

    expect(coversOn('2027-01-14')).toEqual(['Danganronpa 2x2, Jan 14, 2027']);
    expect(coversOn('2027-01-15')).toEqual([
      'Ananta, Jan 15, 2027',
      'Stranger Than Heaven, Jan 15, 2027',
    ]);
    expect(within(square('2027-01-15')).getByText('15')).toBeInTheDocument();

    // Every other square in January is empty.
    const january = [...document.querySelectorAll('[data-day^="2027-01-"]')];
    expect(january).toHaveLength(31);
    expect(january.filter((each) => within(each as HTMLElement).queryAllByRole('button').length > 0))
      .toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Show February 2027' }));

    expect(screen.getByRole('heading', { level: 3, name: 'February 2027' })).toBeInTheDocument();
    expect(coversOn('2027-02-18')).toEqual(['Persona 4 Revival, Feb 18, 2027']);
    expect(coversOn('2027-02-23')).toEqual(['Fable, Feb 23, 2027']);
  });

  it('names a cover’s title in its tooltip, as the Stats page’s covers are', async () => {
    renderMonth(usersCalendar());

    const cover = await screen.findByRole('button', { name: 'Ananta, Jan 15, 2027' });

    expect(cover).toHaveAttribute('title', 'Ananta');
    expect(cover).toHaveTextContent(/^A$/);
  });

  it('lists a quarter, a year and a title with no date under the grid, as the agenda’s rows under its headings', async () => {
    renderMonth(usersCalendar());

    await screen.findByRole('heading', { level: 3, name: 'January 2027' });

    expect(headingsUnderTheGrid()).toEqual(['2027', '2028', 'No date yet']);
    expect(within(screen.getByRole('group', { name: '2027' })).getAllByRole('listitem')).toHaveLength(3);

    // The agenda's own row, which opens the journal from its name, and never a cover on a square.
    expect(screen.getByRole('button', { name: 'Kingdom Hearts IV' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Kingdom Hearts IV, / })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^The Witcher IV, / })).not.toBeInTheDocument();

    // And the same list under every month.
    await userEvent.click(screen.getByRole('button', { name: 'Show February 2027' }));
    expect(headingsUnderTheGrid()).toEqual(['2027', '2028', 'No date yet']);
  });

  it('puts a month window in the strip over its grid, as the agenda’s row, and on no square', async () => {
    renderMonth(stagedCalendar());

    const exodus = await screen.findByRole('button', { name: 'Exodus' });
    const row = exodus.closest('li')!;

    expect(row).toHaveTextContent('Jan 2027');
    expect(
      row.compareDocumentPosition(square('2027-01-01')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Exodus, / })).not.toBeInTheDocument();

    // February has no window of its own, so no strip.
    await userEvent.click(screen.getByRole('button', { name: 'Show February 2027' }));
    expect(screen.queryByRole('button', { name: 'Exodus' })).not.toBeInTheDocument();
  });

  it('runs its arrows from this month to the last holding a day, each named for where it goes, dimmed at the ends', async () => {
    renderMonth(usersCalendar());

    await screen.findByRole('heading', { level: 3, name: 'January 2027' });
    expect(screen.getByRole('button', { name: 'Show December 2026' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Show February 2027' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Show February 2027' }));
    expect(screen.getByRole('button', { name: 'Show March 2027' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Show January 2027' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Show January 2027' }));
    await userEvent.click(screen.getByRole('button', { name: 'Show December 2026' }));
    await userEvent.click(screen.getByRole('button', { name: 'Show November 2026' }));

    expect(screen.getByRole('heading', { level: 3, name: 'November 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show October 2026' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Show December 2026' })).toBeEnabled();
  });

  it('keeps the keyboard on the arrows when one goes dim at an end', async () => {
    // A dimmed button cannot hold the keyboard, and Chromium drops it on the page when the one it
    // is on goes dim. So the keyboard goes to the other arrow, which always has somewhere to go.
    renderMonth(usersCalendar());

    await screen.findByRole('heading', { level: 3, name: 'January 2027' });
    screen.getByRole('button', { name: 'Show February 2027' }).focus();
    await userEvent.keyboard('{Enter}');

    expect(screen.getByRole('heading', { level: 3, name: 'February 2027' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show January 2027' })).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');

    expect(screen.getByRole('heading', { level: 3, name: 'November 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show December 2026' })).toHaveFocus();
  });

  it('says which square is today, the day in New York, though it is already tomorrow in UTC', async () => {
    // 11pm on 30 November in New York is 4am on 1 December in UTC. The countdown's own day,
    // `todayHere()`, is the 30th, and so is the square: one of the four places the zone is applied.
    vi.setSystemTime(new Date('2026-11-30T23:00:00-05:00'));
    renderMonth([upcomingItem('In December', '2026-12-05')]);

    expect(await screen.findByRole('heading', { level: 3, name: 'December 2026' })).toBeInTheDocument();
    expect(document.querySelector('[aria-current="date"]')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Show November 2026' }));

    const today = document.querySelectorAll('[aria-current="date"]');
    expect(today).toHaveLength(1);
    expect(today[0]).toHaveAttribute('data-day', '2026-11-30');
    expect(today[0]).toHaveTextContent(/^30$/);
  });

  it('draws as many weeks as the month needs: six for January, five for February', async () => {
    renderMonth(usersCalendar());

    await screen.findByRole('heading', { level: 3, name: 'January 2027' });
    expect(cellsOfTheGrid()).toHaveLength(6 * 7);

    await userEvent.click(screen.getByRole('button', { name: 'Show February 2027' }));
    expect(cellsOfTheGrid()).toHaveLength(5 * 7);
  });

  it('puts a full day’s covers two across, the third on a line of its own', async () => {
    // Round two's pick over shrinking all three to one line: every cover stays the size of the
    // rest, and the week's row grows to take the second line.
    renderMonth(stagedCalendar());

    await screen.findByRole('heading', { level: 3, name: 'January 2027' });

    expect(coversOn('2027-01-15')).toEqual([
      'Ananta, Jan 15, 2027',
      'Metro 2039, Jan 15, 2027',
      'Stranger Than Heaven, Jan 15, 2027',
    ]);
    expect(within(square('2027-01-15')).getByRole('list')).toHaveClass('grid-cols-2');
  });

  it('says a cancelled title is cancelled, under its cover and in its name, not in colour alone', async () => {
    renderMonth(stagedCalendar());

    await screen.findByRole('heading', { level: 3, name: 'January 2027' });

    expect(coversOn('2027-01-21')).toEqual(['The Last Night, Jan 21, 2027, Cancelled']);
    expect(within(square('2027-01-21')).getByText('Cancelled')).toBeInTheDocument();
  });

  it('opens a title’s journal from its cover, as a card does', async () => {
    const onOpen = vi.fn();
    const calendar = usersCalendar();
    renderMonth(calendar, onOpen);

    await userEvent.click(await screen.findByRole('button', { name: 'Ananta, Jan 15, 2027' }));

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(calendar[1]!.mediaId);
  });
});

/**
 * The month on a phone, below `md`: a day is 46px wide at 390, and a cover there would be 19px,
 * hard to tell apart and to press. So a day holds a mark per title, and a press on a day with
 * titles lists them under the grid as the agenda's rows: round two's pick.
 */
describe('ComingSoonMonth on a phone', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOON_ON_THE_29TH);
    localStorage.clear();
    windowOfWidth(390);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('makes a day holding titles a button named for its day and how many, with no covers', async () => {
    renderMonth(usersCalendar());

    expect(await screen.findByRole('heading', { level: 3, name: 'January 2027' })).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Thu Jan 14: 1 title' })).toBe(square('2027-01-14'));
    expect(screen.getByRole('button', { name: 'Fri Jan 15: 2 titles' })).toBe(square('2027-01-15'));
    expect(screen.queryByRole('button', { name: /, Jan 1[45], 2027$/ })).not.toBeInTheDocument();

    // A day with nothing on it is not a button.
    expect(within(square('2027-01-16')).queryByRole('button')).not.toBeInTheDocument();
    expect(square('2027-01-16').tagName).not.toBe('BUTTON');

    // Nothing is open until a day is pressed.
    expect(screen.queryByRole('button', { name: 'Ananta' })).not.toBeInTheDocument();
  });

  it('lists a pressed day’s titles under the grid as the agenda’s rows, and closes them on a second press', async () => {
    renderMonth(usersCalendar());

    const fifteenth = await screen.findByRole('button', { name: 'Fri Jan 15: 2 titles' });
    expect(fifteenth).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(fifteenth);

    expect(fifteenth).toHaveAttribute('aria-expanded', 'true');
    const ananta = screen.getByRole('button', { name: 'Ananta' });
    expect(ananta.closest('li')).toHaveTextContent('Jan 15, 2027');
    expect(screen.getByRole('button', { name: 'Stranger Than Heaven' })).toBeInTheDocument();
    expect(screen.getByText('Fri Jan 15')).toBeInTheDocument();
    expect(
      square('2027-01-31').compareDocumentPosition(ananta) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await userEvent.click(fifteenth);

    expect(fifteenth).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Ananta' })).not.toBeInTheDocument();
  });

  it('lists one day at a time', async () => {
    renderMonth(usersCalendar());

    await userEvent.click(await screen.findByRole('button', { name: 'Fri Jan 15: 2 titles' }));
    await userEvent.click(screen.getByRole('button', { name: 'Thu Jan 14: 1 title' }));

    expect(screen.getByRole('button', { name: 'Danganronpa 2x2' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ananta' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fri Jan 15: 2 titles' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('opens a title’s journal from a pressed day’s row', async () => {
    const onOpen = vi.fn();
    const calendar = usersCalendar();
    renderMonth(calendar, onOpen);

    await userEvent.click(await screen.findByRole('button', { name: 'Fri Jan 15: 2 titles' }));
    await userEvent.click(screen.getByRole('button', { name: 'Stranger Than Heaven' }));

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(calendar[2]!.mediaId);
  });
});
