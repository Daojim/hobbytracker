import { describe, expect, it } from 'vitest';
import {
  monthName,
  nextMonth,
  placeTitles,
  previousMonth,
  weeksOf,
  type CalendarMonth,
} from './calendarMonth';
import { READ_ON, upcomingItem, usersCalendar } from '../test/upcoming';
import type { LibraryItem } from '../api/types';

/**
 * The release calendar's month (#33), as arithmetic: where every title goes, which months the
 * arrows run over and which one the month opens on, and the weeks of a month.
 *
 * Read against the user's own calendar as production answered it on 29 November 2026, which is
 * what the workshop measured and picked from. Today is that day throughout, unless a case says.
 */

const NOVEMBER_2026: CalendarMonth = { year: 2026, month: 11 };
const DECEMBER_2026: CalendarMonth = { year: 2026, month: 12 };
const JANUARY_2027: CalendarMonth = { year: 2027, month: 1 };
const FEBRUARY_2027: CalendarMonth = { year: 2027, month: 2 };
const MARCH_2027: CalendarMonth = { year: 2027, month: 3 };

const titlesOf = (items: readonly LibraryItem[] | undefined) =>
  (items ?? []).map((item) => item.title);

describe('where a title goes in the month', () => {
  it('puts a title announced to the day on its square, in the server’s order', () => {
    const placed = placeTitles(usersCalendar(), READ_ON);

    expect([...placed.days.keys()]).toEqual([
      '2027-01-14',
      '2027-01-15',
      '2027-02-18',
      '2027-02-23',
    ]);
    expect(titlesOf(placed.days.get('2027-01-14'))).toEqual(['Danganronpa 2x2']);
    expect(titlesOf(placed.days.get('2027-01-15'))).toEqual(['Ananta', 'Stranger Than Heaven']);
    expect(titlesOf(placed.days.get('2027-02-18'))).toEqual(['Persona 4 Revival']);
    expect(titlesOf(placed.days.get('2027-02-23'))).toEqual(['Fable']);
  });

  it('puts a title announced to the month in that month’s strip, over the grid', () => {
    // The user's calendar has none, so the workshop staged Exodus as one, in January 2027. A
    // month this month is in this month's strip, though its first day has gone.
    const placed = placeTitles(
      [
        upcomingItem('Sometime This Month', '2026-11-01', { releasePrecision: 'Month' }),
        ...usersCalendar(),
        upcomingItem('Exodus', '2027-01-01', { releasePrecision: 'Month' }),
      ],
      READ_ON,
    );

    expect([...placed.strips.keys()].sort()).toEqual(['2026-11', '2027-01']);
    expect(titlesOf(placed.strips.get('2027-01'))).toEqual(['Exodus']);
    expect(titlesOf(placed.strips.get('2026-11'))).toEqual(['Sometime This Month']);
  });

  it('lists a quarter, a year and a title with no date under the grid, in the server’s order', () => {
    const placed = placeTitles(usersCalendar(), READ_ON);

    expect(titlesOf(placed.list)).toEqual([
      'Kingdom Hearts IV',
      'Monster Hunter Wilds: Ascendance',
      'The Witcher 3: Wild Hunt - Songs of the Past',
      'The Witcher IV',
      'Black Myth: Zhong Kui',
      'Persona 6',
      'Stellar Blade: Blood Rain',
      'Tides of Annihilation',
    ]);
    expect(placed.strips.size).toBe(0);
  });

  it('never puts a title on a square unless it was announced to the day', () => {
    // #11's rule, on a grid: a window arrives as real days, its first and its last, and a square
    // that took either would be a day nobody named. Every precision, with each window's first
    // day inside the months the arrows show: Q4 2026 and the user's two 2027 years open before
    // or on a day the grid draws, and Q1 2027 on New Year's Day.
    const placed = placeTitles(
      [
        ...usersCalendar(),
        upcomingItem('Exodus', '2027-01-01', { releasePrecision: 'Month' }),
        upcomingItem('Early Next Year', '2027-01-01', { releasePrecision: 'Quarter' }),
        upcomingItem('This Quarter', '2026-10-01', { releasePrecision: 'Quarter' }),
      ],
      READ_ON,
    );

    const onSquares = [...placed.days.values()].flat();
    expect(onSquares.map((item) => item.releasePrecision)).toEqual([
      'Day',
      'Day',
      'Day',
      'Day',
      'Day',
    ]);
    expect([...placed.strips.values()].flat().map((item) => item.releasePrecision)).toEqual([
      'Month',
    ]);
    expect(titlesOf(placed.list)).toEqual([
      'Kingdom Hearts IV',
      'Monster Hunter Wilds: Ascendance',
      'The Witcher 3: Wild Hunt - Songs of the Past',
      'The Witcher IV',
      'Black Myth: Zhong Kui',
      'Persona 6',
      'Stellar Blade: Blood Rain',
      'Tides of Annihilation',
      'Early Next Year',
      'This Quarter',
    ]);
  });

  it('puts a cancelled title on its square from this month on, and in the list before that', () => {
    // The agenda keeps a cancelled title so you find out it is dead, and the month does too: on
    // its square while its month can be shown, which today's is, its day gone or not; with a day
    // before this month, under the grid as the agenda says it.
    const placed = placeTitles(
      [
        upcomingItem('Cancelled Long Ago', '2026-03-03', { releaseStatus: 'Cancelled' }),
        upcomingItem('Gone With Its Month', '2026-06-01', {
          releasePrecision: 'Month',
          releaseStatus: 'Cancelled',
        }),
        upcomingItem('Cancelled This Month', '2026-11-21', { releaseStatus: 'Cancelled' }),
        upcomingItem('The Last Night', '2027-01-21', { releaseStatus: 'Cancelled' }),
      ],
      READ_ON,
    );

    expect(titlesOf(placed.days.get('2026-11-21'))).toEqual(['Cancelled This Month']);
    expect(titlesOf(placed.days.get('2027-01-21'))).toEqual(['The Last Night']);
    expect(titlesOf(placed.list)).toEqual(['Cancelled Long Ago', 'Gone With Its Month']);
  });
});

