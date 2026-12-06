import { expect, test, type Page } from '@playwright/test';
import { psql, resetDatabase } from './support/database';
import { signIn } from './support/auth';
import { card, column, drag, entriesFor, seed, seedColumn, segment, titlesIn, today } from './support/board';
import type { LogStatus } from '../src/api/types';

/**
 * #37, moving several cards at once, end to end: a column's Select mode, its bar at the window's
 * foot, and the lot moved a card at a time through the route a drag uses, against the real API and
 * database. The rules each move follows are the backend suite's; what this proves is that a
 * selection reaches them, lands where it should and is written down. Workshopped on 5 and 6
 * December 2026; see #37 in docs/plans/games-board-next.md.
 */

test.beforeEach(async ({ page }) => {
  resetDatabase();
  await signIn(page);
  // Every column open, Dropped included, so a column a selection goes to can be read.
  await page.addInitScript(() => {
    localStorage.setItem('hobbytracker.collapsed-columns.games', '[]');
    localStorage.setItem('hobbytracker.collapsed-columns.movies', '[]');
  });
});

/** Midday today here, which the API reads as a wall-clock moment in the journal zone. */
const noon = () => `${today()}T12:00:00`;

const bar = (page: Page) => page.getByRole('group', { name: 'Move the cards selected' });

/** Presses a column's Select, once its cards are in. */
async function select(page: Page, status: LogStatus, hobby: 'games' | 'movies' = 'games') {
  const region = column(page, status, hobby);
  await expect(region.getByRole('heading', { level: 3 }).first()).toBeVisible();
  await region.getByRole('button', { name: 'Select', exact: true }).click();
  await expect(region.getByRole('button', { name: 'Done', exact: true })).toBeVisible();
}

const box = (page: Page, title: string) => page.getByRole('checkbox', { name: `Select ${title}` });

test('a selection moves a card at a time as a menu moves one, written down, at the foot in its order', async ({
  page,
}) => {
  const celeste = await seed(page.request, 'Celeste', 'InProgress', { startedAt: noon() });
  const hades = await seed(page.request, 'Hades', 'InProgress', { startedAt: noon() });
  const outerWilds = await seed(page.request, 'Outer Wilds', 'InProgress', { startedAt: noon() });
  await seed(page.request, 'Hollow Knight', 'Backlog');
  await page.goto('/board/games');

  await expect.poll(() => titlesIn(page, 'InProgress')).toEqual(['Outer Wilds', 'Hades', 'Celeste']);
  await select(page, 'InProgress');

  // A press anywhere on a card ticks it; Shift ticks the run from the last one pressed.
  await card(page, 'Outer Wilds').click();
  await card(page, 'Celeste').click({ modifiers: ['Shift'] });
  await expect(bar(page).getByText('3 selected in Playing')).toBeVisible();
  await expect(bar(page).getByText('Backlog clears their 3 start dates.')).toBeVisible();

  await bar(page).getByRole('button', { name: 'Move', exact: true }).click();

  await expect(column(page, 'InProgress').getByText('3 moved to Backlog.')).toBeVisible();
  // Playing is empty now, so it offers no Select: the keyboard is on the control beside its place.
  await expect(column(page, 'InProgress').getByRole('combobox', { name: 'Playing order' })).toBeFocused();

  // Under what Backlog had, in the order they had, and so after a reload.
  await expect.poll(() => titlesIn(page, 'Backlog')).toEqual(['Hollow Knight', 'Outer Wilds', 'Hades', 'Celeste']);
  await page.reload();
  await expect.poll(() => titlesIn(page, 'Backlog')).toEqual(['Hollow Knight', 'Outer Wilds', 'Hades', 'Celeste']);

  // Each left as a menu move into Backlog leaves it: its start gone, and the move written down.
  for (const mediaId of [celeste, hades, outerWilds]) {
    const [pass] = await entriesFor(page.request, mediaId);
    expect(pass).toMatchObject({ status: 'Backlog', startedAt: null, completedAt: null });
  }
  expect(
    psql(
      `select count(*) from status_changes join log_entries on log_entries.id = log_entry_id where to_status = 'Backlog' and media_id in (${celeste}, ${hades}, ${outerWilds});`,
    ),
  ).toBe('3');
});

