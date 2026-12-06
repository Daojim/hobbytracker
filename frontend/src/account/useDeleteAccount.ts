import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { deleteAccount } from '../api/account';

/** What a finished delete hands the sign-in screen, so it can say so. */
const ACCOUNT_DELETED = { accountDeleted: true } as const;

/**
 * Whether the screen was reached from a delete. Router state is whatever a navigation sent, so
 * it is checked rather than trusted.
 */
export function wasDeleted(state: unknown): boolean {
  return (
    typeof state === 'object'
    && state !== null
    && (state as { accountDeleted?: unknown }).accountDeleted === true
  );
}

/**
 * Deleting your account, and what happens once it is gone.
 *
 * A hook for the menu to hold rather than something inside the warning, for the spreadsheet's
 * reason: closing the panel while the delete is on its way unmounts the warning, and opening it
 * again has to find the delete still going rather than the row, as though nothing had been
 * pressed. Where it lands needs none of that. Callbacks given to `useMutation`, as these are,
 * run whatever is still mounted; the ones given to `mutate` would not.
 */
export function useDeleteAccount() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      // To the sign-in screen, saying so. Replacing the board's entry, so that Back does not
      // return to a board nobody owns any more. Everything this browser held of the account goes
      // once that screen is drawn, as on signing out, and never sooner: it was forgotten here
      // until 6 December 2026, safely only because a query emptied from the cache tells nobody
      // reading it, so the gate never heard. `useForgetSession` says why.
      void navigate('/signin', { replace: true, state: ACCOUNT_DELETED });
    },
  });
}
