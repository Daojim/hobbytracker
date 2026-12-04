import { http, HttpResponse } from 'msw';
import { server } from './server';
import type { Me } from '../api/types';

export const someone: Me = { id: 1, displayName: 'Jimmy Dao' };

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
 */
export function authServer(me: Me | null = someone) {
  server.use(http.get('/api/auth/me', () => HttpResponse.json(me)));
}

/**
 * Answers *Sign out*, a 204 as `POST /api/auth/logout` gives, and the session probe as the server
 * does on either side of it: signed in until then, and nobody afterwards. Signing out empties the
 * cache, so whatever is still mounted asks again, and the answer has to be the true one.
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
}
