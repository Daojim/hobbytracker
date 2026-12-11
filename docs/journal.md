# The journal

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

## Settled

Decided with the user. Each is a real decision with a cost that was accepted, not a default. The
drawer's own, **the pass writes itself and there is no Save button** first, are the Settled list
under **The journal drawer**.

| | |
|---|---|
| How long | **A quiz behind a link under a game's estimates**, not a calculator always open: how much you play, how you will play it, then a date. Remembered per board and per browser, so the next game is one press; a card's `⋯` menu opens it as *How long for me?*. Backlog, Playing and On Hold only. **Backlog's header gains a second line at your pace.** The user's own idea, picked over the recommendation. #4. `docs/design.md` |
| Pictures in notes | **Kept in Postgres, in two tables with the bytes apart**, on every board at once. In by a paste, a drop or a picker button, **a paste carrying words being words** (Excel puts a picture of the cells beside them), and sent with the words in one request, never ahead. **Shrunk in the browser to a 1920 edge as WebP at 85**, with a small copy for the card. Four to a note, 2 MB a picture, and **1 GB an account unless `users.role` is `admin`**, the user's choice for their own, the column's first reader. A collage under the words, a lightbox Back closes, the edit box taking pictures as the compose box does, a *Pictures* count in the spreadsheet, and pictures counted in the deletion warning. **On a card, the newest note's first picture 28px tall, the user's pick over the words *A picture***. #18. `docs/data-model.md`, `docs/design.md` |

## The journal drawer

The board moves a title between columns; the drawer is where you say anything *about* it. Click a
card's title and it slides in over the board — a rating, the two dates, a list of dated notes, and
every earlier pass with its own notes below it, plus whatever else a pass of *that kind* records.
A calendar row's title opens it too, and since 7 October 2026 so does the name of a search result
that is on your board, so a title just found can be written about without going to find its card.
Since 9 October 2026 a note that a search of your notes found opens it as well, at that note: see
**Searching your notes**, at the end.
Since the same day the drawer can move a title as well: the current pass's heading is a control
that opens on the board's columns.
**A modal in the middle of the screen until a drawer is chosen in Settings, since #27**, the user's
ask; it was a drawer. A browser that pressed Drawer at some point has it stored and keeps it.
**Below 768px it is the drawer's full screen whichever is chosen**: the modal's card on a phone left
308px for words against the drawer's 349, and ran 16px off the screen besides, because the drawer's
`w-full` survived into it. So Settings draws no Journal switch there. `docs/design.md` has the box
and where the default is said.
**Loaded through `hobbyDefinition(hobby).journal.load`**, which hits the hobby's own detail route
and maps what comes back into one `TitleDetail`; `logEntries[0]` *is* the pass the board is showing,
because every detail endpoint shares the board's ordering.

**One drawer for every hobby, and the differences between them are of two kinds.** The words are
data and come from the registry: what a column is called, what the finished date is called. The
regions are not — a film's pass is *missing* two of a game's six fields rather than holding them
blank — so those are read off the loaded title, which says what it has rather than what it is.
Neither kind is a branch on the slug, and that is the point: `if (hobby === 'movies')` would be six
branches by the time books land. See **The journal drawer, for a film** in `docs/movies-tmdb.md`
for what a second hobby actually changed.

Settled:

- **The pass writes itself, and there is no Save button.** A pass is a handful of small
  corrections — a rating, the date you finished, the episode you are on — and a button between
  each of them and the record is a step nobody wants. A change arms a timer; the timer checks the
  rules and sends every field. `AUTOSAVE_MS` is **500ms**, which has to outlast the gap between
  two keys and must not outlast the reader's attention: a confirmation that arrives after they
  have looked away is one they will never see, and the drawer can be shut by then. Three
  consequences, each with its own bullet below: **a refused value stops the write**, **leaving a
  field deliberately does not send it**, and **closing the drawer does**.
- **The pass's heading moves the title**, since 7 October 2026, and that reverses what this line
  used to say: *no status control*, because dragging was the gesture and a second way in would need
  its own copy of the server's rules about which pass a move touches. The card's `⋯` menu then
  became a second way in **without** a copy — it calls the drag's own mutation — and the heading is
  a third caller of the same one, handed to the drawer by the board as `onMove`. The rules still
  live in one place, the move route. `journal/ColumnControl.tsx` holds the control: the column's
  name with a chevron (`lib/Chevron.tsx` since #29, the arrow that collapses a board column too,
  so the app has one), opening the board's columns as a group of buttons with the current one
  ticked. **Picked from renders** over a *Move* button beside the heading and the phone switcher's
  segments in its place, because it is the only one of the three that changes nothing at rest — the
  same `BAND_HEADING` type, the same 16px row, the same 44px down to Rating. The workshop is in
  `docs/plans/games-board-next.md`, #13.
- **Buttons, never a `<select>`.** Chrome on Windows changes a closed select on every arrow key and
  fires `change` each time: four presses of ↓ were four changes, measured in Chromium 151. Here a
  change is a move, so arrowing from Backlog to Dropped would stamp a completion on the way past.
  The genre select gets away with saving on change because the last genre wins; the last of four
  moves does not undo the other three.
