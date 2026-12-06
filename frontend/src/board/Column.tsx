import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useDndContext, useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { listColumn } from '../api/library';
import { Card, SelectingCard, type OpenJournal } from './Card';
import { SelectButton } from './SelectButton';
// The queue's tick, before the line a column says once its selection has moved, as the queue's
// line has it (#37).
import { Check } from '../queue/parts';
import { SortSelect } from './SortSelect';
import { type BoardColumn, hobbyDefinition } from '../hobbies';
import { COLUMN_PAGE_SIZE, columnKey } from './keys';
import { cardsOf, columnPages, totalOf, type ColumnRequest } from './columnPages';
import { columnHoursLines, type HoursLine, type HoursPart, type LeftOutList } from './columnHours';
import { ESTIMATE_POLL_BUDGET_MS, ESTIMATE_POLL_MS, waitingOn } from './estimates';
import { usePace, type Pace } from '../lib/pace';
import type { Voice } from '../lib/voice';
import { CollapseArrow } from './CollapseArrow';
import type {
  ColumnHours,
  LeftOutTitle,
  LibraryItem,
  LibrarySort,
  LogStatus,
} from '../api/types';

/** The id a column droppable answers to, so a drop onto empty space still names a column. */
export const droppableId = (status: LogStatus) => `column:${status}`;

/**
 * A stable handle on a header's count, which the journal hands the keyboard back to when it was
 * opened from that count's list. By id for `cardTitleId`'s reason: the list has gone by then, and
 * a column's refetch would leave a reference pointing at nothing. One board is drawn at a time
 * and a column has one of each count, so the column and the list are enough to name it.
 */
export const leftOutCountId = (status: LogStatus, list: LeftOutList) =>
  `left-out-${status}-${list}`;

/**
 * One column's request, for the column and for anything else that needs its answer.
 *
 * The phone's switcher counts every column from this, so a segment's count is the total its
 * column shows: the same key, so the column on screen and its segment share one fetch, and the
 * same year, so Completed's segment does not count every year's completions under a column
 * showing this one's. A page of 100 at a time, the next a press of Load more (#35); see
 * `columnPages` for how the pages are asked for.
 */
export const columnQuery = (
  hobby: string,
  status: LogStatus,
  sort: LibrarySort,
  year: number | undefined,
): ColumnRequest => ({
  queryKey: columnKey(hobby, status, sort, year),
  queryFn: (page) => listColumn({ hobby, status, sort, year, page, pageSize: COLUMN_PAGE_SIZE }),
});

/**
 * Removing a title, as the whole column sees it: which card is currently asking, and what to do
 * about it. Held above the board rather than in each card — see {@link CardRemoval}.
 */
export interface ColumnRemoval {
  mediaId: number | null;
  onAsk: (mediaId: number) => void;
  onCancel: () => void;
  onConfirm: (mediaId: number) => void;
}

/**
 * A card leaving Completed, as the whole column sees it: which card is asking whether it was
 * finished, where it was asked to go, and the three answers. Held above the board for the same
 * reason — see `CardLeaving`.
 */
export interface ColumnLeaving {
  mediaId: number | null;
  to: LogStatus | null;
  onReplay: () => void;
  onPutBack: () => void;
  onStay: () => void;
}

/**
 * Which card has its options open, if any. Same shape and same reasoning as ColumnRemoval:
 * one at a time, held above the board because a refetch remounts cards.
 */
export interface ColumnMenu {
  mediaId: number | null;
  onOpen: (mediaId: number) => void;
  onClose: () => void;
  /** The columns the board is drawing, handed on to every card's menu. See `CardMenu.columns`. */
  columns: readonly BoardColumn[];
}

/**
 * A column's Select mode (#37), as the column sees it: whether it is the one selecting, what is
 * ticked, and the presses. Held above the board, for `ColumnRemoval`'s reason: a refetch remounts
 * cards, and a selection is what the reader ticked, whatever the column is redrawn from.
 */
