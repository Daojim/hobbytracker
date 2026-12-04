import { expect, test, type Locator, type Page } from '@playwright/test';
import { card, column, journalOpensIn, openJournal, seed } from './support/board';
import { resetDatabase } from './support/database';
import { signIn } from './support/auth';
import { awaitEstimate } from './support/hltb';
import type { LogStatus } from '../src/api/types';

/**
 * The board at the widths a laptop actually has.
 *
 * Every claim here is a layout claim, so this is the only layer that can make one: jsdom has no
 * box model, and a height read there is whatever the stylesheet last said rather than what a
 * browser computed. That is the same reason the drag gets a real browser.
 *
 * The covers are the card's placeholder rather than real art, because the IGDB stub omits cover
 * ids on purpose — see its header. That costs nothing here: the placeholder carries the same
 * `aspect-[5/7] w-cover` classes as the `<img>`, so it is the same box being measured, and both
 * wear the same `data-cover` hook.
 */

const cover = (page: Page, title: string): Locator => card(page, title).locator('[data-cover]');

/** A box that is definitely on screen, or a failure that says which one was not. */
async function boxOf(locator: Locator, what: string) {
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error(`${what} is not on screen`);
  }
  return box;
}

/**
 * How many columns share the top row.
 *
 * The grid reflows by wrapping rather than by hiding anything, so every column is on screen at
 * every width and the row breaks are the whole of what changes. Compared with a pixel of
 * tolerance because a grid track's origin is not always a whole number.
 */
async function columnsAcross(
  page: Page,
  statuses: LogStatus[] = ['Backlog', 'InProgress', 'OnHold', 'Completed', 'Dropped'],
): Promise<number> {
  const boxes = await Promise.all(
    statuses.map((status) => boxOf(column(page, status), `the ${status} column`)),
  );

  const top = Math.min(...boxes.map((box) => box.y));
  return boxes.filter((box) => Math.abs(box.y - top) < 2).length;
}

test.beforeEach(async ({ page }) => {
  resetDatabase();
  await signIn(page);
});

/**
 * 5:7 is the shape the card asks for, so 7/5 is the ratio a cover should come back at. It is
 * asserted as a band rather than with toBeCloseTo so a failure reports the shape it actually got.
 */
async function expectPortraitCover(page: Page, title: string) {
  const box = await boxOf(cover(page, title), `${title}'s cover`);
  const ratio = box.height / box.width;

  expect(ratio, `${title}'s cover is ${box.width}×${box.height}`).toBeGreaterThan(1.3);
  expect(ratio, `${title}'s cover is ${box.width}×${box.height}`).toBeLessThan(1.5);
}

test.describe('at 768px, where four columns used to become four slivers', () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test('a cover keeps its shape instead of stretching to the card', async ({ page }) => {
    await seed(page.request, 'Stardew Valley', 'Backlog');
    await page.goto('/board');

    await expectPortraitCover(page, 'Stardew Valley');
  });

  test('the columns fall to two across rather than four', async ({ page }) => {
    await seed(page.request, 'Celeste', 'Backlog');
    await page.goto('/board');

    expect(await columnsAcross(page)).toBe(2);
  });
});

test.describe('at 1024px', () => {
  test.use({ viewport: { width: 1024, height: 900 } });

  test('two columns still, because four would be no wider than 768 gave them', async ({
    page,
  }) => {
    await seed(page.request, 'Celeste', 'Backlog');
    await page.goto('/board');

    expect(await columnsAcross(page)).toBe(2);
  });
});

