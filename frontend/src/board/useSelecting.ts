import { useEffect, useState, type KeyboardEvent } from 'react';
import { useSelection } from '../lib/useSelection';
import { selectButtonId } from './SelectButton';
import type { ColumnSelect } from './Column';
import type { LogStatus } from '../api/types';

/** What a column not selecting is handed as ticked: nothing, and the same nothing every time. */
const NOTHING: ReadonlySet<number> = new Set();

/**
 * The board's Select mode (#37): which column is selecting, one at a time, and what is ticked in
 * it. Round one's picks on 5 December 2026: a mode entered and left on purpose, the board as it was
 * until then, over a box on every card always and over a long press, which is a phone's drag.
 *
 * **Held above the cards**, as the card asking whether it was finished is: a refetch remounts
 * cards, and a selection is what the reader ticked, kept by id. A card that leaves the column
 * another way meanwhile, from the journal or another device, is simply not drawn, so it is not
 * counted or moved: every reader reads the ticks against the cards the column has.
 *
 * The ticks, the last press and Shift with Space are `lib/useSelection.ts`'s, the queue's own.
 */
export function useSelecting() {
  const [column, setColumn] = useState<LogStatus | null>(null);
  const selection = useSelection();

  // The column whose Select takes the keyboard once the mode has gone: a new object each time, so
  // two endings in a row each hand it back. By id, for the journal's reason: the box that had the
  // keyboard is gone by the time there is a Select to give it to.
  const [handBack, setHandBack] = useState<{ status: LogStatus } | null>(null);

  useEffect(() => {
    if (handBack !== null) {
      document.getElementById(selectButtonId(handBack.status))?.focus();
    }
  }, [handBack]);

  /** Select pressed: this column, nothing ticked, the last selection forgotten. */
  function start(status: LogStatus) {
    setColumn(status);
    selection.clear();
  }

  /**
   * Nothing selecting. `handBack` when the reader ended it by a press, *Done* or Escape, or by
   * moving the lot, so the keyboard goes back to *Select*; not when it ended because the column
   * went out of sight or changed under it, where the keyboard is already where the reader put it.
   */
  function end({ handBack: handing }: { handBack: boolean }) {
    if (handing && column !== null) {
      setHandBack({ status: column });
    }

    setColumn(null);
    selection.clear();
  }

  return {
    /** The column selecting, or null. */
    column,
    /** What is ticked in it, which may name cards that have since left it. */
    ticked: selection.selected,
    start,
    end,

    /** What one column is handed: on or off, and the presses. */
    forColumn(status: LogStatus): ColumnSelect {
      const on = column === status;

      return {
        on,
        ticked: on ? selection.selected : NOTHING,
        onStart: () => start(status),
        onDone: () => end({ handBack: true }),
        onPress: (mediaId, order, press) => selection.toggle(mediaId, order, press),
        onAll: (mediaIds) => selection.set(new Set(mediaIds)),
        onKeyDown: (event: KeyboardEvent) => {
          selection.onKeyDown(event);
          if (event.key === 'Escape') {
            end({ handBack: true });
          }
        },
      };
    },
  };
}
