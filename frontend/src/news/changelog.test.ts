import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHANGES } from './changelog';

/**
 * The app's changelog, held to docs/history.md (#36).
 *
 * Two files say what shipped, for two readers: docs/history.md for somebody reading the
 * repository, every phase and feature in the order it shipped, and changelog.ts for somebody using
 * the app, an entry in its own words for each change they would notice. Nothing fails when one
 * gains an entry the other never hears of: the app says nothing of a change, or history.md tells a
 * reader of one the app never mentioned. So each names the other, and these read both, as
 * readme.test.ts reads the README.
 *
 * An app entry names its history.md entry by that entry's first sentence. A history.md entry
 * names its app entries at its end, *In the app:* and each slug, or says it has none, as the
 * README's has. Every entry from #23's on, the first of the month the changelog starts with.
 */

const REPO = resolve(process.cwd(), '..');
const historyText = () =>
  readFileSync(resolve(REPO, 'docs', 'history.md'), 'utf8').replaceAll('\r\n', '\n');

/** The first history.md entry that has to name its entries in the app. */
const FIRST = 'Hiding a game from Discover.';

/**
 * Every entry history.md says shipped, its lines joined, in the file's order. An entry is a
 * `- [x]` line and the lines indented under it; `- [ ]` is a plan, never an entry.
 */
function shipped(): string[] {
  const entries: { done: boolean; text: string }[] = [];
  let current: { done: boolean; text: string } | null = null;

  for (const line of historyText().split('\n')) {
    const bullet = /^- \[([ x])\] (.*)$/.exec(line);
    if (bullet !== null) {
      current = { done: bullet[1] === 'x', text: bullet[2]! };
      entries.push(current);
    } else if (current !== null && /^\s+\S/.test(line)) {
      current.text += ` ${line.trim()}`;
    } else {
      current = null;
    }
  }

  return entries.filter((entry) => entry.done).map((entry) => entry.text);
}

/** The history.md entries that name theirs, from #23's on. */
function naming(): string[] {
  const entries = shipped();
  const from = entries.findIndex((entry) => entry.startsWith(`${FIRST} `));

  // Found, or every case below would pass over nothing.
  expect(from, `history.md has no entry beginning "${FIRST}"`).toBeGreaterThanOrEqual(0);
  return entries.slice(from);
}

/**
 * What a history.md entry says of the app: the slugs of its entries there, `none`, or undefined
 * when it says neither, or says it twice, or says something after the slugs that is not a slug.
 */
function inTheApp(entry: string): string[] | 'none' | undefined {
  const said = entry.split('In the app: ');
  if (said.length !== 2) {
    return undefined;
  }

  const tail = said[1]!;
  if (/^none\b/.test(tail)) {
    return 'none';
  }

  const slugs = [...tail.matchAll(/`([^`]+)`/g)].map(([, slug]) => slug!);
  const rest = tail.replaceAll(/`[^`]+`/g, '').replaceAll(/,|\band\b|\s/g, '');
  return slugs.length > 0 && rest === '' ? slugs : undefined;
}

/** The index in history.md's shipped entries of the one an app entry names. */
function entryFor(history: string, entries: string[]): number[] {
  return entries.flatMap((entry, index) =>
    entry === history || entry.startsWith(`${history} `) ? [index] : [],
  );
}

describe('the changelog', () => {
  it('has entries', () => {
    expect(CHANGES.length).toBeGreaterThan(0);
  });

  it('names every entry by its day and a name, once each', () => {
    const slugs = CHANGES.map((change) => change.slug);

    for (const slug of slugs) {
      expect(slug).toMatch(/^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/);

      // A day there is: 2026-11-31 would read as 1 December to a Date and to nobody else.
      const day = slug.slice(0, 10);
      expect(new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10), slug).toBe(day);
    }

    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('runs oldest first, so an entry newer than another is later in the file', () => {
    const days = CHANGES.map((change) => change.slug.slice(0, 10));

    expect(days).toEqual([...days].sort());
  });

  it('gives every entry a heading and one sentence, its italics closed', () => {
    for (const change of CHANGES) {
      expect(change.heading.trim(), change.slug).not.toBe('');
      expect(change.heading, change.slug).not.toMatch(/\.$/);
      expect(change.sentence, change.slug).toMatch(/^\S.*\.$/);

      // *Words* between asterisks are a control's name, in italics: an odd one out would be drawn.
      expect((change.sentence.match(/\*/g) ?? []).length % 2, change.slug).toBe(0);
    }
  });

  it('names a docs/history.md entry for every entry, which names it back', () => {
    const entries = shipped();

    for (const change of CHANGES) {
      expect(change.history, change.slug).toMatch(/[.?!]$/);

      const found = entryFor(change.history, entries);
      expect(found, `${change.slug} names "${change.history}", which history.md has once`).toHaveLength(1);

      const named = inTheApp(entries[found[0]!]!);
      expect(Array.isArray(named) ? named : [], `"${change.history}" names ${change.slug} in the app`).toContain(change.slug);
    }
  });

  it('has every docs/history.md entry from #23’s on name its entries in the app, or say none', () => {
    for (const entry of naming()) {
      const named = inTheApp(entry);
      expect(named, `"${entry.slice(0, 60)}…" says In the app: and its slugs, or none`).toBeDefined();

      if (named === 'none' || named === undefined) {
        continue;
      }

      for (const slug of named) {
        const change = CHANGES.find((each) => each.slug === slug);
        expect(change, `"${entry.slice(0, 60)}…" names ${slug}, which the changelog has`).toBeDefined();
        expect(entry.startsWith(`${change!.history} `), `${slug} names "${entry.slice(0, 60)}…" back`).toBe(true);
      }
    }
  });

  it('keeps its entries in docs/history.md’s order', () => {
    const entries = shipped();
    const order = CHANGES.map((change) => entryFor(change.history, entries)[0] ?? -1);

    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});
