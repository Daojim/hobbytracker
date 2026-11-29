import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { resetDatabase } from './support/database';
import { signIn } from './support/auth';
import { titlesIn } from './support/board';

/**
 * #32, a queue for adding many games at once, end to end: the paste against the IGDB stub, which
 * knows other names and two games called Resident Evil 4; a tile's quarter; and a selection added
 * to the board, in the queue's order, on a desktop and at a phone's width. Workshopped on 27
 * November 2026; see #32 in docs/plans/games-board-next.md.
 */

test.beforeEach(async ({ page }) => {
  resetDatabase();
  await signIn(page);
});

const pasteBox = (page: Page) => page.getByRole('region', { name: 'Paste a list' });
const queue = (page: Page) => page.getByRole('region', { name: 'Your queue' });
const bar = (page: Page) => page.getByRole('group', { name: 'Add the games selected' });

/** A pasted line's row, by the line as it was typed. */
const line = (page: Page, typed: string): Locator =>
  pasteBox(page).getByRole('listitem').filter({ has: page.getByText(`“${typed}”`, { exact: true }) });

/** The queue's titles, top first, as its rows' boxes name them: *Select all* is not a row. */
const queued = (page: Page) =>
  queue(page).getByRole('listitem').getByRole('checkbox').evaluateAll((boxes) =>
    boxes.map((box) => (box.getAttribute('aria-label') ?? '').replace(/^Select /, '')),
  );

/** Puts games in the queue through the API, in order, as a paste or a tile would. */
async function queueGames(request: APIRequestContext, titles: string[]): Promise<void> {
  for (const title of titles) {
    const found = await request.get('/api/games', { params: { search: title, limit: 5 } });
    const results = (await found.json()) as { id: number; title: string }[];
    const game = results.find((candidate) => candidate.title === title);
    expect(game, `${title} is in the stub catalogue`).toBeDefined();
    expect((await request.put(`/api/games/queue/${game!.id}`)).status()).toBe(204);
  }
}

test('a pasted list: a game found by another name goes in at once, and a tie asks which one', async ({ page }) => {
  await page.goto('/board/games/queue');
  await page.getByRole('textbox', { name: 'Paste a list of games' }).fill('MGSV\nResident Evil 4\nsekrio');
  await page.getByRole('button', { name: 'Find them' }).click();

  // MGSV is one of the other names IGDB keeps for Metal Gear Solid V, and a search tile is never
  // sent them: the paste's own question asks.
  await expect(line(page, 'MGSV').getByText('In your queue')).toBeVisible();
  await expect(line(page, 'MGSV').getByText('2015 · PS4, PC, XONE')).toBeVisible();

  // Two games of one name, the 2005 original and the 2023 remake: asked, never guessed.
  const tie = line(page, 'Resident Evil 4');
  await expect(tie.getByText('Which one?', { exact: true })).toBeVisible();
  await expect(tie.getByRole('button', { name: /^Resident Evil 4/ })).toHaveCount(2);
  await expect(line(page, 'sekrio')).toHaveCount(0);
  await expect(pasteBox(page).getByText('Not found')).toBeVisible();
  await expect(pasteBox(page).getByText('3 lines: 1 found, 2 to settle.')).toBeVisible();

  await tie.getByRole('button', { name: /^Resident Evil 4 2005 · NGC, PS2$/ }).click();

  await expect(line(page, 'Resident Evil 4').getByText('In your queue')).toBeVisible();
  await expect(pasteBox(page).getByText('3 lines: 2 found, 1 to settle.')).toBeVisible();
  await expect.poll(() => queued(page)).toEqual(['Metal Gear Solid V: The Phantom Pain', 'Resident Evil 4']);
  await expect(queue(page).getByText('2005 · NGC, PS2')).toBeVisible();
});

test('a year in brackets settles a tie, and the year is never searched for', async ({ page }) => {
  await page.goto('/board/games/queue');
  await page.getByRole('textbox', { name: 'Paste a list of games' }).fill('Resident Evil 4 (2023)');
  await page.getByRole('button', { name: 'Find them' }).click();

  await expect(line(page, 'Resident Evil 4 (2023)').getByText('In your queue')).toBeVisible();
  await expect(line(page, 'Resident Evil 4 (2023)').getByText('2023 · PS5, PC')).toBeVisible();
});

