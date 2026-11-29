import { useId, useState } from 'react';
import { useQuery, type QueryKey } from '@tanstack/react-query';
import { upcoming } from '../api/library';
import { genreStripe, hobbyDefinition, resolveGenre } from '../hobbies';
import {
  countsDown,
  describeDistance,
  formatGroup,
  formatRelease,
  releaseGroup,
  releaseNote,
  releaseProgress,
} from '../lib/release';
import { readStored, writeStored } from '../lib/storage';
import { SmallSwitch } from '../lib/SmallSwitch';
import { CollapseArrow } from './CollapseArrow';
import { ComingSoonMonth } from './ComingSoonMonth';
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
 * A stable handle on a calendar row's name, for the drawer it opens to hand the keyboard back to.
 *
 * A title waiting on the calendar has no card, so `cardTitleId` finds nothing for it: closing a
 * journal opened from here used to leave the keyboard on the page.
 */
export const calendarTitleId = (mediaId: number) => `calendar-title-${mediaId}`;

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
   * Whether the section remembers being folded, per board. Yes on your own board. On a share the
   * fold is the visitor's choice about somebody else's board, and remembering it under the
   * board's key would fold the visitor's own calendar along with it.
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
  // itself.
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

  const groups = groupOf(shown, today);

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
     * ends up a foot from the name it belongs to — which is why this is not the whole width.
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
              <ComingSoonMonth items={items} today={today} />
            ) : (
              <>
                {groups.map(({ key, rows }) => (
                  /*
                   * The margin belongs to the group, not to the heading, and that is the whole of
                   * the fix it once needed. A heading is always the first child of its own group,
                   * so `first:mt-0` on the heading applied to every one of them and a month began
                   * flush against the last row of the month before. On the group it selects what
                   * it says: only the first group, whose top is the well's own padding.
                   */
                  <div
                    key={key}
                    role="group"
                    aria-label={formatGroup(key, words.noDateHeading)}
                    className="mt-3 first:mt-0"
                  >
                    <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
                      {formatGroup(key, words.noDateHeading)}
                    </p>

                    <ul className="flex flex-col gap-2">
                      {rows.map((item) => (
                        <UpcomingRow
                          key={item.mediaId}
                          item={item}
                          hobby={hobby}
                          today={today}
                          onOpen={onOpen}
                        />
                      ))}
                    </ul>
                  </div>
                ))}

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

/**
 * One title on the calendar.
 *
 * Deliberately a row rather than a card. The board's cards answer "what is this", where these
 * answer "how far off is it" — which is a comparison between rows, and a comparison wants them
 * stacked on one axis rather than tiled.
 */
function UpcomingRow({
  item,
  hobby,
  today,
  onOpen,
}: {
  item: LibraryItem;
  hobby: Hobby;
  today: string;
  onOpen: ((mediaId: number) => void) | undefined;
}) {
  const definition = hobbyDefinition(hobby);

  const genre = resolveGenre(definition.genres, item.genres, item.primaryGenre);
  const stripe = genreStripe(definition.genres, genre);

  const when = formatRelease(item.releaseDate, item.releasePrecision);
  const note = releaseNote(item.releaseStatus);

  // A day still coming is counted down, in words and in the bar, and nothing vaguer is. A
  // window's date is its first day, and measured from that, Witchbrook's "2026" read "295 days
  // ago" with a full bar.
  const counting = countsDown(item.releasePrecision, item.releaseStatus);
  const distance =
    counting && item.releaseDate !== null ? describeDistance(item.releaseDate, today) : null;
  const progress = counting ? releaseProgress(item.releaseDate, today) : null;

  return (
    <li className="flex items-center gap-3 rounded-lg border border-card-line bg-surface p-2 shadow-card">
      {/* Decoration beside the genre's name on a card; here it is the only trace of the genre,
          and that is deliberate — a calendar row is about when, and a genre word would compete
          with the date for the one line that matters. */}
      <span
        aria-hidden="true"
        className={`h-10 w-1 shrink-0 rounded-full ${stripe ?? 'bg-transparent'}`}
      />

      {item.coverUrl === null ? (
        <span
          aria-hidden="true"
          className="flex aspect-[5/7] w-8 shrink-0 items-center justify-center rounded bg-sunken text-xs font-semibold text-muted"
        >
          {item.title.charAt(0)}
        </span>
      ) : (
        // Empty alt: the title is beside it, so the cover only repeats what is already said.
        <img src={item.coverUrl} alt="" className="aspect-[5/7] w-8 shrink-0 rounded object-cover" />
      )}

      <div className="min-w-0 flex-1">
        {onOpen === undefined ? (
          <p className="max-w-full truncate text-sm font-medium">{item.title}</p>
        ) : (
          <button
            type="button"
            id={calendarTitleId(item.mediaId)}
            onClick={() => onOpen(item.mediaId)}
            className="block max-w-full truncate text-left text-sm font-medium hover:underline"
          >
            {item.title}
          </button>
        )}

        <p className="mt-0.5 text-xs text-muted">
          {when}
          {distance !== null && <span> · {distance}</span>}
          {note !== null && <span className="text-danger"> · {note}</span>}
        </p>
      </div>

      {/* The bar is aria-hidden and the distance above carries the meaning, exactly as a card's
          genre stripe is decoration beside the genre's name.

          The width is an inline style and must stay one: Tailwind scans source text, so an
          interpolated `w-[${x}%]` generates no class at all and every bar renders at nought —
          a calendar where everything is equally far away, painted rather than broken. */}
      {progress !== null && (
        <span
          aria-hidden="true"
          className="hidden h-1.5 w-28 shrink-0 overflow-hidden rounded-full bg-sunken sm:block"
        >
          <span
            className="block h-full rounded-full bg-accent"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </span>
      )}
    </li>
  );
}

/**
 * The rows gathered under their headings, in the order the server sent them.
 *
 * Insertion-ordered rather than sorted afterwards: the server has already decided what comes
 * first, and re-deriving that here is a second ordering that could disagree with it.
 */
function groupOf(
  items: readonly LibraryItem[],
  today: string,
): { key: string; rows: LibraryItem[] }[] {
  const groups: { key: string; rows: LibraryItem[] }[] = [];

  for (const item of items) {
    const key = releaseGroup(item.releaseDate, item.releasePrecision, today);
    const last = groups.at(-1);

    if (last !== undefined && last.key === key) {
      last.rows.push(item);
    } else {
      groups.push({ key, rows: [item] });
    }
  }

  return groups;
}
