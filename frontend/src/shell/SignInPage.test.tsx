import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { SignInPage } from './SignInPage';
import { HOBBIES } from './hobbies';
import { whatItIs } from './whatItIs';
import { hobbyDefinition } from '../hobbies';
import { windowOfWidth } from '../test/media';
import { renderWithProviders } from '../test/render';

describe('SignInPage', () => {
  beforeEach(() => {
    renderWithProviders(<SignInPage />, { route: '/signin' });
  });

  it('names the app, as its heading', () => {
    // A share's Make your own sends a stranger here, and the page never said what it was the
    // way in to: HobbyTracker was the tab's title alone. Picked at #34's workshop, as the README
    // opens; Continue with Google already says what a press does.
    expect(screen.getByRole('heading', { level: 1, name: 'HobbyTracker' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /sign in/i })).not.toBeInTheDocument();
  });

  it('says what the app is for, naming every board that is built', () => {
    // From the hobby list as it is, so a board built later is a sentence that has to name it.
    const built = HOBBIES.filter((hobby) => hobby.ready).map((hobby) => hobbyDefinition(hobby.slug));

    expect(screen.getByText(whatItIs(built))).toBeInTheDocument();
    expect(screen.queryByText(/a game/)).not.toBeInTheDocument();
  });

  it('offers every provider as a link, not a button', () => {
    // The flow is a browser navigation to somebody else's site, answered with a 302 that fetch
    // cannot usefully follow. A link is what this is; a button would be a lie that holds right
    // up until somebody wires an onClick to it.
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/api/auth/google/start?returnUrl=%2Fboard',
      '/api/auth/discord/start?returnUrl=%2Fboard',
    ]);
  });

  it('names each provider, so the buttons are not two of the same word', () => {
    expect(screen.getByRole('link', { name: /google/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /discord/i })).toBeInTheDocument();
  });

  it("carries each provider's own mark, and keeps it out of the link's name", () => {
    // The mark is what makes these read as sign-in buttons rather than two links differing by a
    // word. It is decoration: the label already names the provider, so a mark that contributed
    // an accessible name would announce "Google Continue with Google" and stop matching the name
    // a person would say. `aria-hidden` is the app's convention for exactly that — the genre
    // stripe and the settings menu's radio dots both wear it.
    const links = screen.getAllByRole('link');

    expect(links.map((link) => link.querySelector('svg[aria-hidden="true"]') !== null)).toEqual([
      true,
      true,
    ]);
    expect(links.map((link) => link.textContent)).toEqual([
      'Continue with Google',
      'Continue with Discord',
    ]);
  });

  it('is the ordinary card when nothing was deleted', () => {
    expect(screen.queryByText(/deleted/i)).not.toBeInTheDocument();
  });
});

describe('SignInPage, its pictures (#34)', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('color-scheme');
    vi.unstubAllGlobals();
  });

  const pictures = () => [...document.querySelectorAll('img')];

  /** Every copy every picture offers, by the light or dark folder it is in. */
  const schemesOffered = () =>
    new Set(
      pictures().flatMap((img) =>
        img.srcset.split(', ').map((candidate) => /\/(light|dark)\//.exec(candidate)?.[1])),
    );

  it('shows the board, its journal and its Stats, each said in words', () => {
    renderWithProviders(<SignInPage />, { route: '/signin' });

    expect(screen.getByRole('img', { name: /^The games board, Backlog to a folded Dropped/ }))
      .toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Hollow Knight: Silksong’s journal/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Stats for 2026/ })).toBeInTheDocument();

    // The phone over the board's corner is the same board again, so it says nothing of its own.
    expect(pictures()).toHaveLength(4);
    expect(pictures().filter((img) => img.alt === '')).toHaveLength(1);
  });

  it('offers every picture as WebP copies by their widths, and never a GIF', () => {
    renderWithProviders(<SignInPage />, { route: '/signin' });

    for (const img of pictures()) {
      expect(img.srcset.split(', '), img.alt).not.toHaveLength(0);
      for (const candidate of img.srcset.split(', ')) {
        expect(candidate).toMatch(/\.webp \d+w$/);
      }
      expect(img.sizes, img.alt).not.toBe('');
    }
    expect(document.body.innerHTML).not.toMatch(/\.gif/);
  });

  it('draws the light pictures where the theme is light', () => {
    renderWithProviders(<SignInPage />, { route: '/signin' });

    expect(schemesOffered()).toEqual(new Set(['light']));
  });

  it('draws the dark pictures where the theme is dark, on a light device too', () => {
    // The theme's light or dark and never the device's: Dusk on a light phone is dark.
    windowOfWidth(1440, { dark: false });
    document.documentElement.style.setProperty('color-scheme', 'dark');
    renderWithProviders(<SignInPage />, { route: '/signin' });

    expect(schemesOffered()).toEqual(new Set(['dark']));
  });
});

describe('SignInPage, reached from a page that needs a session', () => {
  const hrefs = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'));

  it('sends each provider back to the address the gate turned away', () => {
    renderWithProviders(<SignInPage />, {
      route: '/signin',
      routeState: { returnTo: '/board/movies/stats/2026' },
    });

    expect(hrefs()).toEqual([
      '/api/auth/google/start?returnUrl=%2Fboard%2Fmovies%2Fstats%2F2026',
      '/api/auth/discord/start?returnUrl=%2Fboard%2Fmovies%2Fstats%2F2026',
    ]);
  });

  it('takes no address that is not a path on this site, and opens the board that opens first', () => {
    // Router state is whatever a navigation sent, so it is checked rather than trusted. The
    // server refuses any of these with a 400 (AuthController.Start's IsLocalUrl), so a link
    // carrying one is a link that cannot sign anybody in.
    for (const returnTo of ['https://evil.example/board', '//evil.example/board', '/\\evil.example', 'board', 42]) {
      const { unmount } = renderWithProviders(<SignInPage />, {
        route: '/signin',
        routeState: { returnTo },
      });

      expect(hrefs(), String(returnTo)).toEqual([
        '/api/auth/google/start?returnUrl=%2Fboard',
        '/api/auth/discord/start?returnUrl=%2Fboard',
      ]);
      unmount();
    }
  });
});

describe('SignInPage, after an account is deleted', () => {
  beforeEach(() => {
    renderWithProviders(<SignInPage />, { route: '/signin', routeState: { accountDeleted: true } });
  });

  it('says the account is gone, in the heading', () => {
    // Straight after something that cannot be undone, whether it worked is the question on
    // your mind, and the heading is where the answer goes. Picked from renders on 4 October 2026.
    expect(screen.getByRole('heading', { level: 1, name: 'Account deleted' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'HobbyTracker' })).not.toBeInTheDocument();
  });

  it('says what signing in again does now', () => {
    expect(
      screen.getByText(
        'Everything on your boards went with it. Signing in again starts a new, empty account.',
      ),
    ).toBeInTheDocument();
  });

  it('puts the keyboard on the heading, so it is the first thing read', () => {
    // The board the delete came from has gone from under the focus, which would otherwise be
    // left on the document with nothing announced.
    expect(screen.getByRole('heading', { level: 1, name: 'Account deleted' })).toHaveFocus();
  });

  it('still offers both providers', () => {
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Continue with Google',
      'Continue with Discord',
    ]);
  });

  it('is the card alone, with no picture', () => {
    // Picked at #34's workshop: straight after a delete the question is whether it worked, and
    // the pictures are for somebody who has not signed up yet.
    expect(document.querySelectorAll('img')).toHaveLength(0);
  });
});
