import { reloader } from './behind';

/**
 * What a page that is behind says (#36), and its one way on, *Reload*: in the accent in *Sign
 * out*'s frame, as the word *What's new* is, since it stands in the word's place. Pressed, it
 * reloads, and nothing else does: a reload loses whatever is unsaved.
 */
function ReloadButton() {
  return (
    <button
      type="button"
      onClick={() => reloader.reload()}
      className="rounded border border-line px-2 py-0.5 text-sm whitespace-nowrap text-accent hover:bg-hover"
    >
      Reload
    </button>
  );
}

/**
 * From 768px, in the word's place, first in the header's top right: *Updated* and *Reload*, the
 * workshop's pick over the line at every width and over a card at the foot of the window. The
 * word goes while the page is behind, since a page from before an update cannot know what is new
 * in it.
 */
export function UpdatedMark() {
  return (
    <span className="flex items-center gap-2">
      <span role="status" className="text-sm whitespace-nowrap text-muted">
        Updated<span className="sr-only"> since you opened this page</span>
      </span>
      <ReloadButton />
    </span>
  );
}

/** Below 768px, a line under the header, where the top right has no room. */
export function UpdatedLine() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line-soft bg-surface px-3 py-2 text-sm">
      <span role="status" className="min-w-0 flex-1">
        HobbyTracker has been updated since you opened this page.
      </span>
      <ReloadButton />
    </div>
  );
}

/**
 * *Make your own…* pressed on a page that is behind, said in the palette's list under the press,
 * which stays open: the workshop's pick over the panel's own frame saying it where the panel would
 * have opened. Its part of the app came with the update, so it opens once the page is reloaded.
 */
export function NeedsTheUpdate() {
  return (
    <div className="px-2 pt-1 pb-1 pl-6">
      <p role="alert" className="text-xs text-muted">
        HobbyTracker has been updated since you opened this page, and this needs the new version.
      </p>
      <div className="mt-1.5">
        <ReloadButton />
      </div>
    </div>
  );
}
