import { useId } from 'react';

/** The line under a choice, a row or a group in Settings, saying what it holds. */
export const LINE = 'px-2 pt-0.5 pb-1 text-xs text-muted';

export interface ChoiceProps<T extends string> {
  name: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  /** The id of a line that says what the choice does, for one whose answers do not say it. */
  describedBy?: string;
}

/**
 * One setting with a few answers, on one line: its name, then the answers as a switch, #24's
 * Day | Year switch made larger. Every name on a 5rem column, so the switches start together.
 *
 * Radios, as the panel's rows were: a closed set where exactly one is current, which a screen
 * reader says as "Compact, selected, 2 of 2" in the group the name labels.
 */
export function Choice<T extends string>({
  name,
  value,
  options,
  onChange,
  describedBy,
}: ChoiceProps<T>) {
  const id = useId();

  return (
    <div className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-3 px-2 py-1">
      <span id={id} className="text-sm">
        {name}
      </span>
      <span
        role="radiogroup"
        aria-labelledby={id}
        aria-describedby={describedBy}
        className="inline-flex justify-self-start rounded border border-line p-0.5"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className={`h-6 rounded-sm px-1.5 text-xs whitespace-nowrap ${
              value === option.value ? 'bg-hover font-medium text-fg' : 'text-muted hover:text-fg'
            }`}
          >
            {option.label}
          </button>
        ))}
      </span>
    </div>
  );
}
