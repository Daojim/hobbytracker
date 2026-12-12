import { useQuery } from '@tanstack/react-query';
import { getSignUpOpen, signUpOpenKey } from '../api/signUp';

/**
 * Whether somebody new can make an account: true, false, or undefined until it is known.
 *
 * **Three answers, because what a page does with it is a claim.** *Make your own* promises a board,
 * and *Sign-up is closed* turns somebody away, so each waits to be sure, and a server that cannot
 * be reached leaves both unsaid.
 *
 * Asked afresh by each page that reads it. It changes under nobody's hand here: the admin opens it
 * on another device, and the next new account closes it.
 *
 * **On the sign-in page it is asked after `useForgetSession`**, which empties the cache once that
 * page is drawn. A question already on its way then goes with the rest, and nothing asks it again.
 */
export function useSignUpOpen(): boolean | undefined {
  const { data } = useQuery({ queryKey: signUpOpenKey, queryFn: getSignUpOpen, staleTime: 0 });

  return data?.open;
}
