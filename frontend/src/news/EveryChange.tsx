import { useEffect, useId, useRef } from 'react';
import { useModalPanel } from '../lib/useModalPanel';
import { ChangeList } from './ChangeList';
import { CHANGES } from './changelog';
import { useKeepNewest } from './useNews';

/** Every entry, newest first. */
const EVERY = [...CHANGES].reverse();

/**
 * Every entry of the changelog, newest first, from *What's new* in Settings (#36): to read again
 * what the header offered once, or what came before an account did. In the share dialog's frame,
 * 512 wide from 768px, over the scrim and with its keyboard, and opened in Settings' place, as
 * Sharing's row opens its dialog. The workshop's pick over the entries offered once and gone.
 *
 * Opening it keeps the newest as seen, since it is the first thing shown: whatever the header was
 * offering has been read here.
 */
export function EveryChange({ onClose }: { onClose: () => void }) {
  const ids = useId();
  const panel = useRef<HTMLElement>(null);
  useModalPanel(panel, onClose);

  const keepNewest = useKeepNewest();
  useEffect(() => {
    keepNewest();
    // Once, as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div role="presentation" onClick={onClose} className="fixed inset-0 z-40 bg-scrim" />

      <div className="pointer-events-none fixed inset-0 z-40 flex items-start justify-center overflow-y-auto p-4">
        <section
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${ids}-title`}
          aria-describedby={`${ids}-line`}
          tabIndex={-1}
          className="pointer-events-auto w-full max-w-md rounded-xl border border-line bg-surface p-5 text-fg shadow-xl outline-none md:my-auto md:max-w-lg"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id={`${ids}-title`} className="text-lg font-semibold">
              What’s new
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="h-6 w-6 shrink-0 rounded text-muted hover:bg-hover hover:text-fg"
            >
              ×
            </button>
          </div>
          <p id={`${ids}-line`} className="mt-0.5 text-sm text-muted">
            What changed in each update, newest first.
          </p>
          <div className="mt-4">
            <ChangeList changes={EVERY} />
          </div>
        </section>
      </div>
    </>
  );
}
