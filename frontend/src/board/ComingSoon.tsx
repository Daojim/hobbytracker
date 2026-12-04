import { useId, useState } from 'react';
import { useQuery, type QueryKey } from '@tanstack/react-query';
import { upcoming } from '../api/library';
import { hobbyDefinition } from '../hobbies';
import { readStored, writeStored } from '../lib/storage';
import { SmallSwitch } from '../lib/SmallSwitch';
import { CollapseArrow } from './CollapseArrow';
import { ComingSoonMonth } from './ComingSoonMonth';
import { UpcomingGroups } from './UpcomingRows';
import { useCalendarView, type CalendarView } from './calendarView';
import { todayHere } from '../lib/time';
import type { Voice } from '../lib/voice';
import { upcomingKey } from './keys';
import { BOARD_GAP, boardTracks, calendarSpan } from './grid';
import type { Hobby } from '../shell/hobbies';
import type { LibraryItem } from '../api/types';

/** Where the calendar's titles come from: your board's library, or a share's. */
export interface UpcomingRequest {
  queryKey: QueryKey;
  queryFn: () => Promise<LibraryItem[]>;
}

/** Your board's calendar, as a request — `columnQuery`'s counterpart for the section under it. */
export const upcomingQuery = (hobby: string): UpcomingRequest => ({
  queryKey: upcomingKey(hobby),
  queryFn: () => upcoming(hobby),
});

/**
 * How many dated titles are shown before the rest is folded away.
 *
 * A count rather than a horizon in months, which is what this started as. A horizon puts the cut
 * somewhere the reader cannot see — twelve months is one title for somebody and thirty for
 * somebody else — where a count is the same list length whatever is on it.
 */
const SHOWN_AT_FIRST = 20;

const OPEN_KEY = (hobby: string) => `hobbytracker.coming-soon.${hobby}`;

/** The switch's two words, the agenda first: what every board opens on until a month is chosen. */
const VIEWS: readonly { value: CalendarView; label: string }[] = [
  { value: 'agenda', label: 'Agenda' },
  { value: 'month', label: 'Month' },
];

/**
 * Remembered per board, and never allowed to take the page down for it — see `lib/storage.ts`.
 * The choice applies to this page either way, because it is also held in state below.
 */
function readOpen(hobby: string): boolean {
  return readStored(OPEN_KEY(hobby)) !== 'closed';
}

function writeOpen(hobby: string, open: boolean): void {
  writeStored(OPEN_KEY(hobby), open ? 'open' : 'closed');
}

export interface ComingSoonProps {
  hobby: Hobby;
  /**
   * How many columns the board above is drawing. The calendar is two of them wide, and it can
   * only be that by being laid out on the same tracks — see `grid.ts`.
   */
  columns: number;

  /** Where the titles come from: your board's calendar, or a share's. */
  query: UpcomingRequest;

  /** Who the section's words are to: the board's owner, or — on a share — nobody. */
  voice: Voice;

  /**
   * Whether the section remembers being folded, and which view it shows, per board. Yes on your
   * own board. On a share both are the visitor's choice about somebody else's board, and
   * remembering either under the board's key would fold or switch the visitor's own calendar
   * along with it.
   */
  remembers: boolean;

  /**
   * Opens a title's journal, exactly as a card does. Absent on a share, which has no journal, so
   * a title there is text rather than a button that leads nowhere.
   */
  onOpen?: (mediaId: number) => void;
}

/**
 * The release calendar, under the board.
 *
 * **These are Backlog entries, not a fifth column.** A title that is not out yet is a real thing
 * you have queued; it is simply drawn on a time axis instead of in the well, because the useful
 * question about it is *when* rather than *what next*. Nothing moves when it comes out — the day
 * the date passes, the Backlog column starts answering with it and this stops.
 *
 * **Two views of the same titles since #33**: the agenda, a row a title under headings, and a
 * month at a time on a grid (`ComingSoonMonth`), chosen by the switch at the heading's end.
 *
 * Rendered from `HobbyDefinition.releases` and nothing else: a hobby with none renders no
 * section, and there is no branch on the slug here.
 */
