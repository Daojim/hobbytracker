import { useState, type KeyboardEvent } from 'react';
import { BOX, QUIET, SMALL } from './parts';
import { lastYearAdded, rememberYearAdded } from '../search/lastYear';
import { parseYear, thisYearHere, yearRule } from '../lib/passDate';
import type { AddedFinish } from '../api/library';
import type { LogStatus } from '../api/types';
import type { AddColumn } from '../hobbies';
import type { Hobby } from '../shell/hobbies';

/** How far an add of the selection has got: the game being sent, counted from one. */
export interface Adding {
  at: number;
  of: number;
}

interface QueueBarProps {
  hobby: Hobby;
  count: number;
  /** The columns a tile adds to, less any taken off in Settings: the add's own rule. */
  columns: readonly AddColumn[];
  /** Pinned to a phone's foot, where the box around it is the bar's. */
  pinned: boolean;
  adding: Adding | null;
  /** Why the add stopped, in the API's words, or null. */
  failure: string | null;
  onAdd: (status: LogStatus, finish: AddedFinish) => void;
  onTakeOut: () => void;
}

/**
 * What a selection is added with (#32): one column, and for Completed #24's three answers, a year,
 * *Today* or *I don't remember*, the year box starting at the year added last so a history goes in
 * a year at a time. Round one's picks. While the adds go, how far they have got in place of the
 * controls; when one fails, the API's words over them, *Add* again the retry. The build's picks.
 */
export function QueueBar({ hobby, count, columns, pinned, adding, failure, onAdd, onTakeOut }: QueueBarProps) {
  // Completed when the board offers it, as drawn: a history is what the queue is for.
  const [status, setStatus] = useState<LogStatus>(
    columns.some((column) => column.status === 'Completed') ? 'Completed' : (columns[0]?.status ?? 'Backlog'),
  );
  const [year, setYear] = useState(() => {
    const last = lastYearAdded(hobby);
    return last === null ? '' : String(last);
  });
  const [refused, setRefused] = useState<string | null>(null);

  const box = pinned
    ? 'flex flex-wrap items-center gap-x-3 gap-y-2'
    : 'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line bg-surface px-3 py-2 shadow-card';

  if (adding !== null) {
    return (
      <div role="group" aria-label="Add the games selected" className={`${box} ${pinned ? 'min-h-7' : 'min-h-[46px]'}`}>
        {/* The batch's size until it is done, though each game leaves the selection as it lands. */}
        <span className="text-sm font-medium">{adding.of} selected</span>
        <span role="status" className="text-sm text-muted">
          Adding {adding.at} of {adding.of}…
        </span>
      </div>
    );
  }

  /** *Add* with a year names the year in the box, which the year rule has to take. */
  function addInYear() {
    const thisYear = thisYearHere();
    const read = parseYear(year, thisYear);
    const refusal = read.error ?? (read.value === null ? yearRule(thisYear) : undefined);

    if (refusal !== undefined || read.value == null) {
      setRefused(refusal ?? yearRule(thisYear));
      return;
    }

    setRefused(null);
    rememberYearAdded(hobby, read.value);
    onAdd(status, { completedYear: read.value });
  }

  const onEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      addInYear();
    }
  };

  return (
    <div role="group" aria-label="Add the games selected" className={box}>
      {failure !== null && <p className="w-full text-sm text-danger">{failure}</p>}
      <span className="text-sm font-medium">{count} selected</span>
      <label className="flex items-center gap-1.5 text-xs text-muted">
        Add to
        <select
          aria-label="Add to"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as LogStatus);
            setRefused(null);
          }}
          className="rounded border border-line bg-surface px-2 py-1 text-sm text-fg"
        >
          {columns.map((column) => (
            <option key={column.status} value={column.status}>
              {column.label}
            </option>
          ))}
        </select>
      </label>
      {status === 'Completed' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="flex items-center gap-1.5 text-xs text-muted">
            In
            <input
              aria-label="Year finished"
              value={year}
              inputMode="numeric"
              onChange={(event) => {
                setYear(event.target.value);
                setRefused(null);
              }}
              onKeyDown={onEnter}
              className={`${BOX} w-[4.5rem]`}
            />
          </label>
          <button type="button" className={`${SMALL} px-3 text-accent`} onClick={addInYear}>
            Add
          </button>
          <span className="px-0.5 text-xs text-muted">or</span>
          <button type="button" className={SMALL} onClick={() => onAdd(status, {})}>
            Today
          </button>
          <button type="button" className={SMALL} onClick={() => onAdd(status, { undated: true })}>
            {"I don't remember"}
          </button>
        </div>
      ) : (
        <button type="button" className={`${SMALL} px-3 text-accent`} onClick={() => onAdd(status, {})}>
          Add
        </button>
      )}
      <button type="button" className={`ml-auto ${QUIET}`} onClick={onTakeOut}>
        Take out of the queue
      </button>
      {refused !== null && (
        <p role="alert" className="w-full text-xs text-danger">
          {refused}
        </p>
      )}
    </div>
  );
}
