import { useSyncExternalStore } from 'react';

/** Light or dark: what a picture with a light and a dark copy is drawn in. */
export type ColorScheme = 'light' | 'dark';

/**
 * The page's own light or dark: **the theme's, never the device's** (#34).
 *
 * Read from the root's computed `color-scheme`, which every theme's block in `index.css` stamps,
 * System's by the device's own media query, and which a theme of your own sets inline. So Dusk on
 * a light phone is dark, and Shelf Light on a dark one light. A `<picture>` with a
 * `prefers-color-scheme` source follows the device instead, which is why the sign-in page does
 * not use one. The theme panel's `palettes.ts` knows each theme's scheme too, but it carries
 * `index.css`'s text, about 12 KB gzipped, and is loaded only when that panel is.
 *
 * A store over the root, for `useMediaQuery`'s reason: the answer lives outside React and changes
 * on its own. It changes when a theme is stamped (`data-theme`), when a theme of your own is set
 * (`style`), and under System when the device's scheme does.
 */
const DEVICE = '(prefers-color-scheme: dark)';

function subscribe(changed: () => void): () => void {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'style'],
  });

  // jsdom has no matchMedia, and a test that wants one says so (src/test/media.ts).
  const device = typeof window.matchMedia === 'function' ? window.matchMedia(DEVICE) : null;
  device?.addEventListener('change', changed);

  return () => {
    observer.disconnect();
    device?.removeEventListener('change', changed);
  };
}

const read = (): ColorScheme =>
  getComputedStyle(document.documentElement).colorScheme.includes('dark') ? 'dark' : 'light';

export function useColorScheme(): ColorScheme {
  return useSyncExternalStore(subscribe, read);
}
