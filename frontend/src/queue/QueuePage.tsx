import { Link, Navigate, useParams } from 'react-router';
import { AppHeader } from '../shell/AppHeader';
import { hobbyDefinition, type HobbyDefinition, type QueueDefinition } from '../hobbies';
import { DEFAULT_HOBBY, boardPath, isReadyHobby, type Hobby } from '../shell/hobbies';
import { SIDE_BY_SIDE } from '../board/grid';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useAddToBoard } from '../search/useAddToBoard';
import { PasteBox } from './PasteBox';
import { QueueList } from './QueueList';
import { usePaste } from './usePaste';
import { useQueue } from './useQueue';

/**
 * Your queue (#32): a page of its own at `/board/:hobby/queue`, beside Discover and Stats, the
 * workshop's pick on 27 November 2026 over a panel over the board and a strip under the search box.
 * At 1440 the paste box and the queue sit side by side; on a phone they stack.
 *
 * It names no hobby. A hobby without a `queue` block has no page, and its address goes to the
 * board, as Discover's does.
 */
export function QueuePage() {
  const { hobby } = useParams();

  if (!isReadyHobby(hobby)) {
    return <Navigate to={boardPath(DEFAULT_HOBBY)} replace />;
  }

  const definition = hobbyDefinition(hobby);
  if (definition.queue === null) {
    return <Navigate to={boardPath(hobby)} replace />;
  }

  return <Queue key={hobby} hobby={hobby} definition={definition} queue={definition.queue} />;
}

function Queue({ hobby, definition, queue }: { hobby: Hobby; definition: HobbyDefinition; queue: QueueDefinition }) {
  const wide = useMediaQuery(SIDE_BY_SIDE, true);
  const { columns, statusOf, loaded: boardRead } = useAddToBoard(hobby);
  const { titles, loaded: queueRead, put, takeOut } = useQueue(hobby, queue);

  const paste = usePaste(queue.match, {
    ready: boardRead && queueRead,
    statusOf,
    isQueued: (mediaId) => titles.some((title) => title.id === mediaId),
    put,
    takeOut,
  });

  return (
    <main className="min-h-screen bg-sunken p-4 text-fg md:p-6 2xl:p-8 3xl:p-10">
      <div className="mx-auto max-w-board">
        <AppHeader title="HobbyTracker" hobby={hobby} />

        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-lg font-semibold">Your queue</h2>
          <Link to={boardPath(hobby)} className="text-sm text-muted hover:text-fg">
            <span aria-hidden="true">← </span>
            Back to your board
          </Link>
        </div>
        <p className="mb-4 text-sm text-muted">{queue.lead}</p>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
          <PasteBox queue={queue} definition={definition} paste={paste} />
          <QueueList
            hobby={hobby}
            definition={definition}
            titles={titles}
            columns={columns}
            statusOf={statusOf}
            takeOut={takeOut}
            narrow={!wide}
          />
        </div>
      </div>
    </main>
  );
}
