import { expect, test, type Page } from '@playwright/test';
import { resetDatabase } from './support/database';
import { signIn } from './support/auth';
import { awaitEstimate, estimate } from './support/hltb';
import {
  answerFinished,
  card,
  column,
  drag,
  entriesFor,
  openJournal,
  passSaved,
  seed,
  setSort,
  titlesIn,
  today,
  todayOnCard,
  writeNote,
} from './support/board';

/**
 * Journalling a title from the board.
 *
 * The rating, the notes and the dates were reachable by the API and by nothing else — the card
 * has rendered a rating since the board was built and there was no way to set one. These check
 * the loop closes: change it in the drawer, see it on the card.
 */

/**
 * The pass's box for a date, by its role and its exact name. Since #24 a Day | Year switch sits
 * beside each date's label, named *Started as*, which a bare `getByLabel('Started')` also finds;
 * and the finish's label is the pass's own heading, *Completed*, which names its section too.
 */
const dateBox = (page: Page, label: string) =>
  page.getByRole('dialog').getByRole('textbox', { name: label, exact: true });
const startedBox = (page: Page) => dateBox(page, 'Started');

test.beforeEach(async ({ page }) => {
  resetDatabase();

  // Every board route is behind [Authorize] now, and the session is a cookie on this page's
  // context — which is also why the helpers below seed through page.request rather than the
  // standalone request fixture, since those two keep separate cookie jars.
  await signIn(page);
  await page.goto('/board');
});

test('rating a game from the board puts the rating on its card', async ({ page }) => {
  await seed(page.request, 'Celeste', 'InProgress', { startedAt: '2026-08-10' });
  await page.reload();

  await openJournal(page, 'Celeste');
  await page.getByRole('spinbutton', { name: 'Exact rating' }).fill('8.5');
  await passSaved(page);
  await page.getByRole('button', { name: 'Close' }).click();

  await expect(
    card(page, 'Celeste').getByRole('img', { name: 'Rated 8.5 out of 10' }),
  ).toBeVisible();

  // And it is stored, not just on screen.
  await page.reload();
  await expect(
    card(page, 'Celeste').getByRole('img', { name: 'Rated 8.5 out of 10' }),
  ).toBeVisible();
});

test('saving says so, and stops saying so once you change something', async ({
  page,
}) => {
  // Nothing is pressed any more, so this line is the whole of what says a write happened at
  // all — and the real API is what makes the test worth having, since it is the refetch after
  // the write that used to take the message away with the form it sat in.
  await seed(page.request, 'Celeste', 'InProgress');
  await page.reload();

  await openJournal(page, 'Celeste');
  await page.getByRole('spinbutton', { name: 'Exact rating' }).fill('8.5');

  // Scoped to the dialog, because the board behind it has a role="status" of its own: dnd-kit
  // mounts a live region to announce a drag, and it is empty except while one is happening. A
  // bare getByRole('status') matches both and fails as a strict-mode violation — which the Vitest
  // suite cannot show, because it mounts the drawer without the board's DndContext around it.
  const confirmation = page.getByRole('dialog').getByRole('status');
  await expect(confirmation).toHaveText('Saved');

  // It is a claim about what is on screen, not an announcement about the past, so editing
  // takes it back rather than a timer running out.
  await page.getByRole('spinbutton', { name: 'Exact rating' }).fill('9.1');
  await expect(confirmation).toHaveCount(0);
});

test('a rating the column would round is refused before it is sent', async ({ page }) => {
  // numeric(3,1) rounds 8.75 to 8.8 rather than rejecting it, so accepting one would mean
  // reporting a rating the database does not hold.
  await seed(page.request, 'Celeste', 'InProgress', { startedAt: '2026-08-10' });
  await page.reload();

  await openJournal(page, 'Celeste');
  await page.getByRole('spinbutton', { name: 'Exact rating' }).fill('8.75');

  // Not passSaved: the refusal is the point, so there is never going to be a confirmation to
  // wait for. The message is what arrives instead, and it arrives when the timer looks.
  await expect(page.getByRole('alert')).toContainText('one decimal place');
  await expect(page.getByRole('dialog').getByRole('status')).toHaveCount(0);

  await page.getByRole('button', { name: 'Close' }).click();
  await expect(card(page, 'Celeste').getByRole('img', { name: /Rated/ })).toHaveCount(0);
});


