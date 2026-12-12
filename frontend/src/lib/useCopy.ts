import { useCallback, useEffect, useState } from 'react';

/** How long a button says it copied, before it offers to again. */
const COPIED_FOR_MS = 2000;

/**
 * Copying something for the clipboard, and saying so for two seconds: the share dialog's link, and
 * the address to send somebody sign-up was opened for.
 *
 * `copy` answers whether it worked. A browser refuses on an insecure page, or because it was told
 * to, and what to do then is the caller's: each has the words on screen to be copied by hand.
 */
export function useCopy() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = useCallback(async (words: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(words);
    } catch {
      return false;
    }

    setCopied(true);
    return true;
  }, []);

  return { copied, copy };
}