test.describe('at 1440px', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('every column is across, On Hold included', async ({ page }) => {
    // Five tracks from 1280 up, each about 266px here — narrower than the four the board was
    // designed as, and chosen by eye from rendered screenshots on 17 September 2026 rather than
    // assumed. Taking one column off in Settings brings the four-across board back exactly.
    await seed(page.request, 'Celeste', 'Backlog');
    await page.goto('/board');

    expect(await columnsAcross(page)).toBe(5);
  });

  test('a column taken off in Settings gives the four-across board back', async ({ page }) => {
    // The escape hatch the five-column width was agreed on: anybody who finds five tight takes
    // one off and has exactly the board that was there before On Hold. The tracks follow how
    // many columns are drawn rather than how many exist, so the grid closes up behind it.
    await seed(page.request, 'Celeste', 'Backlog');
    await page.goto('/board');

    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('checkbox', { name: 'Dropped' }).uncheck();
    await page.keyboard.press('Escape');

    await expect(column(page, 'Dropped')).toHaveCount(0);
    expect(await columnsAcross(page, ['Backlog', 'InProgress', 'OnHold', 'Completed'])).toBe(4);
  });

  test('a cover keeps its shape here too', async ({ page }) => {
    await seed(page.request, 'Stardew Valley', 'Backlog');
    await page.goto('/board');

    await expectPortraitCover(page, 'Stardew Valley');
  });
});

/**
 * The cover reads its own column, not the window.
 *
 * Held at one column count for both measurements on purpose: comparing 768 against 1440 would
 * prove nothing, because two columns at 768 are *wider* than five at 1440 and the cover is right
 * to be bigger there. Fixing the column count and moving only the board width is the one
 * comparison where "tracks its column" is the sole explanation left.
 */
test('a cover grows with the column it is in', async ({ page }) => {
  await seed(page.request, 'Celeste', 'Backlog');

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/board');
  expect(await columnsAcross(page), '1280 should already be five across').toBe(5);
  const narrow = await boxOf(cover(page, 'Celeste'), "Celeste's cover at 1280");

  await page.setViewportSize({ width: 1920, height: 900 });
  await expect
    .poll(async () => (await boxOf(cover(page, 'Celeste'), "Celeste's cover at 1920")).width)
    .toBeGreaterThan(narrow.width * 1.25);
});

/**
 * HowLongToBeat's four estimates, in both boxes the journal opens in.
 *
 * The only layer that can check this. The grid's column count comes from a container query on the
 * dialog's own width, so what decides it is a `max-w-*` in the stylesheet rather than anything a
 * component knows — and jsdom, which has no box model, reports whatever the class list last said.
 *
 * Both cases run at one viewport on purpose, and that is the claim rather than a convenience: the
 * drawer is `max-w-md` on a 4K monitor exactly as it is on a laptop, so a viewport breakpoint
 * would have answered the wrong question entirely. Only the journal setting changes between them.
 *
 * What it protects is the defect this replaced. Four spans in a wrapping flex row fitted three
 * across the drawer and dropped Completionist onto a second line under nothing, its name no
 * longer above the number it belonged to — which is invisible to every other layer here.
 *
 * The two cases answer *different numbers* about the same component at the same viewport, which
 * is what makes them worth having rather than a pair that agree by construction. Nothing but the
 * container query can produce both: a locator that found nothing fails `toHaveCount`, and a grid
 * that did not reflow — one column everywhere, or four everywhere — takes one of the two down.
 */
test.describe('the estimates read the same in the drawer as in the modal', () => {
  /** How many tiers share the top row. Reflow is the whole mechanism, so rows are the measure. */
  async function tiersAcross(page: Page): Promise<number> {
    const tiers = page.getByRole('dialog').locator('[data-hltb-tier]');
    await expect(tiers).toHaveCount(4);

    const boxes = await Promise.all(
      (await tiers.all()).map((tier, at) => boxOf(tier, `estimate ${at + 1}`)),
    );
    const top = Math.min(...boxes.map((box) => box.y));

    // A pixel of tolerance, as columnsAcross takes: a grid track's origin is not always whole.
    return boxes.filter((box) => Math.abs(box.y - top) < 2).length;
  }

  /** The journal's box is a preference on the root element, so it is set where a person sets it. */
  async function openIn(page: Page, view: 'Drawer' | 'Modal'): Promise<void> {
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('radio', { name: view }).click();
    await page.keyboard.press('Escape');
    await openJournal(page, 'Hollow Knight');
  }

  test.beforeEach(async ({ page }) => {
    // Hollow Knight is the one title the stub gives all four tiers, which is what makes "two
    // across" and "four across" different numbers rather than the same one.
    const mediaId = await seed(page.request, 'Hollow Knight', 'Completed');
    await awaitEstimate(page.request, mediaId);
    await page.goto('/board');
  });

  test('two across in the drawer, where four would not fit', async ({ page }) => {
    await openIn(page, 'Drawer');

    expect(await tiersAcross(page)).toBe(2);
  });

  test('four across in the modal, which is the row that was always right there', async ({
    page,
  }) => {
    await openIn(page, 'Modal');

    expect(await tiersAcross(page)).toBe(4);
  });
});