export function ComingSoon({ hobby, columns, query, voice, remembers, onOpen }: ComingSoonProps) {
  const definition = hobbyDefinition(hobby);
  const words = definition.releases;

  const headingId = useId();
  const [open, setOpen] = useState(() => !remembers || readOpen(hobby));
  const [showAll, setShowAll] = useState(false);
  // The agenda or the month (#33): kept per board on yours, for the visit on a share.
  const [view, setView] = useCalendarView(hobby, remembers);

  // Hooks first, always: a hobby without a calendar still has to run every one of them, or
  // switching boards would change how many hooks this component calls.
  const { data } = useQuery({ ...query, enabled: words !== null });

  if (words === null) {
    return null;
  }

  const items = data ?? [];

  // Today is read once for the whole section rather than per row, so every distance on screen is
  // measured from the same day — a list rendered across midnight would otherwise disagree with
  // itself. The month's today is the same day, so its square and the countdown cannot disagree.
  const today = todayHere();

  // The server has already ordered these: each at the last day it could come out, undated last.
  // Nothing re-sorts them, for the reason the search strip does not re-rank IGDB's results.
  //
  // The cut takes the whole list rather than the dated part of it, which is a correction a test
  // made: cutting to the dated titles alone means a calendar holding nothing *but* undated ones
  // renders an empty well above a button offering to reveal them. Slicing what the server
  // ordered gives the dated ones the first twenty places anyway, and lets the undated through
  // whenever there is room for them.
  const shown = showAll ? items : items.slice(0, SHOWN_AT_FIRST);
  const hidden = items.length - shown.length;

  return (
    /*
     * Two of the board's tracks wide, plus the gap between them — laid out on the board's own
     * grid rather than computed. So the right edge falls on the grid line under the second column
     * rather than near one, however many columns the board is drawing, and it goes on doing that
     * as the board grows.
     *
     * It used to be `50% - g/2`, which is two of four tracks and nothing else, with the three gap
     * values copied from BoardPage by hand. A fifth column made that arithmetic wrong, and a
     * column taken off in Settings would have made it wrong again; sharing the tracks and the gap
     * is what stops either needing a formula. `layout.spec.ts` still measures the alignment
     * against the Playing column, so any drift is a red test rather than a quiet misalignment.
     *
     * A row here is one line about when a title arrives, and at the board's full width the date
     * ends up a foot from the name it belongs to — which is why this is not the whole width. The
     * month keeps the same two tracks (#33), with covers alone: picked from renders over the whole
     * board's width with a name beside each cover, which would have widened the section when the
     * switch was pressed.
     *
     * `min-w-0` because the section is a grid item, and a grid item is never narrower than its
     * content unless told: here, the longest title it holds, which a row keeps to one line. Without
     * it a long title widened the track past a phone's screen — 406px on a 390 phone, from *The
     * Witcher 3: Wild Hunt - Songs of the Past* in the user's calendar — and the row's `truncate`
     * never had anything to cut. `layout.spec.ts` holds a phone's page to the screen.
     */
    <div className={`mt-6 grid ${BOARD_GAP} ${boardTracks(columns)}`}>
      <section aria-labelledby={headingId} className={`min-w-0 ${calendarSpan(columns)}`}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {/* The columns' arrow, before the heading, since #29: every fold on the board is one
              control, and the board stopped saying *hide* for a fold. It was the word *Hide* at
              the far right, picked against from renders on 22 November 2026. At every width, as
              the word was: on a phone the calendar is under the one column shown, and folding it
              is still the way past it. */}
          <CollapseArrow
            collapsed={!open}
            name={words.heading}
            onToggle={() => {
              setOpen((wasOpen) => {
                if (remembers) {
                  writeOpen(hobby, !wasOpen);
                }
                return !wasOpen;
              });
            }}
          />
          <h2 id={headingId} className="text-sm font-medium tracking-wide uppercase">
            {words.heading} <span className="text-muted">{items.length}</span>
          </h2>

          {/* The agenda or the month (#33), at the row's end in the journal's *Day | Year* form:
              picked from renders on 29 November 2026 over the same right after the count and
              over the search's *Titles | Notes*, 30px tall where this keeps the row its 20. It
              goes with the well it switches, so a folded calendar draws none. */}
          {open && (
            <div className="ml-auto">
              <SmallSwitch
                name={`${words.heading} as`}
                choices={VIEWS}
                chosen={view}
                onChoose={setView}
              />
            </div>
          )}
        </div>

        {open && (
          <div className="rounded-xl border border-line-soft bg-well p-3">
            {items.length === 0 ? (
              <p className="text-sm text-muted">{words.empty[voice]}</p>
            ) : view === 'month' ? (
              <ComingSoonMonth
                items={items}
                today={today}
                hobby={hobby}
                onOpen={onOpen}
                noDateHeading={words.noDateHeading}
              />
            ) : (
              <>
                <UpcomingGroups
                  items={shown}
                  hobby={hobby}
                  today={today}
                  onOpen={onOpen}
                  noDateHeading={words.noDateHeading}
                />

                {hidden > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAll(true)}
                    className="mt-3 rounded border border-line px-2 py-1 text-xs font-medium hover:bg-hover"
                  >
                    {`Show ${hidden} more`}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
