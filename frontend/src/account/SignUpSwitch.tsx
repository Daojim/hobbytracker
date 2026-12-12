import { useId, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { closeSignUp, getSignUp, openSignUp, signUpKey, signUpOpenKey } from '../api/signUp';
import { addDays } from '../lib/release';
import { formatJournalDate, formatJournalTime, journalDateInput, todayHere } from '../lib/time';
import { useCopy } from '../lib/useCopy';
import { Choice, LINE } from '../theme/Choice';

type Answer = 'closed' | 'open';

const ANSWERS = [
  { value: 'closed', label: 'Closed' },
  { value: 'open', label: 'Open' },
] as const;

/**
 * Sign-up, as the admin opens it for one person: a choice like the others in Settings, and a line
 * under it.
 *
 * **It closes itself**, after the next new account or after a day, so there is nothing to
 * remember: the user's pick over an invite link, and over a switch left open until it is closed.
 * Open, the line says when. Closed, it names the newest account, which is how you see that the
 * person you opened it for is the one who came in.
 *
 * A switch on a line of its own, *Copy the address* and the name were each picked from renders on
 * 12 December 2026, over a group with the address in a box; every class here is the prototype's.
 * Drawn for the admin alone, by `SettingsMenu`, since the routes refuse everybody else.
 */
export function SignUpSwitch() {
  const queryClient = useQueryClient();
  const line = useId();

  // Asked afresh each time Settings opens, whatever the app has kept: this is the one thing in
  // here that somebody else changes, by signing up.
  const { data: signUp } = useQuery({ queryKey: signUpKey, queryFn: getSignUp, staleTime: 0 });

  const press = useMutation({
    mutationFn: (answer: Answer) => (answer === 'open' ? openSignUp() : closeSignUp()),

    // A read still on its way was asked before the press and would answer after it, putting the
    // switch back to what it was.
    onMutate: () => queryClient.cancelQueries({ queryKey: signUpKey }),

    // Each press answers the state it leaves. The page's own question too, which the delete's
    // warning in this same dialog reads.
    onSuccess: (next) => {
      queryClient.setQueryData(signUpKey, next);
      queryClient.setQueryData(signUpOpenKey, { open: next.open });
    },
  });

  // Nothing until the answer is in, rather than a guess that would flip a moment later.
  if (signUp === undefined) {
    return null;
  }

  // Open with no time it closes at is the server's own setting, which no press here can change,
  // so there is nothing to press.
  if (signUp.open && signUp.closesAt === null) {
    return (
      <div>
        <div className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-3 px-2 py-1 text-sm">
          <span>Sign-up</span>
          <span>Open to everyone</span>
        </div>
        <p className={LINE}>The server’s own setting holds it open, so it isn’t closed from here.</p>
      </div>
    );
  }

  const answer: Answer = press.isPending ? press.variables : signUp.open ? 'open' : 'closed';

  return (
    <div>
      <Choice
        name="Sign-up"
        value={answer}
        options={ANSWERS}
        onChange={(pressed) => {
          if (!press.isPending && pressed !== answer) {
            press.mutate(pressed);
          }
        }}
        describedBy={line}
      />

      {signUp.closesAt === null ? (
        <div id={line}>
          {signUp.newest !== null && (
            <p className={LINE}>
              {`Newest account: ${signUp.newest.displayName}, ${formatJournalDate(signUp.newest.createdAt)}.`}
            </p>
          )}
          <p className={LINE}>Open, it closes itself after one new account, or a day.</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 pt-0.5 pb-1">
          <p id={line} className="text-xs text-muted">
            {`Open until ${closing(signUp.closesAt)}, or the next new account.`}
          </p>
          <CopyAddress />
        </div>
      )}

      {press.isError && (
        <p role="alert" className="px-2 pt-0.5 pb-1 text-xs text-danger">
          {press.variables === 'open'
            ? 'Couldn’t open sign-up. Try again.'
            : 'Couldn’t close sign-up. Try again.'}
        </p>
      )}
    </div>
  );
}

/**
 * When it closes, as somebody would say it. An opening lasts a day, so that is today or tomorrow;
 * the day itself is for a device whose own clock disagrees.
 */
function closing(instant: string): string {
  const day = journalDateInput(instant);
  const today = todayHere();
  const time = formatJournalTime(instant);

  if (day === today) {
    return `today at ${time}`;
  }

  return day === addDays(today, 1)
    ? `tomorrow at ${time}`
    : `${formatJournalDate(instant)} at ${time}`;
}

/**
 * The address to send whoever it was opened for. The app installed on a phone has no address bar
 * to copy it from.
 *
 * Where the browser will not copy it, it is shown beside the button to be copied by hand. Beside
 * rather than in its place: a button that goes takes the keyboard with it, out of the dialog.
 */
function CopyAddress() {
  const address = window.location.origin;
  const { copied, copy } = useCopy();
  const [refused, setRefused] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => void copy(address).then((worked) => setRefused(!worked))}
        className="h-6 rounded border border-line px-2 text-xs font-medium hover:bg-hover"
      >
        {copied ? (
          <>
            <span aria-hidden="true">✓ </span>Copied
          </>
        ) : (
          'Copy the address'
        )}
      </button>
      {refused && <span className="text-xs select-all">{address}</span>}
    </>
  );
}