test('a selection goes into Completed finished in a year, each pass as the queue would finish it', async ({
  page,
}) => {
  const celeste = await seed(page.request, 'Celeste', 'OnHold', { startedYear: 2018 });
  const hades = await seed(page.request, 'Hades', 'OnHold', { startedYear: 2018 });
  await page.goto('/board/games');

  await select(page, 'OnHold');
  await column(page, 'OnHold').getByRole('checkbox', { name: 'Select all' }).check();
  await bar(page).getByRole('combobox', { name: 'Move to' }).selectOption('Completed');
  await bar(page).getByRole('textbox', { name: 'Year finished' }).fill('2019');
  await bar(page).getByRole('button', { name: 'Move', exact: true }).click();

  await expect(column(page, 'OnHold').getByText('2 moved to Completed, in 2019.')).toBeVisible();
  for (const mediaId of [celeste, hades]) {
    const [pass] = await entriesFor(page.request, mediaId);
    expect(pass).toMatchObject({ status: 'Completed', completedYear: 2019, completedAt: null, startedYear: 2018 });
  }
});

test('a move that fails stops there and says why, the rest still ticked and what moved staying moved', async ({
  page,
}) => {
  // Begun in 2026, so not finished in 2019: the server's one refusal, in the journal's words.
  const celeste = await seed(page.request, 'Celeste', 'OnHold', { startedYear: 2018 });
  const hades = await seed(page.request, 'Hades', 'OnHold', { startedAt: noon() });
  const outerWilds = await seed(page.request, 'Outer Wilds', 'OnHold', { startedYear: 2018 });
  await page.goto('/board/games');

  await expect.poll(() => titlesIn(page, 'OnHold')).toEqual(['Outer Wilds', 'Hades', 'Celeste']);
  await select(page, 'OnHold');
  await column(page, 'OnHold').getByRole('checkbox', { name: 'Select all' }).check();
  await bar(page).getByRole('combobox', { name: 'Move to' }).selectOption('Completed');
  await bar(page).getByRole('textbox', { name: 'Year finished' }).fill('2019');
  await bar(page).getByRole('button', { name: 'Move', exact: true }).click();

  await expect(bar(page).getByText('Hades was not moved: Cannot be earlier than Started.')).toBeVisible();
  await expect(bar(page).getByText('2 selected in On Hold')).toBeVisible();
  await expect(box(page, 'Hades')).toBeChecked();
  await expect(box(page, 'Celeste')).toBeChecked();
  expect((await entriesFor(page.request, outerWilds))[0]).toMatchObject({ status: 'Completed', completedYear: 2019 });
  expect((await entriesFor(page.request, hades))[0]).toMatchObject({ status: 'OnHold', completedYear: null });
  expect((await entriesFor(page.request, celeste))[0]).toMatchObject({ status: 'OnHold' });

  // Hades left out, Move again carries on with what is left.
  await box(page, 'Hades').uncheck();
  await bar(page).getByRole('button', { name: 'Move', exact: true }).click();

  await expect(column(page, 'OnHold').getByText('1 moved to Completed, in 2019.')).toBeVisible();
  expect((await entriesFor(page.request, celeste))[0]).toMatchObject({ status: 'Completed', completedYear: 2019 });
});

test('leaving Completed asks once for the lot: Yes a new pass for each, No each finish taken back', async ({
  page,
}) => {
  const celeste = await seed(page.request, 'Celeste', 'Completed', { startedAt: noon(), completedAt: noon() });
  const hades = await seed(page.request, 'Hades', 'Completed', { startedAt: noon(), completedAt: noon() });
  const outerWilds = await seed(page.request, 'Outer Wilds', 'Completed', { startedAt: noon(), completedAt: noon() });
  await page.goto('/board/games');

  await select(page, 'Completed');
  await card(page, 'Celeste').click();
  await card(page, 'Hades').click();
  await bar(page).getByRole('combobox', { name: 'Move to' }).selectOption('InProgress');
  await bar(page).getByRole('button', { name: 'Move', exact: true }).click();

  await expect(bar(page).getByText('Did you finish these 2?')).toBeVisible();
  await expect(bar(page).getByText('No takes back their 2 finishes.')).toBeVisible();
  await bar(page).getByRole('button', { name: 'Yes — start a new pass for each' }).click();

  await expect(column(page, 'Completed').getByText('2 moved to Playing.')).toBeVisible();
  await expect.poll(async () => (await entriesFor(page.request, celeste)).length).toBe(2);
  expect((await entriesFor(page.request, hades)).length).toBe(2);

  // One card is asked as a card is asked, and No moves the pass itself.
  await select(page, 'Completed');
  await card(page, 'Outer Wilds').click();
  await bar(page).getByRole('combobox', { name: 'Move to' }).selectOption('OnHold');
  await bar(page).getByRole('button', { name: 'Move', exact: true }).click();
  await expect(bar(page).getByText(/^Did you finish it on /)).toBeVisible();
  await bar(page).getByRole('button', { name: 'No — move it to On Hold' }).click();

  await expect(column(page, 'Completed').getByText('1 moved to On Hold.')).toBeVisible();
  const passes = await entriesFor(page.request, outerWilds);
  expect(passes).toHaveLength(1);
  expect(passes[0]).toMatchObject({ status: 'OnHold', completedAt: null });
});

