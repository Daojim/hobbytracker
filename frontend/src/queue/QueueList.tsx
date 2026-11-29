import { useRef, useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Cover } from './parts';
import { QueueBar, type Adding } from './QueueBar';
import { addToBoard, type AddedFinish } from '../api/library';
import { ApiError } from '../api/client';
import { settleStats } from '../board/settle';
import type { LogStatus } from '../api/types';
import type { AddColumn, HobbyDefinition, QueueTitle } from '../hobbies';
import type { Hobby } from '../shell/hobbies';

interface QueueListProps {
  hobby: Hobby;
  definition: HobbyDefinition;
  titles: readonly QueueTitle[];
  columns: readonly AddColumn[];
  statusOf: (mediaId: number) => LogStatus | null;
  takeOut: (mediaId: number) => Promise<void>;
  /** A phone's layout, where the bar is pinned to the foot of the screen. */
  narrow: boolean;
}

/** What the line under the heading says once a selection is in: *2 added to Completed, in 2019.* */
function addedWords(definition: HobbyDefinition, count: number, status: LogStatus, finish: AddedFinish) {
  const when =
    status !== 'Completed' || finish.undated === true
      ? ''
      : finish.completedYear !== undefined
        ? `, in ${finish.completedYear}`
        : ', today';

  return `${count} added to ${definition.columnLabel[status]}${when}.`;
}

/**
 * The queue (#32): a box on every row, always, with *Select all* and Shift for a run, and the bar
 * under the heading, or pinned to a phone's foot, while anything is selected. The workshop's picks.
 *
 * **A selection is added one game at a time, last first**, through the route a tile's add uses, so
 * every rule an add has holds and the column, each add landing on its top, reads top to bottom as
 * the queue did. Each title leaves the queue as it goes in. One the board had already answers 409,
 * is taken out too, and is kept on its row until the page is left; any other failure stops there,
 * says why in the bar, and leaves the rest selected for *Add* again.
 */
