import { afterEach, describe, expect, it, vi } from 'vitest';
import { setOpeningBoard } from './shell/openingBoard';
import { act, screen, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { sessionKey } from './api/auth';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { BackButton, renderWithProviders } from './test/render';
import { boardServer, libraryItem } from './test/library';
import { gameDetail, journalServer } from './test/games';
import {
  authServer,
  seenServer,
  signOutServer,
  someoneWhoSaw,
  watchForgetting,
} from './test/auth';
import { windowOfWidth } from './test/media';
import { CHANGES } from './news/changelog';
import { TOKEN, sharedServer } from './test/share';

/**
 * The routes, and the gate in front of them.
 *
 * App.tsx had no test at all before this: the /search redirect was unpinned, and there was
 * nothing to gate. Both are here now, because a gate that lets the wrong person through is not
 * the kind of thing to find out about from a browser.
 */
describe('App', () => {
  it('sends somebody signed out to sign in rather than to an error', () => {
    // The board would answer 401 for every column, and every column would paint its own red
    // message. Being asked to sign in is the honest reading of that, and the only useful one.
    boardServer();
    authServer(null);

    renderWithProviders(<App />, { route: '/board' });

    return waitFor(() =>
      expect(screen.getByRole('link', { name: 'Continue with Google' })).toBeInTheDocument(),
    );
  });

  it('shows the board to somebody signed in', async () => {
    boardServer({ years: [2026] });
    authServer();

    renderWithProviders(<App />, { route: '/board' });

    expect(await screen.findByRole('heading', { level: 2, name: 'Backlog 0' })).toBeInTheDocument();
  });

  it('opens a share with nobody signed in, and never asks who is', async () => {
    // A share is the one board outside the gate. Its fixture serves no /api/auth/me, so a share
    // page that asked who was signed in would fail on an unhandled request.
    sharedServer({ years: [2026] });

    renderWithProviders(<App />, { route: `/share/${TOKEN}` });

    expect(await screen.findByRole('banner')).toHaveTextContent('A board shared from HobbyTracker.');
    expect(screen.queryByRole('link', { name: 'Continue with Google' })).not.toBeInTheDocument();
  });

  it('does not flash the sign-in screen while it is still asking', () => {
    // The answer takes a request, and guessing "signed out" in the meantime would throw a
    // signed-in person onto a sign-in screen on every reload.
    boardServer();
    authServer();

    renderWithProviders(<App />, { route: '/board' });

    expect(screen.queryByRole('link', { name: 'Continue with Google' })).not.toBeInTheDocument();
  });

  it('keeps the board it goes back to, because closing a drawer is not a reload', async () => {
    // The journal drawer's openness is a history entry, so closing it is a navigation through
    // these very routes — and a navigation that remounted the page would take the per-column
    // sort, the chosen year and the open Dropped well with it, which is a reload nobody asked
    // for. The entry carries the same path precisely so the router matches the same route and
    // React reconciles rather than rebuilding. Checked by reintroducing the fault: keying this
    // route's element on the location fails this test and nothing else in the suite.
    boardServer({ columns: { Backlog: [libraryItem({ mediaId: 3003, title: 'Celeste' })] } });
    journalServer({ detail: gameDetail({ title: 'Celeste' }) });
    authServer();

    renderWithProviders(
      <>
        <App />
        <BackButton />
      </>,
      { route: '/board' },
    );

    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Backlog order' }),
      'title',
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Celeste' }));
    await userEvent.click(screen.getByRole('button', { name: 'go back' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Backlog order' })).toHaveValue('title');
  });

  it('takes a hobby in the address, and gives the games board its own', async () => {
    // The board was a bare /board while games were the only hobby. A second one makes the slug
    // part of the address rather than something the page decides for itself, and the redirect
    // that keeps /board working is what leaves every bookmark, every spec and signInUrl's
    // default landing somewhere.
    boardServer({ years: [2026] });
    authServer();

    renderWithProviders(<App />, { route: '/board/games' });

    expect(await screen.findByRole('heading', { level: 2, name: 'Backlog 0' })).toBeInTheDocument();
  });

  it('sends a hobby nobody has built yet to the one that exists', async () => {
    // `books` is a real slug — it is in hobby_lu and the API answers it — so what this prevents
    // is not a 404. It is an empty four-column board that reads as broken rather than as
    // unbuilt, which is the reasoning that already leaves the nav's two unready hobbies as
    // plain text rather than as links to somewhere disappointing.
    //
    // It said `tv` until the day television shipped and `anime` until the day anime did, which
    // is the one way this test can go wrong: it does not fail when the flag flips, it passes
    // for the wrong reason, because the board it redirects *from* now exists and the redirect
    // it asserts no longer happens. Twice now. Move it again when books ship.
    boardServer({ years: [2026] });
    authServer();

    renderWithProviders(<App />, { route: '/board/books' });

    expect(await screen.findByRole('heading', { level: 2, name: 'Backlog 0' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page');
  });

  it('sends a slug that is not a hobby at all to the games board', async () => {
    boardServer({ years: [2026] });
    authServer();

    renderWithProviders(<App />, { route: '/board/underwater-basket-weaving' });

    expect(await screen.findByRole('heading', { level: 2, name: 'Backlog 0' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page');
  });

  it('still lands the old search address on the board', async () => {
    boardServer();
    authServer();

    renderWithProviders(<App />, { route: '/search' });

    expect(await screen.findByRole('heading', { level: 2, name: 'Backlog 0' })).toBeInTheDocument();
  });

  it('writes every date on the board day first the moment Settings says so', async () => {
    // Dates as *8 Oct 2026* (#27). The formatters read the order as they write, and the app
    // hears it, so a card already on the board says it the new way without a reload.
    boardServer({
      columns: {
        Backlog: [libraryItem({ title: 'Celeste', lastActivity: '2026-03-03T17:00:00Z' })],
      },
    });
    authServer();
    try {
      renderWithProviders(<App />, { route: '/board/games' });
      expect(await screen.findByText('Mar 3, 2026')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
      await userEvent.click(screen.getByRole('radio', { name: '8 Oct 2026' }));

      expect(screen.getByText('3 Mar 2026')).toBeInTheDocument();
      expect(screen.queryByText('Mar 3, 2026')).not.toBeInTheDocument();
    } finally {
      localStorage.clear();
    }
  });

  describe('where signing in lands (#34)', () => {
    const providerLinks = () =>
      ['Continue with Google', 'Continue with Discord'].map((name) =>
        screen.getByRole('link', { name }).getAttribute('href'));

    it('is where you were going when the gate turned you away', async () => {
      // A share's *Make your own* on a films board, or a session that ended on a Stats page:
      // signing in used to land everybody on the board that opens first, so a visitor from a
      // films share signed up onto an empty games board.
      boardServer({ hobby: 'movies' });
      authServer(null);

      renderWithProviders(<App />, { route: '/board/movies/stats/2026' });

      await screen.findByRole('link', { name: 'Continue with Google' });
      expect(providerLinks()).toEqual([
        '/api/auth/google/start?returnUrl=%2Fboard%2Fmovies%2Fstats%2F2026',
        '/api/auth/discord/start?returnUrl=%2Fboard%2Fmovies%2Fstats%2F2026',
      ]);
    });

    it('is the board that opens first after signing out, as after a delete', async () => {
      // Signing out is leaving, not being turned away: back to the page with no address, so
      // signing in again opens the board that opens first, as /signin typed or bookmarked does.
      boardServer({ hobby: 'movies', years: [2026] });
      signOutServer();

      renderWithProviders(<App />, { route: '/board/movies' });
      await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

      await screen.findByRole('link', { name: 'Continue with Google' });
      expect(providerLinks()).toEqual([
        '/api/auth/google/start?returnUrl=%2Fboard',
        '/api/auth/discord/start?returnUrl=%2Fboard',
      ]);
    });
  });

  describe('forgetting who was signed in', () => {
    it('waits for the sign-in page to be drawn after signing out', async () => {
      // The way to the sign-in page is a navigation, which the router hands React as a
      // transition, and a render can be put ahead of a transition. Forgotten any sooner, the
      // session reached the gate first, on the board being left, and the gate turned the board
      // away with its address: the case above, red 14 of 20 run alone at #37's build, and on
      // 6 December 2026 0 of 20 on an idle machine and 7 of 20 with every core but one busy.
      // This case holds the order, which no count of runs can.
      boardServer({ hobby: 'movies', years: [2026] });
      signOutServer();
      const { queryClient } = renderWithProviders(<App />, { route: '/board/movies' });
      const drawnWhenForgotten = watchForgetting(
        queryClient,
        () => screen.queryByRole('link', { name: 'Continue with Google' }) !== null,
      );

      await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

      await waitFor(() => expect(drawnWhenForgotten()).toBe(true));
    });

    it('does not happen when the gate sends somebody to sign in', async () => {
      // Only leaving says to forget. A visitor that a share's *Make your own* sends through the
      // gate keeps what the cache holds, the share among it, for a Back press to draw at once.
      boardServer();
      authServer(null);
      const { queryClient } = renderWithProviders(<App />, {
        route: '/board/games',
        keepsCache: true,
      });
      queryClient.setQueryData(['held', 'meanwhile'], 'kept');

      await screen.findByRole('link', { name: 'Continue with Google' });

      expect(queryClient.getQueryData(['held', 'meanwhile'])).toBe('kept');
    });
  });

  describe('the board chosen to open first', () => {
    afterEach(() => localStorage.clear());

    // `/`, `/board` and `/search`, each of which named the games board until #27. A board's own
    // address still opens that board, whichever is chosen.
    for (const route of ['/', '/board', '/search']) {
      it(`is where ${route} lands`, async () => {
        setOpeningBoard('anime');
        boardServer({ hobby: 'anime' });
        authServer();

        renderWithProviders(<App />, { route });

        expect(await screen.findByRole('heading', { level: 2, name: 'Backlog 0' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Anime' })).toHaveAttribute('aria-current', 'page');
      });
    }

    it('leaves a board’s own address alone', async () => {
      setOpeningBoard('anime');
      boardServer({ hobby: 'movies' });
      authServer();

      renderWithProviders(<App />, { route: '/board/movies' });

      expect(await screen.findByRole('heading', { level: 2, name: 'Backlog 0' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Movies' })).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('what is new (#36)', () => {
    // Somebody signed in with the newest entry unseen. Its words speak to whoever is signed in,
    // and neither page below draws the header, which is where they live.
    const unseen = someoneWhoSaw(CHANGES.at(-2)!.slug);
    const said = () => screen.queryByText(/what’s new/i);

    /**
     * The session, as an answer in hand. Both pages are drawn before an answer could arrive, so
     * without this a page that did offer what is new would not have yet when it was looked at.
     * The cache tells whatever reads it on the next task, not at once, so that task runs too.
     */
    const answered = (queryClient: QueryClient) =>
      act(async () => {
        queryClient.setQueryData(sessionKey, unseen);
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

    afterEach(() => vi.unstubAllGlobals());

    it('is offered on the board, so the pages below could show it if they drew it', async () => {
      boardServer({ years: [2026] });
      authServer(unseen);
      seenServer();

      renderWithProviders(<App />, { route: '/board' });

      expect(await screen.findByRole('button', { name: 'What’s new' })).toBeInTheDocument();
    });

    for (const width of [1440, 390]) {
      it(`is never on a share, at ${width}`, async () => {
        windowOfWidth(width);
        sharedServer({ years: [2026] });
        authServer(unseen);
        seenServer();

        const { queryClient } = renderWithProviders(<App />, { route: `/share/${TOKEN}` });
        expect(await screen.findByRole('banner')).toHaveTextContent('A board shared from HobbyTracker.');
        await answered(queryClient);

        expect(said()).not.toBeInTheDocument();
      });

      it(`is never on the sign-in page, at ${width}`, async () => {
        windowOfWidth(width);
        authServer(unseen);
        seenServer();

        const { queryClient } = renderWithProviders(<App />, { route: '/signin' });
        expect(await screen.findByRole('link', { name: 'Continue with Google' })).toBeInTheDocument();
        await answered(queryClient);

        expect(said()).not.toBeInTheDocument();
      });
    }
  });
});
