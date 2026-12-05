import { useCallback, useRef } from 'react';
import { NavLink } from 'react-router';
import { SIDE_BY_SIDE } from '../board/grid';
import { useMediaQuery } from '../lib/useMediaQuery';
import { UpdatedLine, UpdatedMark } from '../news/Updated';
import { WhatsNewLine, WhatsNewWord } from '../news/WhatsNew';
import { useBehind } from '../news/behind';
import { useNews } from '../news/useNews';
import { SettingsMenu } from '../theme/SettingsMenu';
import { ThemeMenu } from '../theme/ThemeMenu';
import { SessionBadge } from './SessionBadge';
import { useHeaderBoards } from './headerBoards';
import { HOBBIES, boardPath, type Hobby } from './hobbies';

export interface AppHeaderProps {
  /** What the app is. Rendered as the page's one h1. */
  title: string;

  /**
   * Whose board this header sits over, for the one setting that belongs to a board rather than
   * to the whole app: which columns it leaves off. Required, because the header is only ever
   * drawn over a board — and a Settings panel quietly missing its Columns group is the failure a
   * default here would allow.
   */
  hobby: Hobby;
}

/**
 * The bar across the top, and the hobbies under it.
 *
 * It used to carry a link to the other screen, back when there was one: search had a page of its
 * own and the two were one click apart in each direction. Search sits above the board now, so the
 * link had nowhere left to point, and the row it used to share is the nav's.
 *
 * The five hobbies that do not exist yet are plain text, not disabled links and not disabled
 * buttons. There is nothing behind them to operate, and a disabled control claims it would work
 * under some other condition — so there is nothing to focus and nothing announced as operable.
 * Each says "Soon" in words as well as being dim, which is the rule the destructive controls
 * follow too: nothing here is signalled by colour alone.
 *
 * Dim means `text-muted` and nothing further. An opacity on top of it was the first attempt and
 * was wrong: every theme's `--muted` is chosen to clear 4.5:1 against its own surface, and
 * fading it takes it back under — silently, because index.css.test.ts checks the tokens rather
 * than what a component does to them afterwards.
 *
 * Exactly one palette and one Settings, and it has to stay that way. `useTheme` holds its state
 * locally on purpose — themes are CSS, so there is no provider — which means a second of either
 * would read storage once on mount and then keep drawing the old choice. The themes are the
 * palette's since #27 and the rest is Settings', so each preference has one control.
 */
export function AppHeader({ title, hobby }: AppHeaderProps) {
  // The boards taken off in Settings since #27, less the one you are on, which the nav always
  // names: a board taken off still opens at its address, and the nav says where you are.
  const off = useHeaderBoards();
  const named = HOBBIES.filter((each) => each.slug === hobby || !off.has(each.slug));

  // What is new since the account last looked (#36): the word in the top right from 768px, and
  // below that a line under the nav, because a 390 phone's top right has no room for it. Read
  // through the board's own breakpoint, as Settings' Journal row is. Once read it goes, and the
  // keyboard goes to the gear, behind which every entry is kept.
  //
  // A page left open across a deploy says so in the same places, Updated and Reload, and offers
  // nothing new while it does: a page from before an update cannot know what is new in it.
  const wide = useMediaQuery(SIDE_BY_SIDE, true);
  const news = useNews();
  const behind = useBehind();
  const gear = useRef<HTMLButtonElement>(null);
  const toSettings = useCallback(() => gear.current?.focus(), []);

  return (
    <header className="mb-6">
      <div className="flex items-baseline gap-4">
        <h1 className="text-2xl font-semibold">{title}</h1>

        {/* Top right, and pushed there rather than positioned, so it stays put when the title
            wraps on a narrow screen. Relative, for What's new's panel to hang from its right
            edge. */}
        <div className="relative ml-auto flex items-center gap-3 self-center">
          {wide && (behind ? <UpdatedMark /> : news.offered && <WhatsNewWord news={news} onShut={toSettings} />)}
          <SessionBadge />
          <ThemeMenu />
          <SettingsMenu hobby={hobby} gear={gear} />
        </div>
      </div>

      <nav aria-label="Hobbies" className="mt-3 border-b border-line-soft">
        {/* Scrolls rather than wraps: six tabs and a narrow window is the one case where a
            wrapped second row would push the board down for no gain. */}
        <ul className="-mb-px flex gap-1 overflow-x-auto">
          {named.map((hobby) => (
            <li key={hobby.slug} className="shrink-0">
              {hobby.ready ? (
                <NavLink
                  to={boardPath(hobby.slug)}
                  // aria-current comes free, which is the whole reason this is a NavLink. Not
                  // `end`: a hobby's Discover page lives under its board's address and is still
                  // that hobby, so the nav has to say so there too.
                  className={({ isActive }) =>
                    `inline-block border-b-2 px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'border-accent text-accent'
                        : 'border-transparent text-muted hover:text-fg'
                    }`
                  }
                >
                  {hobby.label}
                </NavLink>
              ) : (
                <span className="inline-block border-b-2 border-transparent px-3 py-2 text-sm text-muted">
                  {hobby.label}{' '}
                  <span className="rounded bg-hover px-1 py-0.5 text-[0.625rem] tracking-wide uppercase">
                    Soon
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {!wide && (behind ? <UpdatedLine /> : news.offered && <WhatsNewLine news={news} onShut={toSettings} />)}
    </header>
  );
}
