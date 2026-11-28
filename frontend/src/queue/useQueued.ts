import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queueKey } from '../board/keys';
import { hobbyDefinition, type QueueTitle, type SearchHit } from '../hobbies';
import type { Hobby } from '../shell/hobbies';

/**
 * What a tile knows of the queue (#32): whether a title is in it, and the press that puts one
 * there. Shared by the two places a tile can be, the search strip and the Discover wall, as
 * `useAddToBoard` is, so the two cannot disagree. Null on a board with no queue, which then asks
 * nothing and offers no part.
 *
 * The queue is read once under `queueKey`, the page's own answer, so a title queued from a tile is
 * on the page when it is opened, and one queued from a pasted list says so on its tile.
 */
export function useQueued(hobby: Hobby) {
  const queue = hobbyDefinition(hobby).queue;
  const queryClient = useQueryClient();

  const titles = useQuery({
    queryKey: queueKey(hobby),
    queryFn: () => queue!.list(),
    enabled: queue !== null,
  });

  const put = useMutation({
    mutationFn: (hit: SearchHit) => queue!.put(hit.id),

    // Into the queue's answer the moment the server takes it, so the tile says so at once; the
    // refetch then brings the page's own line for it. Into the cache rather than a list of its
    // own beside it, `useAddToBoard`'s lesson: a list nothing empties goes on claiming a title.
    onSuccess: (_answer, hit) => {
      queryClient.setQueryData<QueueTitle[]>(queueKey(hobby), (now = []) =>
        now.some((queued) => queued.id === hit.id)
          ? now
          : [...now, { id: hit.id, title: hit.title, coverUrl: hit.coverUrl, facts: '', released: true }],
      );
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: queueKey(hobby) }),
  });

  if (queue === null) {
    return null;
  }

  const queued = new Set((titles.data ?? []).map((title) => title.id));

  return {
    isQueued: (mediaId: number) => queued.has(mediaId),
    put: (hit: SearchHit) => put.mutate(hit),
    isPutting: (mediaId: number) => put.isPending && put.variables?.id === mediaId,
  };
}
