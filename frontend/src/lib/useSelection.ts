import { useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react';

/**
 * A selection of rows by id, with Shift for a run: #32's queue's, lifted out of `QueueList` at
 * #37 for the board's Select mode to share. A set, the last row pressed, and whether the Space
 * about to press a box was held with Shift.
 *
 * **Shift is read from the key as well as from the click.** Chromium's click from Shift+Space
 * carries the Shift key and Firefox's carries none, measured in both at #32's build: read from the
 * click alone, a run selects one box in Firefox and the whole run in the e2e suite's Chromium,
 * green over the bug. So a box spreads `onKeyDown`, and the press that follows reads it once.
 *
 * What is ticked may hold an id that has since left the list: a list reads it against the rows it
 * draws, as the queue counts only what is still queued and the board only the cards a column has.
 */
export interface Selection {
  /** What is ticked, by id. */
  selected: ReadonlySet<number>;

  /**
   * A box or a row pressed: that one, or with Shift held the run from the last one pressed, every
   * one set as the one pressed is set, so Shift unticks a run too. `order` is the list as drawn,
   * which is what a run runs down. Answers the selection it leaves.
   */
  toggle: (id: number, order: readonly number[], press: SyntheticEvent) => ReadonlySet<number>;

  /**
   * The whole selection replaced: *Select all*, or what a run left behind, given as it is or
   * worked out from the selection as it stands then. The last press stays.
   */
  set: (next: ReadonlySet<number> | ((now: ReadonlySet<number>) => ReadonlySet<number>)) => void;

  /** Nothing ticked, and no last press for a run to start from. */
  clear: () => void;

  /** Spread onto each box, so the Space that presses it says whether Shift was held. */
  onKeyDown: (event: KeyboardEvent) => void;
}

/**
 * The selection a press leaves: the id pressed, or with Shift the run from the anchor to it in the
 * list's order, set alike. The anchor gone from the list, or none yet, is a press of one.
 */
export function pressed(
  selected: ReadonlySet<number>,
  order: readonly number[],
  id: number,
  anchor: number | null,
  shift: boolean,
): Set<number> {
  const on = !selected.has(id);
  const at = order.indexOf(id);
  const from = anchor === null ? -1 : order.indexOf(anchor);
  const run =
    shift && from >= 0 && at >= 0 ? order.slice(Math.min(from, at), Math.max(from, at) + 1) : [id];

  const next = new Set(selected);
  for (const each of run) {
    if (on) next.add(each);
    else next.delete(each);
  }

  return next;
}

export function useSelection(): Selection {
  const [selected, setSelected] = useState<ReadonlySet<number>>(() => new Set());
  const [anchor, setAnchor] = useState<number | null>(null);

  // Whether the Space that is about to press a box was pressed with Shift: see above. Read once by
  // the press that follows, and only by it.
  const spaceWithShift = useRef(false);

  return {
    selected,

    toggle(id, order, press) {
      const shift = (press.nativeEvent as MouseEvent).shiftKey === true || spaceWithShift.current;
      spaceWithShift.current = false;

      const next = pressed(selected, order, id, anchor, shift);
      setAnchor(id);
      setSelected(next);
      return next;
    },

    set: setSelected,

    clear() {
      setSelected(new Set());
      setAnchor(null);
    },

    onKeyDown(event) {
      if (event.key === ' ') {
        spaceWithShift.current = event.shiftKey;
      }
    },
  };
}
