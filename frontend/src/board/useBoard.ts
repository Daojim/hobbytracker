import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type DragEndEvent, type DragOverEvent, type DragStartEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { boardCollisions } from './collisions';
import { isSegment } from './ColumnSwitcher';
import { removeFromBoard, reorderColumn, transition, type MoveSaid } from '../api/library';
import { columnKey, mediaKey, yearFor } from './keys';
import { settleMove, settleMoves, settleStats } from './settle';
import {
  cardsOf,
  reordered,
  withCard,
  withoutCard,
  type ColumnPages,
} from './columnPages';
import { BOARD_STATUSES } from '../hobbies';
import { useBoardSensors } from './sensors';
import type { LibraryItem, LibrarySort, LogStatus } from '../api/types';

export interface BoardView {
  hobby: string;
  sorts: Record<LogStatus, LibrarySort>;
  year: number | undefined;
}

/**
 * A column as the cache holds it: every page loaded so far (#35). Every read here goes through
 * `cardsOf`, so a card on the second page is found, moved and ordered as one on the first is.
 */
type Column = ColumnPages;

interface Move {
  mediaId: number;
  from: LogStatus;
  to: LogStatus;
  /** Where in the target column the card was let go. Appended when not given. */
  index?: number;
  /** A finish put back: the pass itself leaves Completed, and its finish goes. See `transition`. */
  notFinished?: boolean;
}

interface Reorder {
  status: LogStatus;
  mediaIds: number[];
}

/** A selection moved to one column (#37): see `moveMany`. */
export interface ManyMoves {
  /** The cards, in the order the column they leave has them, top first. */
  mediaIds: readonly number[];
  from: LogStatus;
  to: LogStatus;
  /** What every move says besides its column: a finish put back, or a finish named. */
  said?: MoveSaid;
  /** Told as each card's move is sent, counted from one. */
  onCard?: (at: number) => void;
}

/** What a selection's moves came to: the cards that moved, and where it stopped, if it did. */
export interface ManyMoved {
  moved: number[];
  stopped: { mediaId: number; error: unknown } | null;
}

/**
 * Everything the board writes, and the gestures that ask for it.
 *
 * One optimistic update rather than one per gesture: the close button, a drag between columns
 * and a drag within one all move a card in the cache the same way, and all three have to put it
 * back if the request fails.
 */
