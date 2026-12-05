import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppHeader } from '../shell/AppHeader';
import { formatDayShort } from '../lib/release';
import { setDateOrder } from '../lib/time';
import { authServer, seenServer, someoneWhoSaw } from '../test/auth';
import { hiddenServer } from '../test/games';
import { windowOfWidth } from '../test/media';
import { renderWithProviders } from '../test/render';
import { server } from '../test/server';
import { shareServer } from '../test/share';
import { reloader } from './behind';
import { CHANGES, type Change } from './changelog';

/**
 * What is new, in the header (#36): the word *What's new* at the header's top right from 768px,
 * opening the entries newer than the account's marker in a panel under its right edge, and on a
 * phone, where the top right has no room, a line under the header opening them in place.
 *
 * Seen when opened, the workshop's pick: whatever is offered stays, visit after visit, until it is
 * pressed, and once opened the newest entry is kept as seen and the offer goes when it shuts. A
 * first visit, an account the app has shown nothing, shows nothing and keeps the newest as seen.
 */

const newest = CHANGES.at(-1)!;
const second = CHANGES.at(-2)!;
const third = CHANGES.at(-3)!;

const word = () => screen.queryByRole('button', { name: 'What’s new' });
const panel = () => screen.getByRole('region', { name: 'What’s new' });
const headings = (within_: HTMLElement) =>
  within(within_).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);

/** The header over the games board, signed in as somebody who saw the changelog up to `slug`. */
function renderHeader(slug: string | null) {
  authServer(someoneWhoSaw(slug));
  const written = seenServer();
  renderWithProviders(<AppHeader title="HobbyTracker" hobby="games" />);
  return written;
}

/** The header has heard who is signed in: Sign out is drawn from the same answer. */
const signedIn = () => screen.findByRole('button', { name: 'Sign out' });

/** One entry as the panel draws it, found by its heading. */
const entry = (change: Change) =>
  screen.getByRole('heading', { level: 3, name: change.heading }).closest('article')!;

