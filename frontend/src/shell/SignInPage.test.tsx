import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { SignInPage } from './SignInPage';
import { HOBBIES } from './hobbies';
import { whatItIs } from './whatItIs';
import { hobbyDefinition } from '../hobbies';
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
});
