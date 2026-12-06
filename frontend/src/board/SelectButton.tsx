import type { KeyboardEvent } from 'react';
import { HEADER_BUTTON } from '../pick/PickButton';
import type { LogStatus } from '../api/types';

/**
 * The one button a column selects by (#37), by id: where the keyboard goes when the mode ends, by
 * *Done* in the bar, by Escape, or once the lot has moved. By id for the journal's reason: the
 * box that had it is gone by then.
 */
export const selectButtonId = (status: LogStatus) => `select-${status}`;

interface SelectButtonProps {
  status: LogStatus;
  /** Whether this column is the one selecting, when the button says *Done*. */
  selecting: boolean;
  onPress: () => void;
  /** Escape while on *Done* leaves the mode, as it does from a box. */
  onKeyDown: (event: KeyboardEvent) => void;
}

/**
 * *Select* in a column's header, after *Pick* and before the sort control, in Pick's frame with a
 * ticked box; *Done* in its place while the column selects, in the accent. Round two's picks, from
 * renders on 6 December 2026, over an item in a card's menu: nothing on the board would have said
 * the mode exists. One button, so the keyboard on *Done* is on *Select* once it is pressed.
 */
export function SelectButton({ status, selecting, onPress, onKeyDown }: SelectButtonProps) {
  return (
    <button
      type="button"
      id={selectButtonId(status)}
      onClick={onPress}
      onKeyDown={selecting ? onKeyDown : undefined}
      className={`${HEADER_BUTTON} ${selecting ? 'font-medium text-accent' : 'text-fg'}`}
    >
      {!selecting && <TickedBox />}
      {selecting ? 'Done' : 'Select'}
    </button>
  );
}

/** A box with a tick in it, drawn in the text's colour as Pick's die is. */
function TickedBox() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <rect x="2" y="2" width="12" height="12" rx="2.5" />
      <path d="M5 8.2l2 2 4-4.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
