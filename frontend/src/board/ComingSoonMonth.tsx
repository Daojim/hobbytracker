import { useEffect, useMemo, useRef, useState, type Ref } from 'react';
import { Chevron } from '../lib/Chevron';
import { formatRelease, releaseNote, type Day } from '../lib/release';
import { UpcomingGroups, UpcomingRow, calendarTitleId } from './UpcomingRows';
import {
  compareMonths,
  dayOf,
  monthKey,
  monthName,
  nextMonth,
  placeTitles,
  previousMonth,
  weeksOf,
  type CalendarMonth,
} from './calendarMonth';
import type { Hobby } from '../shell/hobbies';
import type { LibraryItem } from '../api/types';

/**
 * The release calendar a month at a time (#33), the other view its switch offers beside the
 * agenda. Picked at the workshop on 29 November 2026, every pick the recommendation, from renders
 * of the user's own calendar: see #33 in `docs/plans/games-board-next.md`, and the look in
 * `docs/design.md`.
 *
 * Where each title goes is `calendarMonth.ts`'s, which this draws and does not decide: a day on
 * its square, a month window in the strip over the grid as the agenda's row, and everything wider
 * listed under the grid with the agenda's headings, the same under every month.
 *
 * **Two of the board's tracks, as the agenda is, with covers alone**: a day is 73px wide with
 * five columns at 1440 and 93 with four, and a cover and a name do not fit that. So a cover is
 * named in its label and its tooltip, as the Stats page's covers are.
 */
export function ComingSoonMonth({
  items,
  today,
  hobby,
  onOpen,
  noDateHeading,
}: {
  items: readonly LibraryItem[];
  /** The section's today, `todayHere()`'s: the countdown's day, so the two cannot disagree. */
  today: Day;
  hobby: Hobby;
  onOpen: ((mediaId: number) => void) | undefined;
  noDateHeading: string;
}) {
  const placed = useMemo(() => placeTitles(items, today), [items, today]);

  // The month shown is page state: a reload opens on the first month holding a title again,
  // while the switch's choice of the month itself is kept.
  const [month, setMonth] = useState(placed.opens);

  const atFirst = compareMonths(month, placed.first) <= 0;
  const atLast = compareMonths(month, placed.last) >= 0;

  // A dimmed arrow cannot hold the keyboard: Chromium drops it on the page when the button it is
  // on goes dim. So a press that reaches an end hands the keyboard to the other arrow, once the
  // month is drawn and that arrow is live. Only if the press had it: a pointer's press moves
  // nothing anyone can see.
  const back = useRef<HTMLButtonElement>(null);
  const on = useRef<HTMLButtonElement>(null);
  const handTo = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    handTo.current?.focus();
    handTo.current = null;
  }, [month]);

  function show(next: CalendarMonth, pressed: HTMLButtonElement, reachesAnEnd: boolean) {
    if (reachesAnEnd && document.activeElement === pressed) {
      handTo.current = pressed === on.current ? back.current : on.current;
    }
    setMonth(next);
  }

  const strip = placed.strips.get(monthKey(month)) ?? [];

  return (
    <div>
      {/* The month's name at the left of the well's top row and its arrows at the right: the app's
          one chevron turned in a 24px button, each named for the month it shows. */}
      <div className="mb-2 flex items-center gap-1">
        <h3 className="text-sm font-medium">{monthName(month)}</h3>
        <div className="ml-auto flex items-center gap-1">
          <MonthArrow
            ref={back}
            to={previousMonth(month)}
            turn="rotate-90"
            disabled={atFirst}
            onPress={(pressed) => {
              const to = previousMonth(month);
              show(to, pressed, compareMonths(to, placed.first) <= 0);
            }}
          />
          <MonthArrow
            ref={on}
            to={nextMonth(month)}
            turn="-rotate-90"
            disabled={atLast}
            onPress={(pressed) => {
              const to = nextMonth(month);
              show(to, pressed, compareMonths(to, placed.last) >= 0);
            }}
          />
        </div>
      </div>

      {/* The month's titles announced to the month and no closer, over its grid: the agenda's
          rows, countdown and bar and all, so nothing here says a date the agenda would not. */}
      {strip.length > 0 && (
        <ul className="mb-3 flex flex-col gap-2">
          {strip.map((item) => (
            <UpcomingRow key={item.mediaId} item={item} hobby={hobby} today={today} onOpen={onOpen} />
          ))}
        </ul>
      )}

      <MonthGrid month={month} days={placed.days} today={today} onOpen={onOpen} />

      {/* Every title wider than a month, under every month's grid, as the agenda's tail with its
          headings: round one's pick, so all of the calendar is on every month's page. */}
      {placed.list.length > 0 && (
        <div className="mt-4">
          <UpcomingGroups
            items={placed.list}
            hobby={hobby}
            today={today}
            onOpen={onOpen}
            noDateHeading={noDateHeading}
          />
        </div>
      )}
    </div>
  );
}

