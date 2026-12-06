import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getMe, sessionKey } from '../api/auth';

/**
 * Who is signed in.
 *
 * A query rather than a context, and there is a precedent either way here — but the theme layer
 * gets to be local state precisely because "a component never asks what theme it is in", which
 * is exactly what a session is not. TanStack already dedupes, so the gate and the header asking
 * separately is one request, and nothing needs a new provider: every existing component test
 * still renders through the same helper it always did.
 */
export function useSession() {
  const query = useQuery({ queryKey: sessionKey, queryFn: getMe });

  return {
    /** The signed-in user, or null once it is known that there is nobody. */
    me: query.data ?? null,

    /**
     * Whether the answer has arrived. Guessing "signed out" while it is in flight would throw a
     * signed-in person onto the sign-in screen on every reload.
     */
    settled: !query.isPending,
  };
}

/**
 * Forgets who was signed in, when `left` says the page was reached by leaving: signing out, or
 * deleting the account. The sign-in page calls it, so it happens once that page is drawn.
 *
 * **Never sooner, which is the whole of why it is here rather than where the leaving is done.**
 * The way to the sign-in page is a navigation, which the router hands React as a transition, and
 * a render can be put ahead of a transition: TanStack tells whatever reads a query of a write on
 * a timer of its own. Signing out wrote the session as nobody straight after its `navigate`, so
 * the gate could hear first, still on the board being left, ask the server again, and turn the
 * board away with its address, which signing in again would then come back to. Drawn, the
 * sign-in page has no gate left on screen to turn anything away.
 *
 * Everything else goes first, so nothing of one person's board is the first thing the next one
 * sees. Then the session is written as nobody, which is now true, after the cache is emptied
 * rather than before, so the write survives it and a Back press to a board finds the gate
 * already answered. Signing out did it the other way round, and emptied the very answer it had
 * just written.
 */
export function useForgetSession(left: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (left) {
      queryClient.clear();
      queryClient.setQueryData(sessionKey, null);
    }
  }, [left, queryClient]);
}
