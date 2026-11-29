/**
 * The app's small switch: two or more words in one bordered frame, the chosen one filled.
 *
 * It was the journal's *Day | Year* switch beside each date's label (#24), and since #33 it is the
 * release calendar's *Agenda | Month* too, picked from renders on 29 November 2026 over the
 * search's taller *Titles | Notes*, because it keeps the calendar's heading row 20px. Here rather
 * than in either place, as the chevron is (`lib/Chevron.tsx`), so the calendar does not reach into
 * the journal for it and the two cannot drift apart.
 *
 * **18px tall at a desk and 26px under a coarse pointer**, so a finger has something to press
 * without the row it sits in growing at a desk. A group of pressed buttons rather than a radio
 * group, as the journal's always was: each word is a button that says whether it is the one
 * chosen, and pressing the chosen one does nothing.
 */
export function SmallSwitch<T extends string>({
  name,
  choices,
  chosen,
  onChoose,
}: {
  /** What the group is called aloud: *Started as*, *Coming soon as*. */
  name: string;
  choices: readonly { value: T; label: string }[];
  chosen: T;
  onChoose: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={name}
      className="flex h-5 divide-x divide-line rounded border border-line text-[0.6875rem] leading-none pointer-coarse:h-7 pointer-coarse:text-xs"
    >
      {choices.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={chosen === value}
          onClick={() => onChoose(value)}
          className={`px-1.5 first:rounded-l-[3px] last:rounded-r-[3px] ${
            chosen === value ? 'bg-hover font-medium text-fg' : 'text-muted hover:text-fg'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
