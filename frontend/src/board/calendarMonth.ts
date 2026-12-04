import { partsOf, type Day } from '../lib/release';
import type { LibraryItem } from '../api/types';

/**
 * The release calendar's month (#33), as arithmetic: where every title goes, which months the
 * arrows run over and which one the month opens on, and the weeks of a month.
 *
 * **A day here is a calendar day, never an instant**, for `lib/release.ts`'s reason: a publisher
 * announced a day, and it belongs to no zone. So a day is filed by its string's parts, and every
 * date below is built with `Date.UTC` and read back with the UTC getters, where every day is the
 * same length and no zone can move one. `new Date('2027-01-15')` is midnight UTC, the 14th in New
 * York, and it would put Ananta on the wrong square. The zone enters once, in `todayHere()`, which
 * the caller hands in as `today`: the fourth place `docs/data-model.md` counts, and no fifth.
 *
 * Picked at the #33 workshop on 29 November 2026, every pick the recommendation, from the user's
 * calendar read from production that day: 13 titles, 5 with a day.
 */

/** A month of the calendar: its year, and its month from 1 to 12. */
export interface CalendarMonth {
  year: number;
  month: number;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** The month a day falls in, from the day's own parts, or null for a string that is not a day. */
function monthOf(day: Day): CalendarMonth | null {
  const parts = partsOf(day);
  return parts === null ? null : { year: parts.year, month: parts.month };
}

/** `YYYY-MM`, the key a month's strip is kept under. */
export function monthKey({ year, month }: CalendarMonth): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** A day of a month as the API writes one, `YYYY-MM-DD`, which is the key its square reads. */
export function dayOf(month: CalendarMonth, date: number): Day {
  return `${monthKey(month)}-${String(date).padStart(2, '0')}`;
}

/** How many months the first is after the second: negative when it is before, nought for one. */
export function compareMonths(a: CalendarMonth, b: CalendarMonth): number {
  return (a.year - b.year) * 12 + (a.month - b.month);
}

export function nextMonth({ year, month }: CalendarMonth): CalendarMonth {
  return month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
}

export function previousMonth({ year, month }: CalendarMonth): CalendarMonth {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

/** What a month is called over its grid and in its arrows' names: `January 2027`. */
export function monthName({ year, month }: CalendarMonth): string {
  return `${MONTH_NAMES[month - 1]!} ${year}`;
}

/** The month in three letters, as a phone's day says it: `Jan`. */
export function shortMonthName({ month }: CalendarMonth): string {
  return MONTH_NAMES[month - 1]!.slice(0, 3);
}

/** The day of the week a day falls on, Sunday nought, with no zone anywhere near it. */
export function weekdayOf(day: Day): number {
  const parts = partsOf(day);
  return parts === null
    ? 0
    : new Date(Date.UTC(parts.year, parts.month - 1, parts.date)).getUTCDay();
}

/**
 * The month's weeks, **Sunday first**, the US week, and **as many as the month needs**: January
 * 2027 takes six, February five. Both picked from renders, over Monday first and six always. A
 * week is seven of the month's dates, with null for a day of the month before or after, which
 * the grid draws as the well's ground.
 */
export function weeksOf({ year, month }: CalendarMonth): (number | null)[][] {
  // Day nought of the next month is this one's last: how long the month is, with no table.
  const opensOn = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const cells: (number | null)[] = [
    ...Array.from({ length: opensOn }, () => null),
    ...Array.from({ length }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (number | null)[][] = [];
  for (let start = 0; start < cells.length; start += 7) {
    weeks.push(cells.slice(start, start + 7));
  }
  return weeks;
}

/** Every title on the calendar, where the month draws it. Each group in the server's order. */
export interface PlacedTitles {
  /** On a square: a title announced to the day, from this month on. By `YYYY-MM-DD`. */
  days: ReadonlyMap<Day, readonly LibraryItem[]>;

  /** In a month's strip over its grid: a title announced to the month, from this one on. By `YYYY-MM`. */
  strips: ReadonlyMap<string, readonly LibraryItem[]>;

  /**
   * Under every month's grid, as the agenda's tail: a quarter, a year, a title with no date, and
   * a cancelled title whose day or month is before this one.
   */
  list: readonly LibraryItem[];

  /** The first month the arrows reach: this one. */
  first: CalendarMonth;

  /** The last: the last month holding a day or a month window, or this one if none does. */
  last: CalendarMonth;

  /** The month the view opens on: the first of those holding a title, or this one. */
  opens: CalendarMonth;
}

/**
 * Where every title goes, given today's day.
 *
 * - **A day is on its square, and nothing else ever is** (#11): a month, a quarter or a year
 *   arrives as real days, its first and its last, and a square that took either would print a
 *   day nobody named. So the precision decides, never the dates.
 * - **A month window is in its month's strip**, over the grid, as the agenda's row: it has a
 *   month and no day.
 * - **Everything else is in one list, the same under every month**, with the agenda's headings:
 *   a quarter, a year, a title with no date. Round one's pick over the plan's, a quarter in the
 *   strip of the month it closes on and the rest left to the agenda, which showed 6 of the
 *   user's 13 titles and put *Kingdom Hearts IV* in December 2027's strip, thirteen months on.
 *   So every title on the calendar is on every month's page.
 * - **A cancelled title is on its square when its month can be shown**, this month or later,
 *   and in the list when its day or month has gone, where the agenda says it.
 *
 * **The arrows run from this month to the last holding a day or a month window**, and stop
 * there: the quarter and the years close in December 2027 and 2028, and an arrow on to them would
 * show two dozen grids with nothing on a day. **The month opens on the first of those holding a
 * title**, which was January on the 29th: opening on this month would have shown two empty grids
 * first. Today's square never holds a title anyway, a cancelled one aside, since a title is in
 * Backlog on its release day.
 */
export function placeTitles(items: readonly LibraryItem[], today: Day): PlacedTitles {
  // `todayHere()` always writes a day, so this is never null.
  const thisMonth = monthOf(today)!;

  const days = new Map<Day, LibraryItem[]>();
  const strips = new Map<string, LibraryItem[]>();
  const list: LibraryItem[] = [];

  const add = (group: Map<string, LibraryItem[]>, key: string, item: LibraryItem) => {
    const held = group.get(key);
    if (held === undefined) {
      group.set(key, [item]);
    } else {
      held.push(item);
    }
  };

  // The months it holds a title in, for where the arrows run and where the month opens.
  const held: CalendarMonth[] = [];

  for (const item of items) {
    // The month its first day is in, if the arrows can show that month. A day or a month window
    // has one day or one month, so its first day says where it goes; a wider window is listed,
    // whatever its first day.
    const month = item.releaseDate === null ? null : monthOf(item.releaseDate);
    const showable = month !== null && compareMonths(month, thisMonth) >= 0;

    if (item.releasePrecision === 'Day' && showable) {
      add(days, item.releaseDate!, item);
      held.push(month);
    } else if (item.releasePrecision === 'Month' && showable) {
      add(strips, monthKey(month), item);
      held.push(month);
    } else {
      list.push(item);
    }
  }

  const sooner = (a: CalendarMonth, b: CalendarMonth) => (compareMonths(a, b) < 0 ? a : b);
  const later = (a: CalendarMonth, b: CalendarMonth) => (compareMonths(a, b) > 0 ? a : b);

  return {
    days,
    strips,
    list,
    first: thisMonth,
    last: held.reduce(later, thisMonth),
    opens: held.length === 0 ? thisMonth : held.reduce(sooner),
  };
}