test('into a column showing 100 of 140, the lot lands under the 100 and over the 40 never loaded', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const titles = await seedColumn(page.request, 'Backlog');
  await seed(page.request, 'Celeste', 'OnHold', { startedAt: noon() });
  await seed(page.request, 'Hades', 'OnHold', { startedAt: noon() });
  await page.goto('/board/games');
  await expect.poll(() => titlesIn(page, 'Backlog')).toHaveLength(100);

  await select(page, 'OnHold');
  await column(page, 'OnHold').getByRole('checkbox', { name: 'Select all' }).check();
  await bar(page).getByRole('combobox', { name: 'Move to' }).selectOption('Backlog');
  await bar(page).getByRole('button', { name: 'Move', exact: true }).click();
  await expect(column(page, 'OnHold').getByText('2 moved to Backlog.')).toBeVisible();

  // Read again from the server, every page.
  await page.reload();
  await expect.poll(() => titlesIn(page, 'Backlog')).toHaveLength(100);
  await column(page, 'Backlog').getByRole('button', { name: 'Load more' }).click();
  await expect.poll(() => titlesIn(page, 'Backlog')).toHaveLength(142);
  expect(await titlesIn(page, 'Backlog')).toEqual([
    ...titles.slice(0, 100),
    'Hades',
    'Celeste',
    ...titles.slice(100),
  ]);
});

test('a card in the mode opens no journal and cannot be carried', async ({ page }) => {
  await seed(page.request, 'Celeste', 'OnHold', { startedAt: noon() });
  await seed(page.request, 'Hades', 'InProgress', { startedAt: noon() });
  await page.goto('/board/games');

  await select(page, 'OnHold');
  await expect(column(page, 'OnHold').locator('[aria-roledescription]')).toHaveCount(0);

  await card(page, 'Celeste').getByText('Celeste', { exact: true }).click();
  await expect(box(page, 'Celeste')).toBeChecked();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await drag(page, card(page, 'Celeste'), column(page, 'InProgress'));
  await expect.poll(() => titlesIn(page, 'InProgress')).toEqual(['Hades']);
  await expect.poll(() => titlesIn(page, 'OnHold')).toEqual(['Celeste']);
});

test('the keyboard ticks with Space, a run with Shift and Space, and leaves with Escape', async ({ page }) => {
  await seed(page.request, 'Celeste', 'OnHold', { startedAt: noon() });
  await seed(page.request, 'Hades', 'OnHold', { startedAt: noon() });
  await seed(page.request, 'Outer Wilds', 'OnHold', { startedAt: noon() });
  await page.goto('/board/games');
  await expect.poll(() => titlesIn(page, 'OnHold')).toEqual(['Outer Wilds', 'Hades', 'Celeste']);

  await select(page, 'OnHold');
  await box(page, 'Outer Wilds').focus();
  await page.keyboard.press('Space');
  await expect(bar(page).getByText('1 selected in On Hold')).toBeVisible();

  // From Outer Wilds' box past Hades', each card's one stop, to Celeste's, and Shift for the run.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(box(page, 'Celeste')).toBeFocused();
  await page.keyboard.press('Shift+Space');
  await expect(bar(page).getByText('3 selected in On Hold')).toBeVisible();
  await expect(box(page, 'Hades')).toBeChecked();

  await page.keyboard.press('Escape');
  await expect(bar(page)).toHaveCount(0);
  await expect(column(page, 'OnHold').getByRole('button', { name: 'Select', exact: true })).toBeFocused();
});

test('the bar floats at the window’s foot, and the page gains its room', async ({ page }) => {
  // A column longer than the window, so the page's foot is somewhere to scroll to.
  for (const title of ['Celeste', 'Hades', 'Outer Wilds', 'Hollow Knight', 'Stardew Valley', 'NieR: Automata']) {
    await seed(page.request, title, 'OnHold', { startedAt: noon() });
  }
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.goto('/board/games');

  await select(page, 'OnHold');
  await card(page, 'Celeste').click();

  const foot = await bar(page).evaluate((group) => {
    const box = group.getBoundingClientRect();
    return { bottom: box.bottom, viewport: window.innerHeight, left: box.left, right: box.right, width: window.innerWidth };
  });
  expect(foot.viewport - foot.bottom).toBe(16);
  expect(Math.round(foot.left + foot.right)).toBe(foot.width);

  // At the very foot of the page, the last thing on it, whatever it is, is clear of the bar: the
  // calendar under the board where there is one, the board where there is not.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const clear = await page.evaluate(() => {
    const bar = document.querySelector('[role="group"][aria-label="Move the cards selected"]')!;
    const inFlow = [...document.querySelector('main > div')!.children].filter(
      (child) =>
        child.getAttribute('aria-hidden') !== 'true' &&
        getComputedStyle(child).position !== 'fixed' &&
        child.getBoundingClientRect().height > 0,
    );
    const last = inFlow[inFlow.length - 1]!.getBoundingClientRect().bottom;
    return bar.getBoundingClientRect().top - last;
  });
  expect(clear).toBeGreaterThan(0);
});