beforeEach(() => {
  // Settings asks after the board's share link and Discover's hidden games as it opens.
  shareServer();
  hiddenServer();
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('what is new, in the header', () => {
  it('says nothing when every entry has been seen, and writes nothing', async () => {
    const written = renderHeader(newest.slug);
    await signedIn();

    expect(word()).not.toBeInTheDocument();
    expect(written).toEqual([]);
  });

  it('offers the word when an entry is newer than the newest seen, and keeps nothing as seen until it is pressed', async () => {
    const written = renderHeader(second.slug);

    const offered = await screen.findByRole('button', { name: 'What’s new' });
    expect(offered).toHaveAttribute('aria-expanded', 'false');
    expect(written).toEqual([]);
  });

  it('opens the entries newer than the newest seen, newest first, and nothing older', async () => {
    renderHeader(third.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    expect(headings(panel())).toEqual([newest.heading, second.heading]);
    expect(word()).toHaveAttribute('aria-expanded', 'true');
  });

  it('gives each entry its day, as the board writes a day, and its sentence', async () => {
    renderHeader(second.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    expect(entry(newest)).toHaveTextContent(formatDayShort(newest.slug.slice(0, 10)));
    expect(entry(newest)).toHaveTextContent(newest.sentence.replaceAll('*', ''));
  });

  it('writes the day day first when Settings says so', async () => {
    setDateOrder('day');
    renderHeader(second.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    // 5 Dec where the board's default says Dec 5, with the year after it once it is not this one.
    const day = new Date(`${newest.slug.slice(0, 10)}T00:00:00Z`);
    const month = day.toLocaleString('en', { month: 'short', timeZone: 'UTC' });
    expect(entry(newest).querySelector('time')).toHaveTextContent(
      new RegExp(`^${day.getUTCDate()} ${month}( \\d{4})?$`),
    );
  });

  it('draws a control’s name in a sentence in italics', async () => {
    const month = CHANGES.findIndex((change) => change.slug === '2026-12-03-calendar-month');
    renderHeader(CHANGES[month - 1]!.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    const calendar = entry(CHANGES[month]!);
    expect(within(calendar).getByText('Month', { selector: 'em' })).toBeInTheDocument();
    expect(within(calendar).getByText('Coming soon', { selector: 'em' })).toBeInTheDocument();
    expect(calendar).not.toHaveTextContent('*');
  });

  it('says where every entry is kept', async () => {
    renderHeader(second.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    expect(panel()).toHaveTextContent('Every entry is in Settings, under What’s new.');
  });

  it('keeps the newest as seen once opened, and the word goes when the panel shuts', async () => {
    const written = renderHeader(third.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    await waitFor(() => expect(written).toEqual([newest.slug]));
    expect(word()).toBeInTheDocument();

    await userEvent.click(within(panel()).getByRole('button', { name: 'Close' }));

    expect(word()).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'What’s new' })).not.toBeInTheDocument();
  });

  it('shuts on Escape and hands the keyboard to Settings, which keeps every entry', async () => {
    renderHeader(second.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('region', { name: 'What’s new' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveFocus();
  });

  it('shuts on a press anywhere else, as the palette’s list does', async () => {
    renderHeader(second.slug);
    await userEvent.click(await screen.findByRole('button', { name: 'What’s new' }));

    await userEvent.click(screen.getByRole('heading', { level: 1 }));

    expect(screen.queryByRole('region', { name: 'What’s new' })).not.toBeInTheDocument();
    expect(word()).not.toBeInTheDocument();
  });

  it('goes once every entry has been read in Settings, which shows the newest first', async () => {
    const written = renderHeader(second.slug);
    await screen.findByRole('button', { name: 'What’s new' });

    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Settings' })).getByRole('button', { name: 'What’s new' }));
    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(written).toEqual([newest.slug]));
    expect(word()).not.toBeInTheDocument();
  });

  it('shows a first visit nothing, and keeps the newest as seen', async () => {
    const written = renderHeader(null);
    await signedIn();

    await waitFor(() => expect(written).toEqual([newest.slug]));
    expect(word()).not.toBeInTheDocument();
  });

  it('shows nothing for a marker naming no entry, and writes nothing over it', async () => {
    // A slug a later build wrote, read by a page from before it, or one renamed: either way this
    // page cannot say what is newer, so it says nothing, and leaves the marker for the page that can.
    const written = renderHeader('2099-01-01-from-a-later-build');
    await signedIn();

    expect(word()).not.toBeInTheDocument();
    expect(written).toEqual([]);
  });

  describe('on a phone', () => {
    beforeEach(() => {
      windowOfWidth(390);
    });

    it('says it in a line under the header: the newest’s heading, and more when there are several', async () => {
      renderHeader(third.slug);

      const line = await screen.findByRole('region', { name: 'New' });
      expect(line).toHaveTextContent(`New${newest.heading}, and more`);
      expect(within(line).getByRole('button', { name: 'See what’s new' })).toBeInTheDocument();
      expect(word()).not.toBeInTheDocument();
    });

    it('says the one heading alone when one entry is new', async () => {
      renderHeader(second.slug);

      const line = await screen.findByRole('region', { name: 'New' });
      expect(line).toHaveTextContent(`New${newest.heading}See what’s new`);
      expect(line).not.toHaveTextContent('and more');
    });

    it('opens the entries in place, keeps the newest as seen, and goes when put away', async () => {
      const written = renderHeader(third.slug);
      await userEvent.click(await screen.findByRole('button', { name: 'See what’s new' }));

      expect(headings(panel())).toEqual([newest.heading, second.heading]);
      await waitFor(() => expect(written).toEqual([newest.slug]));

      await userEvent.click(within(panel()).getByRole('button', { name: 'Close' }));

      expect(screen.queryByRole('region', { name: 'What’s new' })).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'New' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Settings' })).toHaveFocus();
    });

    it('says nothing when every entry has been seen', async () => {
      renderHeader(newest.slug);
      await signedIn();

      expect(screen.queryByRole('region', { name: 'New' })).not.toBeInTheDocument();
    });
  });
});

/**
 * A page left open across a deploy (#36). When it comes back into view it asks for index.html
 * again, and when that names another script than the page was loaded with, the page is behind:
 * *Updated* and *Reload* in the word's place, and on a phone a line, since a page that is behind
 * cannot know what is new and its next press may need a file the server no longer has. Nothing
 * reloads by itself, because a reload loses whatever is unsaved.
 */
describe('a page that is behind', () => {
  const ours: HTMLScriptElement[] = [];

  /** The script this page was loaded with, as Vite writes it into a built page's head. */
  const loadedWith = (src: string) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.setAttribute('src', src);
    document.head.append(script);
    ours.push(script);
  };

  /** What the server hands a page loaded now, counting how often it is asked. */
  const serving = (head: string) => {
    const asked = { times: 0 };
    server.use(
      http.get('/', () => {
        asked.times += 1;
        return HttpResponse.html(`<!doctype html><html><head>${head}</head><body><div id="root"></div></body></html>`);
      }),
    );
    return asked;
  };
  const built = (name: string) => `<script type="module" crossorigin src="/assets/${name}"></script>`;

  /** The page coming back into view, from another tab or another app. */
  const comesBack = () => act(() => document.dispatchEvent(new Event('visibilitychange')));

  const reload = () => screen.queryByRole('button', { name: 'Reload' });

  afterEach(() => {
    ours.splice(0).forEach((script) => script.remove());
    vi.restoreAllMocks();
  });

  it('says Updated, with Reload, in the word’s place once the page served names another script', async () => {
    loadedWith('/assets/index-Cf3Fv4AO.js');
    serving(built('index-B8kQzP1x.js'));
    renderHeader(second.slug);
    await screen.findByRole('button', { name: 'What’s new' });

    await comesBack();

    expect(await screen.findByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Updated');
    expect(word()).not.toBeInTheDocument();
  });

  it('says nothing when the page served names the script this one was loaded with', async () => {
    loadedWith('/assets/index-Cf3Fv4AO.js');
    const asked = serving(built('index-Cf3Fv4AO.js'));
    renderHeader(second.slug);
    await screen.findByRole('button', { name: 'What’s new' });

    await comesBack();

    await waitFor(() => expect(asked.times).toBe(1));
    expect(reload()).not.toBeInTheDocument();
    expect(word()).toBeInTheDocument();
  });

  it('says nothing on the development server, where both are the app’s own module', async () => {
    loadedWith('/src/main.tsx');
    const asked = serving('<script type="module" src="/@vite/client"></script><script type="module" src="/src/main.tsx"></script>');
    renderHeader(newest.slug);
    await signedIn();

    await comesBack();

    await waitFor(() => expect(asked.times).toBe(1));
    expect(reload()).not.toBeInTheDocument();
  });

  it('asks only when the page comes back into view, not as it goes', async () => {
    loadedWith('/assets/index-Cf3Fv4AO.js');
    const asked = serving(built('index-B8kQzP1x.js'));
    renderHeader(newest.slug);
    await signedIn();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

    await comesBack();

    expect(asked.times).toBe(0);
    expect(reload()).not.toBeInTheDocument();
  });

  it('says so on a phone in a line under the header', async () => {
    windowOfWidth(390);
    loadedWith('/assets/index-Cf3Fv4AO.js');
    serving(built('index-B8kQzP1x.js'));
    renderHeader(second.slug);
    await screen.findByRole('button', { name: 'See what’s new' });

    await comesBack();

    const line = await screen.findByRole('status');
    expect(line).toHaveTextContent('HobbyTracker has been updated since you opened this page.');
    expect(within(line.parentElement!).getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See what’s new' })).not.toBeInTheDocument();
  });

  it('says so when a part of the app the page has not loaded yet cannot be had', async () => {
    // Vite tells the window before the failure reaches whatever asked, and this can come before
    // the page next comes into view: a press on Make your own… is one.
    renderHeader(newest.slug);
    await signedIn();

    act(() => {
      window.dispatchEvent(new Event('vite:preloadError'));
    });

    expect(await screen.findByRole('button', { name: 'Reload' })).toBeInTheDocument();
  });

  it('reloads when Reload is pressed', async () => {
    const reloads = vi.spyOn(reloader, 'reload').mockImplementation(() => {});
    loadedWith('/assets/index-Cf3Fv4AO.js');
    serving(built('index-B8kQzP1x.js'));
    renderHeader(newest.slug);
    await signedIn();

    await comesBack();
    await userEvent.click(await screen.findByRole('button', { name: 'Reload' }));

    expect(reloads).toHaveBeenCalledTimes(1);
  });

  it('never reloads by itself', async () => {
    const reloads = vi.spyOn(reloader, 'reload').mockImplementation(() => {});
    loadedWith('/assets/index-Cf3Fv4AO.js');
    serving(built('index-B8kQzP1x.js'));
    renderHeader(newest.slug);
    await signedIn();

    await comesBack();
    await screen.findByRole('button', { name: 'Reload' });

    expect(reloads).not.toHaveBeenCalled();
  });
});