test('a search result goes into the queue from its quarter, and the queue has it', async ({ page }) => {
  await page.getByRole('searchbox', { name: 'Search games' }).fill('celeste');
  const results = page.getByRole('region', { name: 'Search results' });
  await results.getByRole('button', { name: 'Put Celeste in your queue' }).click();

  await expect(results.getByText('In your queue')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /^Backlog/ })).toBeVisible();

  // Out of the box, the way in is under it again.
  await page.getByRole('searchbox', { name: 'Search games' }).fill('');
  await page.getByRole('link', { name: 'Open your queue' }).click();

  await expect(page).toHaveURL(/\/board\/games\/queue$/);
  await expect.poll(() => queued(page)).toEqual(['Celeste']);
});

test('a selection goes on the board finished in a year, in the queue’s order', async ({ page }) => {
  await queueGames(page.request, ['Celeste', 'Hades', 'Hollow Knight']);
  await page.goto('/board/games/queue');
  await expect.poll(() => queued(page)).toEqual(['Celeste', 'Hades', 'Hollow Knight']);

  await queue(page).getByRole('checkbox', { name: 'Select all' }).check();
  await expect(bar(page).getByText('3 selected')).toBeVisible();
  await bar(page).getByRole('textbox', { name: 'Year finished' }).fill('2019');
  await bar(page).getByRole('button', { name: 'Add', exact: true }).click();

  await expect(queue(page).getByText('3 added to Completed, in 2019.')).toBeVisible();
  await expect(queue(page).getByText('Nothing yet. Paste a list, or press the queue’s button on a search result.')).toBeVisible();

  // Sent last first, each landing on top of its column, so the column reads as the queue did.
  await page.getByRole('link', { name: 'Back to your board' }).click();
  await expect.poll(() => titlesIn(page, 'Completed')).toEqual(['Celeste', 'Hades', 'Hollow Knight']);
});

test('the keyboard selects a run with Shift and adds with Enter in the year box', async ({ page }) => {
  await queueGames(page.request, ['Celeste', 'Hades', 'Hollow Knight']);
  await page.goto('/board/games/queue');
  await expect.poll(() => queued(page)).toEqual(['Celeste', 'Hades', 'Hollow Knight']);

  await queue(page).getByRole('checkbox', { name: 'Select Celeste' }).focus();
  await page.keyboard.press('Space');
  await expect(bar(page).getByText('1 selected')).toBeVisible();

  // From Celeste's box past its × and Hades' box and ×, to Hollow Knight's, and Shift for the run.
  await queue(page).getByRole('checkbox', { name: 'Select Hollow Knight' }).focus();
  await page.keyboard.press('Shift+Space');
  await expect(bar(page).getByText('3 selected')).toBeVisible();
  await expect(queue(page).getByRole('checkbox', { name: 'Select Hades' })).toBeChecked();

  const year = bar(page).getByRole('textbox', { name: 'Year finished' });
  await year.fill('2018');
  await year.press('Enter');

  await expect(queue(page).getByText('3 added to Completed, in 2018.')).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test.skip(({ browserName }) => browserName === 'firefox', 'Firefox has no phone to emulate.');

  test('a selection is added from the bar pinned to the foot of the screen', async ({ page }) => {
    await queueGames(page.request, ['Celeste', 'Hades']);
    await page.goto('/board/games/queue');
    await expect.poll(() => queued(page)).toEqual(['Celeste', 'Hades']);

    await queue(page).getByRole('checkbox', { name: 'Select Hades' }).tap();

    // Pinned to the foot, the screen's width, as round two drew it at 390.
    const pinned = await bar(page).evaluate((group) => {
      const box = group.closest('[data-pinned]')!.getBoundingClientRect();
      return { left: box.left, width: box.width, bottom: box.bottom, viewport: window.innerHeight };
    });
    expect(pinned.left).toBe(0);
    expect(pinned.width).toBe(390);
    expect(pinned.bottom).toBe(pinned.viewport);

    await bar(page).getByRole('button', { name: 'Today' }).tap();

    await expect(queue(page).getByText('1 added to Completed, today.')).toBeVisible();
    await expect.poll(() => queued(page)).toEqual(['Celeste']);
  });
});