export interface ColumnSelect {
  /** This column is the one selecting: one column at a time. */
  on: boolean;
  /** What is ticked, by id. It may name a card that has left the column; that one is not drawn. */
  ticked: ReadonlySet<number>;
  /** The ticked cards are being moved, and nothing in the column can be pressed until they have. */
  busy: boolean;
  /**
   * What this column's last selection came to, under its heading, the queue's line with its tick:
   * *3 moved to Dropped.* Until selecting begins again, anywhere. Null otherwise.
   */
  moved: string | null;
  /** *Select* pressed: this column selects, nothing ticked. */
  onStart: () => void;
  /** *Done* pressed, here or in the bar: nothing selects, and the keyboard is on *Select*. */
  onDone: () => void;
  /** A card or its box pressed, with the column's cards in order for Shift's run. */
  onPress: (mediaId: number, order: readonly number[], press: SyntheticEvent) => void;
  /** *Select all*, or with everything ticked, nothing: the cards loaded, never the column. */
  onAll: (mediaIds: readonly number[]) => void;
  /** On every box: Shift with Space read from the key (see useSelection), and Escape leaving. */
  onKeyDown: (event: KeyboardEvent) => void;
}

export interface ColumnProps {
  hobby: string;
  status: LogStatus;
  /** What a person calls this column. "Playing" is a label; `InProgress` is the protocol. */
  label: string;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
/**
   * The year this column is narrowed to, if any. The board decides which columns get one — see
   * `yearFor` — and a column narrows itself by simply not asking.
   */
  year?: number;
  /**
   * Whether the column shows its cards, and what its arrow does (#29). Handed side by side alone:
   * on a phone, choosing a column in the switcher is asking to see it, so a column there has no
   * arrow and shows its cards whatever is stored.
   */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  /**
   * The switcher directly above already says this column's name and count, as it does on a
   * phone. The heading stays for a screen reader, because it is what names the column's region,
   * and only leaves the screen.
   */
  namedAbove?: boolean;
  /** Moves a card to another column. The column it leaves is this one, so it goes unsaid. */
  onMove: (mediaId: number, to: LogStatus) => void;
  removal: ColumnRemoval;
  leaving: ColumnLeaving;
  menu: ColumnMenu;
  onOpen: OpenJournal;

  /**
   * Opens a title from the list under one of the header's counts, saying which. A door of its own
   * rather than `onOpen`, because the keyboard goes back to the count when the journal closes and
   * not to a card: the list has gone, and the card can be a page away.
   */
  onOpenLeftOut: (mediaId: number, list: LeftOutList) => void;

  /**
   * Something only your board offers, beside the sort control: Backlog's way into "What should
   * I play next?". Handed to the frame from here because a share's columns wear the same frame,
   * and a share moves nothing.
   */
  action?: ReactNode;

  /** The Select mode, which this column's header offers while it has cards (#37). */
  select: ColumnSelect;
}