export function QueueList({ hobby, definition, titles, columns, statusOf, takeOut, narrow }: QueueListProps) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [anchor, setAnchor] = useState<number | null>(null);

  // Whether the Space that is about to press a box was pressed with Shift. Chromium's click from a
  // key carries the Shift key and Firefox's carries none, measured in both at the build, so the
  // key itself says so, and the change that follows reads it once.
  const spaceWithShift = useRef(false);
  const [adding, setAdding] = useState<Adding | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [reported, setReported] = useState<QueueTitle[]>([]);

  // What is selected and still queued, in the queue's order: a title that has left is not counted.
  const chosen = titles.filter((title) => selected.has(title.id));
  const count = chosen.length;
  const busy = adding !== null;

  function select(next: Set<number>) {
    setSelected(next);
    setFailure(null);
    if (next.size > 0) setAdded(null);
  }

  /** A box pressed: that row, or with Shift held the run from the last one pressed, set alike. */
  function toggle(index: number, event: ChangeEvent<HTMLInputElement>) {
    const title = titles[index];
    if (title === undefined) return;

    const on = !selected.has(title.id);
    const next = new Set(selected);
    const from = anchor === null ? -1 : titles.findIndex((queued) => queued.id === anchor);
    const shift = (event.nativeEvent as MouseEvent).shiftKey === true || spaceWithShift.current;
    spaceWithShift.current = false;
    const run = shift && from >= 0 ? titles.slice(Math.min(from, index), Math.max(from, index) + 1) : [title];

    for (const each of run) {
      if (on) next.add(each.id);
      else next.delete(each.id);
    }

    setAnchor(title.id);
    select(next);
  }

  const everything = titles.length > 0 && count === titles.length;

  async function add(status: LogStatus, finish: AddedFinish) {
    // Last first: each add lands on the top of its column, so the first selected ends on top.
    const order = [...chosen].reverse();
    const went: QueueTitle[] = [];
    const there: QueueTitle[] = [];
    const left = new Set(selected);
    let stopped: string | null = null;

    setFailure(null);
    setAdded(null);

    for (const [at, title] of order.entries()) {
      setAdding({ at: at + 1, of: order.length });

      try {
        await addToBoard(title.id, status, finish);
        went.push(title);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          there.push(title);
        } else {
          stopped = `${title.title} was not added: ${error instanceof Error ? error.message : 'something went wrong.'}`;
          break;
        }
      }

      left.delete(title.id);

      // Out of the queue as it goes in. A take-out that fails leaves it queued, which its next add
      // will find on the board and report, so nothing is added twice.
      try {
        await takeOut(title.id);
      } catch {
        // Reported by the next add, as above.
      }
    }

    // What changed on the board, settled as a tile's add settles it.
    void queryClient.invalidateQueries({ queryKey: ['library', hobby] });
    void settleStats(queryClient, hobby);

    setAdding(null);
    setSelected(left);
    setFailure(stopped);
    setReported((now) => [...now, ...there]);
    setAdded(went.length > 0 ? addedWords(definition, went.length, status, finish) : null);
  }

  async function takeOutSelected() {
    setFailure(null);
    await Promise.allSettled(chosen.map((title) => takeOut(title.id)));
    setSelected(new Set());
  }

  // Held while the adds go, though the last of the selection leaves it before they are done.
  const bar = (count > 0 || busy) && (
    <QueueBar
      hobby={hobby}
      count={count}
      columns={columns}
      pinned={narrow}
      adding={adding}
      failure={failure}
      onAdd={(status, finish) => void add(status, finish)}
      onTakeOut={() => void takeOutSelected()}
    />
  );

  return (
    <section aria-label="Your queue" className={narrow && bar !== false ? 'pb-24' : ''}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="text-sm font-semibold">
          In your queue{titles.length > 0 && <span className="font-normal text-muted"> · {titles.length}</span>}
        </h3>
        {titles.length > 0 && (
          <label className="flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              className="accent-accent"
              checked={everything}
              disabled={busy}
              onChange={() => select(everything ? new Set() : new Set(titles.map((title) => title.id)))}
            />
            Select all
          </label>
        )}
      </div>

      {!narrow && bar !== false && <div className="sticky top-2 z-10 mt-2">{bar}</div>}

      {added !== null && (
        <p className="mt-2 inline-flex items-start gap-1.5 text-sm text-muted">
          <span className="mt-1">
            <Check />
          </span>
          {added}
        </p>
      )}

      {titles.length === 0 && (
        <p className="mt-2 text-sm text-muted">Nothing yet. Paste a list, or press the queue’s button on a search result.</p>
      )}

      {(reported.length > 0 || titles.length > 0) && (
        <ul className="mt-2 flex flex-col gap-1.5">
          {reported.map((title) => {
            const status = statusOf(title.id);
            return (
              // A title the board had already: out of the queue, and kept here until the page is left,
              // with no box to select and no × to take it out.
              <li key={`reported-${title.id}`} className="flex items-center gap-3 rounded-lg border border-line-soft bg-well p-2">
                <span className="ml-1 size-4 shrink-0" aria-hidden="true" />
                <Cover title={title} size="row" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{title.title}</p>
                  <p className="truncate text-xs text-muted">{title.facts}</p>
                  <p className="text-xs text-muted">
                    {status === null ? 'Already on your board' : `Already on your board · ${definition.columnLabel[status]}`}
                  </p>
                </div>
              </li>
            );
          })}
          {titles.map((title, index) => {
            const on = selected.has(title.id);
            return (
              <li
                key={title.id}
                className={`flex items-center gap-3 rounded-lg border p-2 shadow-card ${on ? 'border-accent bg-surface' : 'border-card-line bg-surface'}`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  disabled={busy}
                  onKeyDown={(event) => {
                    if (event.key === ' ') spaceWithShift.current = event.shiftKey;
                  }}
                  onChange={(event) => toggle(index, event)}
                  aria-label={`Select ${title.title}`}
                  className="ml-1 size-4 shrink-0 accent-accent"
                />
                <Cover title={title} size="row" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{title.title}</p>
                  <p className="truncate text-xs text-muted">{title.facts}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void takeOut(title.id)}
                  aria-label={`Take ${title.title} out of the queue`}
                  className="flex size-7 shrink-0 items-center justify-center rounded text-muted hover:bg-hover hover:text-fg"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {narrow && bar !== false && (
        <div data-pinned className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface px-4 py-3 shadow-xl">
          {bar}
        </div>
      )}
    </section>
  );
}
