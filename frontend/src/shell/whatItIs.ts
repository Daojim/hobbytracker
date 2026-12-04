import type { HobbyDefinition } from '../hobbies';
import { spoken } from '../lib/spoken';

/**
 * What HobbyTracker is, said on the sign-in page (#34): the README's first line.
 *
 * The page is the only one a stranger reaches, and the one a share's *Make your own* sends them
 * to, so it says what the app is before it asks anybody to sign in. It said *a game* while four
 * hobbies were live.
 *
 * Its nouns are the built boards' own words in the plural, `titleNoun(2)`, in the nav's order, so
 * a fifth board joins the sentence by being built and nothing here changes. Handed the boards
 * rather than reading the hobby list itself, so a test can hand it one that is not built yet.
 */
export function whatItIs(boards: readonly Pick<HobbyDefinition, 'titleNoun'>[]): string {
  const nouns = spoken(boards.map((board) => board.titleNoun(2)));

  return `A journal for the ${nouns} you get through: a board for where each one is, and a journal for what you thought of it.`;
}
