/**
 * What changed in each update, in the app's own words: the changelog the app ships with (#36).
 *
 * **Beside docs/history.md, not made from it**, the workshop's pick. That file is for somebody
 * reading the repository, every phase and feature in the order it shipped, and holds entries a
 * person using the app could never see, the README's among them; this one is for the person
 * using it, an entry for each change they would notice: something new, a look changed, or a fix
 * to something they could have met. Each names its history.md entry by that entry's first
 * sentence, and history.md names it back, which `changelog.test.ts` holds.
 *
 * **Oldest first, so an entry newer than another is later in the file.** No version numbers: each
 * entry is its own version, and the newest one a person has seen is kept on their account
 * (`users.seen_change`), so whatever comes after it is what is new to them.
 *
 * **A slug is kept for good once shipped.** It is the marker, so an entry renamed reads to
 * everybody who had seen it as one they never saw, and a marker naming no entry shows nothing at
 * all. The migration that brought the marker set every account already there at #34's, so each
 * of them is shown #36's once; the backend's test reads this file to hold that.
 */
export interface Change {
  /**
   * The day it deployed and a name, `2026-12-03-calendar-month`. Two on one day are in the order
   * they deployed, which is the file's.
   */
  slug: string;

  /** What changed, as its heading: *The calendar, a month at a time*. */
  heading: string;

  /**
   * One sentence saying it, to the person using the app. *Words between asterisks* are the
   * names of controls, drawn in italics.
   */
  sentence: string;

  /** The docs/history.md entry it belongs to, by that entry's first sentence. */
  history: string;
}

export const CHANGES: readonly Change[] = [
  {
    slug: '2026-11-14-hide-from-discover',
    heading: 'Hide a game from Discover',
    sentence: 'The eye on a Discover cover hides that game from every list for good.',
    history: 'Hiding a game from Discover.',
  },
  {
    slug: '2026-11-14-finished-long-ago',
    heading: 'A game finished long ago',
    sentence:
      'The ✓ on a search result asks *When did you finish it?*: a year, today, or *I don’t remember*.',
    history: 'A game finished long ago.',
  },
  {
    slug: '2026-11-20-journal-from-stats',
    heading: 'A journal from the Stats page',
    sentence: 'On Stats, a finished game’s cover, or its row under a rating, opens its journal.',
    history: 'A journal from the Stats page.',
  },
  {
    slug: '2026-11-21-picker-roomier',
    heading: 'A roomier picker',
    sentence: '*Pick* opens in the middle of the screen on a desktop, with a bigger wheel.',
    history: 'The picker, roomier.',
  },
  {
    slug: '2026-11-21-settings-rearranged',
    heading: 'Settings, rearranged',
    sentence:
      'The themes moved to the palette in the header, and Settings opens behind the gear beside it.',
    history: 'Settings, rearranged.',
  },
  {
    slug: '2026-11-22-theme-of-your-own',
    heading: 'A theme of your own',
    sentence:
      '*Make your own…* under the palette makes a theme from three colours: the ground, the card and the accent.',
    history: 'A theme of your own.',
  },
  {
    slug: '2026-11-22-collapse-a-column',
    heading: 'Collapse a column',
    sentence:
      'The arrow before a column’s heading folds its cards away and keeps its header, hours and sort.',
    history: 'Collapsing a column.',
  },
  {
    slug: '2026-11-27-bottom-bar',
    heading: 'The installed app’s bottom bar wears your theme',
    sentence:
      'On an Android phone, the app installed from Chrome now paints the bar along the bottom in your theme.',
    history: "The installed app's bottom bar.",
  },
  {
    slug: '2026-11-28-load-more',
    heading: 'Load more, on a long column',
    sentence: 'A column past a hundred titles has *Load more* under it, which brings the next hundred.',
    history: "A column's Load more.",
  },
  {
    slug: '2026-11-28-queue',
    heading: 'A queue for adding many games',
    sentence:
      '*Open your queue*, under the search box, takes a list of games pasted one a line and adds them to the board together.',
    history: 'A queue for adding many games at once.',
  },
  {
    slug: '2026-12-03-calendar-month',
    heading: 'The calendar, a month at a time',
    sentence: 'Press *Month* at the end of *Coming soon*’s heading to see each release on its day.',
    history: 'The release calendar a month at a time.',
  },
  {
    slug: '2026-12-04-sign-in-page',
    heading: 'A sign-in page that says what this is',
    sentence:
      'The sign-in page now says what HobbyTracker is, beside pictures of the board, the journal and Stats.',
    history: 'A sign-in page that says what the app is.',
  },
  {
    slug: '2026-12-05-whats-new',
    heading: 'What changed, after each update',
    sentence:
      'HobbyTracker now tells you what changed, once, the next time you open it after an update.',
    history: "What's new, after a deploy.",
  },
  {
    slug: '2026-12-06-moving-several-cards',
    heading: 'Move several cards at once',
    sentence:
      '*Select* in a column’s header puts a box on each of its cards, and the bar along the bottom moves the ones you tick to another column together.',
    history: 'Moving several cards at once.',
  },
  {
    slug: '2026-12-12-beta-before-release',
    heading: 'A game in beta waits for its release',
    sentence:
      'A game in alpha or beta with its release still to come now stays on *Coming soon*, and a search offers *Add to calendar* for it.',
    history: 'A beta before its release.',
  },
  {
    slug: '2026-12-12-sign-up-closed',
    heading: 'Sign-up is closed for now',
    sentence:
      'Nobody new can make an account unless sign-up is opened for them, and yours works as it always has.',
    history: 'Closing sign-up.',
  },
];