test('the rating slider answers to the keyboard, a tenth at a time', async ({ page }) => {
  // jsdom has no slider to press: the arrow keys a range input answers to are the browser's,
  // not ours, and "it comes for free" is only true if something checks.
  await seed(page.request, 'Celeste', 'InProgress', { startedAt: '2026-08-10', rating: 8 });
  await page.reload();

  await openJournal(page, 'Celeste');
  await page.getByRole('slider', { name: 'Rating' }).focus();
  for (let nudge = 0; nudge < 5; nudge += 1) {
    await page.keyboard.press('ArrowRight');
  }

  await expect(page.getByRole('spinbutton', { name: 'Exact rating' })).toHaveValue('8.5');
  await passSaved(page);
  await page.getByRole('button', { name: 'Close' }).click();

  await expect(
    card(page, 'Celeste').getByRole('img', { name: 'Rated 8.5 out of 10' }),
  ).toBeVisible();
});

test('clearing a rating takes it off the card', async ({ page }) => {
  await seed(page.request, 'Celeste', 'InProgress', { startedAt: '2026-08-10', rating: 8.5 });
  await page.reload();

  await openJournal(page, 'Celeste');
  await page.getByRole('button', { name: 'Clear rating' }).click();
  await passSaved(page);
  await page.getByRole('button', { name: 'Close' }).click();

  await expect(card(page, 'Celeste').getByRole('img', { name: /Rated/ })).toBeHidden();

  // Cleared, not merely blanked on screen: PUT sends the null that empties the column.
  await page.reload();
  await expect(card(page, 'Celeste').getByRole('img', { name: /Rated/ })).toBeHidden();
});


test('a card names the genre it is coloured by, picking the specific one', async ({
  page,
}) => {
  // Hollow Knight is Adventure, Platform and Indie at IGDB. Indie is not painted at all and
  // Adventure describes half the catalogue, so the card should read Platform.
  await seed(page.request, 'Hollow Knight', 'Backlog');
  await page.reload();

  await expect(card(page, 'Hollow Knight').getByText('Platform')).toBeVisible();
});

test('choosing a genre in the drawer recolours the card', async ({ page }) => {
  await seed(page.request, 'Hollow Knight', 'Backlog');
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  await page.getByLabel('Genre').selectOption('Adventure');
  await page.getByRole('button', { name: 'Close' }).click();

  await expect(card(page, 'Hollow Knight').getByText('Adventure')).toBeVisible();
  await expect(card(page, 'Hollow Knight').getByText('Platform')).toBeHidden();

  // Against the game, so it survives a reload and would survive a replay.
  await page.reload();
  await expect(card(page, 'Hollow Knight').getByText('Adventure')).toBeVisible();
});

test('a refresh brings genres to a title that predates them', async ({ page }) => {
  // media rows are only ever written by a search, so a column added to the schema is empty on
  // the library you already have. This is what the backfill is for.
  const mediaId = await seed(page.request, 'Celeste', 'Backlog');
  await page.request.post('/api/games/refresh');

  await page.reload();
  await expect(card(page, 'Celeste').getByText('Platform')).toBeVisible();

  const refreshed = await page.request.get(`/api/games/${mediaId}`);
  expect(((await refreshed.json()) as { genres: string[] }).genres).toEqual(['Indie', 'Platform']);
});

test('a corrected start date shows on the card', async ({ page }) => {
  await seed(page.request, 'Celeste', 'InProgress', { startedAt: '2026-08-10' });
  await page.reload();
  await expect(card(page, 'Celeste')).toContainText('Aug 10, 2026');

  await openJournal(page, 'Celeste');
  await startedBox(page).fill('2026-08-01');
  await passSaved(page);
  await page.getByRole('button', { name: 'Close' }).click();

  await expect(card(page, 'Celeste')).toContainText('Aug 1, 2026');
});

/**
 * A date kept as a year (#24): the Day | Year switch beside each date's label, round two's pick,
 * and a card printing the year alone, round three's.
 */
