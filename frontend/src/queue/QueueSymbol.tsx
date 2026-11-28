/**
 * The queue's mark (#32): three lines of a list and a plus, drawn as + ▶ ✓ are, in the text's
 * colour and hidden from assistive technology, since whatever carries it says what it does. On a
 * tile's fourth quarter, in its place once a title is queued, and before *Your queue* in
 * Discover's header, as the hidden count has its eye. Round two's pick at the workshop.
 */
export function QueueSymbol({ className = 'size-3' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    >
      <path d="M2.5 4h7M2.5 8h7M2.5 12h4.5M12 9.5v5M9.5 12h5" />
    </svg>
  );
}
