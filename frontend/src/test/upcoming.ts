import { libraryItem } from './library';
import type { LibraryItem, ReleasePrecision } from '../api/types';

/**
 * Titles on the release calendar, their windows shaped the way the API sends one.
 *
 * Shared by the agenda's tests and the month's, so the two are handed the same shapes: a month
 * that placed a window the agenda's fixture could never send would prove nothing about the windows
 * the API does send.
 */

/**
 * A title on the calendar, its window shaped the way the API sends one.
 *
 * Dated to the day unless `releasePrecision` says otherwise, since an undated one is the
 * interesting exception. A vaguer window is built as `ReleaseWindow.For` builds it on the
 * server: `releaseDate` is the first day of the month, quarter or year that `day` falls in, and
 * `releaseEnd` the last.
 *
 * It used to send `day` as both ends, which the API never does, and that is how a window read
 * from its first day stayed green: no case ever handed the calendar a first day already gone. A
 * quarter written as 31 March went on measuring from 31 March.
 */
export function upcomingItem(
  title: string,
  day: string | null,
  overrides: Partial<LibraryItem> = {},
): LibraryItem {
  const precision = overrides.releasePrecision ?? (day === null ? 'Unknown' : 'Day');
  const [releaseDate, releaseEnd] = day === null ? [null, null] : windowAround(day, precision);

  return libraryItem({ title, releaseDate, releaseEnd, releasePrecision: precision, ...overrides });
}

/** The first and last day of the unit `day` falls in, at the precision it was announced at. */
export function windowAround(day: string, precision: ReleasePrecision): [string, string] {
  const [year, month] = day.split('-').map(Number) as [number, number];
  const first = (m: number) => `${year}-${String(m).padStart(2, '0')}-01`;
  const last = (m: number) =>
    `${year}-${String(m).padStart(2, '0')}-${new Date(Date.UTC(year, m, 0)).getUTCDate()}`;

  switch (precision) {
    case 'Month':
      return [first(month), last(month)];
    case 'Quarter': {
      const opens = Math.floor((month - 1) / 3) * 3 + 1;
      return [first(opens), last(opens + 2)];
    }
    case 'Year':
      return [first(1), last(12)];
    default:
      return [day, day];
  }
}

/** The day the user's calendar was read from production, and the clock the month's cases keep. */
export const READ_ON = '2026-11-29';

/**
 * The user's games calendar as production answered `GET /api/library/upcoming` on 29 November
 * 2026, in the server's order (#33's workshop): 13 titles, 5 with a day, all in January and
 * February 2027; a quarter, three years and four with no date at all. None is cancelled, and none
 * is announced to the month, so a case about either adds its own.
 */
export function usersCalendar(): LibraryItem[] {
  return [
    upcomingItem('Danganronpa 2x2', '2027-01-14'),
    upcomingItem('Ananta', '2027-01-15'),
    upcomingItem('Stranger Than Heaven', '2027-01-15'),
    upcomingItem('Persona 4 Revival', '2027-02-18'),
    upcomingItem('Fable', '2027-02-23'),
    upcomingItem('Kingdom Hearts IV', '2027-10-01', { releasePrecision: 'Quarter' }),
    upcomingItem('Monster Hunter Wilds: Ascendance', '2027-01-01', { releasePrecision: 'Year' }),
    upcomingItem('The Witcher 3: Wild Hunt - Songs of the Past', '2027-01-01', {
      releasePrecision: 'Year',
    }),
    upcomingItem('The Witcher IV', '2028-01-01', { releasePrecision: 'Year' }),
    upcomingItem('Black Myth: Zhong Kui', null),
    upcomingItem('Persona 6', null),
    upcomingItem('Stellar Blade: Blood Rain', null),
    upcomingItem('Tides of Annihilation', null),
  ];
}
