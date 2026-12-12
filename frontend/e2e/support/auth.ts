import type { Page, APIRequestContext } from '@playwright/test';
import { expect } from '@playwright/test';
import { psql } from './database';

const GOOGLE_STUB = 'http://localhost:5397';

/**
 * Who the stub will say signed in. Everything but `sub` is cosmetic, and `cancels` is somebody who
 * presses Cancel instead.
 */
export interface StubIdentity {
  sub?: string;
  email?: string;
  name?: string;
  cancels?: boolean;
}

/**
 * Opens sign-up for one person, as the admin's switch in Settings does.
 *
 * The suite runs with it closed, as production does, and a spec's first account is let in as the
 * first there is. This is for a spec that signs up somebody after that, called before each.
 */
export function openSignUp(): void {
  psql("insert into sign_up_openings (id, closes_at) values (1, now() + interval '1 day');");
}

/**
 * Signs the browser in through the whole real flow: our start endpoint, the provider's
 * authorize, our callback, the token exchange and the user-info call. Nothing is short-circuited
 * — the point of the stub is that the framework's handler runs exactly as it does against Google.
 *
 * Note it is `page` that ends up signed in, not the standalone `request` fixture: the session is
 * a cookie, and those two have separate cookie jars. Anything seeding through the API afterwards
 * has to go through `page.request`.
 */
export async function signIn(
  page: Page,
  who: StubIdentity = {},
  provider = 'google',
): Promise<void> {
  await nextSignIn(page.request, who);

  await page.goto(`/api/auth/${provider}/start?returnUrl=/board`);

  // /board, not /board/games: the address a returnUrl names is the one the app has always
  // handed out, and it redirects. Waiting for where it lands is what keeps that redirect from
  // quietly disappearing — a sign-in that stopped on /board would leave a blank page.
  await expect(page).toHaveURL(/\/board\/games$/);
}

/**
 * Who the stub will say signed in, the next time anybody goes through a provider: for a spec that
 * presses a provider on the sign-in page, rather than going straight to the start route as
 * `signIn` does.
 */
export async function nextSignIn(request: APIRequestContext, who: StubIdentity): Promise<void> {
  const response = await request.post(`${GOOGLE_STUB}/__identity`, { data: who });
  expect(response.ok(), 'tell the stub who signs in next').toBeTruthy();
}

/** Ends the session, as the sign-out control will. */
export async function signOut(page: Page): Promise<void> {
  const response = await page.request.post('/api/auth/logout');
  expect(response.ok(), 'sign out').toBeTruthy();
}

/** Who the API thinks is signed in, or null. */
export async function whoAmI(
  request: APIRequestContext,
): Promise<{ id: number; displayName: string } | null> {
  const response = await request.get('/api/auth/me');
  expect(response.ok(), 'ask who is signed in').toBeTruthy();

  return response.json();
}