/** An arrow to the month before or after, dimmed at an end of the months the arrows run over. */
function MonthArrow({
  ref,
  to,
  turn,
  disabled,
  onPress,
}: {
  ref: Ref<HTMLButtonElement>;
  /** The month it shows, which names it: *Show December 2026*. */
  to: CalendarMonth;
  /** Which way the chevron points: the class turning it, whole, for Tailwind to find. */
  turn: 'rotate-90' | '-rotate-90';
  disabled: boolean;
  onPress: (pressed: HTMLButtonElement) => void;
}) {
  const name = `Show ${monthName(to)}`;

  return (
    <button
      ref={ref}
      type="button"
      aria-label={name}
      title={name}
      disabled={disabled}
      onClick={(event) => onPress(event.currentTarget)}
      className="inline-flex size-6 items-center justify-center rounded text-muted hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:opacity-40"
    >
      <Chevron className={turn} />
    </button>
  );
}

/** The week's days over the grid, Sunday first, in three letters. Decoration: a cover says its day. */
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * The month's grid: seven across, as many weeks as the month needs, with 1px lines between the
 * days drawn by the gap over the line colour. A day of another month is the well's ground, empty.
 */
function MonthGrid({
  month,
  days,
  today,
  onOpen,
}: {
  month: CalendarMonth;
  days: ReadonlyMap<Day, readonly LibraryItem[]>;
  today: Day;
  onOpen: ((mediaId: number) => void) | undefined;
}) {
  return (
    <div>
      <div
        aria-hidden="true"
        className="mb-1 grid grid-cols-7 text-center text-[0.6875rem] tracking-wide text-muted uppercase"
      >
        {WEEKDAYS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-line-soft bg-line-soft">
        {weeksOf(month)
          .flat()
          .map((date, index) => {
            if (date === null) {
              return <div key={`empty-${index}`} className="min-h-[4.5rem] bg-well p-1" />;
            }

            const day = dayOf(month, date);
            const titles = days.get(day) ?? [];
            const isToday = day === today;

            return (
              <div
                key={day}
                data-day={day}
                aria-current={isToday ? 'date' : undefined}
                className="min-h-[4.5rem] bg-surface p-1"
              >
                {/* A flex row, so the number's line is its own 16px and not the page's 24: as an
                    inline block alone it took the page's line box, and a day holding a cover
                    stood 5px taller than an empty one. Today wears the accent at 25% behind its
                    number, the mark a word a notes search found wears (#6). */}
                <div className="flex">
                  <span
                    className={`inline-block text-[0.6875rem] leading-4 ${
                      isToday ? 'rounded-sm bg-accent/25 px-0.5 font-semibold text-fg' : 'text-muted'
                    }`}
                  >
                    {date}
                  </span>
                </div>

                {/* Two across, and a third wraps to a line of its own, every cover the size of
                    the rest: the week's row grows to take it. */}
                {titles.length > 0 && (
                  <ul className="mt-0.5 grid grid-cols-2 gap-1">
                    {titles.map((item) => (
                      <li key={item.mediaId}>
                        <MonthCover item={item} onOpen={onOpen} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

/**
 * What a cover does under the pointer and the keyboard: the Stats page's ring in the accent, 2px
 * off the cover (`stats/FinishedCovers.tsx`), at the square's width.
 */
const OPENS =
  'block w-full cursor-pointer rounded hover:outline-2 hover:outline-offset-2 hover:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/**
 * A title on its day: its cover alone, named in its label with its day, *Ananta, Jan 15, 2027*,
 * and its title in its tooltip. It wears the row's id, so a journal it opens hands the keyboard
 * back to it. **A cancelled title says so in words**, under the cover in the agenda's red and in
 * its name, round two's pick over a dimmed cover under a red ×.
 */
function MonthCover({
  item,
  onOpen,
}: {
  item: LibraryItem;
  onOpen: ((mediaId: number) => void) | undefined;
}) {
  const note = releaseNote(item.releaseStatus);
  const name = [item.title, formatRelease(item.releaseDate, item.releasePrecision), note]
    .filter((part) => part !== null)
    .join(', ');

  return (
    <button
      type="button"
      id={calendarTitleId(item.mediaId)}
      aria-label={name}
      title={item.title}
      onClick={() => onOpen?.(item.mediaId)}
      className={OPENS}
    >
      <span className="block">
        {item.coverUrl === null ? (
          <span className="flex aspect-[5/7] w-full items-center justify-center rounded bg-sunken text-xs font-semibold text-muted">
            {item.title.charAt(0)}
          </span>
        ) : (
          <img
            src={item.coverUrl}
            alt=""
            className="aspect-[5/7] w-full rounded object-cover shadow-card"
          />
        )}
      </span>
      {note !== null && (
        <span
          aria-hidden="true"
          className="mt-0.5 block text-center text-[0.5625rem] leading-3 text-danger"
        >
          {note}
        </span>
      )}
    </button>
  );
}
