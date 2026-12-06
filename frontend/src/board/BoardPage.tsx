import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { activityYears, wholeColumn } from '../api/library';
import { PICK_BUTTON_ID, PickButton } from '../pick/PickButton';
import { PickPanel, pickTitleId } from '../pick/PickPanel';
import { AppHeader } from '../shell/AppHeader';
import { BoardSearch } from '../search/BoardSearch';
import { noteResultId } from '../search/NoteResults';
import { resultTitleId } from '../search/SearchResult';
import { useJournal } from '../journal/useJournal';
import { CARD_CLASS, CardFace, cardAnswerId, cardTitleId } from './Card';
import { Column, columnQuery, leftOutCountId } from './Column';
import { ColumnSwitcher } from './ColumnSwitcher';
import { ComingSoon, upcomingQuery } from './ComingSoon';
import { calendarTitleId } from './UpcomingRows';
import { EntryDrawer } from '../journal/EntryDrawer';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useOverlayHistory } from '../lib/useOverlayHistory';
import { useBoard } from './useBoard';
import { useSelecting } from './useSelecting';
import { SelectBar } from './SelectBar';
import { YearPicker } from './YearPicker';
import { ALL_MANUAL, wholeColumnKey, yearFor, yearsKey } from './keys';
import { BOARD_GAP, SIDE_BY_SIDE, boardTracks } from './grid';
import { useHiddenColumns } from './hiddenColumns';
import { setColumnCollapsed, useCollapsedColumns } from './collapsedColumns';
import { useCardShows } from './cardShows';
import { columnsFor, hobbyDefinition } from '../hobbies';
import { DEFAULT_HOBBY, boardPath, isReadyHobby, statsPath } from '../shell/hobbies';
import type { Hobby } from '../shell/hobbies';
import type { LibrarySort, LogStatus } from '../api/types';

export function BoardPage() {
  const { hobby } = useParams();

  // A slug that names no hobby, or one whose board is not built yet. `movies` is in hobby_lu and
  // the API answers it, so what this prevents is not a 404 — it is a board of empty columns, which
  // reads as broken rather than as unbuilt. The same reasoning leaves the nav's five unready
  // hobbies as plain text rather than as links to somewhere disappointing.
  //
  // A component of its own so the redirect can come before any hook rather than after all of
  // them: returning early from Board would make every hook below it conditional.
  if (!isReadyHobby(hobby)) {
    return <Navigate to={boardPath(DEFAULT_HOBBY)} replace />;
  }

  return <Board hobby={hobby} />;
}

/**
 * A hobby's board.
 *
 * Each column fetches itself, which is what makes a sort or a year on one of them cost nothing
 * on the others — and what lets a column taken off in Settings cost nothing at all.
 */
