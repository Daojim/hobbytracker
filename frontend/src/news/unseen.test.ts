import { describe, expect, it } from 'vitest';
import type { Change } from './changelog';
import { NEWEST, dayOf, unseen } from './unseen';
import { CHANGES } from './changelog';

/**
 * What is new to an account, by the newest entry it has seen (#36). The header's cases show the
 * offer; these hold the rule under it, which one of them cannot: a first visit's marker is
 * written at once, so a rule that offered a new account everything would only flash.
 */

const change = (slug: string): Change => ({ slug, heading: slug, sentence: 'Said.', history: 'It.' });
const changes = ['2026-11-14-a', '2026-11-20-b', '2026-11-20-c', '2026-12-04-d'].map(change);
const slugs = (list: readonly Change[]) => list.map((each) => each.slug);

describe('unseen', () => {
  it('is every entry after the newest seen, newest first', () => {
    expect(slugs(unseen('2026-11-20-b', changes))).toEqual(['2026-12-04-d', '2026-11-20-c']);
  });

  it('is nothing once the newest has been seen', () => {
    expect(unseen('2026-12-04-d', changes)).toEqual([]);
  });

  it('is nothing for an account shown nothing yet, whose first visit keeps the newest as seen', () => {
    expect(unseen(null, changes)).toEqual([]);
  });

  it('is nothing for a slug no entry has, rather than everything', () => {
    // Written by a page built after this one, or an entry renamed: this page cannot say what is
    // newer, so it says nothing.
    expect(unseen('2027-01-01-later', changes)).toEqual([]);
  });

  it('reads the app’s own changelog unless handed another', () => {
    expect(slugs(unseen(CHANGES.at(-2)!.slug))).toEqual([NEWEST]);
  });
});

describe('dayOf', () => {
  it('is the day an entry’s slug begins with', () => {
    expect(dayOf(change('2026-12-03-calendar-month'))).toBe('2026-12-03');
  });
});
