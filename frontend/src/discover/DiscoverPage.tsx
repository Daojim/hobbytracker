import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useParams } from 'react-router';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppHeader } from '../shell/AppHeader';
import { hobbyDefinition, type DiscoverList, type HobbyDefinition, type SearchHit } from '../hobbies';
import { discoverKey, hiddenKey } from '../board/keys';
import { useAddToBoard } from '../search/useAddToBoard';
import { DEFAULT_HOBBY, boardPath, discoverPath, isReadyHobby, queuePath } from '../shell/hobbies';
import { QueueSymbol } from '../queue/QueueSymbol';
import { useQueued } from '../queue/useQueued';
import type { Hobby } from '../shell/hobbies';
import type { HiddenTitle, RatedTitle } from '../api/types';
import { EyeOff } from './EyeOff';
import { HiddenDialog, forgetHidden } from './HiddenDialog';
import { HiddenTile } from './HiddenTile';
import { WallTile } from './WallTile';

/**
 * A loaded wall is never refreshed behind somebody's back — it stays as it was loaded for as long
 * as it is open, and a fresh visit starts again from page one.
 *
 * It was an hour, when a list was one page. Refreshing a list with Load more behind it asks for
 * every page again, one after another: ten pages of Popular now would be twenty IGDB requests in a
 * few seconds, against a limit of four a second, set off by nothing more than the window coming
 * back into focus. And there is little to gain, because the server keeps each page's answer for
 * the day anyway.
 */
const LIST_FRESH_MS = Infinity;

/**
 * How long a list made from your board is kept once nobody is looking at it: not at all.
 *
 * The other lists are kept for TanStack's five minutes after they are left, so a tab left and
 * returned to shows them as loaded. This one is made from your ratings, and the journal is where a
 * rating changes — on the board, while this page is away — so kept like them, it would go on saying
 * nothing was rated after somebody had gone and rated something. Dropped instead, it is asked for
 * again each time it is opened, which costs IGDB nothing that did not change: the server keeps
 * what IGDB said, under the questions it asked.
 *
 * While it is open it is never refreshed, by {@link LIST_FRESH_MS}'s rule — and so adding a title
 * from it leaves the title on the wall with its column on the cover, as on every list, rather
 * than taking it away from under the pointer.
 */
const YOURS_KEPT_MS = 0;

/**
 * The Discover page: a wall of what the provider would show somebody who has not typed
 * anything, for filling a board without having to know what to search for.
 *
 * A page of its own rather than a strip over the board, which is what search became. Search is
 * finding one thing you have in mind, and the column it lands in wants to be on screen; this is
 * looking along a wall, which wants the room. The way in is a line under the empty search box.
 *
 * It names no hobby. Which lists there are, what each is called and where each is asked for come
 * from `hobbies/`, and a hobby without a `discover` block has no page — its address goes to the
 * board instead.
 */
export function DiscoverPage() {
  const { hobby, list } = useParams();

  // The board's rule: a slug that names no built hobby goes to the board that exists. A
  // component of its own below, so every redirect here comes before any hook.
  if (!isReadyHobby(hobby)) {
    return <Navigate to={boardPath(DEFAULT_HOBBY)} replace />;
  }

  const discover = hobbyDefinition(hobby).discover;

  if (discover === null) {
    return <Navigate to={boardPath(hobby)} replace />;
  }

  const chosen = discover.lists.find((candidate) => candidate.slug === list);

  // No list, or a slug that names none: the first. Replaced rather than pushed, so Back does not
  // return to an address whose only job is to leave.
  if (chosen === undefined) {
    return <Navigate to={discoverPath(hobby, discover.lists[0]!.slug)} replace />;
  }

  return (
    <Discover
      hobby={hobby}
      heading={discover.heading}
      lists={discover.lists}
      list={chosen}
      hidden={discover.hidden}
    />
  );
}

interface DiscoverProps {
  hobby: Hobby;
  heading: string;
  lists: readonly DiscoverList[];
  list: DiscoverList;
  hidden: NonNullable<HobbyDefinition['discover']>['hidden'];
}

/** An Undo pressed on a hidden tile, or Show again in the list of hides. */
interface ShowAgain {
  mediaId: number;
  /** From the card on the wall, whose tile then takes the keyboard back; not from the list. */
  fromTheWall: boolean;
}