function Board({ hobby }: { hobby: Hobby }) {
  const definition = hobbyDefinition(hobby);

  // Per column, not board-wide: Completed is worth reading by rating while Backlog stays in the
  // order you put it in.
  const [sorts, setSorts] = useState<Record<LogStatus, LibrarySort>>(ALL_MANUAL);
  // Which year the board is showing, when nobody has said: the latest year there is — or the
  // last one there was, once the list has nothing in it at all.
  //
  // **Following it is right and the empty list is the exception.** The list is derived from
  // timestamps a move writes *and clears*, so it moves in both directions and the board has to
  // go with it both ways: replaying a game finished in 2024 starts a pass dated now, and
  // deleting that pass takes the year away again — a board that would not follow either way
  // answers the gesture by putting the card it is about off screen.
  //
  // An empty list is the one case where following says nothing and costs something. No year
  // existing means nothing anywhere carries a timestamp, so every logged title is in Backlog,
  // which is exempt from the year — the board reads identically under 2026 and under *All
  // years*, and the only thing that changes is what the control claims. It used to flip to All
  // years on the drag that emptied it, which moves three columns onto a different cache entry
  // for no visible gain: that is how a card ended up mounted in two columns at once, and see
  // `useBoard` for what that did to it. See YearPicker for the other half of this, which is
  // that a year the board is reading stays on offer after the list has dropped it.
  const [followed, setFollowed] = useState<number | undefined>(undefined);
  // And what the reader said, which outranks all of that. `null` is "they have not said", a
  // different state from `{ year: undefined }` — that one is All years, an answer somebody gave.
  const [chosen, setChosen] = useState<{ year?: number } | null>(null);
  // Every column side by side, or a phone's one at a time. Side by side where there is no media
  // query to ask, which is jsdom — every component test but the phone's gets the board as it was.
  const sideBySide = useMediaQuery(SIDE_BY_SIDE, true);
  // Which column a phone is showing. Kept while the window is wide, so turning a phone sideways
  // and back returns to the column you were reading.
  const [shown, setShown] = useState<LogStatus>('Backlog');
  // Which title's journal is open, if any, and the way in and out of it. One at a time: the
  // drawer covers the board. Shared with the Stats page since #25; see useJournal.
  const journal = useJournal();
  const journalFor = journal.openFor;
  // Which card is asking to be removed, if any. Held here rather than in the card because a
  // refetch remounts cards — the same fact that makes focus go back to the drawer's opener by
  // id rather than by a stored element — and a confirm that closes itself when a background
  // refetch lands is one nobody can trust. One at a time, as the drawer's deletes are.
  const [removingFor, setRemovingFor] = useState<number | null>(null);
  // And which card has its options open, held here for exactly the same reason. One at a time
  // falls out of that, which is what you want anyway: two open menus on one board is two
  // questions nobody asked.
  const [menuFor, setMenuFor] = useState<number | null>(null);

  // Whether "What should I play next?" is open: a history entry, as the journal is, so a phone's
  // Back closes it. A pick's name opens the journal on top of it, as a second entry, and Back from
  // the journal comes back to the pick where it was. The entry holds an id because the journal's
  // does; the picker is only ever open for the one Backlog, so it opens for 1.
  const { openFor: pickFor, open: openPick, close: closePick } = useOverlayHistory('pick');
  const picking = pickFor !== null;

  const { data: years } = useQuery({
    queryKey: yearsKey(hobby),
    queryFn: () => activityYears(hobby),
  });

  // The whole Backlog, which the picker draws from — a column on the board is one page of it.
  // Asked for only while the picker is open, and afresh each time it opens.
  const whole = useQuery({
    queryKey: wholeColumnKey(hobby, 'Backlog'),
    queryFn: () => wholeColumn(hobby, 'Backlog'),
    enabled: picking,
  });

  // Set during render, which is React's own way of adjusting state to something that arrived
  // from outside — an effect would paint one board with no year and refetch every column on the
  // way to the one it was always going to show.
  const latest = years?.[0];
  if (latest !== undefined && latest !== followed) {
    setFollowed(latest);
  }

  const year = chosen !== null ? chosen.year : followed;

  const board = useBoard({ hobby, sorts, year });

  // Which column is selecting, if any, what is ticked in it and its run of moves (#37): held here
  // for the reason the card asking and the open menu are, since a refetch remounts the cards a
  // selection is ticked on. The moves are the board's own.
  const selecting = useSelecting({ moveMany: board.moveMany });

  // The columns this board draws, in board order: the hobby's, less any taken off in Settings.
  // One list, read once, and handed to everything that has to agree about it — the grid, the
  // calendar whose width is counted in the grid's tracks, and every card's menu, whose moves come
  // from it. A column left off is not rendered at all, so it asks the API for nothing and is not
  // a drop target; the titles in it stay exactly where they were.
  const hidden = useHiddenColumns(hobby);

  // Which columns show only their header, as each column's arrow left them (#29): remembered per
  // board and per browser, Dropped collapsed until it is opened. Read side by side alone, below.
  const collapsed = useCollapsedColumns(hobby);

  // What a card shows, for the card a drag lifts, so it is the card it was lifted from.
  const cardShows = useCardShows(hobby);
  const columns = columnsFor(hobby).filter((column) => !hidden.has(column.status));

  // What a phone shows of those: the column chosen, or Backlog once the chosen one is taken off
  // in Settings. Backlog cannot be taken off, so the board always has a first column to fall
  // back to. The others are not mounted at all rather than hidden — see SIDE_BY_SIDE for why a
  // column out of sight must also be out of the drag.
  const showing = columns.find(({ status }) => status === shown) ?? columns[0]!;
  const drawn = sideBySide ? columns : [showing];
  const switching = !sideBySide && columns.length > 1;

  // The column selecting (#37), while it is one the board draws, and what ends it while the board
  // renders: the column out of sight, by a phone's switch, Settings or its arrow, or the year or
  // its sort changed under the ticks. See useSelecting's watch.
  const selectingColumn = drawn.find(({ status }) => status === selecting.column);
  selecting.watch({
    year,
    sort: selecting.column === null ? undefined : sorts[selecting.column],
    shown: selectingColumn !== undefined && !(sideBySide && collapsed.has(selectingColumn.status)),
  });

  // When the picker closes, back to the button that opened it, by id, as the journal's opener is
  // found and for its reason: see useJournal.
  const wasPicking = useRef(false);
  useEffect(() => {
    if (picking) {
      wasPicking.current = true;
    } else if (wasPicking.current) {
      wasPicking.current = false;
      document.getElementById(PICK_BUTTON_ID)?.focus();
    }
  }, [picking]);

  // A card asking whether it was finished takes the keyboard when it starts asking, as the
  // journal's question does: the menu item or the drag that asked has gone. Here rather than in
  // the card, and when the question changes rather than when the card mounts, because a refetch
  // remounts cards — taking the keyboard on every mount would take it back from wherever it had
  // gone since. By id, for the reason the drawer's opener is found by id.
  const leavingFor = board.leaving?.mediaId ?? null;
  const leavingTo = board.leaving?.to ?? null;
  useEffect(() => {
    if (leavingFor !== null && leavingTo !== null) {
      document.getElementById(cardAnswerId(leavingFor))?.focus();
    }
  }, [leavingFor, leavingTo]);

  // Every way into the drawer on the board: a card, a calendar row, a search result's name, a note
  // a search found, a pick's name in "What should I play next?", or a title in the list under one
  // of a column header's counts. Each names the element the keyboard goes back to.
  const openJournalFrom = journal.openFrom;

  return (
    // 16px on a phone. 24 there, with the column's own 12 inside it, put the cards 36px in from
    // either edge of a 390px screen.
    <main className="min-h-screen bg-sunken p-4 text-fg md:p-6 2xl:p-8 3xl:p-10">
      <div className="mx-auto max-w-board">
        <AppHeader title="HobbyTracker" hobby={hobby} />

        {/* Above the board rather than on a screen of its own, so the column a title is
            about to land in is visible while you decide.

            Keyed on the hobby, and that key is the whole of what empties the box when the nav
            goes from one board to another. Everything the bar holds belongs to the board it was
            typed on — and clearing the term from inside it would not have been enough, because
            the debounced copy has already settled by the time the prop changes: the first render
            under the new hobby sends the old word to the new provider, measured, before any
            effect could run. Remounting starts all of it empty at once.

            A result on your board opens its journal from its name, the third door into the
            drawer: a title just found can be written about without going to look for its card.
            A note a search found is the fourth, and the one that says where in the journal to go. */}
        <BoardSearch
          key={hobby}
          hobby={hobby}
          onOpen={(mediaId) => openJournalFrom(resultTitleId(mediaId), mediaId)}
          onOpenNote={(mediaId, noteId, words) =>
            openJournalFrom(noteResultId(noteId), mediaId, { note: { noteId, words } })
          }
        />

        {/* Nothing until the years arrive, and that is deliberate rather than a missing
            loading state. The board opens on the latest year there is, so rendering before they
            are known would be a board showing every year — briefly, and then not — with four
            columns refetched on the way to the one it was always going to be. YearPicker held
            this same rule for this same reason while it owned the query. */}
        {years !== undefined && (
          <>
            {/* Above the board and outside every column, because it narrows three of them. It
                lived in the Completed header while completed_at was the only date it meant.

                The way to the Stats page shares its row: beside the year it is about, and taking
                that year there. Picked from renders on 2 October 2026 over a link in the header,
                which is about the app rather than one board, and a button by the picker, which
                read as a second control. The row is there on a phone too. */}
            <div
              className={`mb-3 flex items-center gap-4 ${
                definition.stats === null ? 'justify-end' : 'justify-between'
              }`}
            >
              {definition.stats !== null && (
                <Link
                  to={statsPath(hobby, year ?? 'all')}
                  className="text-sm font-medium text-accent hover:underline"
                >
                  {`Stats for ${year ?? 'all years'}`}
                  <span aria-hidden="true"> →</span>
                </Link>
              )}
              <YearPicker
                years={years}
                value={year}
                onChange={(picked) => setChosen({ year: picked })}
              />
            </div>

            <DndContext {...board.dnd}>
              {/* A phone's one column at a time, chosen here. Inside the DndContext because each
                  segment is a drop target: carry a card up onto one and it moves there. Not
                  drawn with only Backlog on the board, where there is nothing to choose. */}
              {switching && (
                <ColumnSwitcher
                  columns={columns}
                  requestFor={(status) =>
                    columnQuery(hobby, status, sorts[status], yearFor(status, year))
                  }
                  shown={showing.status}
                  onShow={setShown}
                  lifted={board.dragging !== null}
                />
              )}

              {/* Two across before all of them. Four across a 768px window left each one 168px,
                  which after the well, the card and the cover is about 32px of title — every name
                  a stack of broken words. The tracks follow how many columns there are, and the
                  calendar under the board reads the same count so its edge lands on their lines;
                  see grid.ts. data-board is what scopes the e2e card() locator to the board, so a
                  search result cannot answer to it. */}
              <div
                data-board=""
                className={`grid items-start ${BOARD_GAP} ${boardTracks(drawn.length)}`}
              >
                {drawn.map(({ status, label }) => (
                  <Column
                    key={status}
                    hobby={hobby}
                    status={status}
                    label={label}
                    sort={sorts[status]}
                    onSortChange={(sort) => setSorts((current) => ({ ...current, [status]: sort }))}
                    year={yearFor(status, year)}
                    // Collapsed only side by side, where a long column is a page to scroll past.
                    // On a phone, choosing a column in the switcher is already asking to see it,
                    // and a collapse would want a second tap for that, so what is stored does
                    // not apply there and there is no arrow.
                    collapsed={sideBySide ? collapsed.has(status) : undefined}
                    onToggleCollapse={
                      sideBySide
                        ? () => setColumnCollapsed(hobby, status, !collapsed.has(status))
                        : undefined
                    }
                    namedAbove={switching}
                    onMove={(mediaId, to) => board.move(mediaId, status, to)}
                    removal={{
                      mediaId: removingFor,
                      onAsk: setRemovingFor,
                      onCancel: () => setRemovingFor(null),
                      onConfirm: (mediaId) => {
                        setRemovingFor(null);
                        board.remove(mediaId);
                      },
                    }}
                    leaving={{
                      mediaId: leavingFor,
                      to: leavingTo,
                      onReplay: board.replay,
                      onPutBack: board.putBack,
                      onStay: board.stay,
                    }}
                    menu={{
                      mediaId: menuFor,
                      onOpen: setMenuFor,
                      onClose: () => setMenuFor(null),
                      columns,
                    }}
                    onOpen={(mediaId, options) =>
                      openJournalFrom(cardTitleId(mediaId), mediaId, {
                        askHowLong: options?.askHowLong,
                      })
                    }
                    // A title from the list under one of the header's counts, which is where the
                    // keyboard goes back to: the list has gone, and its card can be a page away.
                    // At Hours played from the list of the titles without your hours, because
                    // logging them is what that list is for.
                    onOpenLeftOut={(mediaId, list) =>
                      openJournalFrom(leftOutCountId(status, list), mediaId, {
                        atHours: list === 'withoutPlayed',
                      })
                    }
                    // Backlog's way into the picker, on a board whose hobby has one. Handed to
                    // the column here, because only your own board draws a Column.
                    action={
                      status === 'Backlog' && definition.picker !== null ? (
                        <PickButton question={definition.picker.question} onPick={() => openPick(1)} />
                      ) : undefined
                    }
                    // Select, on every column of every board while it has cards: nothing in a
                    // move is one hobby's, so no board says otherwise (#37, round one's pick over
                    // the plan's games first).
                    select={selecting.forColumn(status, { year, sort: sorts[status] })}
                  />
                ))}
              </div>

              {/* What the cursor carries. A card cannot follow the pointer out of its own column and
                  stay in the list, and a second sortable with the same id would be ambiguous to
                  dnd-kit — so the overlay wears the card's face without being one. */}
              {/* dropAnimation={null}, or releasing a card tweens the overlay back to the rect it
                  started in and only then re-renders it where it was dropped — which reads as the card
                  being yanked home before it changes its mind. The optimistic cache update has already
                  put it in the new column by then, so there is nothing worth animating towards. */}
              {/* z-40 rather than dnd-kit's own 999, so a phone's switcher can be lifted over the
                  card being carried to it (z-50 while a drag is on, in ColumnSwitcher). Over
                  everything else on the board either way. */}
              <DragOverlay dropAnimation={null} zIndex={40}>
                {board.dragging !== null && (
                  <div className={`${CARD_CLASS} cursor-grabbing shadow-lg`}>
                    <CardFace item={board.dragging} shows={cardShows} />
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          </>
        )}

        {/* Under the board and outside the DndContext, because it is a view of Backlog rather
            than a place a card can be dropped: an unreleased title is a real Backlog entry, and
            this draws the ones that are not out yet on a time axis instead of in the well.

            Outside the years gate above as well. The calendar has nothing to do with which year
            the board is reading — everything on it is in the future, and Backlog is exempt from
            the year anyway — so waiting on that query would hold it back for no reason.

            Deliberately not inside `data-board`: the e2e card() locator is scoped there so a
            search result cannot answer to it, and a calendar row must not either. */}
        <ComingSoon
          hobby={hobby}
          columns={columns.length}
          query={upcomingQuery(hobby)}
          voice="own"
          remembers
          onOpen={(mediaId) => openJournalFrom(calendarTitleId(mediaId), mediaId)}
        />

        {/* The bar a selection is moved from, while anything is ticked (#37): at the window's
            foot, and the room it takes at the page's, so it comes last. Before the drawer, whose
            scrim shares its layer and so covers it. */}
        {selectingColumn !== undefined && (
          <SelectBar
            hobby={hobby}
            status={selectingColumn.status}
            label={selectingColumn.label}
            request={columnQuery(
              hobby,
              selectingColumn.status,
              sorts[selectingColumn.status],
              yearFor(selectingColumn.status, year),
            )}
            ticked={selecting.ticked}
            columns={columns}
            pinned={!sideBySide}
            moving={selecting.moving}
            failure={selecting.failure}
            onMove={(cards, to, said) =>
              void selecting.move({
                cards,
                from: selectingColumn.status,
                to,
                label: columns.find((column) => column.status === to)?.label ?? to,
                said,
              })
            }
            onDone={() => selecting.end({ handBack: true })}
          />
        )}
      </div>

      {journalFor !== null && (
        <EntryDrawer
          hobby={hobby}
          mediaId={journalFor}
          onClose={journal.close}
          {...journal.opening}
          // The board's own list and the board's own move, so the pass's heading offers what a
          // card's menu offers and moves the card the way the menu does.
          columns={columns}
          onMove={(from, to) => board.moveAndWait(journalFor, from, to)}
          onPutBack={(to) => board.putBackAndWait(journalFor, to)}
        />
      )}

      {picking && definition.picker !== null && (
        <PickPanel
          hobby={hobby}
          items={whole.data}
          error={whole.error}
          // Under the journal a pick's name opened, kept with its pick for Back.
          covered={journalFor !== null}
          // Start playing moves to Playing, so it is offered only while the board draws Playing:
          // the card menu's rule, or the pick would go somewhere off screen.
          canStart={columns.some(({ status }) => status === 'InProgress')}
          onStart={(item) => {
            // The board's own move, so the start is stamped as a drag into Playing stamps it.
            board.move(item.mediaId, 'Backlog', 'InProgress');
            // On a phone, show the column it went to, or it only seems to vanish from Backlog.
            setShown('InProgress');
            closePick();
          }}
          onOpen={(mediaId) => openJournalFrom(pickTitleId(mediaId), mediaId)}
          onClose={closePick}
        />
      )}
    </main>
  );
}
