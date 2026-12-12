# Rules every plan follows

A plan for something new goes in `docs/plans/`, in the repo, because `~/.claude/plans/` is swept
after 30 days. It has a status table at the top, these rules, and one section per feature with its
tests listed first and the decisions it leaves for the day it is picked up. **Read a feature's
section before starting it, and update the table and the section when it ships.**

These were *Rules every plan below follows* in `docs/plans/games-board-next.md`, the archive,
whose own copy stays as it stood when every feature in it had shipped. The workshops they mention
are that file's numbered sections.

- Read the `docs/` file that CLAUDE.md's map names before touching the code it covers.
- **Write the failing test first and show it red.** Where a rule exists to prevent something, check
  its test by putting the fault back.
- **Anything decided by eye gets rendered options and a pick before any value goes into code.** See
  the memory *Workshop visual choices before building*. **How #1's was run** is in #1 of the
  archive, and it is the pattern to reuse.
- **Never branch on the hobby slug.** Games-only behaviour follows the data — `TitleDetail.hltb`,
  `PassFields.hoursPlayed` — so each feature extends to the other hobbies later with no new
  conditions.
- `data-model.md` counts four places the journal time zone is applied. A feature that adds a fifth
  updates that sentence.
- Columns are paged at 100 titles. Anything that needs a whole column aggregates on the server or
  pages to the end. Never compute it from one page.
- **The board has two layouts.** Below Tailwind's `md` it is one column at a time under a
  switcher pinned to the top (`SIDE_BY_SIDE` in `board/grid.ts`, read through
  `lib/useMediaQuery.ts`). A column that is not shown is not mounted. **Anything that adds to the
  board, a column header or a new page says where it goes at 390px**, and renders it there in its
  workshop. See `docs/design.md`, *On a phone*.
- **Phone tests.**
  - In Vitest, use `windowOfWidth(390)` from `src/test/media.ts`. jsdom has no `matchMedia`, so a
    test without it is quietly a desktop test.
  - In Playwright, use the *on a phone* block in `board.spec.ts` (390×844, `hasTouch`,
    `isMobile`), with `holdAndDrag`, `swipeUp` and `segment()` from `e2e/support/board.ts`.
  - **Never `Input.synthesizeScrollGesture`**: headless Chromium accepts it and moves nothing.
  - **Ask about installing with `channel: 'chromium'`.** Playwright's default headless shell
    has none of Chrome's install machinery, and `Page.getInstallabilityErrors` answers nothing
    there whatever the manifest says. See `e2e/install.spec.ts`.
- **A column's request is `columnQuery` in `Column.tsx`.** Anything else that needs a column's
  answer shares it — the switcher's counts already do — rather than asking again under another key.
- **A word on the board or the Stats page that addresses the owner takes a voice.** A share shows
  both pages to somebody else, so a new phrase with *you*, *your* or *my* in it is a `Voiced` pair
  (`lib/voice.ts`), with a share's form beside it. `SharedBoardPage.test.tsx` and
  `SharedStatsPage.test.tsx` read each page whole for those words. See #9 of the archive.
- **A new drop target goes through `boardCollisions`** (`board/collisions.ts`). If it is pinned, or
  does not otherwise scroll with the page, it has to be measured live as the switcher's segments
  are. dnd-kit moves every target it measured by however far the page scrolls. See
  `docs/board.md`, *Carrying a card onto the phone's switcher*.
- **Deploying** follows `docs/deploy.md`. A request to deploy is not a request to merge.
