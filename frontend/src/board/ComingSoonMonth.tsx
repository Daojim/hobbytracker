import { useMemo, useState } from 'react';
import { monthName, placeTitles } from './calendarMonth';
import type { Day } from '../lib/release';
import type { LibraryItem } from '../api/types';

/**
 * The release calendar a month at a time (#33), the other view its switch offers beside the
 * agenda. Picked at the workshop on 29 November 2026, every pick the recommendation, from renders
 * of the user's own calendar: see #33 in `docs/plans/games-board-next.md`.
 *
 * Where each title goes is `calendarMonth.ts`'s, which this draws and does not decide.
 */
export function ComingSoonMonth({ items, today }: { items: readonly LibraryItem[]; today: Day }) {
  const placed = useMemo(() => placeTitles(items, today), [items, today]);

  // The month shown is page state: a reload opens on the first month holding a title again,
  // while the switch's choice of the month itself is kept.
  const [month] = useState(placed.opens);

  return (
    <div>
      <div className="mb-2 flex items-center gap-1">
        <h3 className="text-sm font-medium">{monthName(month)}</h3>
      </div>
    </div>
  );
}