describe('the months the arrows run over', () => {
  it('runs from this month to the last holding a day, and opens on the first holding a title', () => {
    // November 2026 to February 2027 on the user's calendar, opening on January: two empty grids
    // before January's three titles is what opening on this month would cost. The quarter and
    // the years close in December 2027 and 2028, and the arrows stop at February anyway, since
    // none of them would ever be on a grid they reached.
    const placed = placeTitles(usersCalendar(), READ_ON);

    expect(placed.first).toEqual(NOVEMBER_2026);
    expect(placed.last).toEqual(FEBRUARY_2027);
    expect(placed.opens).toEqual(JANUARY_2027);
  });

  it('counts a month window as a month holding a title, at either end', () => {
    const placed = placeTitles(
      [
        upcomingItem('Next Month', '2026-12-01', { releasePrecision: 'Month' }),
        ...usersCalendar(),
        upcomingItem('Spring', '2027-03-01', { releasePrecision: 'Month' }),
      ],
      READ_ON,
    );

    expect(placed.first).toEqual(NOVEMBER_2026);
    expect(placed.last).toEqual(MARCH_2027);
    expect(placed.opens).toEqual(DECEMBER_2026);
  });

  it('opens on this month when a title is on one of its days', () => {
    const placed = placeTitles(
      [
        upcomingItem('Cancelled This Month', '2026-11-21', { releaseStatus: 'Cancelled' }),
        ...usersCalendar(),
      ],
      READ_ON,
    );

    expect(placed.opens).toEqual(NOVEMBER_2026);
    expect(placed.last).toEqual(FEBRUARY_2027);
  });

  it('is this month alone when no title has a day or a month', () => {
    const placed = placeTitles(
      usersCalendar().filter((item) => item.releasePrecision !== 'Day'),
      READ_ON,
    );

    expect(placed.first).toEqual(NOVEMBER_2026);
    expect(placed.last).toEqual(NOVEMBER_2026);
    expect(placed.opens).toEqual(NOVEMBER_2026);
  });

  it('steps a month at a time across the end of a year, both ways', () => {
    expect(nextMonth(DECEMBER_2026)).toEqual(JANUARY_2027);
    expect(previousMonth(JANUARY_2027)).toEqual(DECEMBER_2026);
    expect(nextMonth(JANUARY_2027)).toEqual(FEBRUARY_2027);
    expect(monthName(JANUARY_2027)).toBe('January 2027');
  });
});

describe('the weeks of a month', () => {
  // Sunday first, the US week, and as many weeks as the month needs: round one and round two's
  // picks. A null is a day of the month before or after, drawn empty.
  const _ = null;

  it('lays January 2027 out in six weeks, Sunday first', () => {
    expect(weeksOf(JANUARY_2027)).toEqual([
      [_, _, _, _, _, 1, 2],
      [3, 4, 5, 6, 7, 8, 9],
      [10, 11, 12, 13, 14, 15, 16],
      [17, 18, 19, 20, 21, 22, 23],
      [24, 25, 26, 27, 28, 29, 30],
      [31, _, _, _, _, _, _],
    ]);
  });

  it('lays February 2027 out in five, Sunday first', () => {
    expect(weeksOf(FEBRUARY_2027)).toEqual([
      [_, 1, 2, 3, 4, 5, 6],
      [7, 8, 9, 10, 11, 12, 13],
      [14, 15, 16, 17, 18, 19, 20],
      [21, 22, 23, 24, 25, 26, 27],
      [28, _, _, _, _, _, _],
    ]);
  });

  it('lays November 2026 out in five, Sunday first', () => {
    expect(weeksOf(NOVEMBER_2026)).toEqual([
      [1, 2, 3, 4, 5, 6, 7],
      [8, 9, 10, 11, 12, 13, 14],
      [15, 16, 17, 18, 19, 20, 21],
      [22, 23, 24, 25, 26, 27, 28],
      [29, 30, _, _, _, _, _],
    ]);
  });
});
