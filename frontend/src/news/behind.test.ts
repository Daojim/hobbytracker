import { describe, expect, it } from 'vitest';
import { isBehind, scriptOf } from './behind';

/**
 * Whether a page open across a deploy is behind it (#36), by the bundle's own name: the script
 * index.html names, against the one the page was loaded with. Measured at the workshop, every
 * change to the frontend renames it here, a look included, and a deploy of the API alone renames
 * nothing. The development server fingerprints nothing, so there the two are always one.
 */

const page = (head: string, body = '') =>
  new DOMParser().parseFromString(
    `<!doctype html><html><head>${head}</head><body><div id="root"></div>${body}</body></html>`,
    'text/html',
  );

/** A production build's page: the pre-paint script, then the bundle, as Vite writes them. */
const built = (name: string) =>
  page(
    `<script>/* the pre-paint script */</script>` +
      `<script type="module" crossorigin src="/assets/${name}"></script>` +
      `<link rel="stylesheet" crossorigin href="/assets/index-mowZIdnC.css">`,
  );

/** The development server's page: Vite's client and React's preamble before the app's module. */
const developed = () =>
  page(
    `<script type="module" src="/@vite/client"></script>` +
      `<script type="module">import RefreshRuntime from "/@react-refresh"</script>`,
    `<script type="module" src="/src/main.tsx"></script>`,
  );

describe('scriptOf', () => {
  it('is the script a built page loads the app with', () => {
    expect(scriptOf(built('index-Cf3Fv4AO.js'))).toBe('/assets/index-Cf3Fv4AO.js');
  });

  it('is the app’s own module on the development server, after Vite’s client', () => {
    expect(scriptOf(developed())).toBe('/src/main.tsx');
  });

  it('is nothing for a page that loads no app, as an error page in front of it would', () => {
    expect(scriptOf(page('<title>502 Bad Gateway</title>'))).toBeNull();
  });
});

describe('isBehind', () => {
  it('says so when the page served names another script than the one this page was loaded with', () => {
    expect(isBehind('/assets/index-Cf3Fv4AO.js', '/assets/index-B8kQzP1x.js')).toBe(true);
  });

  it('says nothing when the two are one', () => {
    expect(isBehind('/assets/index-Cf3Fv4AO.js', '/assets/index-Cf3Fv4AO.js')).toBe(false);
  });

  it('says nothing on the development server, where both are the app’s own module', () => {
    expect(isBehind(scriptOf(developed()), scriptOf(developed()))).toBe(false);
  });

  it('says nothing when either could not be read: a page asked for and not answered is not news', () => {
    expect(isBehind('/assets/index-Cf3Fv4AO.js', null)).toBe(false);
    expect(isBehind(null, '/assets/index-B8kQzP1x.js')).toBe(false);
  });
});