/** A column of your own board: a drop target, and a stack of cards you can carry and open. */
export function Column({
  hobby,
  status,
  label,
  sort,
  onSortChange,
  year,
  collapsed = false,
  onToggleCollapse,
  namedAbove = false,
  onMove,
  removal,
  leaving,
  menu,
  onOpen,
  onOpenLeftOut,
  action,
  select,
}: ColumnProps) {
  // The ref goes on the section, and it has to. It used to hang off the card list below, which
  // is not rendered while the column is collapsed — so a closed Dropped column had no rect at
  // all, `closestCorners` could never pick it, and a card let go over that corner of the board
  // landed in Completed instead, which is next to it and does have one. Registering the hook
  // was never enough on its own; a droppable with no node is not a droppable.
  //
  // The section exists collapsed or open and is `min-h-24`, so a collapsed column is a real
  // target the whole time — which is the point of it, since dropping something is exactly the
  // moment you have not got the column open. Every column collapses since #29, Dropped's fold
  // having been the only one.
  const { setNodeRef } = useDroppable({ id: droppableId(status), data: { status } });

  // Whether a drag would land here, which is *not* the same question as this droppable being
  // the one under the cursor — and reading `isOver` off the hook above was the whole of what
  // made an occupied column feel closed.
  //
  // dnd-kit's `over` is whatever the cursor is nearest, and inside a column that is almost
  // always one of its cards rather than the column itself: a column with anything in it is
  // mostly cards. So `isOver` was false for every part of the column a person would actually
  // aim at, and the only strip that tinted was the empty space below the last card. The drop
  // was never blocked — `onDragEnd` has always read the status off whatever is under the
  // cursor, card or column — but nothing on screen said so, so the empty space is where people
  // learned to aim.
  //
  // Both answers carry `{ status }` in their drag data, the column from the droppable above and
  // a card from its sortable, so asking what the target *column* is takes one comparison and no
  // knowledge of which kind of thing answered.
  //
  // It stays true while reordering inside one column, which is right: that is where the card
  // is going to land.
  const { over } = useDndContext();
  const isOver = (over?.data.current as { status?: LogStatus } | undefined)?.status === status;

  // What the drawer's "How long will it take me?" was told — a store, because it is told over
  // this column and the Backlog line has to hear it then rather than at the next mount.
  const { pace } = usePace(hobby);

  const request = columnQuery(hobby, status, sort, year);

  // Whether the column has cards to tick, from the frame's own pages: the same key, so the same
  // answer and no second request, as a phone's segment counts its column.
  const hasCards = cardsOf(useInfiniteQuery(columnPages(request)).data).length > 0;

  // *Select* after *Pick* and before the sort control, while the column has cards and is open: a
  // collapsed column has none to tick, and stays a place the bar can move cards into. *Done* in
  // its place while this column selects (#37).
  const selectButton =
    select.on || (hasCards && !collapsed) ? (
      <SelectButton
        status={status}
        selecting={select.on}
        onPress={select.on ? select.onDone : select.onStart}
        onKeyDown={select.onKeyDown}
      />
    ) : null;

  return (
    <ColumnFrame
      hobby={hobby}
      status={status}
      label={label}
      sort={sort}
      onSortChange={onSortChange}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      namedAbove={namedAbove}
      request={request}
      voice="own"
      pace={pace}
      dropRef={setNodeRef}
      tinted={isOver}
      action={
        action === undefined && selectButton === null ? undefined : (
          <>
            {action}
            {selectButton}
          </>
        )
      }
      onOpenLeftOut={onOpenLeftOut}
    >
      {(items, total) => (
        <>
          {select.moved !== null && (
            <p className="inline-flex items-start gap-1.5 text-sm text-muted">
              <span className="mt-1">
                <Check />
              </span>
              {select.moved}
            </p>
          )}
          {select.on ? (
            <SelectingCards items={items} total={total} select={select} />
          ) : (
            <SortableContext
              items={items.map((item) => item.mediaId)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="flex flex-col gap-cardgap">
                {items.map((item) => (
                  <Card
                    key={item.mediaId}
                    item={item}
                    onMove={onMove}
                    removal={{
                      confirming: removal.mediaId === item.mediaId,
                      onAsk: () => removal.onAsk(item.mediaId),
                      onCancel: removal.onCancel,
                      onConfirm: () => removal.onConfirm(item.mediaId),
                    }}
                    leaving={{
                      to: leaving.mediaId === item.mediaId ? leaving.to : null,
                      onReplay: leaving.onReplay,
                      onPutBack: leaving.onPutBack,
                      onStay: leaving.onStay,
                    }}
                    menu={{
                      open: menu.mediaId === item.mediaId,
                      onOpen: () => menu.onOpen(item.mediaId),
                      onClose: menu.onClose,
                      columns: menu.columns,
                    }}
                    onOpen={onOpen}
                    // Every other mode is a read-only view. Offering a drag there would promise a
                    // ranking the API is not going to store.
                    draggable={sort === 'manual'}
                  />
                ))}
              </ul>
            </SortableContext>
          )}
        </>
      )}
    </ColumnFrame>
  );
}

/**
 * A column's cards in the Select mode (#37): *Select all* over them, or *Select the 100 shown*
 * while the column holds more than it has loaded, since a selection is what is on screen and the
 * rest is a Load more away; and each card with its box. Not a sortable among them, so nothing
 * drags, and the column is still a place a card from another can be dropped.
 */
function SelectingCards({
  items,
  total,
  select,
}: {
  items: LibraryItem[];
  total: number;
  select: ColumnSelect;
}) {
  const order = items.map((item) => item.mediaId);
  const everything = items.length > 0 && items.every((item) => select.ticked.has(item.mediaId));

  return (
    <>
      <label className="flex items-center gap-2 text-xs text-muted">
        <input
          type="checkbox"
          className="accent-accent"
          checked={everything}
          disabled={select.busy}
          onKeyDown={select.onKeyDown}
          onChange={() => select.onAll(everything ? [] : order)}
        />
        {total > items.length ? `Select the ${items.length} shown` : 'Select all'}
      </label>

      <ul className="flex flex-col gap-cardgap">
        {items.map((item) => (
          <SelectingCard
            key={item.mediaId}
            item={item}
            ticked={select.ticked.has(item.mediaId)}
            disabled={select.busy}
            onPress={(press) => select.onPress(item.mediaId, order, press)}
            onKeyDown={select.onKeyDown}
          />
        ))}
      </ul>
    </>
  );
}

export interface ColumnFrameProps {
  hobby: string;
  status: LogStatus;
  label: string;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  namedAbove?: boolean;

  /** Where the column's answer comes from: your board's library, or a share's. */
  request: ColumnRequest;

  /** Who the header's words are to: the board's owner, or — on a share — nobody. */
  voice: Voice;

  /**
   * How much the reader plays, for Backlog's second line — the reader's own pace, about their
   * own board, so a share is handed none.
   */
  pace: Pace | null;

  /** The droppable this column is on your board. Absent on a share, where nothing lands. */
  dropRef?: (element: HTMLElement | null) => void;

  /** Whether a card held over the board would land here, which tints the well. */
  tinted?: boolean;

  /** Beside the sort control, on your board alone. See `ColumnProps.action`. */
  action?: ReactNode;

  /**
   * Opens a title from a header count's list, on your board alone. A share hands none, so its
   * counts stay words, and a list a share's answer ever carried would still not be drawn: a list
   * is the titles you have something to do about, and a share can do nothing.
   */
  onOpenLeftOut?: (mediaId: number, list: LeftOutList) => void;

  /**
   * The cards, drawn from every page of the column loaded so far, each title once, and how many
   * titles the column holds, all of them: *Select the 100 shown* says the two apart (#37).
   */
  children: (items: LibraryItem[], total: number) => ReactNode;
}

/**
 * Everything a column is apart from its cards: the well, the arrow that collapses it, the heading
 * and its count, the hours under it, the sort control, and what it says while loading or with
 * nothing in it. Collapsed, it is all of that with no cards.
 *
 * One frame for your board's columns and for a share's, so the two cannot drift: a share's
 * column is this, around faces with nothing in their hands. The cards are the caller's, because
 * that is where the two differ.
 */
export function ColumnFrame({
  hobby,
  status,
  label,
  sort,
  onSortChange,
  collapsed = false,
  onToggleCollapse,
  namedAbove = false,
  request,
  voice,
  pace,
  dropRef,
  tinted = false,
  action,
  onOpenLeftOut,
  children,
}: ColumnFrameProps) {
  const headingId = useId();

  // Until when this column is willing to keep asking about a title HowLongToBeat has not
  // answered for yet. Zero means it is not waiting for anything. See estimates.ts.
  const [pollUntil, setPollUntil] = useState(0);

  // Every page loaded so far, the next a press (#35). A poll asks for all of them again, as every
  // refetch does, so the cards a reader has loaded stay loaded.
  const {
    data,
    isPending,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteQuery({
    ...columnPages(request),

    // A function rather than a number, and that is load-bearing. TanStack calls this to schedule
    // each next ask, so the budget is re-read against the clock every time — where a number
    // computed during render would be read once and never reconsidered, because a refetch that
    // changes nothing does not re-render and so never revises it.
    refetchInterval: () => (Date.now() < pollUntil ? ESTIMATE_POLL_MS : false),
  });

  const items = cardsOf(data);

  // The whole column's, from its first page: the count, and the hours the server adds up over
  // every title rather than over the pages a reader has loaded.
  const first = data?.pages[0];
  const total = totalOf(data);

  const waiting = waitingOn(items);

  // A fresh budget whenever the set of waiting titles changes, so a title added while the last
  // one is still being looked up is not left on the tail end of somebody else's clock. When the
  // set empties, the budget goes to zero and the asking stops on the next evaluation.
  useEffect(() => {
    setPollUntil(waiting === '' ? 0 : Date.now() + ESTIMATE_POLL_BUDGET_MS);
  }, [waiting]);

  // Where the keyboard goes once a press of Load more has its answer (#35), set after the answer
  // and taken in an effect, once the cards it brought are drawn and the button is enabled again.
  const cards = useRef<HTMLDivElement>(null);
  const loadButton = useRef<HTMLButtonElement>(null);
  const [handOff, setHandOff] = useState<{ to: 'card'; index: number } | { to: 'button' } | null>(
    null,
  );

  useEffect(() => {
    if (handOff === null) {
      return;
    }

    if (handOff.to === 'button') {
      loadButton.current?.focus();
      return;
    }

    // The first card the page added, by its place among the cards: its title, which opens its
    // journal, or on a share, where a card has nothing to press, its name, which a face with no
    // handlers makes focusable from script alone. See CardFace.
    const name = cards.current?.querySelectorAll<HTMLElement>('[data-card-name]')[handOff.index];
    (name?.querySelector<HTMLElement>('button') ?? name)?.focus();
  }, [handOff]);

  const loadMore = () => {
    const from = items.length;

    void fetchNextPage().then((result) => {
      // Only while the keyboard is where the press left it: on the button, or nowhere, which is
      // where Chromium puts it when the button is disabled under it. Somebody who went elsewhere
      // while the page came keeps their place.
      const active = document.activeElement;
      if (active !== null && active !== document.body && active !== loadButton.current) {
        return;
      }

      // To the first card the press added, which arrived above the button: left on the button, a
      // reader on a keyboard would go back up through every one of them to reach it. Discover's
      // rule. And back to the button when the page failed, since a press again is the retry.
      setHandOff(result.isError ? { to: 'button' } : { to: 'card', index: from });
    });
  };

  const muted = status === 'Dropped';
  const definition = hobbyDefinition(hobby);

  // How long the column's titles take, which the server adds up over the whole column rather
  // than the pages of it loaded. See columnHours.ts for what each column says.
  const hours =
    first === undefined ? [] : columnHoursLines(definition, status, first, voice, pace);

  return (
    <section
      ref={dropRef}
      aria-labelledby={headingId}
      className={`flex min-h-24 flex-col rounded-xl border p-3 transition-colors ${
        muted ? 'border-dropped/30 opacity-70' : 'border-line-soft'
      } ${tinted ? 'bg-drop' : 'bg-well'}`}
    >
      {/* Positioned so that a count's list opens under the whole header, at the column's
          width, wherever in it the count sits: 240px at 1440 and 332px on a phone, picked from
          renders on 3 November 2026 after a first list of 288px ran past its column. */}
      <div className="relative mb-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Before the heading: see CollapseArrow. Its 28px with the gap put Completed's sort
              control under the heading at 1440, and Playing's and On Hold's at 1280, which the
              renders showed and the pick took. */}
          {onToggleCollapse !== undefined && (
            <CollapseArrow collapsed={collapsed} name={label} onToggle={onToggleCollapse} />
          )}
          <h2
            id={headingId}
            className={`text-sm font-medium tracking-wide uppercase ${namedAbove ? 'sr-only' : ''}`}
          >
            {label} <span className="text-muted">{total}</span>
          </h2>

          {/* On a phone the heading is off the screen and the switcher says its name, so the
              hours take its place, beside the sort control. Picked over a line under each
              segment's count, which made the pinned switcher taller on every column and had no
              room for Completed's comparison. */}
          {namedAbove && (
            <HoursLines
              status={status}
              lines={hours}
              named={first?.hours}
              onOpen={onOpenLeftOut}
            />
          )}

          <div className="ml-auto flex items-center gap-1">
            {action}
            <SortSelect
              status={status}
              label={label}
              lengthLabel={definition.lengthLabel}
              value={sort}
              onChange={onSortChange}
              voice={voice}
            />
          </div>
        </div>

        {/* Side by side, a line of its own under the heading's row, which this leaves exactly as
            it was. The two placements that shared the row, after the count or before the sort
            control, put every column's sort control on a second line even at 1440px. Chosen
            from screenshots on 1 October 2026. */}
        {!namedAbove && (
          <HoursLines
            status={status}
            lines={hours}
            named={first?.hours}
            onOpen={onOpenLeftOut}
            className="mt-1"
          />
        )}
      </div>

      {/* Collapsed, no cards and so no Load more, its pages kept for when it opens again: the
          query is the frame's, and the frame is there either way (#35). */}
      {!collapsed && (
        <div ref={cards} className="flex flex-1 flex-col gap-cardgap">
          {isPending && <p className="text-sm text-muted">Loading…</p>}
          {/* A later page that failed says so by the button instead, under the cards it leaves
              in place: Discover's rule. */}
          {error !== null && !isFetchNextPageError && (
            <p role="alert" className="text-sm text-danger">
              {error.message}
            </p>
          )}

          {children(items, total)}

          {data !== undefined && items.length === 0 && (
            <p className="text-sm text-muted">Nothing here yet.</p>
          )}

          {/* While the column has pages left: today's line over Discover's button, word for word
              and at its own width at every width, the picks from renders on 28 November 2026 over
              the button alone and over "Load 15 more". The one foot that says how many are left
              when the heading is far up the page, and it changes nothing that was there. Twice
              the gap between cards above it, so it never reads as another card. And nothing once
              every page is in, the column ending as every column ends, the pick over a line
              saying so. */}
          {hasNextPage && (
            <div className="mt-cardgap flex flex-col items-center gap-2">
              <p className="text-center text-xs text-muted">
                Showing {items.length} of {total}
              </p>

              {isFetchNextPageError && (
                // Pressing the button again is the retry, so it stays where it is, under this.
                <p role="alert" className="text-center text-sm text-danger">
                  {error?.message}
                </p>
              )}

              <button
                ref={loadButton}
                type="button"
                disabled={isFetchingNextPage}
                onClick={loadMore}
                className="h-9 rounded border border-line bg-surface px-6 text-sm font-medium hover:bg-hover disabled:opacity-50"
              >
                {isFetchingNextPage ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * A column's hours, one muted line each, or nothing at all, and on your board each count of the
 * titles a figure leaves out as a button that opens a list of them.
 *
 * Each line reads aloud in words, as a card's length badge does: `~1,034 h` is a tilde and a
 * letter to a screen reader. Kept out of the heading, which is what names the column's region.
 *
 * **A line is its pieces rather than one image, since #20**, because a button cannot live inside
 * an image: a piece that does not read aloud as it prints keeps its spoken form, and the rest is
 * words. The count is in the accent, the colour of the words that open a journal elsewhere, which
 * was the user's pick over a dotted underline, from renders on 3 November 2026. Its list gives
 * each title a cover and a name, with no heading, and a row opens that title's journal.
 */
function HoursLines({
  status,
  lines,
  named,
  onOpen,
  className = '',
}: {
  status: LogStatus;
  lines: HoursLine[];
  /** The column's hours, which on your board name the titles each count leaves out. */
  named: ColumnHours | undefined;
  /** Opens a title from a list. A share has none to hand, and draws its counts as words. */
  onOpen: ((mediaId: number, list: LeftOutList) => void) | undefined;
  className?: string;
}) {
  const [open, setOpen] = useState<LeftOutList | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  /** What a count can open: nothing on a share, and nothing the server did not name. */
  const titlesOf = (which: LeftOutList): readonly LeftOutTitle[] =>
    onOpen === undefined ? [] : (named?.[which] ?? []);

  // A list whose titles have all gone, given an estimate while it was open, closes rather than
  // standing open over nothing, and stays closed when its count comes back. Adjusted during
  // render, as the board adjusts its year to a list of years that changed under it.
  const showing = open !== null && titlesOf(open).length > 0 ? open : null;
  if (open !== null && showing === null) {
    setOpen(null);
  }

  // A press anywhere else shuts it, which is the card menu's mechanism for the card menu's
  // reason, and it makes a press on another column's count one more press outside this one.
  useEffect(() => {
    if (showing === null) {
      return;
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) {
        setOpen(null);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [showing]);

  // The keyboard goes into the list as it opens: the count has done its job, and the titles are
  // what is next. Each time one opens, which pressing the line's other count does as well.
  useEffect(() => {
    if (showing !== null) {
      list.current?.querySelector('button')?.focus();
    }
  }, [showing]);

  if (lines.length === 0) {
    return null;
  }

  function pieceOf(part: HoursPart) {
    if (part.counts !== undefined && titlesOf(part.counts).length > 0) {
      const which = part.counts;

      return (
        <button
          type="button"
          id={leftOutCountId(status, which)}
          aria-expanded={showing === which}
          onClick={() => setOpen(showing === which ? null : which)}
          className="text-accent hover:underline"
        >
          {part.text}
        </button>
      );
    }

    return part.spoken === part.text ? (
      part.text
    ) : (
      <span role="img" aria-label={part.spoken}>
        {part.text}
      </span>
    );
  }

  return (
    <div
      ref={box}
      // Caught here rather than at the document, as the card menu's Escape is: the journal
      // listens there, and two listeners for one key is how they start disagreeing.
      onKeyDown={(event) => {
        if (event.key === 'Escape' && showing !== null) {
          setOpen(null);
          document.getElementById(leftOutCountId(status, showing))?.focus();
        }
      }}
      // The keyboard leaving for anywhere else closes it, as a press elsewhere does. Each column
      // keeps its own list, so this is what keeps two from being open at once. Focus going
      // nowhere, which is a press on the list's own padding, is that press's to decide.
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (showing !== null && next !== null && !box.current?.contains(next)) {
          setOpen(null);
        }
      }}
      className={`text-xs text-muted tabular-nums ${className}`}
    >
      {lines.map((line) => (
        <span key={line.text} className="block">
          {line.parts.map((part, index) => (
            <Fragment key={index}>
              {index > 0 && ' · '}
              {pieceOf(part)}
            </Fragment>
          ))}
        </span>
      ))}

      {/* Under the whole header and at its width, from the positioned header round it, and over
          the cards. z-10 is a card's open menu's layer: under the phone's pinned switcher, which
          a list scrolled up must go beneath as a card does, and under the drawer. */}
      {showing !== null && (
        <div
          ref={list}
          role="group"
          aria-labelledby={leftOutCountId(status, showing)}
          className="absolute inset-x-0 top-full z-10 mt-1 flex flex-col rounded-lg border border-line bg-surface p-1 text-sm text-fg shadow-xl"
        >
          {titlesOf(showing).map((title) => (
            <button
              key={title.mediaId}
              type="button"
              onClick={() => {
                setOpen(null);
                onOpen?.(title.mediaId, showing);
              }}
              className="flex items-center gap-2 rounded px-2 py-1 text-left hover:bg-hover"
            >
              {title.coverUrl === null ? (
                <span aria-hidden="true" className="h-8 w-6 shrink-0 rounded-sm bg-hover" />
              ) : (
                <img
                  src={title.coverUrl}
                  alt=""
                  className="h-8 w-6 shrink-0 rounded-sm object-cover"
                />
              )}
              <span className="flex min-w-0 flex-col">
                <span className="line-clamp-2">{title.title}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
