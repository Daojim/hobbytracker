import { useCallback, useEffect, useRef, useState } from 'react';
import type { LogStatus } from '../api/types';
import type { PastedLine, QueueDefinition, QueueTitle } from '../hobbies';

/**
 * Where a pasted line stands. A title found goes into the queue at once and says so, unless it is
 * on your board, not out yet, or queued already, each of which says that instead; a tie or nothing
 * close asks which one; nothing found keeps the line to edit. The workshop's picks on 27 November
 * 2026, and the five states round two did not draw, picked at the build on the 28th.
 */
export type LineState =
  | { kind: 'looking' }
  | { kind: 'queued'; title: QueueTitle; others: readonly QueueTitle[] }
  | { kind: 'already'; title: QueueTitle }
  | { kind: 'board'; title: QueueTitle; status: LogStatus }
  | { kind: 'notOut'; title: QueueTitle }
  | { kind: 'which'; nothingClose: boolean; choices: readonly QueueTitle[] }
  | { kind: 'notFound' }
  | { kind: 'nothingElse' }
  | { kind: 'failed'; message: string };

export interface PastedRow {
  key: number;
  /** The line as it was typed, or as it was last searched again. */
  text: string;
  state: LineState;
  /** A *Which one?* being edited, its line in a box and its choices still there. */
  editing: boolean;
}

/** What the box needs to know about the board and the queue, and the two writes it makes. */
export interface PasteBoard {
  /** False until the board's titles and the queue have both been read. Nothing is asked before. */
  ready: boolean;
  statusOf(mediaId: number): LogStatus | null;
  isQueued(mediaId: number): boolean;
  put(title: QueueTitle): Promise<void>;
  takeOut(mediaId: number): Promise<void>;
}

/** A line that still wants a person: Paste more puts these back in the box as text. */
export const toSettle = (state: LineState) =>
  state.kind === 'which' ||
  state.kind === 'notFound' ||
  state.kind === 'nothingElse' ||
  state.kind === 'failed' ||
  state.kind === 'looking';

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

/**
 * The paste box's lines, asked about **one at a time, in the order pasted** (#32): each a search
 * inside IGDB's four requests a second, which the server holds too. A line searched again joins
 * the end. Nothing is asked until the board and the queue are read, since what a found line does
 * depends on both.
 */
export function usePaste(match: QueueDefinition['match'], board: PasteBoard) {
  const [rows, setRows] = useState<PastedRow[]>([]);
  const nextKey = useRef(0);
  const asking = useRef(false);

  // The newest board for an answer that arrives later, without asking again when it changes.
  const latest = useRef(board);
  latest.current = board;

  const update = useCallback((key: number, change: (row: PastedRow) => PastedRow) => {
    // A new array whether or not the row is still there, so the next line is asked about after an
    // answer for a row dropped meanwhile.
    setRows((all) => all.map((row) => (row.key === key ? change(row) : row)));
  }, []);

  /** A title the line has settled on: queued, unless something says it should not be. */
  const land = useCallback(
    async (title: QueueTitle, others: readonly QueueTitle[]): Promise<LineState> => {
      const now = latest.current;
      const status = now.statusOf(title.id);

      if (status !== null) return { kind: 'board', title, status };
      if (!title.released) return { kind: 'notOut', title };
      if (now.isQueued(title.id)) return { kind: 'already', title };

      try {
        await now.put(title);
      } catch (error) {
        return { kind: 'failed', message: messageOf(error) };
      }

      return { kind: 'queued', title, others };
    },
    [],
  );

  const ask = useCallback(
    async (text: string): Promise<LineState> => {
      let answer: PastedLine;
      try {
        answer = await match(text);
      } catch (error) {
        return { kind: 'failed', message: messageOf(error) };
      }

      switch (answer.outcome) {
        case 'Found':
          return answer.found === null ? { kind: 'notFound' } : land(answer.found, answer.choices);
        case 'Tie':
          return { kind: 'which', nothingClose: false, choices: answer.choices };
        case 'NothingClose':
          return { kind: 'which', nothingClose: true, choices: answer.choices };
        default:
          return { kind: 'notFound' };
      }
    },
    [match, land],
  );

  // One question at a time: the first line still looking, and the next only once it has answered.
  useEffect(() => {
    if (asking.current || !board.ready) return;

    const next = rows.find((row) => row.state.kind === 'looking');
    if (next === undefined) return;

    asking.current = true;
    void ask(next.text).then((state) => {
      // Let go before the write, whose render is what asks about the next line.
      asking.current = false;
      update(next.key, (row) => (row.text === next.text ? { ...row, state } : row));
    });
  }, [rows, board.ready, ask, update]);

  /** Every line of a paste, once each, less blank ones. */
  const paste = useCallback((text: string) => {
    const seen = new Set<string>();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== '' && !seen.has(line) && seen.add(line));

    setRows((all) => [
      ...all,
      ...lines.map((line) => ({
        key: (nextKey.current += 1),
        text: line,
        state: { kind: 'looking' } as const,
        editing: false,
      })),
    ]);
  }, []);

  /** A choice pressed on a *Which one?*: queued as a title found would be, the rest kept behind it. */
  const choose = useCallback(
    async (row: PastedRow, title: QueueTitle) => {
      const others = row.state.kind === 'which' ? row.state.choices.filter((choice) => choice.id !== title.id) : [];
      const state = await land(title, others);
      update(row.key, (now) => ({ ...now, state, editing: false }));
    },
    [land, update],
  );

  /** Not this one: out of the queue again, and the search's next best offered, or the line to edit. */
  const notThisOne = useCallback(
    async (row: PastedRow) => {
      if (row.state.kind !== 'queued') return;
      const { title, others } = row.state;

      try {
        await latest.current.takeOut(title.id);
      } catch (error) {
        update(row.key, (now) => ({ ...now, state: { kind: 'failed', message: messageOf(error) } }));
        return;
      }

      update(row.key, (now) => ({
        ...now,
        state: others.length > 0 ? { kind: 'which', nothingClose: false, choices: others } : { kind: 'nothingElse' },
      }));
    },
    [update],
  );

  const searchAgain = useCallback(
    (row: PastedRow, text: string) => {
      const line = text.trim();
      if (line === '') return;
      update(row.key, (now) => ({ ...now, text: line, state: { kind: 'looking' }, editing: false }));
    },
    [update],
  );

  const edit = useCallback((row: PastedRow, editing: boolean) => update(row.key, (now) => ({ ...now, editing })), [update]);

  const drop = useCallback((row: PastedRow) => setRows((all) => all.filter((now) => now.key !== row.key)), []);

  /** The lines still to settle as text, one a line, and the box emptied of the rest. */
  const pasteMore = useCallback(() => {
    const left = rows.filter((row) => toSettle(row.state)).map((row) => row.text);
    setRows([]);
    return left.join('\n');
  }, [rows]);

  return { rows, paste, choose, notThisOne, searchAgain, edit, drop, pasteMore };
}
