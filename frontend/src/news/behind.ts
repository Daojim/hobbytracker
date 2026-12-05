import { useEffect, useSyncExternalStore } from 'react';

/**
 * Whether this page is behind the app the server now hands out (#36): left open across a deploy,
 * a tab, or an installed app a phone keeps.
 *
 * **By the bundle's own name**, the workshop's pick over the commit. index.html names the script
 * a page loads the app with, `/assets/index-Cf3Fv4AO.js`, and Vite renames it whenever the
 * frontend changes. Measured at the workshop, in this app that is every change to the frontend,
 * a look included, since the theme panel's chunk reads index.css and the script names the chunk;
 * and a deploy of the API alone leaves the name as it was. So when the page comes back into view
 * it asks for index.html again, and a name that differs from the one it was loaded with means a
 * deploy has come in between. No route, no build argument and no change to the deploy script,
 * and on the development server, where the script is `/src/main.tsx` both times, never.
 *
 * **A page that is behind should reload, not merely may**: the new image holds the new build's
 * files alone, so a part of the app this page has not loaded yet is a 404 now, and *Make your
 * own…*, the one such part a page reaches, blanked the whole app before #36. But nothing here
 * reloads by itself, because a reload loses a note being written and a pass not yet saved: the
 * header offers *Reload* and waits.
 */

/**
 * The script a page loads the app with: the last module script with an address, which is the
 * app's own on the development server too, after Vite's client. Null for a page that loads none,
 * as an error page in front of the app would.
 */
export function scriptOf(page: Document): string | null {
  const scripts = page.querySelectorAll<HTMLScriptElement>('script[type="module"][src]');
  return scripts.length === 0 ? null : scripts[scripts.length - 1]!.getAttribute('src');
}

/**
 * Whether a page loaded with `loaded` is behind one that names `served`. Nothing either could
 * not be read is news, so a page asked for and not answered says nothing.
 */
export function isBehind(loaded: string | null, served: string | null): boolean {
  return loaded !== null && served !== null && loaded !== served;
}

/**
 * The script a page loaded now would name, from index.html asked for again, or null when it
 * could not be had. Revalidated rather than taken from a cache: Caddy says `no-cache` for it, and
 * answers a page that has not changed with a 304 of no length.
 */
async function servedScript(): Promise<string | null> {
  try {
    const response = await fetch('/', { cache: 'no-cache', credentials: 'same-origin' });
    if (!response.ok) {
      return null;
    }

    return scriptOf(new DOMParser().parseFromString(await response.text(), 'text/html'));
  } catch {
    return null;
  }
}

let behind = false;
const listeners = new Set<() => void>();

/**
 * Says this page is behind, for the header and anything else that asks. A page that is behind
 * stays behind until it is reloaded, so nothing takes it back.
 */
export function markBehind(): void {
  if (behind) {
    return;
  }

  behind = true;
  listeners.forEach((listener) => listener());
}

/** Ends the visit, as reloading does. A test is one, so `src/test/setup.ts` calls this after each. */
export function forgetBehind(): void {
  behind = false;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Whether this page is behind, and, while the caller is mounted, the two ways it learns so: it
 * asks for index.html whenever the page comes back into view, and it hears Vite say a part of the
 * app it asked for could not be had, `vite:preloadError`, which can come first. Cancelling that
 * event saves nothing, measured at the workshop: whatever asked is handed nothing instead, and
 * fails all the same, so the failure is caught where it is drawn and this only listens.
 */
export function useBehind(): boolean {
  const known = useSyncExternalStore(subscribe, () => behind);

  useEffect(() => {
    if (known) {
      return;
    }

    const look = async () => {
      if (document.visibilityState !== 'visible') {
        return;
      }

      if (isBehind(scriptOf(document), await servedScript())) {
        markBehind();
      }
    };

    const onVisibility = () => void look();
    const onPreloadError = () => markBehind();

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('vite:preloadError', onPreloadError);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('vite:preloadError', onPreloadError);
    };
  }, [known]);

  return known;
}

/** Reloading the page, held on an object so a test can stand in for it. */
export const reloader = {
  reload(): void {
    window.location.reload();
  },
};
