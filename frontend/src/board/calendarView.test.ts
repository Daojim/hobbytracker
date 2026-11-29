import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { calendarViewKey, parseCalendarView, useCalendarView } from './calendarView';

/**
 * Which view the release calendar is drawn in, the agenda or the month (#33), as its switch sets
 * it: kept per board and per browser beside the fold, as #29's collapse is, and on a share for
 * the visit alone.
 */

/**
 * Everything this browser keeps, read through `Storage`'s own methods. Not `{ ...localStorage }`:
 * the harness's storage holds its entries in a private field, so a spread of it is `{}` whatever
 * is kept, and a case comparing it would pass for the wrong reason.
 */
const everythingKept = () =>
  Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, index) => {
      const key = localStorage.key(index)!;
      return [key, localStorage.getItem(key)];
    }),
  );

describe('the calendar’s view', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('is the agenda on a board nobody has switched', () => {
    const { result } = renderHook(() => useCalendarView('games', true));

    expect(result.current[0]).toBe('agenda');
  });

  it('keeps the month across a remount, for that board and no other', () => {
    const first = renderHook(() => useCalendarView('games', true));

    act(() => first.result.current[1]('month'));
    expect(first.result.current[0]).toBe('month');
    first.unmount();

    // A fresh reader is the next visit. Per board: the games board's month leaves the films
    // board's calendar, if it ever has one, on the agenda.
    const games = renderHook(() => useCalendarView('games', true));
    const movies = renderHook(() => useCalendarView('movies', true));

    expect(games.result.current[0]).toBe('month');
    expect(movies.result.current[0]).toBe('agenda');
    expect(localStorage.getItem(calendarViewKey('movies'))).toBeNull();
  });

  it('goes back to the agenda, and keeps that too', () => {
    const { result, unmount } = renderHook(() => useCalendarView('games', true));

    act(() => result.current[1]('month'));
    act(() => result.current[1]('agenda'));
    unmount();

    expect(renderHook(() => useCalendarView('games', true)).result.current[0]).toBe('agenda');
  });

  it.each([
    ['nothing at all', null],
    ['another case', 'Month'],
    ['a view there is none of', 'week'],
    ['a fold’s word', 'closed'],
    ['JSON', '"month"'],
  ])('reads storage holding %s as the agenda', (_, stored) => {
    // Storage outlives the code that wrote it, and the agenda is what a board opens on.
    expect(parseCalendarView(stored)).toBe('agenda');
  });

  it('on a share, opens on the agenda whatever this browser keeps, and writes nothing down', () => {
    // The visitor's own board keeps the month here. A share is somebody else's board, so it reads
    // none of that, and a switch made there is for the visit: kept under the board's key, it would
    // switch the visitor's own calendar too.
    localStorage.setItem(calendarViewKey('games'), 'month');
    const { result, unmount } = renderHook(() => useCalendarView('games', false));

    expect(result.current[0]).toBe('agenda');

    act(() => result.current[1]('month'));
    expect(result.current[0]).toBe('month');
    act(() => result.current[1]('agenda'));

    expect(everythingKept()).toEqual({ [calendarViewKey('games')]: 'month' });

    // And the next visit starts on the agenda again.
    unmount();
    expect(renderHook(() => useCalendarView('games', false)).result.current[0]).toBe('agenda');
  });

  it('hears a switch made in another tab', () => {
    const { result } = renderHook(() => useCalendarView('games', true));

    act(() => {
      localStorage.setItem(calendarViewKey('games'), 'month');
      window.dispatchEvent(new StorageEvent('storage', { key: calendarViewKey('games') }));
    });

    expect(result.current[0]).toBe('month');
  });
});
