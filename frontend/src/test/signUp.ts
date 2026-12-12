import { http, HttpResponse } from 'msw';
import { server } from './server';
import type { SignUp } from '../api/types';

/**
 * Answers whether somebody new can make an account, which the sign-in page and a share ask with
 * nobody signed in. Closed unless a test says otherwise, as production is.
 *
 * `authServer` and `sharedServer` each answer it closed as part of what they serve, so a test
 * that wants it open calls this after them, since a later `server.use` wins.
 */
export function signUpOpenServer(open = false) {
  server.use(http.get('/api/auth/sign-up', () => HttpResponse.json({ open })));
}

/** The same question, never answered: a page has to say nothing it does not know. */
export function signUpUnknownServer() {
  server.use(http.get('/api/auth/sign-up', () => new Promise<never>(() => {})));
}

/** Sign-up closed, with no account but the admin's. */
export const CLOSED: SignUp = { open: false, closesAt: null, newest: null };

/** When an opening made by {@link signUpServer} closes: a day after {@link OPENED}. */
export const OPENED = new Date('2026-12-12T15:41:00-05:00');
export const CLOSES_AT = '2026-12-13T20:41:00+00:00';

/**
 * Answers the admin's switch as the API does: each press answers the state it leaves, and the next
 * read agrees with it. `asked` is every request in order, by its method.
 *
 * `becomes` is the state changing under the page, as it does when a friend signs up. `fails`
 * answers the presses with a 500, and `delayMs` holds them.
 */
export function signUpServer(initial: SignUp = CLOSED, { delayMs = 0 }: { delayMs?: number } = {}) {
  let state = initial;
  let failing = false;
  const asked: string[] = [];

  const press = (method: string, next: (now: SignUp) => SignUp) => async () => {
    asked.push(method);
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    if (failing) {
      return new HttpResponse(null, { status: 500 });
    }
    state = next(state);
    return HttpResponse.json(state);
  };

  server.use(
    http.get('/api/sign-up', () => {
      asked.push('GET');
      return HttpResponse.json(state);
    }),
    http.put('/api/sign-up', press('PUT', (now) => ({ ...now, open: true, closesAt: CLOSES_AT }))),
    http.delete('/api/sign-up', press('DELETE', (now) => ({ ...now, open: false, closesAt: null }))),
  );

  return {
    asked,
    becomes(next: SignUp) {
      state = next;
    },
    fails(now = true) {
      failing = now;
    },
  };
}
