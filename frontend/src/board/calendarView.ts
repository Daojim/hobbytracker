import { useState } from 'react';
import { preferenceStore } from '../lib/preferenceStore';

/**
 * Which view the release calendar is drawn in (#33): the agenda, a row a title, or a month at a
 * time on a grid. No week view: on the user's calendar 10 of the 13 weeks to its last day were
 * empty, so a week would mostly be a page of nothing.
 */
export type CalendarView = 'agenda' | 'month';

/**
 * Beside the fold's `hobbytracker.coming-soon.<hobby>`, and a prefix of its own so neither
 * store hears the other's keys.
 */
const PREFIX = 'hobbytracker.coming-soon-view.';

export const calendarViewKey = (hobby: string) => `${PREFIX}${hobby}`;

/**
 * What storage says the view is, trusting none of it: the month, or the agenda for anything
 * else, nothing stored included. The agenda is what a board opens on, as it always has.
 */
export function parseCalendarView(stored: string | null): CalendarView {
  return stored === 'month' ? 'month' : 'agenda';
}

/** The raw strings, and this page's copy of any that storage would not keep. */
const store = preferenceStore(PREFIX);

/**
 * The view the calendar shows, and the switch's way of changing it.
 *
 * **Kept per board and per browser on your board**, picked at the workshop over a switch never
 * kept: a month chosen once is not a press every visit. Through the preference store, as the
 * collapsed columns are, so the view follows the board the page is showing (the board is not
 * remounted from one hobby to the next) and another tab's switch arrives too.
 *
 * **On a share, for the visit alone** (`remembers` false), as #29's collapse is there: what this
 * browser keeps is the visitor's view of their own board, so a share opens on the agenda whatever
 * is kept, and a switch made there is page state and nothing more.
 */
export function useCalendarView(
  hobby: string,
  remembers: boolean,
): [CalendarView, (view: CalendarView) => void] {
  // Both hooks always, whichever is used, so a page never changes how many it calls.
  const kept = parseCalendarView(store.useValue(calendarViewKey(hobby)));
  const [forTheVisit, setForTheVisit] = useState<CalendarView>('agenda');

  return remembers
    ? [kept, (view) => store.write(calendarViewKey(hobby), view)]
    : [forTheVisit, setForTheVisit];
}
