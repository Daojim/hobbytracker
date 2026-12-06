import { expect, test, type Page } from '@playwright/test';
import { resetDatabase } from './support/database';
import { signIn } from './support/auth';
import { CHANGES } from '../src/news/changelog';

/**
 * What's new (#36), end to end: the real API keeping each account's marker, the header offering
 * what is newer, the phone's line, every entry in Settings, and a page left open across a deploy.
 *
 * What only this layer can say: where the keyboard goes in a browser that has one, that the
 * marker written by one page is the one the next load reads, and that a page told 404 for a part
 * of the app it has not loaded stays mounted. No case uses `isMobile`, so every case runs in
 * Firefox as well, where the user reads the board.
 */

const newest = CHANGES.at(-1)!;
const second = CHANGES.at(-2)!;
const third = CHANGES.at(-3)!;

// Exact: a role's name otherwise matches as a substring here, and the phone's See what’s new would answer.
const word = (page: Page) => page.getByRole('button', { name: 'What’s new', exact: true });
const panel = (page: Page) => page.getByRole('region', { name: 'What’s new', exact: true });
const gear = (page: Page) => page.getByRole('button', { name: 'Settings' });

/** What a page that is behind says; the board has a live region of its own, dnd-kit's. */
const updated = (page: Page) => page.getByRole('status').filter({ hasText: /^Updated/ });

/** The account's marker, as the session says it. */
async function seen(page: Page): Promise<string | null> {
  const me = await (await page.request.get('/api/auth/me')).json();
  return me.seenChange;
}

/**
 * Signs in, waits for the first visit to keep the newest as seen, as it does for every new
 * account, then keeps `slug` instead and loads the board: an account that has seen up to it.
 */
async function signInHavingSeen(page: Page, slug: string) {
  await signIn(page);
  await expect.poll(() => seen(page)).toBe(newest.slug);

  const kept = await page.request.put('/api/account/seen-change', { data: { slug } });
  expect(kept.status(), 'keep an older marker').toBe(204);
  await page.goto('/board');
}

test.beforeEach(() => {
  resetDatabase();
});

test('a new account is shown nothing, and keeps the newest as seen', async ({ page }) => {
  await signIn(page);

  await expect.poll(() => seen(page)).toBe(newest.slug);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(word(page)).toHaveCount(0);
});

test('offers what is new, opens it, and once read it goes, for this load and the next', async ({ page }) => {
  await signInHavingSeen(page, third.slug);

  await word(page).click();
  await expect(panel(page).getByRole('heading', { level: 3 })).toHaveText([newest.heading, second.heading]);
  await expect(panel(page)).toContainText('Every entry is in Settings, under What’s new.');
  await expect.poll(() => seen(page)).toBe(newest.slug);

  await panel(page).getByRole('button', { name: 'Close' }).click();
  await expect(word(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(word(page)).toHaveCount(0);
});

test('takes the keyboard from the word into its entries, and Escape hands it to Settings', async ({ page }) => {
  await signInHavingSeen(page, second.slug);

  await word(page).focus();
  await page.keyboard.press('Enter');
  await expect(word(page)).toHaveAttribute('aria-expanded', 'true');

  // The entries follow the word, so Tab goes from one into the other.
  await page.keyboard.press('Tab');
  await expect(panel(page).getByRole('button', { name: 'Close' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(word(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
});

test('keeps every entry in Settings, newest first', async ({ page }) => {
  await signInHavingSeen(page, newest.slug);

  await gear(page).click();
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'What’s new', exact: true }).click();

  const every = page.getByRole('dialog', { name: 'What’s new', exact: true });
  await expect(every.getByRole('heading', { level: 3 })).toHaveText(
    CHANGES.map((change) => change.heading).reverse(),
  );
  await expect(every).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(every).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
});

test('says a page is behind when it comes back into view and the page served names another script', async ({ page }) => {
  await signInHavingSeen(page, second.slug);
  await expect(word(page)).toBeVisible();

  // A deploy, as the page meets it: index.html asked for again names a build this page is not.
  await page.route(
    (url) => url.pathname === '/',
    (route) =>
      route.request().resourceType() === 'fetch'
        ? route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><html><head><script type="module" crossorigin src="/assets/index-B8kQzP1x.js"></script></head><body><div id="root"></div></body></html>',
          })
        : route.continue(),
  );
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

  await expect(updated(page)).toHaveText('Updated since you opened this page');
  await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
  await expect(word(page)).toHaveCount(0);
});

test('says nothing on the development server, where the page served names this page’s script', async ({ page }) => {
  await signInHavingSeen(page, newest.slug);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();

  const asked = page.waitForRequest((request) => new URL(request.url()).pathname === '/' && request.resourceType() === 'fetch');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await asked;

  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Reload' })).toHaveCount(0);
});

test('says why when Make your own… cannot have its part of the app, and the board stays', async ({ page }) => {
  await signInHavingSeen(page, newest.slug);

  // The panel's chunk, renamed by the deploy: on this server its module, which the old page asks
  // for by a name the new build does not have.
  await page.route((url) => url.pathname.endsWith('/src/theme/ThemePanel.tsx'), (route) => route.fulfill({ status: 404, body: '' }));

  await page.getByRole('button', { name: 'Theme' }).click();
  await page.getByRole('button', { name: 'Make your own…' }).click();

  await expect(page.getByRole('alert')).toHaveText(
    'HobbyTracker has been updated since you opened this page, and this needs the new version.',
  );
  await expect(page.getByRole('radiogroup', { name: 'Theme' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /^Backlog/ })).toBeVisible();
  await expect(updated(page)).toHaveText('Updated since you opened this page');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('says it in a line under the header, opens the entries in place, and goes when put away', async ({ page }) => {
    await signInHavingSeen(page, third.slug);

    const line = page.getByRole('region', { name: 'New' });
    await expect(line).toContainText(`${newest.heading}, and more`);
    await expect(word(page)).toHaveCount(0);

    await line.getByRole('button', { name: 'See what’s new' }).click();
    await expect(panel(page).getByRole('heading', { level: 3 })).toHaveText([newest.heading, second.heading]);

    await panel(page).getByRole('button', { name: 'Close' }).click();
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'New' })).toHaveCount(0);
    await expect(gear(page)).toBeFocused();
    await expect.poll(() => seen(page)).toBe(newest.slug);
  });
});
