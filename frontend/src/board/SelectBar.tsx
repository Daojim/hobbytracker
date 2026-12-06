import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { BOX, QUIET, SMALL } from '../queue/parts';
import { lastYearAdded, rememberYearAdded } from '../search/lastYear';
import { parseYear, thisYearHere, yearRule } from '../lib/passDate';
import { finishQuestion, putBackAnswer, REPLAY_ANSWER } from '../lib/finishQuestion';
import { cardsOf, columnPages, type ColumnRequest } from './columnPages';
import { otherColumns, type BoardColumn } from '../hobbies';
import type { MoveSaid } from '../api/library';
import type { LibraryItem, LogStatus } from '../api/types';
import type { Hobby } from '../shell/hobbies';

/** How far a selection's moves have got: the card being sent, counted from one. */
export interface Moving {
  at: number;
  of: number;
}

/** Why a selection's moves stopped: the card that was not moved, and the API's words. */
export interface Stopped {
  title: string;
  why: string;
}

/**
 * The line a column says once its selection has moved, the queue's own: *3 moved to Dropped.*,
 * and a move into Completed naming its finish as the queue's does, *, in 2019* or *, today*.
 */
export function movedWords(count: number, label: string, to: LogStatus, said: MoveSaid): string {
  const finish = said.finish ?? {};
  const when =
    to !== 'Completed' || finish.undated === true
      ? ''
      : finish.completedYear !== undefined
        ? `, in ${finish.completedYear}`
        : ', today';

  return `${count} moved to ${label}${when}.`;
}

interface SelectBarProps {
  hobby: Hobby;
  /** The column selecting, and what this board calls it. */
  status: LogStatus;
  label: string;
  /** The column's request, read for the cards ticked: the same key, so no second request. */
  request: ColumnRequest;
  ticked: ReadonlySet<number>;
  /** The columns the board draws; the bar offers every other, as a card's menu does. */
  columns: readonly BoardColumn[];
  /** Below `md`, where the bar is pinned to the foot of the screen. */
  pinned: boolean;
  moving: Moving | null;
  /** Why the moves stopped, in the API's words, or null. */
  failure: Stopped | null;
  /** The cards ticked, in the column's order, to one column, saying what every move says. */
  onMove: (cards: readonly LibraryItem[], to: LogStatus, said: MoveSaid) => void;
  onDone: () => void;
}

/**
 * The bar a column's selection is moved from (#37), up while anything is ticked: round two's picks
 * on 6 December 2026. **From `md` it floats at the window's foot, centred**, the queue bar's frame
 * with `shadow-xl` and its content's width, so nothing on the board moves when it comes, where
 * under a 240px column's heading it was four rows and across the top it moved every column down
 * 58px; **below `md` it is the queue's bar, pinned to the foot**. It says how many and from where,
 * *Move to* and every other column the board draws, for Completed the queue's year form, a quiet
 * *Done* at its end since a long column scrolls its header away and a phone has no Escape, and
 * into Backlog how many start dates that clears.
 *
 * **Leaving Completed asks #14's question once for the lot**, in place of the controls, saying how
 * many, and *No* saying it takes their finishes back. One card is asked as a card is asked.
 *
 * **The page gains the bar's room at its foot while it is up**, measured, so the last card and the
 * calendar can always be scrolled clear of it. It sits under the journal (z-10, before the drawer's
 * scrim, which shares the layer and comes later), since the rest of the board still opens one.
 */