/**
 * The release calendar's own box.
 *
 * Both claims below are box-model claims about a section that has no test anywhere else able to
 * make one, and both were wrong in the shipped version — the section ran the full width of the
 * board, and the space above a month heading was nought.
 */
test.describe('the release calendar, at 1440px', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const calendar = (page: Page): Locator => page.getByRole('region', { name: /^Coming soon/ });

  test.beforeEach(async ({ page }) => {
    // One of each shape the stub has, which is also one per group: a month, a year and no date.
    // Two groups would do for the spacing, but the third costs nothing and the width test wants
    // a section tall enough to be obviously a section.
    await seed(page.request, 'Silksong II', 'Backlog');
    await seed(page.request, 'Hades III', 'Backlog');
    await seed(page.request, 'Celeste 64', 'Backlog');
    await page.goto('/board/games');
  });

  test('is two board columns wide, not the whole board', async ({ page }) => {
    // Asserted against the Playing column's right edge rather than against a pixel count, so it
    // stays true at every width and says the thing that actually matters: the calendar's edge
    // lands on one of the board's grid lines instead of somewhere near it.
    //
    // It used to be written as `50% - half a gap`, which is two of four tracks and was wrong the
    // moment On Hold made five. The section is laid out on the board's own tracks and gap now
    // (board/grid.ts), so it should line up by construction — and this is what says it does,
    // rather than a section that quietly slides off the grid line when either one changes.
    const section = await boxOf(calendar(page), 'the Coming soon section');
    const playing = await boxOf(column(page, 'InProgress'), 'the Playing column');
    const backlog = await boxOf(column(page, 'Backlog'), 'the Backlog column');

    expect(section.x, 'starts where the board does').toBeCloseTo(backlog.x, 0);
    expect(section.x + section.width, 'ends on the Playing column').toBeCloseTo(
      playing.x + playing.width,
      0,
    );
  });

  test('still ends on a column edge when a column is taken off', async ({ page }) => {
    // The case a width formula could not have survived: the tracks are four now rather than
    // five, and the calendar has to follow them without being told. It reads the same count the
    // grid does, so it is two of four here and two of five above.
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('checkbox', { name: 'On Hold' }).uncheck();
    await page.keyboard.press('Escape');
    await expect(column(page, 'OnHold')).toHaveCount(0);

    const section = await boxOf(calendar(page), 'the Coming soon section');
    const playing = await boxOf(column(page, 'InProgress'), 'the Playing column');

    expect(section.x + section.width, 'ends on the Playing column').toBeCloseTo(
      playing.x + playing.width,
      0,
    );
  });

  /** The calendar a month at a time (#33), by its switch, as a person turns it. */
  async function showTheMonth(page: Page) {
    await calendar(page)
      .getByRole('group', { name: 'Coming soon as' })
      .getByRole('button', { name: 'Month' })
      .click();
    await expect(calendar(page).getByRole('heading', { level: 3 })).toBeVisible();
  }

  test('keeps the month two board columns wide, ending on the Playing column', async ({ page }) => {
    // The same two tracks as the agenda, picked from renders over the whole board's width: the
    // switch changes what the section draws and never how wide it is.
    await showTheMonth(page);

    const section = await boxOf(calendar(page), 'the Coming soon section');
    const playing = await boxOf(column(page, 'InProgress'), 'the Playing column');
    const lastDay = await boxOf(calendar(page).locator('[data-day]').last(), 'the last day');

    expect(section.x + section.width, 'ends on the Playing column').toBeCloseTo(
      playing.x + playing.width,
      0,
    );
    expect(lastDay.x + lastDay.width, 'the grid stays inside the section').toBeLessThan(
      section.x + section.width,
    );
  });

  test('keeps the month on a column edge when a column is taken off', async ({ page }) => {
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('checkbox', { name: 'On Hold' }).uncheck();
    await page.keyboard.press('Escape');
    await expect(column(page, 'OnHold')).toHaveCount(0);
    await showTheMonth(page);

    const section = await boxOf(calendar(page), 'the Coming soon section');
    const playing = await boxOf(column(page, 'InProgress'), 'the Playing column');

    expect(section.x + section.width, 'ends on the Playing column').toBeCloseTo(
      playing.x + playing.width,
      0,
    );
  });

  test('leaves more air above a month heading than between two rows', async ({ page }) => {
    // It left none. `first:mt-0` was on the heading rather than on the group it heads, and a
    // heading is always the first child of its own group — so the class meant to clear the
    // margin on the first heading cleared it on every one, and a month began flush against the
    // last row of the month before.
    //
    // Compared against the space inside a group rather than against a number, because what was
    // wrong is the ranking: a month break has to read as bigger than a row break.
    //
    // The groups holding rows: the switch at the heading's end is a group too since #33.
    const groups = calendar(page).getByRole('group').filter({ has: page.getByRole('listitem') });
    await expect(groups).toHaveCount(3);

    const first = await boxOf(groups.nth(0), 'the first month');
    const second = await boxOf(groups.nth(1), 'the second month');

    const heading = await boxOf(groups.nth(0).locator('p').first(), "the first month's heading");
    const row = await boxOf(groups.nth(0).getByRole('listitem').first(), 'its first row');

    const betweenGroups = second.y - (first.y + first.height);
    const insideAGroup = row.y - (heading.y + heading.height);

    expect(betweenGroups, 'a month heading sits flush against the month before it').toBeGreaterThan(
      insideAGroup,
    );
  });
});

