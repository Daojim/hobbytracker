import { http, HttpResponse } from 'msw';
import { hashKey, type QueryClient } from '@tanstack/react-query';
import { server } from './server';
import { sessionKey } from '../api/auth';
import type { Me } from '../api/types';
import { CHANGES } from '../news/changelog';
import { signUpOpenServer } from './signUp';

/**
 * Somebody signed in, who has seen every entry of the changelog (#36): so the header has nothing
 * new to offer, and asks to write nothing, unless a test says otherwise.
 */
export const someone: Me = {
  id: 1,
  displayName: 'Jimmy Dao',
  seenChange: CHANGES.at(-1)!.slug,
  isAdmin: false,
};

/** The account the app is run for, which is the one Settings shows its sign-up switch to. */
export const theAdmin: Me = { ...someone, isAdmin: true };

/**
 * Somebody signed in who has seen the changelog up to `slug`, or nothing at all, for null: an
 * account the app has never shown anything.
 */
export function someoneWhoSaw(slug: string | null): Me {
  return { ...someone, seenChange: slug };
}

/**
 * Answers the marker's write, `PUT /api/account/seen-change`, a 204 as the server gives, and
 * keeps every slug written, in order, for a test to read.
 */
export function seenServer(): string[] {
  const written: string[] = [];

  server.use(
    http.put('/api/account/seen-change', async ({ request }) => {
      written.push(((await request.json()) as { slug: string }).slug);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return written;
}

/**
 * Answers the session probe.
 *
 * Almost everything that renders the shell asks who is signed in, and MSW runs with
 * `onUnhandledRequest: 'error'` — so a component test that does not state this answer fails
 * rather than quietly rendering a signed-out header. `boardServer` installs it for the board's
 * sake; call this afterwards to override it, since a later `server.use` wins.
 *
 * Null is the signed-out answer, and it is a 200 rather than a 401: the API answers this
 * question without a session on purpose, or the very query that asks it would trip the handler
 * that redirects on a 401.
 *
 * Whether sign-up is open goes with it, closed, because the page the gate sends somebody signed
 * out to asks that, and so does the warning before an account is deleted.
 */
export function authServer(me: Me | null = someone) {
  server.use(http.get('/api/auth/me', () => HttpResponse.json(me)));
  signUpOpenServer();
}

/**
 * Answers *Sign out*, a 204 as `POST /api/auth/logout` gives, and the session probe as the server
 * does on either side of it: signed in until then, and nobody afterwards. The sign-in page empties
 * the cache once it is drawn, and the test client keeps nothing nobody is reading, so whatever
 * mounts afterwards asks again, and the answer has to be the true one.
 */
export function signOutServer(me: Me = someone) {
  let signedIn = true;

  server.use(
    http.get('/api/auth/me', () => HttpResponse.json(signedIn ? me : null)),
    http.post('/api/auth/logout', () => {
      signedIn = false;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  signUpOpenServer();
}

/**
 * Whether `drawn` held at the moment the session was first written as nobody, and undefined until
 * it is. Leaving forgets who was signed in only once the sign-in page is drawn, and this is how a
 * case holds that order rather than its odds: the cache tells its listeners in the same breath as
 * the write, where the components reading it hear on a timer.
 */
export function watchForgetting(queryClient: QueryClient, drawn: () => boolean) {
  let answer: boolean | undefined;

  queryClient.getQueryCache().subscribe(({ query }) => {
    const forgotten = query.queryHash === hashKey(sessionKey) && query.state.data === null;

    if (answer === undefined && forgotten) {
      answer = drawn();
    }
  });

  return () => answer;
}