export function SelectBar({
  hobby,
  status,
  label,
  request,
  ticked,
  columns,
  pinned,
  moving,
  failure,
  onMove,
  onDone,
}: SelectBarProps) {
  // The column's own pages: the cards ticked are the ones still in it, in its order. A card that
  // left another way meanwhile is not counted and not moved.
  const items = cardsOf(useInfiniteQuery(columnPages(request)).data);
  const chosen = items.filter((item) => ticked.has(item.mediaId));

  const others = otherColumns(columns, status);
  const [to, setTo] = useState<LogStatus | undefined>(others[0]?.status);
  // The column chosen, or the first while that one is not drawn: one taken off in Settings since.
  const target = others.find((column) => column.status === to) ?? others[0];

  const [year, setYear] = useState(() => {
    const last = lastYearAdded(hobby);
    return last === null ? '' : String(last);
  });
  const [refused, setRefused] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const moveButton = useRef<HTMLButtonElement>(null);
  const firstAnswer = useRef<HTMLButtonElement>(null);

  // The keyboard to the first answer when the question comes, as a card's question takes it.
  useEffect(() => {
    if (asking) {
      firstAnswer.current?.focus();
    }
  }, [asking]);

  // And back to Move when a run stops, since Move again is the retry.
  useEffect(() => {
    if (failure !== null) {
      moveButton.current?.focus();
    }
  }, [failure]);

  // And to Move when the question is cancelled, once Move is drawn again: counted, so each
  // cancel hands it back.
  const [cancelled, setCancelled] = useState(0);
  useEffect(() => {
    if (cancelled > 0) {
      moveButton.current?.focus();
    }
  }, [cancelled]);

  // The room the page gains at its foot: the bar's height, and its 16px off the foot from `md`.
  const measured = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const up = chosen.length > 0 || moving !== null;

  useLayoutEffect(() => {
    const element = measured.current;
    if (element === null) {
      setRoom(0);
      return;
    }

    const measure = () => setRoom(element.getBoundingClientRect().height + (pinned ? 0 : 16));
    measure();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [up, pinned]);

  if (!up || target === undefined) {
    return null;
  }

  const send = (said: MoveSaid) => {
    setAsking(false);
    setRefused(null);
    onMove(chosen, target.status, said);
  };

  /** Move with nothing more to say: asked first when the lot is leaving Completed. */
  const plainMove = () => {
    if (status === 'Completed') {
      setAsking(true);
      return;
    }

    send({});
  };

  /** Move with a year, which the year boxes' rule has to take. */
  const moveInYear = () => {
    const thisYear = thisYearHere();
    const read = parseYear(year, thisYear);
    const refusal = read.error ?? (read.value === null ? yearRule(thisYear) : undefined);

    if (refusal !== undefined || read.value == null) {
      setRefused(refusal ?? yearRule(thisYear));
      return;
    }

    rememberYearAdded(hobby, read.value);
    send({ finish: { completedYear: read.value } });
  };

  const cancel = () => {
    setAsking(false);
    setCancelled((count) => count + 1);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') {
      return;
    }

    if (asking) {
      cancel();
    } else {
      onDone();
    }
  };

  const frame = pinned
    ? 'flex flex-wrap items-center gap-x-3 gap-y-2'
    : 'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line bg-surface px-3 py-2 shadow-xl';
  const count = moving?.of ?? chosen.length;
  const counted = pinned ? `${count} selected` : `${count} selected in ${label}`;

  // How many of the cards ticked have a start a move into Backlog clears: the card's date is its
  // start where it has no finish, and nothing outside Completed has a finish to show.
  const starts = chosen.filter((item) => item.lastActivity !== null || item.lastActivityYear !== null).length;

  let group;

  if (moving !== null) {
    group = (
      <div
        role="group"
        aria-label="Move the cards selected"
        className={`${frame} ${pinned ? 'min-h-7' : 'min-h-[46px]'}`}
      >
        <span className="text-sm font-medium">{counted}</span>
        <span role="status" className="text-sm text-muted">
          Moving {moving.at} of {moving.of}…
        </span>
      </div>
    );
  } else if (asking) {
    // #14's question for the lot, in the card question's tinted box.
    const one = chosen.length === 1 ? chosen[0] : undefined;

    group = (
      <div role="group" aria-label="Move the cards selected" onKeyDown={onKeyDown} className={frame}>
        <span className="text-sm font-medium">{counted}</span>
        <div className="flex basis-full flex-col gap-1.5 rounded-lg border border-line-soft bg-well p-2 text-xs">
          <p>
            {one === undefined ? (
              <>Did you finish these {chosen.length}?</>
            ) : (
              finishQuestion(one.completedAt, one.completedYear)
            )}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              ref={firstAnswer}
              type="button"
              onClick={() => send({})}
              className="rounded border border-line bg-surface px-2 py-0.5 text-left font-medium hover:bg-hover"
            >
              {one === undefined ? 'Yes — start a new pass for each' : REPLAY_ANSWER}
            </button>
            <button
              type="button"
              onClick={() => send({ notFinished: true })}
              className="rounded border border-line bg-surface px-2 py-0.5 text-left font-medium hover:bg-hover"
            >
              {one === undefined ? <>No — move them to {target.label}</> : putBackAnswer(target.label)}
            </button>
            <button
              type="button"
              onClick={cancel}
              className="rounded border border-line bg-surface px-2 py-0.5 text-muted hover:bg-hover hover:text-fg"
            >
              Cancel
            </button>
          </div>
          <p className="text-muted">
            {one === undefined ? (
              <>No takes back their {chosen.length} finishes.</>
            ) : (
              'No takes back its finish.'
            )}
          </p>
        </div>
      </div>
    );
  } else {
    group = (
      <div role="group" aria-label="Move the cards selected" onKeyDown={onKeyDown} className={frame}>
        {failure !== null && (
          <p className="w-full text-sm text-danger">
            {failure.title}
            {` was not moved: ${failure.why}`}
          </p>
        )}
        <span className="text-sm font-medium">{counted}</span>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          Move to
          <select
            aria-label="Move to"
            value={target.status}
            onChange={(event) => {
              setTo(event.target.value as LogStatus);
              setRefused(null);
            }}
            className="rounded border border-line bg-surface px-2 py-1 text-sm text-fg"
          >
            {others.map((column) => (
              <option key={column.status} value={column.status}>
                {column.label}
              </option>
            ))}
          </select>
        </label>
        {target.status === 'Completed' ? (
          // Two groups, so a narrow bar breaks between them and never leaves "or" at a line's end.
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
            <div className="flex items-center gap-1.5">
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
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      moveInYear();
                    }
                  }}
                  className={`${BOX} w-[4.5rem]`}
                />
              </label>
              <button
                ref={moveButton}
                type="button"
                onClick={moveInYear}
                className={`${SMALL} px-3 text-accent`}
              >
                Move
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="px-0.5 text-xs text-muted">or</span>
              <button type="button" onClick={() => send({})} className={SMALL}>
                Today
              </button>
              <button type="button" onClick={() => send({ finish: { undated: true } })} className={SMALL}>
                {"I don't remember"}
              </button>
            </div>
          </div>
        ) : (
          <button ref={moveButton} type="button" onClick={plainMove} className={`${SMALL} px-3 text-accent`}>
            Move
          </button>
        )}
        <button type="button" onClick={onDone} className={`ml-auto ${QUIET}`}>
          Done
        </button>
        {target.status === 'Backlog' && status !== 'Completed' && starts > 0 && (
          <p className="w-full text-xs text-muted">
            {/* The column and the verb one run of text, as the prototype drew it: split at the
                label, the line shaped 1/64px wider, and the bar, which takes its width, with it. */}
            {`${target.label} clears `}
            {starts === 1 ? 'its start date' : `their ${starts} start dates`}.
          </p>
        )}
        {refused !== null && (
          <p role="alert" className="w-full text-xs text-danger">
            {refused}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      {/* The bar's room at the page's foot, so nothing under it is out of reach. */}
      <div aria-hidden="true" style={{ height: room }} />

      {pinned ? (
        <div
          ref={measured}
          data-pinned=""
          className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface px-4 py-3 shadow-xl"
        >
          {group}
        </div>
      ) : (
        <div
          data-bar-foot=""
          className="pointer-events-none fixed inset-x-0 bottom-4 z-10 flex justify-center px-6"
        >
          <div ref={measured} className="pointer-events-auto">
            {group}
          </div>
        </div>
      )}
    </>
  );
}
