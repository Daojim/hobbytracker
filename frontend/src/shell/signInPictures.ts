import type { ColorScheme } from '../lib/useColorScheme';

/**
 * The sign-in page's pictures (#34): the README's demo board, its journal and its Stats page, in
 * the light and the dark the README has, as copies made for the widths the page draws them at.
 *
 * **Copies of #30's crops, not the README's files.** `docs/shots/` is the README's, framed on a
 * backdrop of Shelf's own colours and 1,760px wide, and the build never sees `docs/`. These are
 * #30's unframed crops of the same demo account (`workshop.local/readme-refreshed/tour/`, Shelf
 * Light and Shelf Dark at a device scale of 2), each scaled to a width with its height following
 * and encoded as WebP at quality 90, the README's recipe: `ffmpeg -i <crop>.png -vf
 * scale=<width>:-1:flags=lanczos -c:v libwebp -quality 90 -compression_level 6`, as the
 * workshop's `images.mjs` made them, which reproduces its files byte for byte. The page draws
 * its own frame round each, in the theme's colours, which a baked-in backdrop could not be.
 *
 * **The widths are the ones the workshop's screens fetched**: a desktop at 1x and 2x and a phone
 * at 3x take 640, 1280 and 960 of the three large pictures, and the phone in the hero's corner is
 * never drawn wider than 320 needs. Every scale between lands on one of them, 1.25x and 1.5x on
 * 960; a browser asks for one file of each, by `srcset` and `sizes`. Never the wheel's GIF, which
 * is eleven times the page.
 *
 * **Imported, so Vite fingerprints them** under `/assets/`, where Caddy keeps a file for a year.
 * `public/` is served as it is and kept for no time at all.
 */

// Folded into the build by Vite at its address under /assets/, fingerprinted.
const FILES = import.meta.glob<string>('./pictures/*/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

export type Scheme = ColorScheme;

/** The light and the dark the README has, Shelf Light's and Shelf Dark's. */
export const SCHEMES: readonly Scheme[] = ['light', 'dark'];

/** Each picture's crop, its full size in pixels, and the widths it is copied at. */
export const PICTURES = {
  'hero-board': { width: 2560, height: 1640, widths: [640, 960, 1280] },
  'hero-phone': { width: 780, height: 1688, widths: [320] },
  'journal-short': { width: 1344, height: 1434, widths: [640, 960, 1280] },
  stats: { width: 1840, height: 1926, widths: [640, 960, 1280] },
} as const satisfies Record<string, { width: number; height: number; widths: readonly number[] }>;

export type PictureName = keyof typeof PICTURES;

/**
 * A picture's copies, for `srcset`: each file's address and its width. A copy missing from the
 * folder is left out rather than offered as an address that answers nothing; the pictures' test
 * holds that none is.
 */
export function srcSetOf(scheme: Scheme, name: PictureName): string {
  return PICTURES[name].widths
    .flatMap((width) => {
      const address = FILES[`./pictures/${scheme}/${name}-${width}.webp`];
      return address === undefined ? [] : [`${address} ${width}w`];
    })
    .join(', ');
}
