import { describe, expect, it } from 'vitest';
import { hobbyDefinition } from '../hobbies';
import { HOBBIES } from './hobbies';
import { whatItIs } from './whatItIs';

/**
 * What the sign-in page says the app is (#34): the README's first line, its nouns the boards that
 * are built. Handed the boards, so a board that is not built yet can be handed in.
 */
const built = HOBBIES.filter((hobby) => hobby.ready).map((hobby) => hobbyDefinition(hobby.slug));
const books = { titleNoun: (count: number) => (count === 1 ? 'book' : 'books') };

describe('whatItIs', () => {
  it('names every board that is built, in its own word, as the README’s first line does', () => {
    expect(whatItIs(built)).toBe(
      'A journal for the games, films, shows and anime you get through: a board for where each one '
        + 'is, and a journal for what you thought of it.',
    );
  });

  it('takes a fifth board in by itself, once it is built', () => {
    // The sentence a hard-coded page would still say, a board short.
    expect(whatItIs([...built, books])).toBe(
      'A journal for the games, films, shows, anime and books you get through: a board for where '
        + 'each one is, and a journal for what you thought of it.',
    );
  });

  it('says two boards with an and between them, and one alone as itself', () => {
    expect(whatItIs(built.slice(0, 2))).toMatch(/^A journal for the games and films you get/);
    expect(whatItIs(built.slice(0, 1))).toMatch(/^A journal for the games you get through: /);
  });
});
