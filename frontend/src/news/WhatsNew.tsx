import { useEffect, useId, useRef } from 'react';
import { ChangeList } from './ChangeList';
import type { News } from './useNews';

/**
 * What is new, offered in the header from 768px (#36): the word *What's new*, first in the
 * header's top right, in the accent in *Sign out*'s frame, opening the entries in a panel 416
 * wide hung from the header's right edge. Picked from renders over a dialog on the first visit
 * after a deploy, which would have opened on 7 of the 20 days from 14 November to 3 December, and
 * over a dot: *HobbyTracker is for leisure*, so nothing stands between a person and the board,
 * and the entries wait to be read. No count, however many wait.
 *
 * Gone once opened and shut, so the press that shuts it hands the keyboard on, to Settings, which
 * keeps every entry, as the panel's foot says. Escape and a press anywhere else shut it as they
 * shut the palette's list; only the press elsewhere leaves the keyboard where it was.
 *
 * Must sit in the header's top-right row, which is `relative`: that is what the panel hangs from.
 */
export function WhatsNewWord({ news, onShut }: { news: News; onShut: () => void }) {
  const id = useId();
  const word = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  const { open, shut } = news;

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        shut();
        onShut();
      }
    };

    // The word is its own toggle, so a press on it is not a press elsewhere.
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!word.current?.contains(target) && !panel.current?.contains(target)) {
        shut();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, shut, onShut]);

  return (
    <>
      <button
        ref={word}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          if (open) {
            shut();
            onShut();
          } else {
            news.show();
          }
        }}
        className="rounded border border-line px-2 py-0.5 text-sm whitespace-nowrap text-accent hover:bg-hover"
      >
        What’s new
      </button>

      {/* After the word, so Tab goes from it into the entries, and placed against the row: as a
          positioned child of a flex row it is no flex item, and the row's gaps do not see it. */}
      {open && (
        <section
          ref={panel}
          id={id}
          aria-labelledby={`${id}-heading`}
          className="absolute top-full right-0 z-30 mt-2 w-[26rem] max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-4 text-fg shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 id={`${id}-heading`} className="text-xs font-semibold tracking-wide text-muted uppercase">
              What’s new
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                shut();
                onShut();
              }}
              className="h-6 w-6 shrink-0 rounded text-muted hover:bg-hover hover:text-fg"
            >
              ×
            </button>
          </div>
          <div className="max-h-[min(70vh,40rem)] overflow-y-auto">
            <ChangeList changes={news.shown} />
          </div>
          <p className="mt-3 border-t border-line-soft pt-2 text-xs text-muted">
            Every entry is in Settings, under What’s new.
          </p>
        </section>
      )}
    </>
  );
}

/**
 * What is new, on a phone (#36): a line under the header, since its top right has no room,
 * measured at 390: the word overflowed the page by 46px, and even an icon wrapped *Sign out*. *New*,
 * the newest entry's heading and *and more* when there are several, never a count, and *See
 * what's new*, opening the entries in place, with a × to put them away. Like the word, it goes
 * once they are opened and put away, handing the keyboard to Settings.
 */
export function WhatsNewLine({ news, onShut }: { news: News; onShut: () => void }) {
  const id = useId();
  const [first] = news.fresh;

  return (
    <section
      aria-labelledby={id}
      className="mt-3 rounded-lg border border-line-soft bg-surface px-3 py-2 text-sm"
    >
      {news.open ? (
        <>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 id={id} className="text-xs font-semibold tracking-wide text-muted uppercase">
              What’s new
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                news.shut();
                onShut();
              }}
              className="h-6 w-6 shrink-0 rounded text-muted hover:bg-hover hover:text-fg"
            >
              ×
            </button>
          </div>
          <ChangeList changes={news.shown} />
        </>
      ) : (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span id={id} className="font-semibold text-accent">
            New
          </span>
          <span className="min-w-0 flex-1">
            {first?.heading}
            {news.fresh.length > 1 ? ', and more' : ''}
          </span>
          <button
            type="button"
            onClick={news.show}
            className="whitespace-nowrap text-accent hover:underline"
          >
            See what’s new
          </button>
        </div>
      )}
    </section>
  );
}
