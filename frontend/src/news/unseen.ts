import { CHANGES, type Change } from './changelog';

/** The newest entry's slug: what an account has seen everything up to, once it has seen it. */
export const NEWEST = CHANGES.at(-1)!.slug;

/** An entry's day, which its slug begins with: `2026-12-03`. A day, never an instant. */
export function dayOf(change: Change): string {
  return change.slug.slice(0, 10);
}

/**
 * What is new to an account whose newest entry seen is `seen`: every entry after it, newest
 * first.
 *
 * **Nothing for null**, an account the app has shown nothing yet: everything the app ever gained
 * is not news to somebody who just arrived, so its first visit keeps the newest as seen instead.
 * **Nothing for a slug no entry has**: one written by a page built after this one, or an entry
 * renamed, which is why a slug is kept for good once shipped. Either way this page cannot say
 * what is newer, so it says nothing, rather than everything.
 */
export function unseen(seen: string | null, changes: readonly Change[] = CHANGES): Change[] {
  if (seen === null) {
    return [];
  }

  const at = changes.findIndex((change) => change.slug === seen);
  return at === -1 ? [] : changes.slice(at + 1).reverse();
}