test.describe('a date kept as a year', () => {
  const switchOf = (page: Page, label: string) =>
    page.getByRole('dialog').getByRole('group', { name: `${label} as` });

  test('the switch keeps a finish as its year, and the card prints the year alone', async ({
    page,
  }) => {
    const celeste = await seed(page.request, 'Celeste', 'Completed', {
      completedAt: '2019-03-03T12:00:00',
    });
    await page.reload();
    await expect(card(page, 'Celeste')).toContainText('Mar 3, 2019');

    await openJournal(page, 'Celeste');
    await switchOf(page, 'Completed').getByRole('button', { name: 'Year' }).click();

    // The day's year, carried, and nothing invented: what the box shows is what is saved.
    await expect(dateBox(page, 'Completed')).toHaveValue('2019');
    await passSaved(page);
    await page.getByRole('button', { name: 'Close' }).click();

    await expect(card(page, 'Celeste')).toContainText('2019');
    await expect(card(page, 'Celeste')).not.toContainText('Mar 3');
    const [pass] = await entriesFor(page.request, celeste);
    expect(pass).toMatchObject({ completedAt: null, completedYear: 2019 });

    // The journal opens on the year it keeps, in Year mode.
    await page.reload();
    await openJournal(page, 'Celeste');
    await expect(dateBox(page, 'Completed')).toHaveValue('2019');
    await expect(switchOf(page, 'Completed').getByRole('button', { name: 'Year' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('a year typed for a start is kept as the year, and a finish before it is refused', async ({
    page,
  }) => {
    const celeste = await seed(page.request, 'Celeste', 'Completed', { completedYear: 2021 });
    await page.reload();

    await openJournal(page, 'Celeste');
    await switchOf(page, 'Started').getByRole('button', { name: 'Year' }).click();
    await dateBox(page, 'Started').fill('2020');
    await passSaved(page);
    expect((await entriesFor(page.request, celeste))[0]).toMatchObject({
      startedAt: null,
      startedYear: 2020,
      completedYear: 2021,
    });

    // The order rule's words, on every board and for a year as much as a day — and nothing sent.
    await dateBox(page, 'Completed').fill('2019');
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(
      'Cannot be earlier than Started.',
    );
    await page.waitForTimeout(800);
    expect((await entriesFor(page.request, celeste))[0]).toMatchObject({ completedYear: 2021 });
  });
});

test('a finished game dragged back to the backlog stays there', async ({ page }) => {
  // The ordinary route to Completed leaves a start date behind, and the Backlog entry that
  // supersedes it has none. Ordering the current pass by started_at meant the completion won,
  // the card sprang back, and every retry added another orphan entry.
  await seed(page.request, 'Hollow Knight', 'Completed', {
    startedAt: '2024-01-10',
    completedAt: '2024-11-02',
  });
  await page.reload();

  await drag(page, card(page, 'Hollow Knight'), column(page, 'Backlog'));
  // A drag out of Completed asks whether it was finished, since #14. It was: a replay.
  await answerFinished(page, 'Hollow Knight', true);

  await expect(column(page, 'Backlog').getByText('Hollow Knight')).toBeVisible();

  // The reload is the point: the optimistic move always looked right, and the refetch was
  // where it came undone.
  await page.reload();
  await expect(column(page, 'Backlog').getByText('Hollow Knight')).toBeVisible();
  await expect(column(page, 'Completed').getByText('Hollow Knight')).toHaveCount(0);
});

test('the pass you finished is still there to read afterwards', async ({ page }) => {
  await seed(page.request, 'Hollow Knight', 'Completed', {
    startedAt: '2024-01-10',
    completedAt: '2024-11-02',
  });
  await page.reload();

  await drag(page, card(page, 'Hollow Knight'), column(page, 'Backlog'));
  await answerFinished(page, 'Hollow Knight', true);

  // Waited for rather than the card merely appearing: the optimistic move carries the old entry
  // count, so ×2 is the first thing on screen that can only have come from the refetch. Opening
  // the drawer before that lands means clicking a node React is in the middle of replacing.
  await expect(
    card(page, 'Hollow Knight').getByRole('img', { name: '2 playthroughs' }),
  ).toBeVisible();

  await openJournal(page, 'Hollow Knight');

  await expect(page.getByText('Earlier passes')).toBeVisible();
  await expect(page.getByText('Nov 2, 2024')).toBeVisible();
});

test('a card still drags even though its title opens the journal', async ({ page }) => {
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await drag(page, card(page, 'Celeste'), column(page, 'InProgress'));

  await expect(column(page, 'InProgress').getByText('Celeste')).toBeVisible();
  // The gesture moved a card and did not also open anything.
  await expect(page.getByRole('button', { name: 'Close' })).toHaveCount(0);
});

test('a card drags from its title, which is most of its surface', async ({ page }) => {
  // The title is a button, and it is by far the biggest target on a card. If pressing it could
  // only ever be a click, most of the card would be dead to the gesture — which is what having
  // to aim at the margins felt like.
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  const title = card(page, 'Celeste').getByRole('button', { name: 'Celeste', exact: true });
  await drag(page, title, column(page, 'InProgress'));

  await expect(column(page, 'InProgress').getByText('Celeste')).toBeVisible();
  // And the gesture did not also count as a click on the button it started from: past the
  // activation distance dnd-kit swallows the click itself, so nothing here has to.
  await expect(page.getByRole('button', { name: 'Close' })).toHaveCount(0);
});

test('a wobble while clicking the title still opens the journal', async ({ page }) => {
  // The press that opens a card and the press that starts a drag are the same press, and only
  // the distance tells them apart. A hand that moves three pixels between down and up is
  // clicking, and this is what the title button's old stopPropagation was over-protecting.
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  const title = card(page, 'Celeste').getByRole('button', { name: 'Celeste', exact: true });
  const box = await title.boundingBox();
  if (box === null) {
    throw new Error('the title has to be on screen to be pressed');
  }

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Inside the mouse sensor's 8px activation distance, so this is still a click.
  await page.mouse.move(x + 3, y + 2);
  await page.mouse.up();

  await expect(page.getByRole('dialog', { name: 'Celeste' })).toBeVisible();
  expect(await titlesIn(page, 'Backlog')).toEqual(['Celeste']);
});

test('the drawer catches up with a drag', async ({ page }) => {
  // A drag sets started_at server-side, and the drawer reads a different query from the one the
  // drag invalidates. With staleTime at 30s, open-close-drag-reopen inside that window served
  // the pre-drag entry, so Started looked empty on a game that had just been started.
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await openJournal(page, 'Celeste');
  await expect(startedBox(page)).toHaveValue('');
  await page.getByRole('button', { name: 'Close' }).click();

  await drag(page, card(page, 'Celeste'), column(page, 'InProgress'));

  // Waited for rather than the card merely arriving: a backlog entry carries no dates, so the
  // date on its face can only have come from the refetch. Clicking before that lands means
  // clicking a node React is in the middle of replacing, and the click never becomes one.
  await expect(card(page, 'Celeste')).toContainText(todayOnCard());

  await openJournal(page, 'Celeste');
  await expect(startedBox(page)).toHaveValue(today());
});

test('a drag reaches the ordering you are not looking at', async ({ page }) => {
  // The same missed invalidation one level over: a column's key carries its sort, so only the
  // ordering on screen was refetched and any other cached ordering of it kept the moved card.
  await seed(page.request, 'Celeste', 'Backlog');
  await seed(page.request, 'Hades', 'Backlog');
  await page.reload();

  // Look at Title first, so that ordering is in the cache and has something to go stale. Then
  // back to My order, which is the only mode a drag is offered in.
  await setSort(page, 'Backlog', 'Title');
  await expect(column(page, 'Backlog').getByText('Celeste')).toBeVisible();
  await setSort(page, 'Backlog', 'My order');

  await drag(page, card(page, 'Celeste'), column(page, 'InProgress'));
  await expect(column(page, 'InProgress').getByText('Celeste')).toBeVisible();

  await setSort(page, 'Backlog', 'Title');
  await expect(column(page, 'Backlog').getByText('Celeste')).toHaveCount(0);
  await expect(column(page, 'Backlog').getByText('Hades')).toBeVisible();
});

test('clicking away from the drawer closes it, and so does Escape', async ({ page }) => {
  // jsdom has no layout, so it cannot say whether the backdrop really covers the board — only
  // that a click on it calls onClose. This clicks where a column is and lets the browser
  // decide what receives it.
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await openJournal(page, 'Celeste');
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.mouse.click(40, 400);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Open before Escape, as above. Pressed straight after the click, the key went 4ms after it, in
  // a trace on 21 November 2026, before React had mounted the journal and heard keys at all: 5 of
  // 32 runs of this spec alone failed so with a modal, the default since #27, and none of 24 with
  // a drawer, whose box is quicker to lay out. Nobody presses a key that fast.
  await openJournal(page, 'Celeste');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('the back button closes the drawer instead of leaving the board', async ({ page }) => {
  // The gesture this is really about is a phone's: on Android, Back over an open drawer used to
  // take the whole app away, because the drawer had no entry of its own for the press to pop.
  // It has one now, so the press means "out of this" — which is what it means everywhere else.
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await openJournal(page, 'Celeste');
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.goBack();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Still the board, which is the half a closed drawer alone would not prove: leaving it would
  // have taken the dialog with it too.
  await expect(card(page, 'Celeste')).toBeVisible();
});

test('closing the drawer takes its history entry with it', async ({ page }) => {
  // Closing *is* the back press rather than a hide with the entry left behind, and that is what
  // stops journals piling up in front of the way out: every one you opened and shut would
  // otherwise be one more press between you and the page you came from.
  await seed(page.request, 'Celeste', 'Backlog');

  // Somewhere unmistakable to land. The board is this session's first entry, so without a page
  // in front of it a Back that overshot would look exactly like one that did not.
  await page.goto('/signin');
  await page.goto('/board');

  for (const round of [1, 2]) {
    await openJournal(page, 'Celeste');
    await expect(page.getByRole('dialog'), `drawer open, round ${round}`).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }

  await page.goBack();

  // By a provider's link and the address: the sign-in page's heading is HobbyTracker since #34,
  // as the board's header is, so a heading would be found on a Back that never left the board.
  await expect(page).toHaveURL(/\/signin$/);
  await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible();
});

test('the drawer comes back with the page, because its openness is a history entry', async ({
  page,
}) => {
  // The consequence of that entry being a real one rather than a trick: the browser hands
  // history state back after a refresh, so a reload returns to what was being read instead of
  // to the board behind it. On a phone that is the pull-to-refresh a thumb finds by accident at
  // the top of a long journal, which would otherwise throw the reader out of it.
  //
  // Named here rather than left for the two note specs that reload with the drawer open to
  // depend on quietly — this is the test to argue with if it should ever be the other way.
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await openJournal(page, 'Celeste');
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('dialog')).toBeVisible();

  // And it is not a dead end: the entry underneath is still the board.
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card(page, 'Celeste')).toBeVisible();
});

test('a pass added by a mistaken drag can be taken back', async ({ page }) => {
  // The gap this closes: drag to Completed and back and the card says ×2 forever, because
  // leaving Completed inserts an entry rather than editing one. Nothing could remove it.
  await seed(page.request, 'Hollow Knight', 'Completed', {
    startedAt: '2024-01-10',
    completedAt: '2024-11-02',
  });
  await page.reload();

  await drag(page, card(page, 'Hollow Knight'), column(page, 'InProgress'));
  await answerFinished(page, 'Hollow Knight', true);
  await expect(
    card(page, 'Hollow Knight').getByRole('img', { name: '2 playthroughs' }),
  ).toBeVisible();

  await openJournal(page, 'Hollow Knight');
  await page.getByRole('button', { name: 'Delete this pass' }).click();
  await page.getByRole('button', { name: 'Really delete?' }).click();
  await page.getByRole('button', { name: 'Close' }).click();

  // Back where it was, with the 2024 completion untouched — which is the whole point of the
  // schema keeping several entries per title.
  await expect(column(page, 'Completed').getByText('Hollow Knight')).toBeVisible();
  await expect(card(page, 'Hollow Knight')).toContainText('Nov 2, 2024');
  await expect(
    card(page, 'Hollow Knight').getByRole('img', { name: '2 playthroughs' }),
  ).toHaveCount(0);
});

test('deleting the only pass takes the title off the board', async ({ page }) => {
  // The library is titles you have logged something against, so the last pass leaving takes
  // the card with it. The drawer would otherwise be left describing nothing.
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await openJournal(page, 'Celeste');
  await page.getByRole('button', { name: 'Delete this pass' }).click();
  await expect(page.getByText(/takes Celeste off your board/)).toBeVisible();
  await page.getByRole('button', { name: 'Really delete?' }).click();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card(page, 'Celeste')).toHaveCount(0);
});


test('how long a pass took is recorded against that pass', async ({ page }) => {
  // Per pass, like the platform: a replay is not the same length as the first run, and the
  // number worth putting beside HowLongToBeat's estimate is what this playthrough took.
  const mediaId = await seed(page.request, 'Celeste', 'Completed', {
    startedAt: '2026-08-01',
    completedAt: '2026-08-10',
  });

  // Reading yours against theirs is the reason to write yours down at all, and until the
  // HowLongToBeat stub existed there was nothing here to read it against. See hltb.spec.ts.
  await awaitEstimate(page.request, mediaId);
  await page.reload();

  await openJournal(page, 'Celeste');
  await expect(estimate(page, 'All play styles')).toContainText('20 h');

  await page.getByLabel('Hours played').fill('31.5');
  await passSaved(page);

  // Measured against the headline figure alone: four deltas is arithmetic rather than a
  // reading, and this is the one the card and the Time to beat sort both mean.
  await expect(page.getByText('you: 31.5 h (+11.5)')).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();

  await page.reload();
  await openJournal(page, 'Celeste');
  await expect(page.getByLabel('Hours played')).toHaveValue('31.5');
});

test('the platform you played on is recorded against that pass', async ({ page }) => {
  await seed(page.request, 'Hollow Knight', 'InProgress');
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  // The choices are the game's own, which is why the stub gives it more than one.
  await page.getByLabel('Platform').selectOption('Switch');
  await passSaved(page);
  await page.getByRole('button', { name: 'Close' }).click();

  // Stored, not merely on screen — the column is new and the migration has to have landed.
  await page.reload();
  await openJournal(page, 'Hollow Knight');
  await expect(page.getByLabel('Platform')).toHaveValue('Switch');
});

test('notes stack up on a pass instead of overwriting each other', async ({ page }) => {
  // The bug this whole table exists to fix: one column meant a journal you could only overwrite.
  await seed(page.request, 'Hollow Knight', 'InProgress');
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  await writeNote(page, 'stuck on watcher knights');
  await writeNote(page, 'finally beat radiance');

  // Reloaded, because "both are on screen" and "both are stored" are different claims. The
  // drawer comes back with the page rather than wanting opening again — its openness is a
  // history entry, and the browser hands those back after a refresh.
  await page.reload();

  // Scoped to the drawer throughout. The card behind it carries the last thing you wrote, so
  // both of these are on screen twice — which is the board working, and still two matches.
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByText('stuck on watcher knights')).toBeVisible();
  await expect(drawer.getByText('finally beat radiance')).toBeVisible();

  // Newest first, matching every other list in this app. Scoped for a second reason as well:
  // the board's cards behind it are list items too, and its "Playing" column would answer to
  // the same region name as the pass.
  const bodies = await drawer.getByRole('listitem').allTextContents();
  expect(bodies[0]).toContain('finally beat radiance');
  expect(bodies[1]).toContain('stuck on watcher knights');
});

test('the note you just wrote is on the card behind the drawer', async ({ page }) => {
  // The one test that can catch this. Writing a note used to invalidate the game query alone,
  // on the reasoning that nothing a note does shows on a card — true until a card started
  // carrying the last thing you wrote. Drop the library invalidation from useNotes and the
  // drawer shows the note while the card behind it shows nothing, until something unrelated
  // refetches. Nothing in jsdom notices: the cache is thrown away between tests there.
  //
  // The body names no other seeded title on purpose. card() filters on the card's own text, so
  // a note mentioning another game would make that locator match two cards and every assertion
  // after it a strict-mode violation.
  await seed(page.request, 'Celeste', 'InProgress');
  await page.reload();

  await openJournal(page, 'Celeste');
  await writeNote(page, 'that B-side nearly broke me');
  await page.getByRole('button', { name: 'Close' }).click();

  await expect(card(page, 'Celeste').getByText('that B-side nearly broke me')).toBeVisible();

  // And it is the row the server sends, not something the drawer left behind on screen.
  await page.reload();
  await expect(card(page, 'Celeste').getByText('that B-side nearly broke me')).toBeVisible();
});

test('a note can be fixed and another taken back', async ({ page }) => {
  await seed(page.request, 'Celeste', 'InProgress');
  await page.reload();

  await openJournal(page, 'Celeste');
  await writeNote(page, 'wathcer knights');
  await writeNote(page, 'a typo I will regret');

  await page.getByRole('button', { name: /^Edit the note from/ }).last().click();
  const box = page.getByRole('textbox', { name: /^Note from/ });
  await box.fill('watcher knights');
  await page.getByRole('button', { name: 'Save note' }).click();

  // Waited for, not assumed: the rewritten body can only be on screen once the refetch lands,
  // and clicking before then means clicking a node React is in the middle of replacing.
  // Scoped to the drawer throughout, because the card behind it now carries the note as well.
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByText('watcher knights')).toBeVisible();

  await page.getByRole('button', { name: /^Delete the note from/ }).first().click();
  await page.getByRole('button', { name: 'Really delete?' }).click();

  // Gone from the screen before reloading, or the navigation cancels the request that removes it.
  await expect(drawer.getByText('a typo I will regret')).toHaveCount(0);

  // Still open on the other side of the reload, as above.
  await page.reload();

  await expect(page.getByRole('dialog').getByText('watcher knights')).toBeVisible();
  await expect(page.getByText('a typo I will regret')).toHaveCount(0);
});

test('a replay starts empty and the finished pass keeps what you wrote', async ({
  page,
}) => {
  // A note belongs to the pass it was written during, which is the whole reason it hangs off the
  // entry rather than the title. Only a real stack can show the two halves of that at once.
  await seed(page.request, 'Hollow Knight', 'Completed', {
    startedAt: '2024-01-10',
    completedAt: '2024-11-02',
  });
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  await writeNote(page, 'what a finish');
  await page.getByRole('button', { name: 'Close' }).click();

  await drag(page, card(page, 'Hollow Knight'), column(page, 'InProgress'));
  await answerFinished(page, 'Hollow Knight', true);
  await expect(
    card(page, 'Hollow Knight').getByRole('img', { name: '2 playthroughs' }),
  ).toBeVisible();

  await openJournal(page, 'Hollow Knight');

  const finished = page.getByRole('region', { name: 'Completed Nov 2, 2024' });
  await expect(finished.getByText('what a finish')).toBeVisible();

  // And the pass just started has nothing on it yet.
  const started = page.getByRole('region', { name: 'Playing', exact: true });
  await expect(started.getByText('what a finish')).toHaveCount(0);
});

test('the wheel rates a game without scrolling the drawer out from under it', async ({ page }) => {
  // The half of `useWheelStep` jsdom cannot show you. React registers `wheel` at the root as a
  // *passive* listener, and a passive listener has promised not to cancel — so an `onWheel` prop
  // would change the value and let the panel scroll past it in the same gesture. jsdom neither
  // implements passive semantics nor scrolls anything, so the unit tests for this pass either
  // way. Only a browser can say which listener is attached.
  //
  // The viewport is squeezed first so the panel genuinely overflows; at the suite's 1440×900 the
  // drawer fits and "it did not scroll" would be true of any implementation.
  await page.setViewportSize({ width: 1280, height: 400 });
  await seed(page.request, 'Celeste', 'InProgress');
  await page.reload();
  await openJournal(page, 'Celeste');

  const panel = page.getByRole('dialog');
  const slider = page.getByRole('slider', { name: 'Rating' });
  const box = page.getByRole('spinbutton', { name: 'Exact rating' });
  const scrollTop = () => panel.evaluate((node) => node.scrollTop);

  await slider.scrollIntoViewIfNeeded();
  const before = await scrollTop();

  // A whole point from the bar. Unrated, so the handle's own 1.0 is where it picks up.
  await slider.hover();
  await page.mouse.wheel(0, -100);
  await expect(box).toHaveValue('2');

  // And a tenth from the box.
  await box.hover();
  await page.mouse.wheel(0, -100);
  await expect(box).toHaveValue('2.1');

  expect(await scrollTop(), 'the panel scrolled while the wheel was being read').toBe(before);
});

/** The pass's heading, which moves the title: it opens a list of the board's columns. */
async function moveFromJournal(page: Page, from: string, to: string): Promise<void> {
  await page.getByRole('dialog').getByRole('button', { name: `Column: ${from}` }).click();
  await page
    .getByRole('group', { name: 'Move to' })
    .getByRole('button', { name: to, exact: true })
    .click();
}

test('a move from the journal puts the card in its new column, and a reload keeps it there', async ({
  page,
}) => {
  await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await openJournal(page, 'Celeste');
  await moveFromJournal(page, 'Backlog', 'Playing');

  // The drawer holds the moved pass: its heading, and the start the move stamped.
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Column: Playing' })).toBeVisible();
  await expect(startedBox(page)).toHaveValue(today());
  await page.getByRole('button', { name: 'Close' }).click();

  await expect(column(page, 'InProgress').getByText('Celeste')).toBeVisible();
  await page.reload();
  await expect(column(page, 'InProgress').getByText('Celeste')).toBeVisible();
  await expect(column(page, 'Backlog').getByText('Celeste')).toHaveCount(0);
});

test('a rating typed just before a move from the journal is kept, and so is the start', async ({
  page,
}) => {
  // The race the heading was built around, against the real API: the save the form is holding,
  // and the move, inside the half second it holds it. Before the fix the save went after the
  // move, with the old empty Started, and the pass was left Playing with no start.
  const mediaId = await seed(page.request, 'Celeste', 'Backlog');
  await page.reload();

  await openJournal(page, 'Celeste');
  await page.getByRole('spinbutton', { name: 'Exact rating' }).fill('8.5');
  await moveFromJournal(page, 'Backlog', 'Playing');

  await expect(startedBox(page)).toHaveValue(today());

  // Nothing left on its way before the reload, which would abort it: the move is over, and the
  // dialog's one status says Saved. *Moving…* is a status too, so it has to go first.
  await expect(page.getByRole('dialog').getByText('Moving…')).toHaveCount(0);
  await passSaved(page);
  await page.getByRole('button', { name: 'Close' }).click();

  await page.reload();
  await expect(
    column(page, 'InProgress').getByRole('img', { name: 'Rated 8.5 out of 10' }),
  ).toBeVisible();

  const [pass] = await entriesFor(page.request, mediaId);
  expect(pass).toMatchObject({ status: 'InProgress', rating: 8.5 });
  expect(pass?.startedAt).not.toBeNull();
});

test('another column on a finished pass asks first, then starts a new one', async ({ page }) => {
  await seed(page.request, 'Hollow Knight', 'Completed', {
    startedAt: '2024-01-10',
    completedAt: '2024-11-02',
    rating: 9.5,
  });
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  await moveFromJournal(page, 'Completed', 'Playing');
  await expect(page.getByText('Did you finish it on Nov 2, 2024?')).toBeVisible();
  await page.getByRole('button', { name: 'Yes — start a new pass' }).click();

  // The drawer is about the new pass, and the finished one is underneath with its rating.
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Column: Playing' })).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: 'Exact rating' })).toHaveValue('');
  await expect(
    page
      .getByRole('region', { name: 'Completed Nov 2, 2024' })
      .getByRole('img', { name: 'Rated 9.5 out of 10' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Close' }).click();
  await expect(
    card(page, 'Hollow Knight').getByRole('img', { name: '2 playthroughs' }),
  ).toBeVisible();
});

test('a mistaken finish put back from the journal is one pass, in Playing, with its note', async ({
  page,
}) => {
  // The case #14 was found from: a game being played, finished by mistake and moved back. The
  // move back used to start a blank pass above the real one, which was then the one deleted to
  // tidy up, its notes with it. Putting the finish back moves the real pass instead.
  const mediaId = await seed(page.request, 'Hollow Knight', 'InProgress', {
    startedAt: '2026-09-17',
  });
  const started = (await entriesFor(page.request, mediaId))[0]?.startedAt;
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  await writeNote(page, 'Act 2 at last. The citadel is enormous.');

  await moveFromJournal(page, 'Playing', 'Completed');
  await expect(page.getByRole('dialog').getByText('Moving…')).toHaveCount(0);
  await expect(
    page.getByRole('dialog').getByRole('button', { name: 'Column: Completed' }),
  ).toBeVisible();

  await moveFromJournal(page, 'Completed', 'Playing');
  await expect(page.getByRole('dialog').getByText(/^Did you finish it on /)).toBeVisible();
  await page.getByRole('button', { name: 'No — move it to Playing' }).click();
  await expect(page.getByRole('dialog').getByText('Moving…')).toHaveCount(0);
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Column: Playing' })).toBeVisible();

  // One pass, the one it was, in Playing with its start and without the finish.
  await expect.poll(async () => (await entriesFor(page.request, mediaId)).length).toBe(1);
  await expect
    .poll(async () => (await entriesFor(page.request, mediaId))[0])
    .toMatchObject({ status: 'InProgress', startedAt: started, completedAt: null });

  await page.getByRole('button', { name: 'Close' }).click();
  await page.reload();
  await expect(column(page, 'InProgress').getByText('Hollow Knight')).toBeVisible();

  await openJournal(page, 'Hollow Knight');
  await expect(
    page.getByRole('dialog').getByText('Act 2 at last. The citadel is enormous.'),
  ).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Earlier passes')).toHaveCount(0);
});

test('deleting the real pass a mistaken Yes left behind keeps its notes, on the pass that stays', async ({
  page,
}) => {
  // #14's morning with the other answer given: finished by mistake, moved back with Yes, which
  // starts a blank pass over the real one. Tidying up by deleting the real pass took its notes
  // with it until #15. They move to the pass that stays now, and the confirm says so first.
  //
  // At 1600 the drawer is at its widest. With only the hours in the pass's row, a sentence left in
  // that row fitted beside them and ran straight on from them, so the layout picked at the #15
  // workshop is measured here, where only a browser can measure it.
  await page.setViewportSize({ width: 1600, height: 900 });
  const mediaId = await seed(page.request, 'Hollow Knight', 'InProgress', {
    startedAt: '2026-09-17',
    hoursPlayed: 31.5,
  });
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  await writeNote(page, 'Mantis Lords, first try.');
  await writeNote(page, 'Crystal Peak at last.');

  await moveFromJournal(page, 'Playing', 'Completed');
  await expect(page.getByRole('dialog').getByText('Moving…')).toHaveCount(0);
  await moveFromJournal(page, 'Completed', 'Playing');
  await page.getByRole('button', { name: 'Yes — start a new pass' }).click();
  await expect(page.getByRole('dialog').getByText('Moving…')).toHaveCount(0);

  const real = page.getByRole('dialog').getByRole('region', { name: /^Completed / });
  await real.getByRole('button', { name: /^Delete the Completed pass from / }).click();

  const sentence = real.getByText('Its 2 notes move to the current pass.');
  await expect(sentence).toBeVisible();
  await sentence.scrollIntoViewIfNeeded();

  // The sentence starts a line of its own under the pass's hours, and both buttons sit together
  // under the sentence.
  const hours = (await real.getByText('31.5 h', { exact: true }).boundingBox())!;
  const said = (await sentence.boundingBox())!;
  const really = (await real.getByRole('button', { name: 'Really delete?' }).boundingBox())!;
  const cancel = (await real.getByRole('button', { name: 'Cancel' }).boundingBox())!;
  expect(said.y, 'the sentence runs on from the hours').toBeGreaterThanOrEqual(
    hours.y + hours.height,
  );
  expect(really.y, 'the buttons sit beside the sentence').toBeGreaterThanOrEqual(
    said.y + said.height,
  );
  expect(Math.abs(cancel.y - really.y), 'Cancel is on a line of its own').toBeLessThan(2);

  await real.getByRole('button', { name: 'Really delete?' }).click();
  await expect(page.getByRole('dialog').getByText('Earlier passes')).toHaveCount(0);

  // One pass, the blank one that stayed, and both notes on it after a reload.
  await expect.poll(async () => (await entriesFor(page.request, mediaId)).length).toBe(1);
  await page.getByRole('button', { name: 'Close' }).click();
  await page.reload();

  await openJournal(page, 'Hollow Knight');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Mantis Lords, first try.')).toBeVisible();
  await expect(dialog.getByText('Crystal Peak at last.')).toBeVisible();
  await expect(dialog.getByText('Earlier passes')).toHaveCount(0);
});
