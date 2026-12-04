import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { useColorScheme } from './useColorScheme';

/**
 * The page's own light or dark: the theme's, read from the root's computed `color-scheme`, which
 * every theme stamps and a theme of your own sets inline. jsdom computes nothing from index.css,
 * so a test says the scheme inline on the root, which jsdom does reflect; the real themes are
 * proved in a browser (`e2e/signin.spec.ts`).
 */
function Scheme() {
  return <p>{useColorScheme()}</p>;
}

describe('useColorScheme', () => {
  afterEach(() => document.documentElement.style.removeProperty('color-scheme'));

  it('is light where the root says nothing', () => {
    render(<Scheme />);

    expect(screen.getByText('light')).toBeInTheDocument();
  });

  it('is dark where the root’s scheme is dark', () => {
    document.documentElement.style.setProperty('color-scheme', 'dark');
    render(<Scheme />);

    expect(screen.getByText('dark')).toBeInTheDocument();
  });

  it('follows the root as its scheme changes', async () => {
    // As a theme of your own is set inline, or a theme stamped as an attribute. Asynchronous,
    // because a MutationObserver reports in a microtask, after a synchronous act has returned.
    render(<Scheme />);

    await act(async () => document.documentElement.style.setProperty('color-scheme', 'dark'));
    expect(screen.getByText('dark')).toBeInTheDocument();

    await act(async () => document.documentElement.style.setProperty('color-scheme', 'light'));
    expect(screen.getByText('light')).toBeInTheDocument();
  });
});
