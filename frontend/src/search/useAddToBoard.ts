import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addToBoard, libraryStatuses, type AddedFinish, type OnBoard } from '../api/library';
import { libraryStatusesKey } from '../board/keys';
import { settleStats } from '../board/settle';
import { useHiddenColumns } from '../board/hiddenColumns';
import { addColumns, columnsFor } from '../hobbies';
import type { LogStatus } from '../api/types';

interface Add {
  mediaId: number;
  status: LogStatus;
  /** What the ✓'s question was told (#24), and nothing from + or ▶. */
  finish?: AddedFinish;
}

/**
 * Putting a title on a board from a tile, and knowing where the titles already on it are.
 *
 * Shared by the two places a tile can be — the search strip and the Discover page — so they
 * cannot disagree about any of it: which columns a tile offers, which column a title is in, and
 * what an add sends.
 *
 * The library is paged to the end rather than capped, because a library of 101 titles would
 * otherwise offer to add the hundred-and-first a second time — see `libraryStatuses`.
 */
export function useAddToBoard(hobby: string) {
  const queryClient = useQueryClient();

  // Where a tile can put a title: Backlog, Playing and Completed, less any this board has taken
  // off in Settings. Read from the same store the board reads, which needs no provider, so the
  // Discover page — which draws no board — offers exactly what the board would accept.
  const hidden = useHiddenColumns(hobby);
  const columns = addColumns(columnsFor(hobby).filter((column) => !hidden.has(column.status)));

  const library = useQuery({
    queryKey: libraryStatusesKey(hobby),
    queryFn: () => libraryStatuses(hobby),
  });

  const add = useMutation({
    mutationFn: ({ mediaId, status, finish }: Add) => addToBoard(mediaId, status, finish),

    // Written into the library's answer the moment the add is, rather than waiting on the
    // refetch below: otherwise the buttons stay live long enough to be pressed twice, and the
    // second press is refused. Into the cache rather than beside it, which is what this used to
    // do — a list of its own, laid over the library's, went on claiming a title was on the board
    // after it had been taken off again, because nothing ever emptied it.
    onSuccess: (_card, { mediaId, status }) => {
      queryClient.setQueryData<OnBoard[]>(libraryStatusesKey(hobby), (titles = []) => [
        ...titles.filter((title) => title.mediaId !== mediaId),
        { mediaId, status },
      ]);
    },

    // Settled, not only on success. A refusal means the tile's idea of the board was stale — the
    // title went on in another tab — so the refetch is what brings it up to date. This hobby's,
    // not every hobby's: adding a film cannot move a card on the games board. And the Stats
    // page's answers, since an add straight to Completed is a finish.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', hobby] });
      void settleStats(queryClient, hobby);
    },
  });

  const onBoard = new Map((library.data ?? []).map(({ mediaId, status }) => [mediaId, status]));

  return {
    columns,
    /** The column a title is in, or null when it is not on this board. */
    statusOf: (mediaId: number): LogStatus | null => onBoard.get(mediaId) ?? null,
    /**
     * Whether the board's titles have been read: until then `statusOf` says null of every title.
     * The queue's paste box waits on it, since a line that finds a title on the board must say so
     * rather than queue it (#32).
     */
    loaded: library.isSuccess,
    add: (mediaId: number, status: LogStatus, finish?: AddedFinish) =>
      add.mutate({ mediaId, status, finish }),
    isAdding: (mediaId: number) => add.isPending && add.variables?.mediaId === mediaId,
    error: add.error,
  };
}