- **Leaving Completed asks whether it was finished, in a tinted box.** Another column from a
  Completed pass is one of two things, and only the reader knows which: a replay, which inserts a
  new pass and keeps this one under *Earlier passes*, or a mistaken finish, which moves this pass
  itself and takes its finish date away. So the drawer asks *Did you finish it on Oct 8, 2026?*,
  answered *Yes — start a new pass* or *No — move it to Playing*. **The words were picked at the
  #14 workshop on 8 October 2026**, over a second button on #13's sentence and over two answers
  each with a line saying what it does, because they ask the one fact that decides it and the day
  is the clue. With no finish date, which a finish cleared by hand leaves, it asks *Did you finish
  it?* The words are `lib/finishQuestion.ts`'s, since a card asks the same question when a drag or
  its menu leaves Completed; see **Leaving Completed asks first** in `docs/board.md`. **The box was
  the user's pick at #13** over a line in the Delete confirm's shape: the one boxed thing in the
  pass, so it cannot be read past. Not red and not a fill, because neither answer loses anything.
  The first answer takes the keyboard when the box appears, both carry the question as their
  description, and every answer hands the keyboard back to the heading. **Until #14 nothing
  corrected a Completed pass's column in place**, which is the trap under *An earlier pass's
  fields* below. **A finish kept as a year is asked about in its year** (#24): *Did you finish it
  in 2019?*, where a day takes *on*, round three's pick.
- **Each date is a day or a year, from a Day \| Year switch beside its label** (#24, 14 November
  2026), for a game somebody remembers only by the year. `journal/DateField.tsx` is both dates on
  every board and every pass, and **its switch is `lib/SmallSwitch.tsx` since #33**, lifted out
  unchanged for the release calendar's *Agenda · Month*, as #29 lifted the chevron; this drawer's
  and the board's cases went 293 green before the lift and after. **The switch beside the label,
  each box on its own** was round two's pick over a link under each box and a select before it.
  The select ran 34px past the 448px drawer whenever both boxes held a day, which is most passes.
  The switch sits beside the label rather than at the field's far end because an error widens the
  field and pushed it away. It is 18px tall at a desk and 26px under a coarse pointer, so the row
  stays the 54px it was. **The mode follows the value**: a box holding a day is in Day mode and
  anything else is a year, so a pass that keeps a year opens on it. **The switch carries what it
  can and invents nothing**, the user's pick at the build: Day to Year keeps the day's year, Year
  to Day leaves the day empty, and switching back while the drawer is open brings back what was
  there. What the boxes show is what is saved.
- **A year's words are round three's.** A year the box cannot take, text that is not one or a year
  either side of the range, says *A year from 1900 to 2026.*, ending at this year here, in the order
  rule's red. The order rule says *Cannot be earlier than Started.* on every board and for a day as
  much as a year. It replaced *Completed cannot be earlier than started.*, which said *Completed*
  even on a film, and it stays on one line at every width. An earlier pass is headed *Completed in
  2019* (*Watched in 2019* on a film), where a day reads *Completed Nov 2, 2024*, and its Delete
  names *the Completed pass from 2019*, the year bare after *from*. `lib/passDate.ts` holds both
  shapes, and the server's `LogEntryRules` says the two rules word for word.
- **A column taken off in Settings is offered nowhere, and still named while the pass is in it.**
  The list is the board's, as every card's menu is; a pass already in a hidden column has it
  ticked, because that stays true whether or not the board draws it. Since #12 that is reachable: a
  title in a hidden column has no card, and its search result opens this drawer.
- **A title that is not out yet is offered every column**, like any title. The board keeps an early
  build outside Backlog on purpose (*A second thing that narrows a column* in `docs/board.md`), and
  leaving Backlog takes a title off the calendar while moving it back returns it. The heading is the
  first thing that can move one at all: a tile offers it only *Add to calendar*, and a calendar row
  has no menu.
- **A move from the drawer happens in one order, and the pass holds still for it.** What the form
  owes is sent first (`EntryFormHandle.flush`), the move waits for every write still on its way
  (`writes` in the drawer, chained, because two can be in flight on a slow phone), then the move,
  which `useBoard` answers only once this drawer has refetched the moved pass. Meanwhile the heading
  names where the title is going and says *Moving…* beside itself, so nothing below shifts, and the
  pass is **read-only and dimmed**, both decided at pickup and picked from the renders. See
  **Every write of a pass carries its column** below for what that order prevents. **A finish put
  back takes the same order** (`moveTo` is handed the move to send), because it carries a column
  as any move does; *puts a pass back in the order a move is made* in `EntryDrawer.test.tsx` holds
  it.
- **A field a hobby does not have is *absent*, not relabelled and not disabled.** A film's pass has
  no Hours played and no Platform: "your time" on a film is the runtime, which is a fact about the
  film rather than about the evening. `EntryForm` takes an explicit field set for this, stated
  rather than inferred from the values — "no platforms listed" and "a hobby with no such idea"
  would otherwise look identical, and an unenriched game has no platforms either.
- **A field this hobby does not have submits `null`.** PUT clears an absent field, and a film's
  pass never holds hours or a platform, so a row that somehow has one is corrected by the next save
  rather than carrying a value with no control to see it by.
- **An earlier pass's *fields* are read-only; its *notes* are not, and the pass itself can be
  deleted.** A finished playthrough is a record of something that happened, and an editable date here
  would undo that with a keystroke. The two exceptions are deliberate: a note is yours to fix, and a
  pass that never happened — the ×2 a mistaken drag to Completed and back leaves behind — is not a
  record worth keeping. Correcting a *field* on a finished pass is still a psql job.
  **Which of the ×2 never happened is the trap, found on 8 October 2026.** The mistaken move edits
  the real pass to Completed and the move back starts the blank one, so the pass under *Earlier
  passes* is the real one, and its Delete said nothing about the notes it took. Deleting the blank
  one instead left the real one in Completed, which nothing corrected. Nine notes went that way
  and came back from the nightly backup. **#14 fixed the move, the same day**: *No — move it to
  Playing* puts the real pass back, so no blank one is made. A *Yes* given by mistake still makes
  one, and **#15 fixed the delete on 9 October 2026**: the real pass's notes go to the blank one,
  which is current, and the confirm says so first. See the next bullet but one.
- **Deleting confirms inline**, not `window.confirm`, which cannot be worded past the browser's own
  phrasing, cannot be styled, and has to be stubbed in every test that walks past it. Each button in
  the history names the pass it would take, because they all otherwise say the same word.
- **Deleting a pass keeps its notes while another pass stays, and its confirm says where they
  go.** They move to the current pass of the ones that stay, with their dates unchanged: *Its 9
  notes move to the current pass.* When the current pass is the one going, the next one takes them
  and is named the way its own Delete names it: *Its 3 notes move to the Completed pass from Jul 4,
  2026.* One rule rather than the pass nearest in time, which differs only with three passes or
  more and is harder to say in a confirm. **They always move.** There is no button to delete them as
  well, because a note can be deleted on its own and a second button in the confirm is a second way
  to lose them. A pass with no notes says nothing extra. The server's half is
  `LogEntryService.DeleteAsync`, which moves them in the same save as the delete. The drawer's is
  `deleteWarning` in `EntryDrawer.tsx`, which names the same pass because the passes arrive in the
  order the server picks it by. Decided at the #15 workshop; see `docs/plans/games-board-next.md`.
- **A confirm with something to say takes a line of its own, and says it above both buttons.** An
  earlier pass's Delete sits in the row with its rating, hours and platform, and a sentence there
  ran straight on from them whenever it fitted beside them: in the modal, in the wider drawer, and
  with a short sentence even in the narrow one. On a phone it left *Cancel* on a line by itself.
  `ConfirmDelete` does it, so every confirm with a warning has the shape, and one with none, a
  note's, keeps its place in the row. Picked from renders over the confirm alone on a line, and
  measured in `journal.spec.ts`, because jsdom has no layout to measure.
- **Deleting the last pass takes the title off the board**, and says so first, counting the notes
  that go with it: *…takes Hollow Knight off your board, and its 6 notes.* The card's *Remove from
  board* is the same delete from the board, and on a title with one pass says *and its notes*,
  uncounted, because a card knows only that there is a note: the one it shows.
- **Three bands, separated by a rule each**: what the title *is*, the pass you are on, and what you
  wrote during it. The same `border-line-soft` the settings menu puts between its three groups, and
  the same job — the drawer was one column of controls at one weight, where the first two are about
  entirely different things and the third writes to a different endpoint again. The lower two open
  with a heading in **one shared class, `BAND_HEADING`** — the pass says what its column calls it
  (*Completed* on a game, *Watched* on a film), the notes say *Journal*, which is the word the
  card's menu already opens them by and every hobby gets unmodified. Shared because matching is
  the entire point of them.
- **The second rule carries `my-1` and the first carries nothing**, which is what makes them the
  same. They sit in containers with different gaps — the header's rule is a child of the panel at
  `gap-4`, the notes' rule a child of the pass at `gap-3` — so left alone the second sits 12px
  clear of its neighbours where the first sits 16px. Two rules doing one job at two weights reads
  as a mistake rather than as a rhythm.
- **Everything belonging to the title sits in the header band, not the form.** The genre select, a
  film's Runtime, and the HowLongToBeat pin all describe the *title*, and `EntryForm` submits one
  `PUT` to the log-entry endpoint — putting any of them there would mean one form writing to two
  places. The genre select saves on the change itself and without the pass's half-second pause,
  because a `<select>` is one decision rather than a word being typed; the pin does not save on
  change at all — see **The pin**. They share a
  **two-track grid** so their controls line up, `max-content` on the first track so the wider label
  sets the column without either naming a width — which would have been one magic number in two
  files agreeing by luck. **`HltbPin` therefore renders a label and a control as siblings rather
  than a row of its own**, and says so at its own top: a component that has to sit inside a
  particular grid is not a thing to find out from the outside.
- **The pin and the four estimate tiers are gone together, off one null.** `TitleDetail.hltb` is
  one nullable block carrying the four figures, the stored id and when HowLongToBeat was last
  asked, because they arrive together or not at all. A film sets it to null and sets
  `journal.setHltbId` and `journal.refreshHltb` to null in the same file, so a hobby that wires one
  part without the others fails loudly at the mutation rather than posting a film to `/api/games`.
- **The pin's row carries an arrow and, under it, a line about when HowLongToBeat was asked.** The
  arrow asks again there and then, for a game matched before its times arrived; the line says
  *Last checked Sep 11* on a game with no figures, and *Checked just now* after a press until the
  drawer closes. Both are `HltbPin`'s and both sit in the band's two tracks, the line spanning
  them. See **The arrow asks again** in `docs/games-hltb.md`.
- **Under the pin's row, what critics and players say: OpenCritic's row and Steam's**, since #22. An
  *OpenCritic ID* box on every game, with OpenCritic's verdict and *View on OpenCritic* after it, and
  a Steam row only where the game has a page of its own there. `ReviewRows` renders them into the
  band's two tracks as `HltbPin` does, after it, and off `TitleDetail.reviews` and `journal.reviews`,
  which are null together for every hobby but games. Asked when the journal opens, under a key of its
  own rather than the title's, so a write of the pass does not ask OpenCritic and Steam again. See
  `docs/games-reviews.md`, **On the page**.
- **A film's Runtime is a *fact* and lives in that band; the HowLongToBeat figures are not and do
  not.** The four chips sit beside *Hours played* because comparing them is the entire point. A
  film has nothing to compare against, so its runtime is a fact about the film like the director —
  `TitleDetail.facts` is what carries it, and it is deliberately not a control.
- **Under the title is one byline: the developer of a game, the director of a film.** It carried a
  game's platforms too while it was the one byline, but those have a control three rows down — a
  list of them there was a spec sheet where a name belongs, and the maker is the only fact on that
  line that appears nowhere else in the drawer. Which name it is, is the hobby's to say; that it is
  a name is not. **It lives inside the title block rather than beside it**, which is
  not tidying: the panel is a flex column with `gap-4`, and that gap is what holds the three bands
  apart — left as a sibling, the spacing built to separate *the game* from *this pass* was also
  separating a heading from the line belonging to it, 24px of nothing. Grouped, the 8px left is the
  leading between an 18px heading and a 12px line rather than any spacing at all. The close button
  stays outside the group, so it keeps its corner however far the title wraps.
- **The current pass's heading is a band heading; an earlier pass's is not.** `PassSection` is
  handed its heading, with the id that names the region, rather than a string and a `lead` flag:
  the current pass's is the column control and an earlier pass's is plain text. The current pass
  opens a band between two rules, as the header above and the notes below do, so its control wears
  the uppercase the app already uses for one — `BAND_HEADING`, passed into `ColumnControl` rather
  than copied, so the two band headings cannot drift. An earlier pass is a row *inside* "Earlier
  passes", and matching it would nest two levels of the same shout. **The region is still named
  for the column**: `aria-labelledby` points at the column's name inside the button, and the
  button carries a name of its own, *Column: Playing*, so a screen reader hears what it is for.
- **Delete sits hard right on the row the Save button used to be on, through an `actions` slot on
  `EntryForm`.** It used to sit under the form in the column every field label occupies, at the
  size every field label is set in, saying one word — so it read as a heading for whatever came
  next rather than as a button. A slot rather than a `ConfirmDelete` prop, because the form has no
  business knowing that deleting a pass exists; what it owns is the row. That row is `flex-wrap`,
  since a confirm replaces one word with a sentence naming what it would take. **The row survived
  the button going**, holding *Saving…* / *Saved* at the left where it stood: the delete kept its
  end, so the two things you can do to a pass are still at opposite ends of one line.
- **Leaving a field does not send it; the timer decides, and closing the drawer is what cannot
  wait.** A blur is one `focusout` per field, so flushing on it would be a write per stop while
  tabbing across the form — and choosing a season, which clears the episode under it by rule,
  would write *season 2, no episode* on the way to saying which episode. That one was **measured
  rather than reasoned about**: the television spec went red on it. The unmount flush is what
  covers the case a blur was there for, and it is the only hole a form that writes itself opens —
  closing over an unpressed button was visibly your own doing, where closing half a second after
  typing a rating is not, and the reader has no way of knowing which side of the delay they were
  on.
- **A write that fails for a reason no field owns says so where the confirmation would have
  been.** A button that stayed a button said *not saved* on its own, and pressing it again was
  the whole of the recovery; with nothing to press, the absence of a confirmation is the only
  other signal and nobody reads an absence as an error. `saveError` on `EntryForm`, shown only
  where `serverErrors` has nothing — a 400 that names its fields has already said this under each
  of them.
- **A value the rules refuse stops the write and leaves the form out of step with the server on
  purpose.** That is what keeps the refused value on screen to be corrected: the re-seed below is
  guarded on the form having nothing of its own to lose, so it would otherwise take an 8.75 away
  and put the old rating back, half a second after it was typed and with the message still under
  it. The `errors` state clears on the next attempt, so a corrected value sends and the message
  goes with it.
- **The wheel steps all three numbers, at the grain each control is for.** A notch on the rating bar
  is a whole point, on the exact-rating box a tenth, and on hours played half an hour — the same
  split the two rating controls already carry, where the bar is for finding roughly where a game
  sits and the box is for saying exactly. **It cannot be React's `onWheel`**: React registers
  `wheel` at the root as a *passive* listener, so `preventDefault()` there does nothing but warn and
  the drawer scrolls out from under the control while the value changes. `useWheelStep` in
  `src/lib/useWheelStep.ts` attaches a `{ passive: false }` listener to the node itself, which is
  the only way to take the gesture. Three more things it has to get right: the step **calls `onEdit`
  itself**, because a wheel changes state without the DOM raising an event and the form's one
  `onChange` never hears it — "Saved" would go on claiming the server has what is on screen; the
  rating **rounds to one decimal place**, since 8 + 0.1 is 8.100000000000001 and `parseRating`
  counts places in the *text*; and hours **stops above zero rather than clamping into range**,
  because clamping would make a scroll *down* from 0.25 raise it to 0.5. **The cost, stated:** a
  wheel over one of these controls is taken from the drawer's own scrolling, so reading a long
  journal with the pointer resting on the rating bar changes the rating. Gating on focus rather than
  hover is the fix if that ever bites, and is one condition in the hook.
- **The rating is a slider plus a number box**, `step="0.1"` over 1.0–10.0. Stars reach nineteen
  values, which would quietly retire the decimal place `numeric(3,1)` exists for. A range input has
  no empty state, so "not rated" is said out loud — blank box, dimmed track, `aria-valuetext`, and a
  Clear button absent when there is nothing to clear. The slider carries the field's label and the
  box is **"Exact rating"**, because two controls on one value need two names. Native rather than
  `appearance-none`, which removes the thumb and leaves nothing to grab.
- **Hours played sits above all four of HowLongToBeat's estimates**, which are a `<dl>` in a grid:
  **two columns in the drawer, four in the modal, switching at 32rem of container.** They were four
  spans in a wrapping flex row, which has exactly one width it looks right at — the modal had it and
  the drawer never did, where three fitted and Completionist dropped to a second line under nothing,
  its name no longer above the number it belonged to. Wrapping cannot be tuned out of that: the two
  boxes differ by 200-odd pixels by design. **A `@container`, not a viewport breakpoint** — the
  drawer is `max-w-md` on a 4K monitor exactly as on a laptop — and **the `@container` is on the
  wrapper, never on the grid itself**, since a container query unit resolves against the nearest
  *ancestor* container and an element cannot query itself. That trap already cost `--card-pad` its
  `cqi`. A `<dl>` because a label and its number now share a cell, so a reflow moves the pair or
  neither. `hltbTiers` in `src/journal/fields.ts` drops the tiers nobody has submitted a time for,
  so an empty list is the whole of *never matched* — one condition instead of three. It takes the
  game rather than three loose numbers, since three nullable numbers in a row is exactly the
  argument list where two get swapped in silence.
- **The estimates are a filled blue chip, and the blue is the same on every theme.** They are
  HowLongToBeat's numbers rather than this app's, so they wear one colour whatever the app is
  wearing — the genre stripes' argument, which is why `--color-hltb` and `--color-hltb-fg` sit in the
  plain `@theme` block beside them rather than in the palettes. **The window is much narrower than it
  looks**: white on the fill has to clear 4.5:1, which caps its luminance, and the chip has to stay a
  shape on Console's near-black, which puts a floor under it. `#1f6feb` reads 4.63:1 under white and
  3.6–4.6:1 on the light and dark grounds. A friendlier, more HowLongToBeat-looking `#4a90d9` reads
  white at **3.34:1** and is simply not available while the label is white. See **A fixed chip and a
  mid-tone theme** in `docs/design.md` for the one ground it cannot clear.
- **The difference is measured against the headline figure alone, and it sits beside your own box
  rather than in that grid.** Four deltas is arithmetic rather than a reading, and a completionist
  run held up against main story reads as wildly over when it is only over for a tier it was never
  doing. It used to be a fifth item among the estimates, which was fine while they were a row of
  spans and wrong the moment they became a block: it is a fact about you where those four are facts
  about the game.
- **"How long will it take me?" is a link under the four estimates, and a two-question quiz behind
  it.** It asks how much you play and how you will play this game, then answers with a day: *7
  more days — you'd finish around Oct 9.* It was picked at the #4 workshop on 2 October 2026, the
  user's own idea over a date under every chip, which is in `docs/plans/games-board-next.md`.
  `journal/HowLong.tsx` holds it and `lib/pace.ts` the arithmetic. Five things it settles:
  - **It costs the drawer one line until it is pressed**, on every game, even once it knows your
    answers. That was the trade for the quiz: one press per game, against nothing on screen you
    did not ask for.
  - **What you said is kept per board and per browser**, under `hobbytracker.pace.<hobby>`, so
    the next game is one press to its answer. Your play style is kept with your pace, by the
    figure's field name (`HltbTier.key`) rather than its label, which may be reworded. A style
    this game has no figure for is asked again rather than swapped for another tier.
  - **Settings says it, and clears it, since #27**: *2 h a day · Main story* under *Your pace*, in
    the board's half where the board has HowLongToBeat's figures (`journal.setHltbId`), with
    *Clear*. `clearPace` forgets both answers, the user's pick over the pace alone, so the
    question asks both again and Backlog's line at your pace goes. Clear's button goes with the
    pace, so the keyboard lands on the line, which says *Not set*, rather than falling out of the
    dialog.
  - **It is offered on Backlog, Playing and On Hold only** (`hasFinishAhead`), because a Completed
    or Dropped pass has nothing left to finish. Like the estimates, it is gated on the data and
    never on the hobby's name: a film has no estimates and no Hours played to sit under.
  - **It counts from the hours in the box, not the hours last saved**, so the answer moves as you
    type rather than half a second later. And it counts from tomorrow: 2 h left at 2 h a day
    finishes tomorrow, and nothing promises a day early. Past an estimate, it says *You're past
    it* rather than nought days.
  - **A card's `⋯` menu opens the drawer with the question already open**, as *How long for me?*
    — shorter, because the drawer's wording wraps in a menu that narrow. The board says which door
    the drawer came through on every opening, so a question asked from the menu is never still
    open for the next title opened by its name.
- **The estimate on a card is written `~42 h`**, announced as *About 42 hours to finish*. The tilde is
  doing real work: the drawer prints `31.5 h` for what a pass took *you*, so an unmarked number on a
  card would read as the same kind of claim. `formatHours` lives in `src/lib/hours.ts` so `board/`
  need not reach into `journal/`.
- **It is a real dialog** — `role="dialog"`, `aria-modal`, `aria-labelledby`, closed by the backdrop
  or Escape, focus moved in on open. Tab is contained on purpose: `aria-modal` already tells a screen
  reader the board behind is inert, and letting the keyboard walk out onto it would make that promise
  false for anyone who reads by tabbing. **That keyboard is `lib/useModalPanel.ts`**, moved out of
  `EntryDrawer` on 5 October 2026 when the share dialog in Settings needed the same promise kept,
  so the two cannot drift. Planting Escape-does-nothing there turns both dialogs' tests red. **The
  picker wears it too since #16, and gave it `active`**: a pick's name opens this drawer over the
  picker, which stays mounted for Back and takes no keys meanwhile, or this drawer's Escape would
  close both. **Settings wears it too since #27, and it moves the keyboard in without scrolling**:
  Settings is taller than a phone, and focusing it scrolled its column to the top of the screen
  instead of 16px under it.
  **A spec presses a key on the journal only once it is open.** `journal.spec.ts`'s Escape after
  reopening went 4ms after the click in a trace, before React had mounted the journal and heard
  keys at all, and failed 5 of 32 lone runs with a modal and none of 24 with a drawer, whose box
  lays out quicker. It waits for the dialog now, as its first half always did.
- **The phone's Back closes it, which is why the drawer's openness is a history entry.** Android has
  one Back button and it means *out of this*; over an open drawer it took the board, which on a phone
  is the whole app. Opening pushes an entry so the press has something of its own to pop, and closing
  — the ×, Escape, the backdrop — *is* that press, so nothing is left behind for the next one to
  find. `useOverlayHistory` in `src/lib/` holds it and **derives the open journal from the entry
  rather than keeping a copy beside it**: two copies have to be told about every pop, and the first
  time they disagree the drawer is either shut over an entry nobody can see — one more press between
  the reader and the way out, per journal they ever opened — or open with nothing behind it.
- **A reload comes back to the open drawer**, which is that entry being a real one rather than a
  trick: the browser hands history state back after a refresh. On a phone that is the
  pull-to-refresh a thumb finds at the top of a long journal, and being thrown out of what you were
  reading is the worse of the two answers. Back still closes it, because the board is still the
  entry underneath. `journal.spec.ts` names it — the two note specs that reload mid-drawer would
  otherwise be depending on it silently.
- **The platform select offers the game's own list** from `GameDetail.platforms` — already loaded, no
  second request — plus a blank "Not recorded". A stored value that list no longer mentions stays in
  it and stays selected.
- **Each pass is a labelled region**, which is how `Column` already solves several identically-named
  controls on one screen. The compose box is open on the pass you are on and a click behind "Add a
  note" on one that is over; **a note's controls name it by its timestamp**, and notes carry the time
  of day, because "Beat it at 9:30 PM" is the entry worth reading back where the date alone is a
  filing label.
- **Enter sends a note; Shift+Enter puts a line in it.** Both boxes — the compose box and the one
  that rewrites a note — because they are one box doing one job, and a textarea answering Enter in
  one place and not the other is the near-miss this codebase has paid for elsewhere. The edit box is
  the arguable half and is one call site in `NoteList.tsx` to take back. Shift+Enter is not a
  concession: a note's body is stored and rendered whitespace-preserved, so several lines is
  something the feature already supported and only the keyboard was in the way of.
- **`noValidate` on the form.** `step="0.1"` stays for the spinner and the mobile keypad, but native
  validation silently refuses to submit an 8.75 and shows a bubble that cannot be worded, styled or
  tested — and *why* two decimal places are refused is the part worth saying.

### The things that fail quietly here

- **The push takes a path, never the location object.** react-router reads any value carrying
  `pathname`/`search`/`hash`/`state`/`key` as a whole location and uses *its* state, so
  `navigate(location, { state })` quietly pushes the previous entry's state and key again and the
  drawer never opens. A `Partial<Path>` is what makes the options argument count. What comes back
  *out* of an entry is checked rather than trusted, for the reason a stored theme is: the browser
  hands the state back after a reload, from whichever build wrote it.
- **That entry carries the same path on purpose**, so the router matches the same route and React
  reconciles rather than rebuilding. A remount would take the board's per-column sorts, its chosen
  year and its open Dropped well with it — a reload nobody asked for, on the way out of a drawer.
  `App.test.tsx` pins it, checked by keying that route's element on the location, which fails that
  one test and nothing else.
- **Focus goes back to the button the drawer was opened from, by id, not by a stored element.**
  Refetches remount the card while the drawer is open, so the node captured at open time is usually
  detached. **Each door has an id of its own**: `cardTitleId` in `src/board/Card.tsx`,
  `calendarTitleId` in `src/board/ComingSoon.tsx`, `resultTitleId` in
  `src/search/SearchResult.tsx`, since #6 `noteResultId` in `src/search/NoteResults.tsx`, by
  the note rather than the title, because one title can have several notes found, and since #16
  `pickTitleId` in `src/pick/PickPanel.tsx`, a pick's name, which opens the drawer over the picker. One id would not
  do, because a title on your board is very often a card and a search result at once, and two
  elements cannot share one. **The calendar's door lost the keyboard until 7 October 2026**: it was
  handed back by `cardTitleId`, a title on the calendar has no card, and the keyboard was left on
  the page.
- **Two pages open the drawer since #25: the board, and the Stats page, from a finish's cover and
  its row in a rating's list.** The way in and out, the history entry, the id kept and the
  keyboard handed back, is `useJournal` in `src/journal/useJournal.ts`, lifted out of `BoardPage`
  when the second page needed it, so both do it by one implementation. The Stats page's doors are
  `finishCoverId` in `src/stats/FinishedCovers.tsx`, by the game and which of its finishes it is,
  and a row's id in `src/stats/RatingSpread.tsx`, counted the same way, since a replay is two of
  each. **The drawer is the board's, whole, on both**: the columns the board draws and the moves
  the board makes, which on the Stats page are `useOffBoardMoves`'. See **The journal from the
  page** in `docs/stats.md`.
- **The form re-seeds from a changed pass rather than being rebuilt on a React key, and the
  autosave is the whole reason.** It *was* keyed on the values it was seeded from — `entrySeed`,
  now gone — because `useState` reads its initial value once and a transition *edits the current
  entry in place* rather than adding one, so the id holds still while the values change
  underneath; keying on the id alone left a game just dragged to Playing showing an empty Started
  even after the refetch had landed. That is still the requirement. What changed is that a key
  change is a **new set of DOM nodes**, and a form that writes itself is refetched half a second
  after every keystroke — so the field being typed into would lose the keyboard on each write.
  Assigning the same values to the inputs that already hold them costs a render and changes
  nothing on screen. `key={current.id}` stays, because a *different* pass is a different form.
- **`agreed` holds the seven values the server is believed to have, and the re-seed asks it field
  by field.** `passValues(entry)` and the seven pieces of state are each flattened to one string by
  `valuesKey`, and `held` matching `agreed` whole is "there is nothing here the server has not been
  told", which is when the timer has nothing to do. It moves on exactly two occasions: a write is
  sent, and the pass underneath is taken as the truth. **The re-seed runs when the pass changes, and
  takes the pass's value for each field the reader has not touched since `agreed` last moved**; a
  touched field keeps what was typed and stays owed. A refetch answering our own save changes
  nothing, because it says what `agreed` already says — which is what stops it putting the old
  rating back over what is being typed. **It was all or nothing until 7 October 2026**, guarded on
  nothing being owed, and that was the hole a move found: a rating the rules refused, held across a
  move, kept the form from ever taking the start the move stamped, and the corrected rating went
  with an empty Started. *Keeps the start a move stamped while a refused rating waits to be
  corrected* in `BoardPage.test.tsx` goes red under the old rule. A field left out of `valuesKey`
  is a field a refetch cannot correct on screen, which is the bug `entrySeed` was written for in
  its own words.
- **The timer's handler comes out of a ref refreshed every render.** It is armed on the render
  that changed a field and fires half a second later, by which time the pass underneath can have
  been refetched — and `dateFieldValue` reads it to tell an untouched day from an edited one.
  `useWheelStep` keeps the same ref for the same reason.
- **Every write of a pass carries its column and its dates, so anything else that writes the pass
  races the autosave.** The form sends the status it was loaded with, and `UpdateAsync` writes
  whatever status it is sent. Measured on 7 October 2026, with the heading built and the order
  above left out: a rating typed inside the half second before a move from Backlog to Playing
  ended one of two ways. With the move's refetch first, the save went with the old, empty Started,
  and the server was left Playing with no start — in no year, so off the board. With the save
  first, it went with the old column, and the server put the pass back in Backlog while the board
  was showing it moved. Both cases are in `BoardPage.test.tsx`, run against a fake that keeps the
  passes the way the API does, and `journal.spec.ts` runs the first against the real one. **The
  field-by-field re-seed makes the first order safe on its own; the order is what the second
  needs.** Planting the move without the flush left the refetch-first case green, in Vitest and in
  a browser, and turned the save-first case red.
- **Read-only is a gate on change events, not `disabled` or `inert`.** A browser takes focus off a
  control the moment it is disabled or made inert, and the keyboard lands at the top of the page —
  `DeleteAccount` measured that first. So while a move is on its way `EntryForm` stops every
  field's change at the `<form>` in the capture phase, and React puts each controlled field back as
  it was. The × and the wheel over the rating and the hours change a value with no change event,
  so they check `moving` themselves. `pointer-events-none` keeps a select from opening onto a choice
  that would only be put back. The heading is `aria-disabled` for the same reason: the keyboard is
  on it, since it is what started the move.
- **An Escape meant for the heading's list stops at its container.** The drawer closes on an Escape
  heard at the `document`, so the list's handler stops the event, or closing the list would close
  the journal. The card's menu needs nothing of the kind, because it is not inside the drawer.
- ***Moving…* is a second `role="status"` in the dialog while a move is on its way.** `passSaved`
  in `e2e/support/board.ts` expects the dialog to hold one, so a spec that waited for *Saved*
  mid-move would fail as a strict-mode violation. Wait for the move first: the heading naming the
  new column, or Started showing the stamped day.
- **A save says "Saved", and the flag lives in the drawer.** It went there because the form used
  to be rebuilt by the refetch that confirmed the write, destroying a flag set on success — the
  button appeared to snap straight back to *Save*. The form no longer remounts and the flag stays
  there anyway, because it is the answer to a question about the write and the write is the
  drawer's. Not read off `save.isSuccess`: that stays true until the next write, where this has to
  stop being true the moment a field is touched, so `onEdit` clears it. One `role="status"` for
  *Saving…* and *Saved* both, absent when there is nothing to say, and not on a timer. One
  `onChange` on the `<form>` catches every field, because React's synthetic events propagate
  through the tree.
- **Its Playwright spec scopes `role="status"` to the dialog, and has to.** dnd-kit mounts a live
  region of its own to announce a drag, so the board behind carries a second `role="status"` — enough
  to fail a bare `getByRole('status')` as a strict-mode violation. The Vitest suite cannot show you
  that: it mounts the drawer without the board's `DndContext`, so the spec was green in jsdom and red
  in a browser. `passSaved` in `e2e/support/board.ts` holds it, and every spec that corrects a
  field now goes through it — waiting for that line is not politeness, it is the only thing
  standing between the assertion and a request that has not been made yet. The one exception is
  named in the spec that has it: a refusal never produces a confirmation to wait for.
- **The Enter that accepts an IME candidate must not send the note.** An input method reports it as
  an ordinary key press, so without `event.nativeEvent.isComposing` a note typed in Japanese or
  Korean is sent halfway through its first word — and what was sent is a note rather than a draft,
  so there is nothing to take back but a delete. Read off the *native* event, because React's
  synthetic one does not carry the flag. `sendOnEnter` in `src/journal/NoteList.tsx` holds it, and
  jsdom does implement `isComposing`, so the case is a Vitest one rather than a Playwright one.
- **A key press consults no button, so a `disabled` is not a rule.** The edit box refused an empty
  body only through its Save note button's `disabled` attribute — which Enter walks straight past
  and into the 400 the API answers an empty body with. The guard lives in `rewrite()` now, and the
  button calls the same function, so the two cannot come to different answers.
- **The form submits every field, every time.** `PUT` means an absent field is *cleared*, so sending
  only what changed would wipe the rating whenever somebody corrected a date. `pick()` in
  `src/api/logEntries.ts` drops `undefined` but keeps `null`, which is what makes "cleared"
  expressible at all. Notes are outside the form, each its own row and its own write.
- **An untouched date goes back as the instant it arrived as.** The input shows a day, the column
  holds a moment; re-deriving from the day on screen would move a 21:30 start to midnight — silent
  loss on a save the user made about something else. Only an edited field is sent as a bare date
  (`dateFieldValue`).
- **Both years are in the body too** (#24), because PUT clears whatever it is not sent, so an
  autosave that left them out would clear a kept year on every save made about something else.
  `pick()` in `api/logEntries.ts` lists them. A box in Year mode sends no instant
  (`dateFieldValue` answers null for it) and `yearFieldValue` sends its number; an untouched year
  needs no `original` to go back as it came, because a year has nothing hidden in it to lose the
  way an instant's time of day can be.
- **The switch is not a change event, so it says the form was touched itself.** A press raises no
  `change`, so the form's one `onChange` never hears it, and *Saved* would go on claiming the server
  had what is on screen: the wheel's trap. `DateField` calls `onEdit`, and checks `moving` itself,
  since the capture-phase gate that holds the pass still during a move stops change events alone.
- **A date box is found by its role and exact name in a spec**, since #24. The switch beside it is a
  group named *Started as*, which a bare `getByLabel('Started')` also finds, and the finish's label
  is the pass's own heading, *Completed*, which names its section as well. Four journal specs failed
  as strict-mode violations the first time the e2e suite met the switch, and the films' and shows'
  drawer specs found *Watched* the same way; `dateBox` in `journal.spec.ts` is the way to find one
  now.
- **The rating is validated on the input text, not the parsed number.** `8.75 * 10` is not exactly
  `87.5` in binary floating point, so counting decimal places arithmetically is a way to accept the
  one value the rule exists to reject. `parseRating` mirrors `RatingAttribute` word for word, and
  `parseHours` mirrors `PlaytimeHoursAttribute` one decimal place further out.
- **Writing a note invalidates the library as well as `mediaKey(hobby, mediaId)`**, and it did not
  used to: the old rule was that nothing a note does shows on a card, true right up until a card
  started carrying the last thing you wrote. All three of `useNotes`' mutations move something on
  the board now. Both halves are scoped to the hobby, which they were not while the drawer knew
  only a media id — the board hands it down now.
- **Anything placed inside the pass's form that is not a field of the pass must keep its changes
  to itself.** `EntryForm`'s one `onChange` hears every change event below it, because React's
  bubble, and takes "Saved" away when one arrives — which is right for a field and wrong for
  "How long will it take me?", whose pace box and date write nothing to the pass. Left alone,
  typing a pace makes a saved pass look unsaved. `HowLong` stops change events at its own root;
  *leaves Saved alone while you answer it* in `EntryDrawer.test.tsx` goes red without that.
- **A question that moves on takes the keyboard with it.** Each answer in the quiz takes the
  button that gave it off the screen, and focus with it — to the body, outside the drawer, where
  the next Tab walks the board behind an `aria-modal` dialog. `HowLong` moves focus to its own
  group after each step, and back to its link when hidden.
- **The genre select is labelled through `htmlFor`/`id` like every other field.** A wrapping `<label>`
  makes the select's accessible name absorb its own option text, which made `getByLabel('Platform')`
  match two controls.

## Searching your notes

Built for #6 in `docs/plans/games-board-next.md` on 9 October 2026, from a workshop the same day.
**The bar's half** — the *Titles | Notes* switch, the results, the cache key — is in
`docs/games-igdb.md`, under **Search on the board**, because `frontend/src/search/` is that file's.
What is here is the server's half, `NoteService.SearchAsync` behind `GET /api/notes/search`, and
the journal's, which opens at the note found.

### What matches

- **Every word, in any order, each one matched as the characters it is.** One `ILIKE '%word%'`
  per word, all of which have to hold, so *temple boss* finds *the boss in the water temple*. The
  plan said the exact phrase; the user picked every word at pickup. The words are split on whatever
  whitespace separates them, which `char.IsWhiteSpace` counts the ideographic space a Japanese
  keyboard types among.
- **`ILIKE`, not full-text search.** Notes get written in Japanese and Korean: Postgres's `english`
  configuration would mangle that text, and no configuration splits Japanese into words. `sendOnEnter`
  already guards the input method for the same people. At this scale no index is needed;
  `pg_trgm` is the upgrade if one ever is.
- **Each word is escaped, the escape character first.** `ILIKE` reads `%` as anything, `_` as any
  one character, and `\` as "take the next literally", so unescaped, *50%* would find every note
  with a 50 in it. The backslash goes first, or the escapes added for the other two are escaped in
  turn. `NoteSearchTests` has a case for each of the three, each finding a second note when its
  escape is taken out.
- **Yours, and one board's.** Scoped through `n.LogEntry.UserId`, as every query on `notes` is,
  and through the title's hobby, because a result opens this board's drawer, which could not open
  a film from the games board. The board is required and has to exist: an unknown one would answer
  with nothing, which reads as "you never wrote that".
- **Newest first, at most fifty, and the answer says when there were more.** It takes fifty-one and
  keeps fifty, rather than counting every match. `id` breaks a tie, as it does for a title's passes.
  A search is narrowed by another word rather than paged, and the board says so.
- **At most 200 characters.** Every word is a clause in the query, so the length is what bounds
  how many there are. An empty or blank search is a 400, as is a missing or unknown board.
- **The title is the card's**: the English name leading and the romaji under it, for anime, by the
  downcast both board projections use, in the terminal projection where a downcast is safe.

### Opening the journal at the note

- **The note is brought into view and given the keyboard**, once the title has loaded, so a
  screen reader reads the note the search was for rather than the journal from its top. It is
  `aria-current` in its list and takes focus with `tabIndex={-1}`.
- **After `useModalPanel`'s focus, in the same component.** The panel takes the keyboard as it
  opens; on a title already in the cache both run on the first render, and effects run in the
  order they are declared, so the note's comes second and wins. In `NoteList`, a child, it would
  run first and lose.
- **Once, not on every change to the title.** The effect depends on whether the title has loaded,
  not on the title: a write refetches it with the note still there, and taking the keyboard back
  each time would take it out of the field being typed into. *Leaves the keyboard where it went
  when the pass is refetched* in `EntryDrawer.test.tsx` holds it.
- **Marked with a bar of the accent beside it**, until the journal closes, and the words it was
  found by marked inside it as they are in the results. Picked at the workshop over the note tinted,
  which was a red wash on Ember and put two tints on one note, and over a ring that fades, which
  leaves nothing to say which note it was once you look away. The negative margin and the padding
  cancel, so the note's text stays in line with the others and the bar sits in the margin. No
  outline, because the bar is what shows where the keyboard is.
- **Every pass's list is told which note**, and the one holding it marks it, because the note can
  be on an earlier pass.
- **The board sets it on every opening**, as it does `askHowLong`, so a note found once is never
  marked in the next journal opened by another door. It is state rather than part of the history
  entry: a reload brings the journal back, at its top.

### Opening the journal at Hours played

A column's header counts the titles its figures leave out, and on your board each count opens a
list of them (#20; `docs/board.md`, **The titles a header's count leaves out**). **A title from
Completed's list of those *without your hours* opens its journal with the keyboard in Hours
played**, because logging them is what that list is for. A title from the list *with no estimate*
opens the journal at its top: nothing in the pass can give a game an estimate, and the pin is in
the header band above it.

- **`atHours` on `EntryDrawer`, set by the board on every opening**, as `askHowLong` and `atNote`
  are, so the box is never still waiting for the keyboard in the next journal opened by another
  door. State, not part of the history entry: a reload brings the journal back at its top.
- **The drawer asks the form, through `EntryFormHandle.focusHours`**, because the form owns the box
  and the drawer owns the moment. The moment is the note's: once the title has loaded, after
  `useModalPanel` took the keyboard for the panel, and once rather than on every refetch.
- **In the drawer and not in the form, for the note's reason exactly.** On a title already held,
  which is any title opened again within a few minutes, the drawer and its form mount in one
  render. The form is a child, so its effects run first, and a box that took the keyboard from in
  there would hand it straight to the panel. *Takes it there on a title already held* opens one
  title twice to show it, and goes red with the effect moved above the panel's.
- **The keyboard goes back to the count when the journal closes**, by `leftOutCountId`, because the
  list has closed by then. If logging the hours took the last title off that list, the count has
  gone with it and the keyboard has nowhere to go back to, as when a pass deleted from the journal
  takes its card with it.

**Checked by putting each fault back.** The effect moved above `useModalPanel`'s turns *takes it
there on a title already held* red and nothing else. Hung on the title rather than on its having
loaded, *leaves the keyboard where it went* goes red. Hours played asked for once and left asked
for, or asked for by both lists, turns the board's *opens every other door at the top* red. And
the box given the keyboard whatever door turns every keyboard case of both openings at a place red,
the note's as well as these.

## Pictures in notes

Built for #18 in `docs/plans/games-board-next.md` on 30 October 2026, from a workshop the same
day: a picture in a note, pasted, dropped or picked, and a note that can be a picture alone, in
the user's words *"just paste the image of a save file and call it a day"*. On every board at
once, because a note is the same thing on every board. **Where else it lives**: the two tables
and the account's cap in `docs/data-model.md`, the card's thumbnail in `docs/board.md`, the
spreadsheet's count in `docs/export.md`, the picture routes and the share in `docs/auth.md`, the
look in `docs/design.md`, and the deploy's one `UPDATE` in `docs/deploy.md`.

### The box

- **Three ways in, and one path.** A paste, a drop and the picker all hand their files to
  `usePictureDraft.add`, which refuses what the server would and shrinks what it takes. On a
  desktop the paste is the quick one, since a Win+Shift+S snip is already on the clipboard. On
  the Android phone it is the picker, a picture-frame icon before *Add note*, because `image/*`
  there offers the gallery and the camera.
- **A paste with words in it is words.** Measured in the user's Firefox 159 with a throwaway probe
  that logged each paste: a snip is one PNG and nothing else, Discord's *Copy image* a PNG and some
  HTML, and **Excel a row as plain text, HTML and RTF beside a 1011×201 PNG of the cells**. Taking
  every picture would turn a pasted row into a picture of it, so `picturesPasted` in
  `NoteBox.tsx` lets any paste carrying `text/plain` go ahead as the browser's, and takes the
  files of one that carries none, preventing it so no file name lands as words. Word and OneNote
  were not tried; both put words on the clipboard.
- **A file held over the box dashes its border and says so**: *Drop to add the picture*, or *the
  pictures* for several. **A file dropped anywhere else on the journal is taken and ignored**,
  by `ignoreDrops` on the panel and on the backdrop, because Chromium opens a dropped file in the
  tab when nothing takes it, which loses the draft and the drawer, and once the box invites a drop
  a near miss is likely.
- **A waiting picture sits inside the box's border, under the words**, 56px with an × each,
  *Take this picture out* to a screen reader. **Each is an object URL**, which holds the shrunk
  picture in memory until it is revoked, so it is revoked when its picture is taken out, when a
  send clears the box, and when the box goes.
- **What the box refuses, it refuses before anything is sent**, in the words the server would
  use: *A note holds four pictures. Take one out to add another.* past four, kept and new
  counted together; *Only pictures can go in a note.* for any other file; and *That picture
  couldn't be opened, so it wasn't added.* for a picture the browser cannot decode, an iPhone's
  HEIC in Firefox. One line, under the box, where the drawer's own errors go.
- **The shrink is `lib/shrink.ts`**: a long edge of 1920 and WebP at 85, JPEG at 85 where a
  browser cannot write WebP, picked by reading the user's own pictures at each size. A thumbnail
  is made beside it, fitting 192 by 96, drawn from the shrunk picture by halving on the way down
  so it does not shimmer. Saving again keeps only the pixels, so a phone photo loses its location
  with everything else the file recorded. **Both engines turn a photo by its EXIF when they decode
  it, whatever `imageOrientation` says**: measured in Chromium 151 and Firefox 153, `'none'`
  included. `'from-image'` states what is wanted, and the e2e suite proves the photo upright.
- **The words and the pictures go in one request, written in one save**, and never ahead of the
  note: a picture uploaded on paste would leave a row behind whenever the drawer closed first.
  **A note of words alone still goes as JSON**, so nothing about it changed. While a note with
  pictures is on its way, *Add note* reads *Adding…* and *Save note* *Saving…*, the words are
  read-only and the pictures dimmed.
- **The box is cleared only once the note is written.** `onWrite` is the mutation's promise, so a
  send that fails keeps the words and the pictures in the box, under *Not added.* and what the
  server said, as a refused move says *Not moved.* A refused rewrite says *Not saved.* Closing the
  drawer before sending still loses them, as it always lost unsent words.
- **The edit box is the same box**: it shows the note's pictures from their thumbnails, each with
  its ×, and takes new ones the same three ways. A note that has pictures, or gains one, is
  rewritten as a form naming the ones it keeps, so taking one out or emptying the words beside one
  means what it says. A note of words that stays one is rewritten as JSON, as it always was.
- **Words or a picture is enough to send**, from Enter or from the button, which ask the same
  question.

### How a note shows them

- **A collage under the words**, picked over thumbnails and over every picture whole. A lone
  picture is shown whole, as wide as the column and at most 320px tall; two or more are 16:9 tiles,
  two to a row and cropped to fill them, three being one across and two under it. Under the words
  because that is the order they were made in. **A note that is a picture alone has no empty line
  for its words.**
- **Every picture is drawn at its stored size**, as the `<img>`'s own `width` and `height`, so its
  space is held before it arrives. A journal opened at a note a search found scrolls to it, and
  pictures above it arriving afterwards would push it back out of view.
- **Pressing one opens a lightbox**, `Lightbox` in `NotePictures.tsx`: over everything, on
  near-black, the picture fitted to the window and never enlarged, because blowing up a 537px snip
  only blurs it. ‹ › and the arrow keys step through the note's pictures, with the note's date and
  *1 of 2* above. A portal to the document's body, so nothing the drawer is inside can hold it to
  the drawer's box.
- **Escape, × and Back close it, and the journal stays open.** Its openness is a history entry of
  its own, `useOverlayHistory('picture')`, for the journal's reason: Android's one Back means *out
  of this*. While it is up the drawer's `useModalPanel` is told it is not `active`, as the picker
  is under the journal, or the drawer would close on the Escape meant for the picture. The keyboard
  goes back to the picture last shown, by id.

### The server's half

- **Two actions on each route, told apart by `[Consumes]`**: the JSON write as it was, and a
  `multipart/form-data` one taking `NoteForm`: the words, the pictures in order, a thumbnail each
  in the same order, and on a rewrite the ids it keeps. Both actions carry `[Consumes]`, because an
  action with none matches every type and the two would be ambiguous.
- **The rules are `NoteService`'s**, because whether a note with no words is empty depends on the
  pictures it keeps. A note needs words or a picture; four at most, kept and new together; one
  thumbnail to each picture; a picture at most 2 MB and a thumbnail 64 KB; only JPEG, PNG or WebP,
  **read from the first bytes by `PictureFormat`, never from the type the request names**; and
  1 GB an account, picture and thumbnail counted together, unless its `role` is `admin`. Each is a
  `NoteWriteOutcome`, and the controller names its field and says it in the box's words. A kept id
  that is not this note's is refused, which is what stops a rewrite carrying a picture out of
  somebody else's note.
- **`PictureFormat` reads the header and decodes nothing**: PNG's IHDR, JPEG's first frame header
  after walking its segments, and WebP's three forms. Chromium writes every WebP in the extended
  one, VP8X, because it embeds a colour profile. A header that says nought wide is not a picture.
- **The route refuses a request bigger than any note needs**, 8,716,288 bytes, by
  `[RequestSizeLimit]`, and that is Kestrel's to keep: a request that says it is larger is
  refused before any of it is read. **MVC answers it as a 400 under no field**, not a 413,
  because it reads the form and Kestrel's refusal reaches it as a form it could not read.
- **The picture routes answer `private, max-age=31536000, immutable` and `nosniff`**, from an
  address with no file extension. A picture's bytes never change, since a new picture is a new id.

### The things that fail quietly here

- **A read that carries a pass's notes has to `ThenInclude` their pictures**, or every note in it
  arrives with none and nothing fails: `NoteDto.From` maps what was loaded. Eleven reads do. A new
  one joins them and the `ReadsThatCarryNotes` list in `NotePicturesEndpointTests`, which proves
  each brings its pictures and never their bytes.
- **`MultipartBodyLengthLimit` limits each part of a form, not the request, and the test server
  keeps no `[RequestSizeLimit]` at all.** A backend test of the route's limit therefore passed
  because the service refused the oversized picture too. The limit is proved in
  `e2e/pictures.spec.ts`, against Kestrel, and `[RequestFormLimits]` went, since it said something
  it did not do.
- **An oversized body sent anyway is answered while it is still going**, and through Vite's proxy
  that ended in a 502 or a hang one run in four. So the spec asks with `Expect: 100-continue`,
  straight to the API: Kestrel asks for the body only once something starts reading it, and a
  refusal that comes back instead proves nothing read it.
- **jsdom's `FormData`, `Blob` and `File` do not meet Node's `fetch`.** A form holding a jsdom file
  stalled for good on its way through MSW, and an MSW handler reading a form with
  `request.formData()` stalled until the global `File` was Node's, because that is what Node builds
  the parsed files from. `src/test/setup.ts` puts Node's three in their place, measured on
  30 October 2026.
- **Firefox gives a paste made in a script an empty clipboard**, no types and no files, where
  Chromium hands the files through. The e2e paste case is Chromium's for that reason; the shrink
  is reached through the picker in Firefox.
- **An `<img alt="">` has the role *presentation*, not *img***, which is right here, since the button
  around it carries the name. A test finds the picture as an element.
- **A test drawer's `onClose` is a mock, so the journal never closes in Vitest.** A test that the
  lightbox's Escape leaves the journal open has to assert `onClose` was not called; a heading still
  there proves nothing.

