import { expect, test, type Browser, type Page } from '@playwright/test';
import { psql, resetDatabase } from './support/database';
import { nextSignIn, openSignUp, signIn, whoAmI } from './support/auth';

/**
 * Closing sign-up, end to end: who is turned away, the switch that lets one person in, and where a
 * sign-in that came to nothing leaves the browser.
 *
 * **The whole suite runs closed, as production does.** A spec's first account is the first there
 * is, and that one is always let in, so nothing else has to know. What only this layer can say is
 * here: the real OAuth handler sending a real browser back to the real page, and one person's
 * press in Settings opening the door for another in a browser of their own.
 */

test.beforeEach(() => {
  resetDatabase();
});

const accounts = () => psql('select count(*) from users;');

/** Somebody in a browser of their own, who has never been here. */
async function somebodyElse(browser: Browser) {
  const context = await browser.newContext();
  return { context, page: await context.newPage() };
}

/** Presses a provider on the sign-in page, as a person does, rather than going round it. */
async function pressOnThePage(
  page: Page,
  who: Parameters<typeof nextSignIn>[1],
  provider = 'Google',
) {
  await nextSignIn(page.request, who);
  await page.getByRole('link', { name: `Continue with ${provider}` }).click();
}

test('somebody new is turned away while sign-up is closed, and told so before and after', async ({
  page,
  browser,
}) => {
  await signIn(page, { sub: 'owner', name: 'Jimmy Dao' });

  const stranger = await somebodyElse(browser);
  await stranger.page.goto('/signin');
  await expect(
    stranger.page.getByText(
      'Sign-up is closed for now. If you already have an account, sign in as usual.',
    ),
  ).toBeVisible();

  await pressOnThePage(stranger.page, { sub: 'stranger' });

  await expect(stranger.page).toHaveURL(/\/signin\?refused=google$/);
  await expect(
    stranger.page.getByRole('heading', { level: 1, name: 'Sign-up is closed' }),
  ).toBeVisible();

  // No session and no account: the page is not all there is to it.
  expect(await whoAmI(stranger.page.request)).toBeNull();
  expect(accounts()).toBe('1');

  await stranger.context.close();
});

test('somebody with an account is told which sign-in had none, and gets in by the other', async ({
  page,
}) => {
  // The same person at two providers is two accounts, and pressing the wrong one used to open a
  // second, empty board with nothing said.
  await signIn(page, { sub: 'google-1', name: 'Jimmy Dao' });
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/signin$/);

  await pressOnThePage(page, { sub: 'discord-1' }, 'Discord');
  await expect(page.getByText(/^There’s no account here for that Discord sign-in\./)).toBeVisible();

  await pressOnThePage(page, { sub: 'google-1' });
  await expect(page).toHaveURL(/\/board\/games$/);
  expect((await whoAmI(page.request))!.displayName).toBe('Jimmy Dao');
  expect(accounts()).toBe('1');
});

test('the admin opens it in Settings, a friend comes in, and it closes behind them', async ({
  page,
  browser,
}) => {
  await signIn(page, { sub: 'owner', name: 'Jimmy Dao' });

  // Nobody is the admin until somebody says so in the database, which is how it is done.
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByRole('radiogroup', { name: 'Dates' })).toBeVisible();
  await expect(settings.getByRole('radiogroup', { name: 'Sign-up' })).toHaveCount(0);

  psql("update users set role = 'admin';");
  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();

  const signUp = settings.getByRole('radiogroup', { name: 'Sign-up' });
  await expect(signUp.getByRole('radio', { name: 'Closed' })).toBeChecked();
  await signUp.getByRole('radio', { name: 'Open' }).click();
  await expect(
    settings.getByText(/^Open until tomorrow at \d{1,2}:\d\d [AP]M, or the next new account\.$/),
  ).toBeVisible();

  // A friend, at the address they were sent, on a phone or a desktop of their own.
  const friend = await somebodyElse(browser);
  await friend.page.goto('/');
  await expect(friend.page).toHaveURL(/\/signin$/);
  await pressOnThePage(friend.page, { sub: 'dana', name: 'Dana Reyes' }, 'Discord');
  await expect(friend.page).toHaveURL(/\/board\/games$/);
  expect((await whoAmI(friend.page.request))!.displayName).toBe('Dana Reyes');

  // One person's place, and it is taken.
  const nextAlong = await somebodyElse(browser);
  await nextAlong.page.goto('/signin');
  await pressOnThePage(nextAlong.page, { sub: 'stranger' });
  await expect(nextAlong.page).toHaveURL(/\/signin\?refused=google$/);
  expect(accounts()).toBe('2');

  // Looked at again, Settings says it is closed, and who it was.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(signUp.getByRole('radio', { name: 'Closed' })).toBeChecked();
  await expect(settings.getByText(/^Newest account: Dana Reyes, /)).toBeVisible();

  await friend.context.close();
  await nextAlong.context.close();
});

test('pressing Cancel at the provider comes back to the sign-in page, ready to try again', async ({
  page,
}) => {
  // It was a page of raw JSON: the callback is the handler's address, and nobody had answered for
  // what comes back from it but a sign-in that worked.
  await page.goto('/signin');

  await pressOnThePage(page, { cancels: true });

  await expect(page).toHaveURL(/\/signin\?unfinished$/);
  await expect(page.getByRole('alert')).toHaveText('That sign-in didn’t finish. Try again.');

  await pressOnThePage(page, { sub: 'owner' });
  await expect(page).toHaveURL(/\/board\/games$/);
});

test('a share offers a board of your own only while somebody new could make one', async ({
  page,
  browser,
}) => {
  await signIn(page, { sub: 'owner', name: 'Jimmy Dao' });
  const made = await page.request.post('/api/share?hobby=games', {
    data: { parts: ['Completed'], showsName: false },
  });
  expect(made.ok(), 'make the link').toBeTruthy();
  const { token } = (await made.json()) as { token: string };

  const visitor = await somebodyElse(browser);
  const banner = visitor.page.getByRole('banner');
  const answered = visitor.page.waitForResponse('**/api/auth/sign-up');
  await visitor.page.goto(`/share/${token}`);
  await answered;
  await expect(banner).toHaveText('A board shared from HobbyTracker. It’s read-only.');

  openSignUp();
  await visitor.page.reload();
  await banner.getByRole('link', { name: 'Make your own' }).click();

  // Through the gate and the sign-in page to a board that is theirs.
  await expect(visitor.page).toHaveURL(/\/signin$/);
  await pressOnThePage(visitor.page, { sub: 'visitor', name: 'A Visitor' });
  await expect(visitor.page).toHaveURL(/\/board\/games$/);
  expect((await whoAmI(visitor.page.request))!.displayName).toBe('A Visitor');

  await visitor.context.close();
});