test('on the films board, in its own words', async ({ page }) => {
  const arrival = await seed(page.request, 'Arrival', 'InProgress', { hobby: 'movies', startedAt: noon() });
  const parasite = await seed(page.request, 'Parasite', 'InProgress', { hobby: 'movies', startedAt: noon() });
  await page.goto('/board/movies');

  await select(page, 'InProgress', 'movies');
  await column(page, 'InProgress', 'movies').getByRole('checkbox', { name: 'Select all' }).check();
  await expect(bar(page).getByText('2 selected in Watching')).toBeVisible();
  await bar(page).getByRole('combobox', { name: 'Move to' }).selectOption('Completed');
  await bar(page).getByRole('button', { name: 'Today' }).click();

  await expect(column(page, 'InProgress', 'movies').getByText('2 moved to Watched, today.')).toBeVisible();
  await expect.poll(() => titlesIn(page, 'Completed', 'movies')).toEqual(['Parasite', 'Arrival']);
  for (const mediaId of [arrival, parasite]) {
    const [pass] = await entriesFor(page.request, mediaId);
    expect(pass?.status).toBe('Completed');
    expect(pass?.completedAt).not.toBeNull();
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test.skip(({ browserName }) => browserName === 'firefox', 'Firefox has no phone to emulate.');

  test('Select sits in the column’s row, the bar is pinned to the foot, and a switch ends it', async ({ page }) => {
    await seed(page.request, 'Celeste', 'OnHold', { startedAt: noon() });
    await seed(page.request, 'Hades', 'OnHold', { startedAt: noon() });
    await seed(page.request, 'Outer Wilds', 'InProgress', { startedAt: noon() });
    await page.goto('/board/games');

    await segment(page, 'OnHold').tap();
    await select(page, 'OnHold');
    await card(page, 'Hades').tap();

    const pinned = await bar(page).evaluate((group) => {
      const box = group.closest('[data-pinned]')!.getBoundingClientRect();
      return { left: box.left, width: box.width, bottom: box.bottom, viewport: window.innerHeight };
    });
    expect(pinned).toMatchObject({ left: 0, width: 390 });
    expect(pinned.bottom).toBe(pinned.viewport);
    await expect(bar(page).getByText('1 selected', { exact: true })).toBeVisible();

    // Another column shown ends it, so the bar never acts on cards out of sight.
    await segment(page, 'InProgress').tap();
    await expect(bar(page)).toHaveCount(0);
    await segment(page, 'OnHold').tap();
    await expect(box(page, 'Hades')).toHaveCount(0);

    // And from the foot, the lot moved.
    await select(page, 'OnHold');
    await card(page, 'Celeste').tap();
    await bar(page).getByRole('combobox', { name: 'Move to' }).selectOption('Dropped');
    await bar(page).getByRole('button', { name: 'Move', exact: true }).tap();
    await expect(column(page, 'OnHold').getByText('1 moved to Dropped.')).toBeVisible();
    await expect(segment(page, 'Dropped')).toHaveAccessibleName('Dropped 1');
  });
});

test('a share offers no way in', async ({ page, browser }) => {
  await seed(page.request, 'Celeste', 'Backlog');
  await seed(page.request, 'Hades', 'InProgress', { startedAt: noon() });

  await page.goto('/board/games');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Share this board…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share this board' });
  await dialog.getByRole('button', { name: 'Make the link' }).click();
  const address = await dialog.getByRole('textbox', { name: 'Link to this board' }).inputValue();

  const visitor = await browser.newContext();
  const shared = await visitor.newPage();
  await shared.goto(address);

  await expect(shared.getByRole('heading', { level: 3, name: 'Hades' })).toBeVisible();
  await expect(shared.getByRole('button', { name: 'Select', exact: true })).toHaveCount(0);
  await expect(shared.getByRole('checkbox')).toHaveCount(0);

  await visitor.close();
});
