import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * The sign-in page as #34's workshop picked it, in a browser: what jsdom can neither lay out nor
 * compute. The card beside the README's hero, the journal and Stats under them with their tops on
 * the first screen at 1440 × 900, and on a phone the card first with both providers on the first
 * screen; and the pictures in the theme's own light or dark, never the device's, which jsdom
 * cannot read from index.css at all.
 *
 * The page asks the server nothing, so nothing here needs anybody signed in.
 */

/** A theme chosen before the page loads, as the pre-paint script reads it from storage. */
async function wearing(page: Page, theme: string) {
  await page.addInitScript((value) => {
    if (value === 'system') {
      localStorage.removeItem('hobbytracker.theme');
    } else {
      localStorage.setItem('hobbytracker.theme', value);
    }
  }, theme);
}

/**
 * Every picture the page fetched as a picture, as `light/stats-640` and its kin. Images alone:
 * on the development server every copy's address is a module of its own, which the page asks for
 * whichever copies it draws, and a production build has none of those.
 */
function fetched(page: Page): string[] {
  const seen: string[] = [];
  page.on('request', (request) => {
    const found = /\/pictures\/(light|dark)\/([a-z-]+-\d+)\.webp/.exec(request.url());
    if (found !== null && request.resourceType() === 'image') {
      seen.push(`${found[1]}/${found[2]}`);
    }
  });
  return seen;
}

/** Waits for every picture on the page to have loaded, and says whether each drew anything. */
async function loaded(page: Page) {
  const pictures = page.locator('main img');
  await expect(pictures).toHaveCount(4);
  for (const picture of await pictures.all()) {
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
      .toBe(true);
  }
}

const box = async (locator: Locator) => (await locator.boundingBox())!;

/**
 * How light each picture the page drew is, 0 to 1: the mean luminance of its pixels, drawn small.
 * A folder's name says which scheme was asked for and not what the files in it are, so a light
 * copy saved among the dark ones would pass every other case here.
 */
const lightness = (page: Page) =>
  page.locator('main img').evaluateAll((pictures: HTMLImageElement[]) =>
    pictures.map((img) => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const context = canvas.getContext('2d')!;
      context.drawImage(img, 0, 0, 64, 64);
      const { data } = context.getImageData(0, 0, 64, 64);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += (0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!) / 255;
      }
      return { picture: img.alt || 'the phone', lightness: sum / (data.length / 4) };
    }));

const board = (page: Page) => page.getByRole('img', { name: /^The games board/ });
const journal = (page: Page) => page.getByRole('img', { name: /journal/ });
const stats = (page: Page) => page.getByRole('img', { name: /^Stats for 2026/ });
const lastProvider = (page: Page) => page.getByRole('link', { name: 'Continue with Discord' });

test('at 1440 × 900, the card beside the board, both providers and the row under them on the first screen', async ({
  page,
}) => {
  await page.goto('/signin');
  await loaded(page);

  const providers = await box(lastProvider(page));
  const hero = await box(board(page));

  expect(providers.y + providers.height, 'Discord’s button ends on the first screen').toBeLessThanOrEqual(900);
  expect(hero.x, 'the board starts right of the card').toBeGreaterThan(providers.x + providers.width);
  expect(hero.y, 'beside it, not under it').toBeLessThan(providers.y + providers.height);

  // The journal and Stats side by side under them, their tops showing at the first screen's foot.
  const [left, right] = [await box(journal(page)), await box(stats(page))];
  expect(left.y).toBeGreaterThan(hero.y + hero.height);
  expect(left.y, 'the row’s top is on the first screen').toBeLessThan(900);
  expect(right.y).toBe(left.y);
  expect(right.x).toBeGreaterThan(left.x + left.width);
});

test.describe('on a phone', () => {
  // A phone's width and nothing more: the case is the layout, and Firefox has no isMobile.
  test.use({ viewport: { width: 390, height: 844 } });

  test('the card first, both providers on the first screen, then the pictures down the page', async ({
    page,
  }) => {
    await page.goto('/signin');
    await loaded(page);

    const providers = await box(lastProvider(page));
    expect(providers.y + providers.height).toBeLessThanOrEqual(844);

    const [hero, left, right] = [await box(board(page)), await box(journal(page)), await box(stats(page))];
    expect(hero.y).toBeGreaterThan(providers.y + providers.height);
    expect(left.y).toBeGreaterThan(hero.y + hero.height);
    expect(right.y).toBeGreaterThan(left.y + left.height);
  });
});

test.describe('the pictures’ light or dark', () => {
  // Each theme is shown on a device set the other way round, so a page that followed the device
  // would fetch the other folder.
  for (const [theme, device, scheme] of [
    ['shelf-light', 'dark', 'light'],
    ['dusk', 'light', 'dark'],
    ['system', 'dark', 'dark'],
    ['system', 'light', 'light'],
  ] as const) {
    test(`${theme} on a ${device} device fetches the ${scheme} pictures and nothing else`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: device });
      await wearing(page, theme);
      const seen = fetched(page);

      await page.goto('/signin');
      await loaded(page);

      expect(seen.length).toBeGreaterThanOrEqual(4);
      expect(seen.filter((file) => !file.startsWith(`${scheme}/`))).toEqual([]);

      // And what was drawn is that scheme's: every picture light on the whole, or dark.
      for (const { picture, lightness: drawn } of await lightness(page)) {
        if (scheme === 'dark') {
          expect(drawn, picture).toBeLessThan(0.5);
        } else {
          expect(drawn, picture).toBeGreaterThan(0.5);
        }
      }
    });
  }
});
