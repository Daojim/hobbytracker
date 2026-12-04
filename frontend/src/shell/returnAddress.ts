/**
 * Where signing in comes back to (#34): the address the session gate turned a visitor away from.
 *
 * Signing in always came back to `/board`, which opens the board that opens first, so a visitor
 * from a films share's *Make your own* signed up onto an empty games board, and a session that
 * ended on a Stats page came back to the games board. The gate hands the sign-in page the address
 * as router state, as a delete hands it `accountDeleted`, and both providers' links carry it as
 * `returnUrl`, which the server already refuses unless it is a path on this site.
 *
 * **Signing out hands it nothing**, and nor does a delete or `/signin` typed or bookmarked, so
 * signing in after any of those opens the board that opens first. That was the workshop's pick:
 * signing out is leaving, not being turned away.
 */

/** What the gate hands the sign-in page as router state. */
export interface TurnedAway {
  returnTo: string;
}

/** The state for a visitor turned away from this address: its path, query and fragment. */
export function turnedAwayFrom({
  pathname,
  search,
  hash,
}: {
  pathname: string;
  search: string;
  hash: string;
}): TurnedAway {
  return { returnTo: `${pathname}${search}${hash}` };
}

/**
 * The address to come back to, from how the sign-in page was reached; undefined when it was
 * reached any other way. Router state is whatever a navigation sent, so it is checked rather than
 * trusted, and only a path on this site is taken: what `Url.IsLocalUrl` takes on the server,
 * which answers anything else with a 400. `//host` and `/\host` are both another site to a
 * browser.
 */
export function returnAddress(state: unknown): string | undefined {
  if (typeof state !== 'object' || state === null) {
    return undefined;
  }

  const { returnTo } = state as { returnTo?: unknown };
  return typeof returnTo === 'string' && /^\/(?![/\\])/.test(returnTo) ? returnTo : undefined;
}