export function useBoard({ hobby, sorts, year }: BoardView) {
  const queryClient = useQueryClient();
  const [dragging, setDragging] = useState<LibraryItem | null>(null);

  // Whether a card is being held over one of a phone's segments, which is when the page must
  // stop scrolling itself. See `dnd.autoScroll` below.
  const [overSegment, setOverSegment] = useState(false);

  // A card asked to leave Completed, by a drag or by its menu, waiting on whether it was finished.
  //
  // Leaving Completed either replays the title or takes a mistaken finish back, and only the
  // person moving it knows which, so nothing moves until the card is answered. Decided at the #14
  // pickup over an Undo after every move: an Undo is gone in seconds, and the mistaken finish #14
  // was found from was noticed six hours later. Held here, above the cards, for the reason the
  // remove confirm is held above them: a refetch remounts cards. One at a time falls out of it.
  const [leaving, setLeaving] = useState<Move | null>(null);

  const keyFor = (status: LogStatus) =>
    columnKey(hobby, status, sorts[status], yearFor(status, year));

  const columnOf = (status: LogStatus) => queryClient.getQueryData<Column>(keyFor(status));

  /** Every column as it stands, so a failed request can restore the board exactly. */
  const snapshot = () =>
    BOARD_STATUSES.map((status) => [keyFor(status), columnOf(status)] as const);

  const restore = (taken: ReturnType<typeof snapshot>) => {
    for (const [key, column] of taken) {
      queryClient.setQueryData(key, column);
    }
  };

  /** Otherwise a request already in flight can land after the optimistic write and undo it. */
  const holdRefetches = () => queryClient.cancelQueries({ queryKey: ['library', hobby] });

  const move = useMutation({
    mutationFn: async ({ mediaId, to, notFinished }: Move) => {
      await transition(mediaId, to, { notFinished });

      // The transition alone puts the card wherever the server decided, which is the top of the
      // column whenever it had to start a new entry. Storing the order it was actually dropped
      // into is a second call, and the optimistic cache is already exactly that order: every page
      // loaded, so the server numbers what was never loaded after it (#35).
      const landed = cardsOf(columnOf(to));
      if (sorts[to] === 'manual' && landed.length > 0) {
        await reorderColumn({
          hobby,
          status: to,
          mediaIds: landed.map((item) => item.mediaId),
        });
      }
    },

    onMutate: async ({ mediaId, from, to, index }) => {
      await holdRefetches();
      const taken = snapshot();

      // Off whichever page holds it, and nowhere in the column it left: a card left on a second
      // page would be drawn in both columns, one media id mounted twice.
      const source = columnOf(from);
      const card = cardsOf(source).find((item) => item.mediaId === mediaId);

      if (source !== undefined && card !== undefined) {
        queryClient.setQueryData<Column>(keyFor(from), withoutCard(source, mediaId));

        const target = columnOf(to);
        if (target !== undefined) {
          queryClient.setQueryData<Column>(
            keyFor(to),
            withCard(target, { ...card, currentStatus: to }, index),
          );
        }
      }

      return { taken };
    },

    onError: (_error, _move, context) => {
      if (context !== undefined) {
        restore(context.taken);
      }
    },

    // The server decides more than the card's column: leaving Completed inserts a whole new
    // entry, which changes both the count and the dates the card shows. So both columns are
    // refetched rather than patched, and the optimistic write only has to hold for the moment
    // between letting go and the answer arriving.
    //
    // The headers' hours are left as they were for that moment, rather than patched with the
    // card's length. A card carries its length and not your hours, so patching the total and not
    // Completed's comparison would leave the comparison about one set of games and the total
    // about another until the answer arrived. The count moves at once and the hours follow it.
    //
    // What a move refreshes is `settleMove`'s, shared with the Stats page's journal (#25), which
    // moves a title with no board on screen. Returned, so `moveAndWait` waits for the journal's
    // refetch: see there.
    onSettled: (_data, _error, settled) => settleMove(queryClient, hobby, settled),
  });

  const reorder = useMutation({
    mutationFn: ({ status, mediaIds }: Reorder) => reorderColumn({ hobby, status, mediaIds }),

    onMutate: async ({ status, mediaIds }) => {
      await holdRefetches();
      const taken = snapshot();

      const column = columnOf(status);
      if (column !== undefined) {
        queryClient.setQueryData<Column>(keyFor(status), reordered(column, mediaIds));
      }

      return { taken };
    },

    onError: (_error, _reorder, context) => {
      if (context !== undefined) {
        restore(context.taken);
      }
    },

    // The exact key, unlike the move above: this writes `position`, and `manual` is the only
    // ordering that reads it. The other three are server-side views a reordering cannot change.
    onSettled: (_data, _error, { status }) => {
      void queryClient.invalidateQueries({ queryKey: keyFor(status) });
    },
  });

  /**
   * Remove from board. Deliberately not optimistic, unlike `move`: a drag has to feel instant,
   * but this already took two clicks and a confirm, and matching the drawer's delete is simpler
   * than a rollback nothing is waiting on.
   */
  const remove = useMutation({
    mutationFn: (mediaId: number) => removeFromBoard(mediaId),

    // The whole hobby, not the column prefix a move settles with. A move names both columns it
    // touches; this one names none — every pass of yours goes, and they can be spread across all
    // four, so the columns that change are only knowable from what was there.
    //
    // And dropped, not only made stale, for the move's reason: a view of a column that is not on
    // screen still *renders* its stale copy the moment something switches onto it. Take a title
    // off, put it back from the strip, switch to an ordering left behind, and the card is mounted
    // in two columns and cannot be dragged. Re-adding into Backlog was always enough to do it;
    // adding straight into any column made it ordinary. See "A card mounted twice" in
    // docs/board.md.
    //
    // And the Stats page's answers, since a title taken off takes its finishes with it.
    onSettled: (_data, _error, mediaId) => {
      queryClient.removeQueries({ queryKey: ['library', hobby], type: 'inactive' });
      void queryClient.invalidateQueries({ queryKey: ['library', hobby] });
      void queryClient.invalidateQueries({ queryKey: mediaKey(hobby, mediaId) });
      void settleStats(queryClient, hobby);
    },
  });

  /**
   * A selection moved to one column (#37): **a card at a time, through the route a drag uses**, so
   * every rule a move has holds, the server's table under *Board semantics* and the history row
   * alike. Round one's pick over one route for the lot, which would be one transaction and a
   * second set of rules to keep in step with a drag's.
   *
   * **One after another, never at once.** Each card's optimistic write reads the cache as the card
   * before left it: off whichever page of its column holds it, and at the foot of what the column
   * it goes to has loaded, a menu move's place, so the lot lands in the order it had. Sent at once,
   * two writes would race over one column's pages.
   *
   * **A move that fails stops the run there**: its card goes back where it was, and what moved
   * stays moved. **In My order the order is written once, after the moves**, every card the column
   * has loaded with the lot at their foot, rather than once a card, which would be forty requests
   * for twenty cards; the server numbers what was never loaded after them (#35). Its failure is a
   * drag's: the moves stand, and the settle below shows the order the server kept. **Everything a
   * move refreshes is settled once for the lot.**
   */
  async function moveMany({ mediaIds, from, to, said = {}, onCard }: ManyMoves): Promise<ManyMoved> {
    const moved: number[] = [];
    let stopped: ManyMoved['stopped'] = null;

    for (const [index, mediaId] of mediaIds.entries()) {
      onCard?.(index + 1);
      await holdRefetches();
      const taken = snapshot();

      const source = columnOf(from);
      const card = cardsOf(source).find((item) => item.mediaId === mediaId);

      if (source !== undefined && card !== undefined) {
        queryClient.setQueryData<Column>(keyFor(from), withoutCard(source, mediaId));

        const target = columnOf(to);
        if (target !== undefined) {
          queryClient.setQueryData<Column>(keyFor(to), withCard(target, { ...card, currentStatus: to }));
        }
      }

      try {
        await transition(mediaId, to, said);
        moved.push(mediaId);
      } catch (error) {
        restore(taken);
        stopped = { mediaId, error };
        break;
      }
    }

    if (moved.length > 0) {
      const landed = cardsOf(columnOf(to));
      if (sorts[to] === 'manual' && landed.length > 0) {
        try {
          await reorderColumn({ hobby, status: to, mediaIds: landed.map((item) => item.mediaId) });
        } catch {
          // A drag's rule: the moves stand, and the refetch below shows the order the server kept.
        }
      }

      void settleMoves(queryClient, hobby, { mediaIds: moved, from, to });
    }

    return { moved, stopped };
  }

  const sensors = useBoardSensors();

  const findCard = (mediaId: number) =>
    BOARD_STATUSES.flatMap((status) => cardsOf(columnOf(status))).find(
      (item) => item.mediaId === mediaId,
    ) ?? null;

  /** Which column a drag is over, whether it is hovering a card or the column's empty space. */
  const statusOf = (data: unknown): LogStatus | undefined =>
    (data as { status?: LogStatus } | undefined)?.status;

  /**
   * A move between columns from the board itself, which asks first when it leaves Completed: see
   * `leaving`. The journal does not come through here, because it asks its own question.
   */
  function moveOrAsk(asked: Move) {
    if (asked.from === 'Completed') {
      setLeaving(asked);
      return;
    }

    move.mutate(asked);
  }

  function onDragStart(event: DragStartEvent) {
    setDragging(findCard(Number(event.active.id)));
  }

  function onDragOver({ over }: DragOverEvent) {
    setOverSegment(over !== null && isSegment(over.id));
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    setOverSegment(false);
    if (over === null) {
      return;
    }

    const mediaId = Number(active.id);
    const from = statusOf(active.data.current);
    const to = statusOf(over.data.current);
    if (from === undefined || to === undefined) {
      return;
    }

    if (from !== to) {
      // Dropped onto a card: land where that card is. Dropped onto the column itself: the end
      // of what it has loaded.
      const target = cardsOf(columnOf(to));
      const overIndex = target.findIndex((item) => item.mediaId === Number(over.id));
      moveOrAsk({ mediaId, from, to, index: overIndex === -1 ? undefined : overIndex });
      return;
    }

    // Same column. Only `manual` stores an order; every other mode is a read-only view, and a
    // drag there would be promising a ranking the API is not going to keep.
    if (sorts[from] !== 'manual' || active.id === over.id) {
      return;
    }

    const items = cardsOf(columnOf(from));
    const oldIndex = items.findIndex((item) => item.mediaId === mediaId);
    const newIndex = items.findIndex((item) => item.mediaId === Number(over.id));
    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    reorder.mutate({
      status: from,
      // The column as it is drawn, top first — idempotent, and with no off-by-one to get wrong.
      // Every page loaded; the server numbers the titles not loaded after them, in their order.
      mediaIds: arrayMove(items, oldIndex, newIndex).map((item) => item.mediaId),
    });
  }

  return {
    /**
     * A move from the card's options menu. `from` is the column the card sits in, which is its
     * status — the caller knows it for free, and the mutation needs it to know which two columns
     * to put back if the request fails.
     *
     * The same mutation the drag ends in, deliberately, so a menu move inherits the optimistic
     * update, the rollback, the reorder that follows it in manual sort, and both invalidations
     * without any of it being written twice. It replaced a `drop` that was this with `to` fixed
     * to 'Dropped', which was all the old close button could ever ask for. And it asks before
     * leaving Completed, as the drag does.
     */
    move: (mediaId: number, from: LogStatus, to: LogStatus) => moveOrAsk({ mediaId, from, to }),
    /**
     * The same move, from the journal's heading, as something to wait on.
     *
     * The drawer has a pass on screen that the move changes underneath it, so it needs to know
     * when the move is over rather than only that it was asked for. A third caller of the one
     * mutation, as the menu is the second: everything above happens for it as well. It does not
     * ask, because the drawer has asked already.
     */
    moveAndWait: (mediaId: number, from: LogStatus, to: LogStatus) =>
      move.mutateAsync({ mediaId, from, to }),
    /** A finish put back from the journal, which asked whether it happened: the same mutation. */
    putBackAndWait: (mediaId: number, to: LogStatus) =>
      move.mutateAsync({ mediaId, from: 'Completed', to, notFinished: true }),
    /** The card waiting on whether it was finished, and where it was asked to go. */
    leaving: leaving === null ? null : { mediaId: leaving.mediaId, to: leaving.to },
    /** It was finished: a new pass in the column it was asked to go to, the finished one kept. */
    replay: () => {
      if (leaving !== null) {
        setLeaving(null);
        move.mutate(leaving);
      }
    },
    /** It was never finished: the pass itself goes there, without its finish. */
    putBack: () => {
      if (leaving !== null) {
        setLeaving(null);
        move.mutate({ ...leaving, notFinished: true });
      }
    },
    /** Neither: the card stays in Completed. */
    stay: () => setLeaving(null),
    /** Taking the current pass off the board, which is the one ending a drag cannot express. */
    remove: (mediaId: number) => remove.mutate(mediaId),
    /** A selection moved to one column, a card at a time (#37). */
    moveMany,
    /** The card under the cursor, so the drag has something to follow. */
    dragging,
    dnd: {
      sensors,
      collisionDetection: boardCollisions,

      // Off while a card is over a phone's segment, and only then. The switcher is pinned to
      // the top edge, and the top edge is also where a drag asks the page to scroll up. Left
      // on, a finger waiting over a segment scrolls the page back to its top, the switcher
      // comes unpinned and slides down with it, and the card is let go on whatever is under the
      // finger by then. Measured, not reasoned: the e2e spec that waits over a segment from deep
      // in a long column lands in the wrong column without this.
      autoScroll: { enabled: !overSegment },
      onDragStart,
      onDragOver,
      onDragEnd,
      onDragCancel: () => {
        setDragging(null);
        setOverSegment(false);
      },
    },
  };
}
