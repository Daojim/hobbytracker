import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { signOut } from '../api/auth';

/** What signing out hands the sign-in page, so it forgets who was signed in once it is drawn. */
const SIGNED_OUT = { signedOut: true } as const;

/**
 * Whether the sign-in page was reached by signing out. Router state is whatever a navigation
 * sent, so it is checked rather than trusted, as a delete's is.
 */
export function wasSignedOut(state: unknown): boolean {
  return (
    typeof state === 'object'
    && state !== null
    && (state as { signedOut?: unknown }).signedOut === true
  );
}

/**
 * Signing out, and where it goes: to the sign-in page with no address to come back to, as a
 * delete goes (#34). The gate hands that page the address it turns a visitor away from, and
 * signing out is leaving rather than being turned away, so signing in again opens the board that
 * opens first. It replaces the board's entry, as the gate did when it was what moved the app here.
 *
 * **It forgets nobody itself.** It tells the sign-in page how it was reached, and the page
 * forgets who was signed in once it is drawn: `useForgetSession` says why never sooner.
 */
export function useSignOut() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: signOut,
    onSuccess: () => {
      void navigate('/signin', { replace: true, state: SIGNED_OUT });
    },
  });
}