/**
 * The board on a phone, picked from four layouts rendered at 390px on 1 October 2026: one
 * column at a time, chosen from a segmented switcher that counts every column, and a 16px
 * gutter where the wider board has 24.
 */
test.describe('on a phone, at 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('shows one column, under a switcher whose every segment is whole and on the screen', async ({
    page,
  }) => {
    await seed(page.request, 'Celeste', 'Backlog');
    await page.goto('/board');
    await expect(card(page, 'Celeste')).toBeVisible();

    await expect(page.getByRole('region', { name: /^(Backlog|Playing|On Hold|Completed|Dropped) / })).toHaveCount(1);

    const segments = page.getByRole('radiogroup', { name: 'Columns' }).getByRole('radio');
    await expect(segments).toHaveCount(5);

    // Each segment is a name over a count. The width is shared five ways, so the failure worth
    // catching is a name squeezed until it breaks — Completed is the longest the games board
    // has — rather than a segment running off the edge, which the grid already prevents.
    for (const segment of await segments.all()) {
      const box = await boxOf(segment, 'a column segment');
      expect(box.x, 'a segment starts off the left of the screen').toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, 'a segment runs off the right of the screen').toBeLessThanOrEqual(390);

      const name = segment.locator('span').first();
      const lines = await name.evaluate(
        (span) => span.getBoundingClientRect().height / parseFloat(getComputedStyle(span).lineHeight),
      );
      expect(lines, `${await name.textContent()} has broken onto two lines`).toBeLessThan(1.5);
    }
  });

  test('paints the theme’s ground on the root, not only on the board', async ({ page }) => {
    // The Settings panel used to hang from the header and run on below an empty board, and when
    // only the board painted the ground, the page under the panel was the browser's own: 75px of
    // white with the panel scrolled to its end, measured on 4 October 2026, and 269px with the
    // account's warning open. Settings is a dialog since #27 and nothing runs past the board now,
    // but the root keeps the ground for whatever next does, and for an iPhone's bars, which take
    // their colour from the page (docs/design.md).
    await page.goto('/board');
    await expect(page.locator('main')).toBeVisible();

    const [root, ground] = await page.evaluate(() => [
      getComputedStyle(document.documentElement).backgroundColor,
      getComputedStyle(document.querySelector('main')!).backgroundColor,
    ]);
    expect(root).toBe(ground);
  });

  test('keeps the page to the screen’s width with a long title on the calendar', async ({
    page,
  }) => {
    // The calendar's track is the screen less its gutters, but the section is a grid item, and a
    // grid item's least width is its content's: the longest title it holds, which a row keeps to
    // one line. Measured on the user's own calendar on 3 November 2026, it made the page 406px
    // wide here, so everything on a phone could be pushed sideways by 16px.
    await seed(page.request, 'Lanternfall: Ballad of the Ninefold Drowned Archive', 'Backlog');
    await page.goto('/board');
    await expect(
      page.getByRole('region', { name: /^Coming soon/ }).getByText(/^Lanternfall/),
    ).toBeVisible();

    const [page_, screen] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    expect(page_, 'the page is wider than the screen').toBeLessThanOrEqual(screen);
  });

  test('keeps the calendar’s month to the screen, and lists a pressed day’s titles under its grid', async ({
    page,
  }) => {
    // A day is 46px wide here, so a phone's day holds a mark per title rather than a cover, and a
    // press lists them under the grid (#33). The long title is on the list under the grid, where
    // a row keeps it to one line, as the agenda's does.
    await seed(page.request, 'Silksong II', 'Backlog');
    await seed(page.request, 'Lanternfall: Ballad of the Ninefold Drowned Archive', 'Backlog');
    await page.goto('/board');

    const calendar = page.getByRole('region', { name: /^Coming soon/ });
    await calendar
      .getByRole('group', { name: 'Coming soon as' })
      .getByRole('button', { name: 'Month' })
      .click();
    const day = calendar.getByRole('button', { name: /: 1 title$/ });
    await expect(day).toBeVisible();

    const [page_, screen] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    expect(page_, 'the page is wider than the screen').toBeLessThanOrEqual(screen);

    const lastDay = await boxOf(calendar.locator('[data-day]').last(), 'the last day');
    expect(lastDay.x + lastDay.width, 'the grid runs off the screen').toBeLessThanOrEqual(390);

    await day.click();

    const row = calendar
      .getByRole('listitem')
      .filter({ has: page.getByRole('button', { name: 'Silksong II', exact: true }) });
    await expect(row).toBeVisible();
    expect((await boxOf(row, 'the pressed day’s row')).y, 'under the grid').toBeGreaterThan(
      lastDay.y + lastDay.height,
    );
  });

  for (const view of ['modal', 'drawer'] as const) {
    test(`fills the screen with the journal, chosen as a ${view}`, async ({ page }) => {
      // Whichever is chosen, since #27. The modal's box is a card 16px in from every edge, which
      // on a phone left 308px for words against the drawer's 349, and it was wider than the
      // screen besides: the drawer's w-full survived into it, so it ran 16px off the right edge
      // with Delete cut off. Nobody met that while a phone opened the drawer unless Modal was
      // pressed there, and a modal by default would have handed it to every phone.
      await journalOpensIn(page, view);
      await seed(page.request, 'Celeste', 'Backlog');
      await page.goto('/board');
      await openJournal(page, 'Celeste');

      const journal = await boxOf(page.getByRole('dialog'), 'the journal');
      expect(journal.x, 'starts at the left edge').toBeCloseTo(0, 0);
      expect(journal.y, 'starts at the top').toBeCloseTo(0, 0);
      expect(journal.width, 'is the screen wide').toBeCloseTo(390, 0);
      expect(journal.height, 'is the screen tall').toBeCloseTo(844, 0);
    });
  }

  test('leaves a 16px gutter at either side of the board', async ({ page }) => {
    // 24px of page padding and 12px inside the column put a phone's cards 36px in from each edge.
    await seed(page.request, 'Celeste', 'Backlog');
    await page.goto('/board');
    const backlog = await boxOf(column(page, 'Backlog'), 'the Backlog column');

    expect(backlog.x).toBeCloseTo(16, 0);
    expect(390 - (backlog.x + backlog.width)).toBeCloseTo(16, 0);
  });
});

