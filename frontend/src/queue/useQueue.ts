import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queueKey } from '../board/keys';
import type { QueueDefinition, QueueTitle } from '../hobbies';
import type { Hobby } from '../shell/hobbies';

/**
 * A board's queue (#32): its titles in the order they went in, and a title put in or taken out.
 * Each write goes into the cache the moment the server takes it, then the queue is asked again, so
 * a line found in the box is in the list beside it at once and a second line that finds the same
 * title says it is queued already.
 */
export function useQueue(hobby: Hobby, queue: QueueDefinition) {
  const queryClient = useQueryClient();
  const titles = useQuery({ queryKey: queueKey(hobby), queryFn: () => queue.list() });

  const put = useCallback(
    async (title: QueueTitle) => {
      await queue.put(title.id);
      queryClient.setQueryData<QueueTitle[]>(queueKey(hobby), (now = []) =>
        now.some((queued) => queued.id === title.id) ? now : [...now, title],
      );
      void queryClient.invalidateQueries({ queryKey: queueKey(hobby) });
    },
    [hobby, queue, queryClient],
  );

  const takeOut = useCallback(
    async (mediaId: number) => {
      await queue.takeOut(mediaId);
      queryClient.setQueryData<QueueTitle[]>(queueKey(hobby), (now = []) =>
        now.filter((queued) => queued.id !== mediaId),
      );
      void queryClient.invalidateQueries({ queryKey: queueKey(hobby) });
    },
    [hobby, queue, queryClient],
  );

  return { titles: titles.data ?? [], loaded: titles.isSuccess, put, takeOut };
}
