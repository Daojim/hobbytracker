import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { markSeen } from '../api/account';
import { sessionKey } from '../api/auth';
import type { Me } from '../api/types';
import { useSession } from '../shell/useSession';
import type { Change } from './changelog';
import { NEWEST, unseen } from './unseen';

/**
 * What is new to whoever is signed in, and the offer of it in the header (#36): the word at the
 * top right, or the line under the header on a phone, which share this state so a window that
 * narrows with the panel open keeps it open.
 *
 * **Seen when opened**, the workshop's pick: the offer stays, visit after visit, until it is
 * pressed, and nothing counts at anybody while it waits. Opening it keeps the newest entry as
 * seen, in the session's answer at once, so nothing offers it again on this page, and on the
 * account, so no device does. What the open panel shows is what was new when it opened, held
 * here, since by then the session says nothing is.
 *
 * **A first visit shows nothing and keeps the newest as seen**: an account the app has shown
 * nothing yet, whose marker is null, is told only of what comes after it arrived. Every account
 * there when the marker came was set to the entry before #36's instead, so each is told of #36.
 */
export function useNews() {
  const { me } = useSession();
  const queryClient = useQueryClient();
  const keepNewest = useKeepNewest();

  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<readonly Change[]>([]);
  const shut = useCallback(() => setOpen(false), []);

  const fresh = me === null ? [] : unseen(me.seenChange);

  // A first visit. Asked of the cache rather than this render, so a second run of the effect,
  // which React's strict mode makes, finds the first one's write and makes none.
  const firstVisit = me !== null && me.seenChange === null;
  useEffect(() => {
    if (firstVisit && queryClient.getQueryData<Me | null>(sessionKey)?.seenChange === null) {
      keepNewest();
    }
    // keepNewest reads everything it needs as it runs; the visit is what this waits for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstVisit]);

  return {
    /** Whether there is anything to offer: something new, or the entries open. */
    offered: open || fresh.length > 0,

    /** What is new, newest first, before it is opened. */
    fresh,

    /** Whether the entries are open. */
    open,

    /** The entries the open panel shows: what was new when it opened, newest first. */
    shown,

    /** Opens what is new, and keeps the newest as seen. */
    show: () => {
      setShown(fresh);
      setOpen(true);
      keepNewest();
    },

    /** Puts the entries away. With the newest seen, the offer goes with them. */
    shut,
  };
}

export type News = ReturnType<typeof useNews>;

/**
 * Keeps the newest entry as seen: in the session's answer at once, so nothing on the page offers
 * it again, and on the account, so no device does. Nothing when the session already says so, or
 * has not answered, or is nobody's. The header's offer calls it as it opens, and so does Settings'
 * list of every entry, whose first is the newest.
 *
 * Asks the cache rather than the session's query, so Settings, which never asks who is signed in,
 * asks nothing by opening the list.
 */
export function useKeepNewest() {
  const queryClient = useQueryClient();
  const write = useMutation({ mutationFn: markSeen });

  return () => {
    const was = queryClient.getQueryData<Me | null>(sessionKey);
    if (was === undefined || was === null || was.seenChange === NEWEST) {
      return;
    }

    const seen: Me = { ...was, seenChange: NEWEST };
    queryClient.setQueryData(sessionKey, seen);
    write.mutate(NEWEST);
  };
}
