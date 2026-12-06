import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useSelection } from '../lib/useSelection';
import { selectButtonId } from './SelectButton';
import { sortControlId } from './SortSelect';
import { movedWords, type Moving } from './SelectBar';
import type { ColumnSelect } from './Column';
import type { ManyMoved, ManyMoves } from './useBoard';
import type { MoveSaid } from '../api/library';
import type { LibraryItem, LibrarySort, LogStatus } from '../api/types';

/** What a column's selection began under: a change of either ends it. */
export interface SelectedUnder {
  /** The year the board reads, whichever column: one rule, the workshop's. */
  year: number | undefined;
  /** The column's own sort. */
  sort: LibrarySort;
}

/** What a column not selecting is handed as ticked: nothing, and the same nothing every time. */
const NOTHING: ReadonlySet<number> = new Set();

/** A selection's run, as the bar asks for it. */
export interface SelectedMove {
  /** The cards ticked, in the column's order. */
  cards: readonly LibraryItem[];
  from: LogStatus;
  to: LogStatus;
  /** What this board calls the column they go to, for the line once they have gone. */
  label: string;
  said: MoveSaid;
}

/**
 * The board's Select mode (#37): which column is selecting, one at a time, what is ticked in it,
 * and its run of moves. Round one's picks on 5 December 2026: a mode entered and left on purpose,
 * the board as it was until then, over a box on every card always and over a long press, which is
 * a phone's drag.
 *
 * **Held above the cards**, as the card asking whether it was finished is: a refetch remounts
 * cards, and a selection is what the reader ticked, kept by id. A card that leaves the column
 * another way meanwhile, from the journal or another device, is simply not drawn, so it is not
 * counted or moved: every reader reads the ticks against the cards the column has.
 *
 * The ticks, the last press and Shift with Space are `lib/useSelection.ts`'s, the queue's own. The
 * moves are `useBoard`'s `moveMany`, handed in, a card at a time through a drag's route.
 */
export function useSelecting({ moveMany }: { moveMany: (moves: ManyMoves) => Promise<ManyMoved> }) {
  const [column, setColumn] = useState<LogStatus | null>(null);
  const [under, setUnder] = useState<SelectedUnder | null>(null);
  const selection = useSelection();

  // The column selecting as it is now, for a run that ends after awaiting its moves: the mode may
  // have ended meanwhile, by a phone's switch or a change of year, and is not ended twice.
  const current = useRef(column);
  useEffect(() => {
    current.current = column;
  }, [column]);

  // How far a run has got, why it stopped, and the line a column says once its cards have moved:
  // *3 moved to Dropped.*, until selecting begins again anywhere.
  const [moving, setMoving] = useState<Moving | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [moved, setMoved] = useState<{ status: LogStatus; words: string } | null>(null);

  // The column whose Select takes the keyboard once the mode has gone: a new object each time, so
  // two endings in a row each hand it back. By id, for the journal's reason: the box that had the
  // keyboard is gone by the time there is a Select to give it to.
  const [handBack, setHandBack] = useState<{ status: LogStatus } | null>(null);

  // Select is offered while the column has cards, so a column a selection emptied has none: the
  // sort control beside where it was takes the keyboard then, decided at the build.
  useEffect(() => {
    if (handBack !== null) {
      (
        document.getElementById(selectButtonId(handBack.status)) ??
        document.getElementById(sortControlId(handBack.status))
      )?.focus();
    }
  }, [handBack]);

  /** Select pressed: this column, nothing ticked, the last selection and its line forgotten. */
  function start(status: LogStatus, startedUnder: SelectedUnder) {
    setColumn(status);
    setUnder(startedUnder);
    selection.clear();
    setFailure(null);
    setMoved(null);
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
    setUnder(null);
    selection.clear();
    setFailure(null);
  }

  /**
   * Ends selecting, the keyboard left where the reader put it, when the column goes out of sight
   * or changes under the ticks: a phone's switch to another column, so the pinned bar never acts
   * on cards out of sight, and a change of the year or of the column's sort, since the cards on
   * screen may no longer be the ones ticked. Round one's picks on 5 December 2026, one rule for
   * all three. And, decided at the build for the same reason, the column collapsed or taken off
   * in Settings, which leaves its ticks with no cards to show them on.
   *
   * Called while the board renders, React's own way of adjusting state to something that changed
   * outside it, as the board follows its list of years: an effect would draw the bar once more
   * over a column that has gone.
   */
  function watch({ year, sort, shown }: { year: number | undefined; sort: LibrarySort | undefined; shown: boolean }) {
    if (column === null || under === null) {
      return;
    }

    if (!shown || year !== under.year || sort !== under.sort) {
      end({ handBack: false });
    }
  }

  /**
   * The cards ticked moved, a card at a time. **A move that fails stops the run there**, round
   * one's pick and the queue's rule: its card and the rest stay ticked, what moved stays moved, the
   * API's words go in the bar and *Move* again is the retry. **Once the lot has moved the mode
   * ends**, the line under the column's heading says so and the keyboard goes back to *Select*.
   */
  async function move({ cards, from, to, label, said }: SelectedMove) {
    setFailure(null);
    setMoved(null);
    setMoving({ at: 1, of: cards.length });

    const { moved: went, stopped } = await moveMany({
      mediaIds: cards.map((card) => card.mediaId),
      from,
      to,
      said,
      onCard: (at) => setMoving({ at, of: cards.length }),
    });

    setMoving(null);
    const gone = new Set(went);
    selection.set((now) => new Set([...now].filter((mediaId) => !gone.has(mediaId))));

    if (went.length > 0) {
      setMoved({ status: from, words: movedWords(went.length, label, to, said) });
    }

    if (stopped !== null) {
      const title = cards.find((card) => card.mediaId === stopped.mediaId)?.title ?? 'A card';
      const why = stopped.error instanceof Error ? stopped.error.message : 'something went wrong.';
      setFailure(`${title} was not moved: ${why}`);
      return;
    }

    if (current.current === from) {
      setHandBack({ status: from });
      setColumn(null);
      setUnder(null);
      selection.clear();
    }
  }

  return {
    /** The column selecting, or null. */
    column,
    /** What is ticked in it, which may name cards that have since left it. */
    ticked: selection.selected,
    moving,
    failure,
    start,
    end,
    watch,
    move,

    /**
     * What one column is handed: on or off, the presses, and its line once a selection moved.
     * `now` is the year and the column's sort as the board reads them, which a selection begun
     * by its Select begins under.
     */
    forColumn(status: LogStatus, now: SelectedUnder): ColumnSelect {
      const on = column === status;

      return {
        on,
        ticked: on ? selection.selected : NOTHING,
        busy: on && moving !== null,
        moved: moved !== null && moved.status === status ? moved.words : null,
        onStart: () => start(status, now),
        onDone: () => end({ handBack: true }),
        onPress: (mediaId, order, press) => {
          selection.toggle(mediaId, order, press);
          setFailure(null);
        },
        onAll: (mediaIds) => {
          selection.set(new Set(mediaIds));
          setFailure(null);
        },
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