function Discover({ hobby, heading, lists, list, hidden }: DiscoverProps) {
  const definition = hobbyDefinition(hobby);
  const queryClient = useQueryClient();

  // The search strip's own add, its idea of what is on the board already and where, and the
  // columns this board will take a title into, so one title cannot read as addable here and on
  // the board there.
  const board = useAddToBoard(hobby);
  const queue = useQueued(hobby);

  // A page at a time. Where the next one starts is the server's to say — two of the lists drop
  // titles after the provider has answered, so page two does not begin a page's worth of places
  // on — and this side only ever hands back what it was told.
  const titles = useInfiniteQuery({
    queryKey: discoverKey(hobby, list.slug),
    queryFn: ({ pageParam }) => list.run(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last.next ?? undefined,
    staleTime: LIST_FRESH_MS,
    // Spread rather than written as `gcTime: undefined` for the other lists, which would override
    // the client's own default rather than leave it alone.
    ...(list.yours === undefined ? {} : { gcTime: YOURS_KEPT_MS }),
  });

  // The games you hid (#23): what the count by the way back to the board says, the list it opens,
  // and what a wall loaded before a hide still holds. Under a key of its own, outside the walls',
  // so nothing that settles it can set a wall asking again.
  const hiddenTitles = useQuery({ queryKey: hiddenKey(hobby), queryFn: () => hidden.list() });

  // What this visit has done about a title: hidden here, and drawn as a card in its tile's place
  // until the page is left — the workshop's pick, as an add leaves its tile — or shown again here,
  // and drawn as its tile whatever the list of hides last said. Kept by the page rather than the
  // tile, because the page outlives a tab and a card has to be one on every wall that holds it.
  const [decided, setDecided] = useState<ReadonlyMap<number, boolean>>(() => new Map());
  const decide = (mediaId: number, isHidden: boolean) =>
    setDecided((was) => new Map(was).set(mediaId, isHidden));

  // Hidden before this visit, and not shown again on it. The server leaves these off every list,
  // so only a wall loaded before the hide can still hold one — TanStack keeps a list for five
  // minutes after it is left — and the page drops it as the server would.
  const hiddenBefore = useMemo(
    () =>
      new Set(
        (hiddenTitles.data ?? [])
          .map((title) => title.mediaId)
          .filter((mediaId) => !decided.has(mediaId)),
      ),
    [hiddenTitles.data, decided],
  );

  // Where the keyboard goes once a hide or an Undo has redrawn its tile. The control pressed goes
  // with the tile it was in, and the keyboard with it would fall to the top of the page.
  const refocus = useRef<number | null>(null);

  const hide = useMutation({
    mutationFn: (hit: SearchHit) => hidden.hide(hit.id),

    // Into the list's answer at once rather than asked for again, so the count moves with the
    // card. A game hidden already — in another tab — keeps its place, as the server keeps it.
    onSuccess: (_nothing, hit) => {
      queryClient.setQueryData<HiddenTitle[]>(hiddenKey(hobby), (was = []) =>
        was.some((title) => title.mediaId === hit.id)
          ? was
          : [{ mediaId: hit.id, title: hit.title, coverUrl: hit.coverUrl }, ...was],
      );

      refocus.current = hit.id;
      decide(hit.id, true);
    },
  });

  const show = useMutation({
    mutationFn: ({ mediaId }: ShowAgain) => hidden.show(mediaId),

    onSuccess: (_nothing, { mediaId, fromTheWall }) => {
      forgetHidden(queryClient, hobby, mediaId);

      // From the list, the keyboard is the list's to place.
      if (fromTheWall) {
        refocus.current = mediaId;
      }

      decide(mediaId, false);
    },
  });

  const [listing, setListing] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLAnchorElement>(null);

  // Back to what opened the list, or, when the last hide was taken back from inside it and the
  // count has gone, to the way back to the board beside where it was.
  const closeList = () => {
    setListing(false);
    (opener.current ?? back.current)?.focus();
  };

  // Every page so far, as one wall. A title already on it is dropped rather than drawn twice:
  // the server keeps the provider's answer for hours and asks again at midnight, so a page loaded
  // either side of that can carry a title the page before it already showed.
  const hits = useMemo(() => {
    const seen = new Set<number>();

    return (titles.data?.pages ?? [])
      .flatMap((page) => page.titles)
      .filter((hit) => {
        if (seen.has(hit.id) || hiddenBefore.has(hit.id)) {
          return false;
        }

        seen.add(hit.id);
        return true;
      });
  }, [titles.data, hiddenBefore]);

  // Why each title is on a list made from your board, gathered from every page so far. A title a
  // later page carries again keeps the reason it was drawn with, as it keeps its place.
  const reasons = useMemo(() => {
    const gathered = new Map<number, readonly RatedTitle[]>();

    for (const page of titles.data?.pages ?? []) {
      for (const [id, seeds] of Object.entries(page.because ?? {})) {
        if (!gathered.has(Number(id))) {
          gathered.set(Number(id), seeds);
        }
      }
    }

    return gathered;
  }, [titles.data]);

  // The server's count of what a list of yours starts from, which is what says why it is empty.
  // Nought has a line of its own; a list with seeds and nothing left to offer says what any list
  // says, since telling somebody with three games rated 9 to go and rate one would be wrong.
  const empty =
    list.yours !== undefined && titles.data?.pages[0]?.seeds === 0
      ? list.yours.empty
      : 'Nothing on this list right now.';

  // Focus goes to the first title a page added, where reading carries on. The new tiles arrive
  // above the button, so left there, somebody on a keyboard would have to go back through all of
  // them to reach the first. Moved once the tiles are drawn, which is after the page arrives.
  const wall = useRef<HTMLUListElement>(null);
  const firstNew = useRef<number | null>(null);

  // Forgotten when the tabs move on. This component outlives a tab — each list is the same page
  // with a different prop — so a page asked for on one list and found in the cache on the way
  // back would otherwise take focus when nobody had pressed anything. Declared first, because
  // effects run in order and on a tab change this one has to win.
  useEffect(() => {
    firstNew.current = null;
  }, [list.slug]);

  useEffect(() => {
    const index = firstNew.current;

    if (index === null || hits.length <= index) {
      return;
    }

    firstNew.current = null;
    wall.current?.children[index]?.querySelector('h3')?.focus();
  }, [hits.length]);

  const loadMore = () => {
    firstNew.current = hits.length;
    void titles.fetchNextPage();
  };

  // The keyboard handed over once a tile is redrawn: to Undo on the card a hide left, and back to
  // the mark on the tile an Undo brought back — the first button in either. Only when it fell with
  // the control that was pressed, so somebody who moved on before the answer came keeps their place.
  useEffect(() => {
    const mediaId = refocus.current;

    if (mediaId === null) {
      return;
    }

    refocus.current = null;

    if (document.activeElement !== null && document.activeElement !== document.body) {
      return;
    }

    wall.current?.children[hits.findIndex((hit) => hit.id === mediaId)]
      ?.querySelector('button')
      ?.focus();
  }, [decided, hits]);

  return (
    // The board's gutter at every width, 16px on a phone, so the header does not step sideways
    // between the two pages.
    <main className="min-h-screen bg-sunken p-4 text-fg md:p-6 2xl:p-8 3xl:p-10">
      <div className="mx-auto max-w-board">
        <AppHeader title="HobbyTracker" hobby={hobby} />

        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-lg font-semibold">{heading}</h2>
          <div className="flex items-baseline gap-4">
            {/* How many games you hid, from the first hide on, opening the list of them: by the way
                back to the board, the #23 workshop's pick over a row in Settings. Its words are the
                card's and the mark's, an eye struck through and the word hidden. */}
            {(hiddenTitles.data?.length ?? 0) > 0 && (
              <button
                ref={opener}
                type="button"
                aria-haspopup="dialog"
                onClick={() => setListing(true)}
                className="inline-flex items-baseline gap-1.5 text-sm text-muted hover:text-fg"
              >
                <EyeOff className="size-3.5 self-center" />
                {hiddenTitles.data?.length} hidden
              </button>
            )}
            {/* The way to your queue (#32), drawn as the way back is, with the queue's mark before it
                as the hidden count has its eye, and no count: the follow-up's pick, since Most
                played is the list a board is filled backwards from. */}
            {definition.queue !== null && (
              <Link to={queuePath(hobby)} className="inline-flex items-baseline gap-1.5 text-sm text-muted hover:text-fg">
                <QueueSymbol className="size-3.5 self-center" />
                Your queue
              </Link>
            )}
            <Link ref={back} to={boardPath(hobby)} className="text-sm text-muted hover:text-fg">
              <span aria-hidden="true">← </span>
              Back to your board
            </Link>
          </div>
        </div>

        {/* Pills rather than the hobby nav's underline, picked from rendered comparisons: under
            that nav a second underlined row read as a second level of the same menu. They wrap
            on a phone, where an underlined row would scroll its last tab off the screen.

            Links, so each list is an address — Back returns to the list before, and a list can be
            sent to somebody — with aria-current free, as the hobby nav has it. */}
        <nav aria-label="Lists">
          <ul className="flex flex-wrap gap-2">
            {lists.map((candidate) => (
              <li key={candidate.slug}>
                <NavLink
                  to={discoverPath(hobby, candidate.slug)}
                  className={({ isActive }) =>
                    `inline-block rounded-full border px-3 py-1 text-sm font-medium ${
                      isActive
                        ? 'border-accent bg-surface text-accent'
                        : 'border-line text-muted hover:bg-hover hover:text-fg'
                    }`
                  }
                >
                  {candidate.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <p className="mt-3 mb-4 text-sm text-muted">{list.blurb}</p>

        {titles.isPending && <p className="text-sm text-muted">Loading…</p>}

        {titles.error !== null && !titles.isFetchNextPageError && (
          // The API keeps "IGDB is unhappy" (502) apart from "this app is broken" (500), so this
          // passes on what it said rather than flattening it into "something went wrong". A later
          // page failing says so by the button instead, under the titles it leaves in place.
          <p role="alert" className="text-sm text-danger">
            {titles.error.message}
          </p>
        )}

        {board.error !== null && (
          <p role="alert" className="text-sm text-danger">
            {board.error.message}
          </p>
        )}

        {/* A hide that failed leaves its tile as it was, and says why here, as an add does. One
            taken back from the list says so in the list while it is open. */}
        {hide.error !== null && (
          <p role="alert" className="text-sm text-danger">
            {hide.error.message}
          </p>
        )}

        {show.error !== null && !listing && (
          <p role="alert" className="text-sm text-danger">
            {show.error.message}
          </p>
        )}

        {titles.isSuccess && hits.length === 0 && !titles.hasNextPage && (
          <p className="text-sm text-muted">{empty}</p>
        )}

        {hits.length > 0 && (
          // Eight across from 1280px, picked from rendered comparisons over six: sixteen games
          // before any scrolling rather than six, with each cover still wider than the strip's.
          // A page is 48 long, which fills the last row at 2, 3, 4, 8 and 12 across alike — and
          // so does every page after it.
          //
          // Labelled rather than headed, as the strip is: the list's name is already on the tab
          // above it, and the heading levels below the page's are the tiles' own.
          <ul
            ref={wall}
            aria-label={list.label}
            className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-8 3xl:grid-cols-12"
          >
            {hits.map((hit) =>
              decided.get(hit.id) === true ? (
                <HiddenTile
                  key={hit.id}
                  hit={hit}
                  onUndo={() => show.mutate({ mediaId: hit.id, fromTheWall: true })}
                />
              ) : (
                <WallTile
                  key={hit.id}
                  hit={hit}
                  onBoard={board.statusOf(hit.id)}
                  adding={board.isAdding(hit.id) || (queue?.isPutting(hit.id) ?? false)}
                  onAdd={board.add}
                  queued={queue === null ? null : queue.isQueued(hit.id)}
                  onQueue={() => queue?.put(hit)}
                  columns={board.columns}
                  definition={definition}
                  because={reasons.get(hit.id) ?? null}
                  onHide={() => hide.mutate(hit)}
                />
              ),
            )}
          </ul>
        )}

        {titles.hasNextPage ? (
          // Picked from rendered comparisons on 24 September 2026 over a full-width bar, the
          // same button on a rule, and an accent link: the tile's own Add button at its own
          // width, so there is nothing new to learn, and at 119px nothing that reads as part of
          // the wall. Twice the gap between rows above it, so it never reads as another row.
          <div className="mt-8">
            {titles.isFetchNextPageError && (
              // Pressing the button again is the retry, so it stays where it is, under this.
              <p role="alert" className="mb-3 text-center text-sm text-danger">
                {titles.error?.message}
              </p>
            )}

            <div className="flex justify-center">
              <button
                type="button"
                disabled={titles.isFetchingNextPage}
                onClick={loadMore}
                className="h-9 rounded border border-line bg-surface px-6 text-sm font-medium hover:bg-hover disabled:opacity-50"
              >
                {titles.isFetchingNextPage ? 'Loading…' : 'Load more'}
              </button>
            </div>
          </div>
        ) : (
          hits.length > 0 && (
            // Also picked from the renders, over saying nothing: without it the end of a list
            // looks the same as a page that stopped loading. Worded as the sibling of the empty
            // list's line above.
            <p className="mt-8 text-center text-sm text-muted">
              That's everything on this list right now.
            </p>
          )
        )}
      </div>

      {listing && (
        <HiddenDialog
          titles={hiddenTitles.data ?? []}
          onShow={(mediaId) => show.mutate({ mediaId, fromTheWall: false })}
          error={show.error}
          onClose={closeList}
        />
      )}
    </main>
  );
}
