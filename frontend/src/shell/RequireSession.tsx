import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { turnedAwayFrom } from './returnAddress';
import { useSession } from './useSession';

/**
 * Keeps a screen behind a session.
 *
 * The API refuses every board route without one, so the alternative is five columns each
 * painting their own red 401 — which is a true description of what happened and a useless one to
 * be given. Being asked to sign in is the honest reading.
 *
 * It renders nothing at all while the answer is in flight rather than guessing. The query takes
 * a request, and guessing "signed out" for that moment would flash the sign-in screen at a
 * signed-in person on every single reload.
 *
 * It hands the sign-in page the address it turned away (#34), so signing in comes back to it: a
 * share's *Make your own* on a films board signs a visitor up onto the films board, and a session
 * that ended on a Stats page comes back to it. See `returnAddress.ts`.
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const { me, settled } = useSession();
  const location = useLocation();

  if (!settled) {
    return null;
  }

  return me === null ? (
    <Navigate to="/signin" replace state={turnedAwayFrom(location)} />
  ) : (
    <>{children}</>
  );
}
