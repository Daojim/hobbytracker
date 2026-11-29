import type { QueueTitle } from '../hobbies';

/**
 * The pieces the paste box, the queue and its bar share (#32), as `QueueProto.tsx` drew them in the
 * workshop's gitignored folder: #24's panel's small buttons and year box, and a cover at two sizes.
 */

/** A small button, #24's panel's own. */
export const SMALL = 'h-7 rounded border border-line bg-surface px-2 text-xs font-medium hover:bg-hover';

/** A one-line box, #24's year box. */
export const BOX = 'h-7 min-w-0 rounded border border-line bg-surface px-2 text-sm tabular-nums';

/** A button that reads as words: Not this one, Edit the line, Drop it, Paste more. */
export const QUIET = 'text-xs text-muted hover:text-fg';

/** A title's cover, or its first letter where it has none: small on a line, larger on a row. */
export function Cover({ title, size }: { title: QueueTitle; size: 'line' | 'row' }) {
  const box = size === 'line' ? 'h-12 w-[34px]' : 'h-14 w-10';

  return title.coverUrl === null ? (
    <span
      aria-hidden="true"
      className={`${box} flex shrink-0 items-center justify-center rounded bg-sunken text-xs font-semibold text-muted`}
    >
      {title.title.charAt(0)}
    </span>
  ) : (
    // Empty alt: the name is beside it, so the cover only repeats what is already said.
    <img src={title.coverUrl} alt="" className={`${box} shrink-0 rounded object-cover`} />
  );
}

/** The tick beside *In your queue* and the line that says what went in. */
export function Check() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 16 16"
      className="size-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8.5l3.2 3.2L13 4.8" />
    </svg>
  );
}
