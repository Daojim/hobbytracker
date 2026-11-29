import { useState, type KeyboardEvent } from 'react';
import { BOX, Check, Cover, QUIET, SMALL } from './parts';
import type { LineState, PastedRow, usePaste } from './usePaste';
import type { HobbyDefinition, QueueDefinition, QueueTitle } from '../hobbies';

type Paste = ReturnType<typeof usePaste>;

/**
 * The count above a paste's lines once every one has an answer, naming each state a line is in:
 * *7 lines: 1 found, 2 to settle, 1 on your board, 1 not out yet, 1 already in your queue, 1 not
 * looked up.* Found and to settle always, the rest only when there are any. Picked at the build.
 */
export function countOf(states: readonly LineState[]): string {
  const count = (...kinds: LineState['kind'][]) => states.filter((state) => kinds.includes(state.kind)).length;
  const parts: [number, string, boolean][] = [
    [count('queued'), 'found', true],
    [count('which', 'notFound', 'nothingElse'), 'to settle', true],
    [count('board'), 'on your board', false],
    [count('notOut'), 'not out yet', false],
    [count('already'), 'already in your queue', false],
    [count('failed'), 'not looked up', false],
  ];

  const said = parts.filter(([n, , always]) => always || n > 0).map(([n, words]) => `${n} ${words}`);
  return `${states.length} ${states.length === 1 ? 'line' : 'lines'}: ${said.join(', ')}.`;
}

interface PasteBoxProps {
  queue: QueueDefinition;
  definition: HobbyDefinition;
  paste: Paste;
}

/**
 * The box a list is pasted into (#32), and what it says about each line once it has looked: every
 * line stays in the box, the typed words above each answer, until *Paste more* or the page is
 * left. A found line goes into the queue at once.
 */
export function PasteBox({ queue, definition, paste }: PasteBoxProps) {
  const [text, setText] = useState('');
  const looking = paste.rows.filter((row) => row.state.kind === 'looking').length;
  const empty = paste.rows.length === 0;

  return (
    <section aria-label="Paste a list" className="rounded-xl border border-line-soft bg-well p-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">Paste a list</h3>
        {!empty && (
          <button type="button" className={QUIET} onClick={() => setText(paste.pasteMore())}>
            Paste more
          </button>
        )}
      </div>

      {empty ? (
        <>
          <textarea
            rows={7}
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label={queue.paste.label}
            placeholder={queue.paste.placeholder}
            className="mt-2 w-full resize-y rounded-lg border border-line bg-surface p-3 text-sm placeholder:text-muted"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">A year in brackets picks between two of one name.</p>
            <button
              type="button"
              className={`${SMALL} h-8 px-4 text-sm text-accent`}
              onClick={() => {
                paste.paste(text);
                setText('');
              }}
            >
              Find them
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-xs text-muted">
            {looking > 0
              ? `Looking for ${looking} more, one at a time…`
              : countOf(paste.rows.map((row) => row.state))}
          </p>
          <ul className="mt-1 divide-y divide-line-soft">
            {paste.rows.map((row) => (
              <LineRow key={row.key} row={row} paste={paste} definition={definition} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** One line and what the box says about it. */
function LineRow({ row, paste, definition }: { row: PastedRow; paste: Paste; definition: HobbyDefinition }) {
  const typed = <p className="text-xs text-muted">“{row.text}”</p>;
  const { state } = row;

  if (state.kind === 'looking') {
    return (
      <li className="flex flex-col gap-1 py-2.5">
        {typed}
        <p className="text-sm text-muted">Looking…</p>
      </li>
    );
  }

  // A question IGDB failed to answer, in the API's words, the line kept to ask again or drop, as a
  // column's Load more says a page that failed.
  if (state.kind === 'failed') {
    return (
      <li className="flex flex-col gap-1.5 py-2.5">
        {typed}
        <p className="text-sm text-danger">{state.message}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={`${SMALL} text-accent`} onClick={() => paste.searchAgain(row, row.text)}>
            Search again
          </button>
          <button type="button" className={`px-1 ${QUIET}`} onClick={() => paste.drop(row)}>
            Drop it
          </button>
        </div>
      </li>
    );
  }

  if (state.kind === 'notFound' || state.kind === 'nothingElse') {
    return (
      <li className="flex flex-col gap-1.5 py-2.5">
        {state.kind === 'nothingElse' && typed}
        <p className="text-sm font-medium">{state.kind === 'notFound' ? 'Not found' : 'Nothing else found'}</p>
        <EditLine row={row} paste={paste} leave="Drop it" />
      </li>
    );
  }

  if (state.kind === 'which') {
    return (
      <li className="flex flex-col gap-1.5 py-2.5">
        {row.editing ? (
          <EditLine row={row} paste={paste} leave="Cancel" />
        ) : (
          <div className="flex items-baseline justify-between gap-2">
            {typed}
            <button type="button" className={QUIET} onClick={() => paste.edit(row, true)}>
              Edit the line
            </button>
          </div>
        )}
        <p className="text-sm font-medium">{state.nothingClose ? 'Which one? Nothing is an exact match' : 'Which one?'}</p>
        <ul className="flex flex-wrap gap-2">
          {state.choices.map((choice) => (
            <li key={choice.id}>
              <button
                type="button"
                onClick={() => void paste.choose(row, choice)}
                className="flex w-44 items-center gap-2 rounded-lg border border-line bg-surface p-1.5 text-left hover:border-accent hover:bg-hover"
              >
                <Cover title={choice} size="line" />
                <span className="min-w-0">
                  <span className="line-clamp-2 text-xs font-medium">{choice.title}</span>
                  <span className="block truncate text-[0.6875rem] text-muted"> {choice.facts}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-1 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        {typed}
        {state.kind === 'queued' && (
          <button type="button" className={QUIET} onClick={() => void paste.notThisOne(row)}>
            Not this one
          </button>
        )}
      </div>
      <Found title={state.title}>
        {state.kind === 'queued' ? (
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <Check /> In your queue
          </span>
        ) : (
          <span className="text-xs text-muted">
            {state.kind === 'board'
              ? `On your board · ${definition.columnLabel[state.status]}`
              : state.kind === 'notOut'
                ? 'Not out yet, so not queued'
                : 'Already in your queue'}
          </span>
        )}
      </Found>
    </li>
  );
}

/** A line's title, with its cover and facts, and what the box says of it underneath. */
function Found({ title, children }: { title: QueueTitle; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <Cover title={title} size="line" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title.title}</p>
        <p className="truncate text-xs text-muted">{title.facts}</p>
        {children}
      </div>
    </div>
  );
}

/**
 * A line in a box to search again: Not found's, Nothing else found's and an edited *Which one?*'s.
 * Enter is *Search again*, except the Enter that ends an input method's composition.
 */
function EditLine({ row, paste, leave }: { row: PastedRow; paste: Paste; leave: 'Drop it' | 'Cancel' }) {
  const [draft, setDraft] = useState(row.text);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      paste.searchAgain(row, draft);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        aria-label={`The line ${row.text}, to edit`}
        className={`${BOX} w-48`}
      />
      <button type="button" className={`${SMALL} text-accent`} onClick={() => paste.searchAgain(row, draft)}>
        Search again
      </button>
      <button
        type="button"
        className={`px-1 ${QUIET}`}
        onClick={() => (leave === 'Drop it' ? paste.drop(row) : paste.edit(row, false))}
      >
        {leave}
      </button>
    </div>
  );
}
