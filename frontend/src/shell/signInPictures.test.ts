import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PICTURES, SCHEMES, srcSetOf, type PictureName } from './signInPictures';

/**
 * The sign-in page's pictures (#34), as files: copies of #30's crops of the README's demo board,
 * made for the widths the page draws them at, in the light and the dark the README has. These
 * read the files themselves, as `readme.test.ts` reads the README's, because a copy that is
 * missing is a picture that never loads and nothing else fails.
 */

const FOLDER = resolve(process.cwd(), 'src', 'shell', 'pictures');
const NAMES = Object.keys(PICTURES) as PictureName[];

/** A WebP's own width and height, from its header; null for anything that is not a WebP. */
function webpSize(bytes: Buffer): [number, number] | null {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }

  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
  if (chunk === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  if (chunk === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }

  return null;
}

describe('the sign-in page’s pictures', () => {
  it('has a copy of every picture at every width it offers, in both schemes, each a WebP of its crop', () => {
    for (const scheme of SCHEMES) {
      for (const name of NAMES) {
        const { width, height, widths } = PICTURES[name];

        for (const wide of widths) {
          const file = `${scheme}/${name}-${wide}.webp`;
          const size = webpSize(readFileSync(resolve(FOLDER, file)));

          // Scaled to the width with its height following, as images.mjs made each one.
          expect(size, file).toEqual([wide, Math.round((wide * height) / width)]);
        }
      }
    }
  });

  it('keeps nothing in its folder that the page does not offer, and never the wheel’s GIF', () => {
    // The GIF is 2,205 KB, eleven times the rest of the page, and the workshop left it out.
    const offered = SCHEMES.flatMap((scheme) =>
      NAMES.flatMap((name) => PICTURES[name].widths.map((wide) => `${scheme}/${name}-${wide}.webp`)));
    const kept = SCHEMES.flatMap((scheme) =>
      readdirSync(resolve(FOLDER, scheme)).map((file) => `${scheme}/${file}`));

    expect(kept.sort()).toEqual(offered.sort());
    expect(kept.filter((file) => !file.endsWith('.webp'))).toEqual([]);
  });

  it('offers each picture at its widths, in the scheme asked for', () => {
    expect(srcSetOf('dark', 'stats').split(', ').map((candidate) => candidate.replace(/^.*\//, ''))).toEqual([
      'stats-640.webp 640w',
      'stats-960.webp 960w',
      'stats-1280.webp 1280w',
    ]);
    expect(srcSetOf('light', 'hero-phone')).toMatch(/\/light\/hero-phone-320\.webp 320w$/);
    expect(srcSetOf('dark', 'stats')).not.toMatch(/\/light\//);
  });
});
