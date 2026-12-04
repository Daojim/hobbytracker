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
import type { Hobby } from '../shell/hobbies';
import type { LibraryItem } from '../api/types';

/**
 * The release calendar's rows, which both its views draw: the agenda, and since #33 the month, in
 * the strip over its grid, the list under it and a phone's day pressed open. Moved out of
 * `ComingSoon.tsx` for the month to draw too, so nothing in the month says a date the agenda
 * would not.
 */

/**
 * A stable handle on a calendar title, for the drawer it opens to hand the keyboard back to: a
 * row's name, and on the month a cover.
 *
 * A title waiting on the calendar has no card, so `cardTitleId` finds nothing for it: closing a
 * journal opened from here used to leave the keyboard on the page.
 */
export const calendarTitleId = (mediaId: number) => `calendar-title-${mediaId}`;

/**
 * Titles under the headings the agenda gives them, in the order the server sent them: the whole
 * agenda, and on the month the list under every grid.
 */
export function UpcomingGroups({
  items,
  hobby,
  today,
  onOpen,
  noDateHeading,
}: {
  items: readonly LibraryItem[];
  hobby: Hobby;
  today: string;
  onOpen: ((mediaId: number) => void) | undefined;
  noDateHeading: string;
}) {
  return (
    <>
      {groupOf(items, today).map(({ key, rows }) => (
        /*
         * The margin belongs to the group, not to the heading, and that is the whole of the fix
         * it once needed. A heading is always the first child of its own group, so `first:mt-0`
         * on the heading applied to every one of them and a month began flush against the last
         * row of the month before. On the group it selects what it says: only the first group,
         * whose top is the well's own padding.
         */
        <div
          key={key}
          role="group"
          aria-label={formatGroup(key, noDateHeading)}
          className="mt-3 first:mt-0"
        >
          <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
            {formatGroup(key, noDateHeading)}
          </p>

          <ul className="flex flex-col gap-2">
            {rows.map((item) => (
              <UpcomingRow key={item.mediaId} item={item} hobby={hobby} today={today} onOpen={onOpen} />
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

/**
 * One title on the calendar.
 *
 * Deliberately a row rather than a card. The board's cards answer "what is this", where these
 * answer "how far off is it" — which is a comparison between rows, and a comparison wants them
 * stacked on one axis rather than tiled.
 */
export function UpcomingRow({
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