/**
 * How many tracks the Discover page's wall is laid out in, as the browser computed them.
 *
 * Counted from the grid rather than from tiles sharing a row, because the stub's lists are a
 * handful of titles long and a row of eight would need eight of them.
 */
const wallTracks = (page: Page) =>
  page
    .getByRole('list', { name: 'New releases' })
    .evaluate((wall) => getComputedStyle(wall).gridTemplateColumns.split(' ').length);

/**
 * The Discover page's wall, whose widths were picked from rendered comparisons on 23 September
 * 2026: eight across from 1280px rather than six, two on a phone, and list tabs that wrap rather
 * than scroll one of themselves off the screen.
 */
test.describe('the Discover wall', () => {
  test('is eight across at 1440px', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/board/games/discover/new-releases');
    await expect(page.getByRole('list', { name: 'New releases' })).toBeVisible();

    expect(await wallTracks(page)).toBe(8);
  });

  test('is two across on a phone, with every list tab still on the screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/board/games/discover/new-releases');
    await expect(page.getByRole('list', { name: 'New releases' })).toBeVisible();

    expect(await wallTracks(page)).toBe(2);

    // Five since From your ratings, which wraps the pills onto a third row here, the fifth alone on
    // it — measured at the #17 workshop, and nothing scrolls.
    const tabs = page.getByRole('navigation', { name: 'Lists' }).getByRole('link');
    await expect(tabs).toHaveCount(5);

    // What a tab measures with its words on one line: the line, its padding and its border. A
    // row that neither wraps nor scrolls keeps every tab on the screen by squeezing each one until
    // its words break — every tab alike, so comparing them with each other would prove nothing.
    const oneLine = await tabs.first().evaluate((tab) => {
      const style = getComputedStyle(tab);
      return ['line-height', 'padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']
        .map((property) => parseFloat(style.getPropertyValue(property)))
        .reduce((sum, value) => sum + value, 0);
    });

    for (const tab of await tabs.all()) {
      const box = await boxOf(tab, 'a list tab');

      expect(box.x + box.width, 'a list tab runs off the right of the screen').toBeLessThanOrEqual(390);
      expect(box.height, 'a list tab has broken onto two lines').toBeLessThanOrEqual(oneLine + 1);
    }

    // The board's gutter, so the header does not step 8px sideways between the two pages.
    const wall = await boxOf(page.getByRole('list', { name: 'New releases' }), 'the wall');
    expect(wall.x).toBeCloseTo(16, 0);
  });

  test('says why a title is from your ratings in three lines at most, and keeps every add on the row’s edge', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // The longest reason on the user's real list: its longest seed by name, at 8, on a game nothing
    // else of theirs names. The #17 workshop drew page one, where the longest was 66 characters
    // and took three lines; this one is 69, on two tiles further down.
    await seed(page.request, 'Like a Dragon Gaiden: The Man Who Erased His Name', 'Completed', {
      rating: 8,
      completedAt: '2026-08-01',
    });
    await seed(page.request, 'Celeste', 'Completed', { rating: 8.5, completedAt: '2026-08-02' });

    await page.goto('/board/games/discover/from-your-ratings');

    const wall = page.getByRole('list', { name: 'From your ratings' });
    await expect(wall.getByRole('heading', { level: 3 })).toHaveText(['Sea of Stars', 'Gris']);

    const reason = wall
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: 'Sea of Stars', exact: true }) })
      .getByText(/^Because you rated/);
    await expect(reason).toHaveText(
      'Because you rated Like a Dragon Gaiden: The Man Who Erased His Name 8',
    );

    // Three lines is a ceiling the workshop set rather than a target: at two, the cut took the
    // rating and the count. Measured against the line the paragraph's own style sets.
    const { lines, cut } = await reason.evaluate((paragraph) => ({
      lines: Math.round(paragraph.clientHeight / parseFloat(getComputedStyle(paragraph).lineHeight)),
      cut: paragraph.scrollHeight > paragraph.clientHeight + 1,
    }));
    expect(cut, 'the longest reason is cut short').toBe(false);
    expect(lines, 'the longest reason no longer reaches the third line, so proves nothing').toBe(3);

    // One reason takes three lines and the other fewer, and the adds still sit on one line at the
    // foot of the row.
    const bottoms = await Promise.all(
      ['Sea of Stars', 'Gris'].map(async (title) => {
        const add = await boxOf(
          page.getByRole('button', { name: `Add ${title} to backlog` }),
          `${title}'s add`,
        );
        return add.y + add.height;
      }),
    );
    expect(bottoms[0]).toBeCloseTo(bottoms[1]!, 0);
  });
});
