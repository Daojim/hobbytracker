# How it got here

> Moved out of `README.md` on 1 November 2026, when the README became a tour. Every phase and
> feature in the order it shipped, written for a reader rather than for a session. **A feature that
> ships adds its entry here, and one to the app's changelog when a person using the app would
> notice it; a fix a person could have met adds both.** The app's changelog is
> `frontend/src/news/changelog.ts`, each change in the app's own words, and since #36 the app
> shows whoever is signed in what is new in it. From *Hiding a game from Discover* on, each entry
> here ends by naming its entries there, *In the app*, or saying it has none, and
> `news/changelog.test.ts` holds the two files to each other. What each one learned is in the
> `docs/` file for its area.

- [x] Schema, IGDB integration, game search
- [x] Journal, library, and the test suite
- [x] React + TypeScript frontend — the kanban board and its drag, search, and the journal drawer
- [x] Notes as dated journal entries rather than one box that overwrites itself
- [x] HowLongToBeat completion times — all three of them, with a matcher that refuses rather than
      guesses, and a pin in the drawer for when it does. Verified against the live site, and
      end to end against a stub that serves every leg of the site's access shape
- [x] A real design — semantic tokens, four themes, two densities, and a board that works from
      768px up
- [x] Search that finds the game you meant, rather than the mod named after it
- [x] Google and Discord sign-in, an httpOnly cookie session, and every pass and note scoped to
      whoever wrote it
- [x] A deployment: one Dockerfile, Caddy in front, and an origin the app is told rather than left
      to guess behind a proxy that terminates TLS
- [x] A polish pass — three themes in registers the board had none of (two more lights and its
      first mid-tone), a Visual Novel genre, HowLongToBeat's estimates as chips that read the same
      in the drawer as in the modal, a journal cut into three ruled bands, and the wheel stepping
      the rating and the hours
- [x] A second hobby, and the refactor that made room for it. Films from TMDB — their own board at
      `/board/:hobby`, a `movies` table beside `games`, and metadata fetched when a title is added
      rather than queued, because TMDB is a documented API where HowLongToBeat is a scrape. Every
      word a hobby owns — its column names, its genres, what a pass of that kind even records —
      moved into one file per hobby, so a film's journal has a director and a runtime where a
      game's has a developer and four completion estimates
- [x] A third hobby, on the same provider and a source row of its own. TV from TMDB — seasons in
      a table beside `tv_shows` because EF Core refuses JSON on a Table-Per-Type entity, a run
      length that is an estimate where a film's runtime is exact, and the first pass field no
      other hobby has: which season and episode you are on, shown on the card as `S3 E7` because
      being partway through is the whole point of a television board
- [x] A fourth hobby, from a provider nothing here had seen. Anime from MyAnimeList — **one card
      per cour**, because MAL numbers each season as its own entry and that is how anybody who
      uses MAL already thinks of them. It needed the platform to bend twice, and both bends went
      in as things every hobby now has: a pass can record an episode with no season, because a
      cour *is* the title; and a card can carry a second name, so an English title has the romaji
      one it was found by under it. A search here needs no follow-up request at all, which is the
      first time that has been true — and MAL's own result order is wrong for a person often
      enough to be worth re-ranking, which is measured rather than argued
- [x] A release calendar, for the half of a backlog that has not come out yet. A *Coming soon*
      agenda under the board, showing how far off each thing is — and it is a **view of the
      backlog rather than a place of its own**, which is the whole of why a game arrives in the
      backlog column on its release day with no job having run anywhere: the same row simply
      starts answering the other question. Dates are shown exactly as precisely as a publisher
      announced them, so a game slated for "Q1 2027" says that rather than a day nobody named —
      IGDB states those as a real date, and taking it at face value would be a fabrication that
      looked entirely plausible. A nightly sweep re-asks about the things that have not shipped,
      because release dates slip constantly and nothing else in the app goes stale on its own.
      A game nobody has put a date on at all says *TBA* and waits there with the rest — but a
      game IGDB calls a *rumour* does not, because a list of what is coming stops meaning much
      once Half-Life 3 is on it
- [x] Browsing what is popular, rather than having to know what to search for. A wall of covers,
      offered from under the empty search box, with four lists of what IGDB knows — newly out,
      being played, most anticipated and most played — 48 at a time with a Load more, and the same
      one-click add search has. A game not out yet goes on the release calendar, as it would from
      search
- [x] Adding straight into a column. Every search result and every cover on the wall carries three
      drawn buttons — + for the backlog, ▶ for playing, ✓ for finished — so a game finished years
      ago goes to Completed in one press rather than a press and a drag. The dates it arrives with
      are the ones a drag would have stamped, by the same code on the server, and the tile then
      says which column the title is in rather than only that it is on the board
- [x] A board that works on a phone. A swipe that began on a card used to drag the card, because
      every card took every touch for itself; now a finger holds still for a quarter of a second
      to pick one up, and a mouse drags exactly as it did — two input sensors where there was one.
      Below tablet width the board shows one column at a time, under a switcher pinned to the top
      that counts every column, picked from four layouts rendered at a phone's width. A card
      carried up onto a column's name moves there. The drag library measures every drop target
      once and then moves it with the page as the page scrolls, which is wrong for the one thing
      pinned to the screen, so the switcher is measured where it actually is. Then an icon, picked
      from four drawings on four of the app's own grounds and rendered on home screens before any
      was built, and a manifest, so the board installs as an app. The test of the manifest asks
      Chrome itself whether it would install the app, which only means something in a full Chromium:
      the headless shell Playwright uses by default answers that question with nothing at all
- [x] A record of when each title changed column, before anything reads it. History that was
      never written down is the one thing a later feature cannot backfill. It is written in the
      same save as the move, by one interceptor rather than by each of four services. A card
      shuffled through the columns inside ten minutes leaves nothing behind
- [x] Hours in each column's header, on the games board. A column adds up how long its games
      take to beat over the whole column, not just the hundred cards it loads, and Completed sets
      your logged hours against HowLongToBeat's over the games that have both. A game with no
      estimate is counted rather than added in as nothing. Where the line sits was picked from
      renders at three widths
- [x] "How long will it take me?" A question under a game's HowLongToBeat estimates asks how much
      you play and how you will play it, then answers with a day: *7 more days — you'd finish
      around Oct 9.* It is remembered, so the next game is one press, and the backlog's header
      reads the same pace to say how long the whole queue would take. The arithmetic is done in
      hundredths of an hour, because in floating point 2.1 hours at 0.7 a day is a fourth day
      nobody needs. Three designs were rendered in the drawer first, and the one picked was the
      user's own
- [x] Stats, a year at a time. What you finished, as covers filed under the month you finished
      them; your hours against HowLongToBeat's, game by game; your ratings; the share of what you
      started that you finished; and how long each game has sat in the backlog, which is the
      first thing to read the history of column changes recorded ahead of it. It counts every
      playthrough rather than every title, so a game finished in March and replayed in June is
      still a March finish, and a year's numbers never change because of something done later.
      Twelve choices were settled first, four in words and eight from renders of the real app
- [x] `/` to the search box, from anywhere on the board, without typing the slash into it. It
      does nothing while you type in a field, so a note can say "7/9" and *Fate/stay night* can
      be searched for, and nothing while a journal is open. It also waits while a card is being
      carried by the keyboard, which the plan missed and a real browser found: the drag was still
      listening, so the first space typed into the search dropped the card
- [x] A spreadsheet of the board, from a row in Settings: every game as its card shows it, every
      playthrough and every note, whatever year or columns the board is showing. Its dates are
      real dates, written as the day it was here, so a finish at 9pm stays on its evening rather
      than becoming tomorrow in UTC. Whatever was typed goes in as text, so a note that begins
      with `=` is a note. The row and the sheets were picked from renders of the real app
- [x] Deleting your account, from Settings on any board: a warning that names the sign-in and
      counts every board, a word to type before anything happens, and every other device signed
      out at its next request. The renders also found the page's ground stopping where a short
      board did, with the browser's white below it, and the root carries the ground now
- [x] A read-only share link to the board, for friends and portfolio reviewers: one per board,
      from Settings, with a box for each part it shows and the owner's name off until ticked. The
      visitor needs no account and gets the board, its calendar and its Stats, never a note, in
      words written to nobody. The user picked a banner across the top over the recommended
      heading, and the renders of the built app found a twelfth phrase still written to the owner
- [x] The journal from a search result: a game on your board opens its journal from its name in
      the strip, so one just found can be written about without finding its card. The name wears
      the accent, the user's pick from renders over a card's plain name, and measuring before the
      build found that the two-line limit on a name breaks quietly inside a button. A journal
      opened from the release calendar now hands the keyboard back, which it never did
- [x] Moving a title from its journal. The column's name at the top of the pass opens on the
      board's columns, and leaving Completed asks first, in a tinted box the user picked over a
      quieter line, because the finished pass is kept and a new one started. The journal writes
      itself half a second after each change, and a move made inside that half second could be
      undone by the write still waiting — measured both ways round, as two failing tests, before
      anything was fixed. A native dropdown was ruled out by measurement too: Chrome on Windows
      changes a closed one on every arrow key, and here every change would be a move
- [x] Putting a finished pass back. A game finished by mistake and moved back used to start a
      blank pass above the real one, and the tidy-up deleted the real one with its notes, which
      came back from the nightly backup. Leaving Completed now asks *Did you finish it on Oct 8,
      2026?*, on a card as well as in the journal, and *No* moves the real pass back without its
      finish. Reading the code first overturned two of the plan's recommendations: an Undo is
      not a move back, and recording both moves would have restarted a backlog wait
- [x] Deleting a pass keeps its notes. They went with it by cascade, which is how the tidy-up
      above lost them, and they move to the current pass now, in the same write as the delete,
      with the dates they were written on. Every confirm that deletes notes says so, the card's included.
      The renders found the new sentence running straight on from a pass's hours and platform in
      a wide drawer, so a confirm with something to say takes a line of its own, measured in a
      real browser because jsdom has no layout
- [x] Searching your notes, from a switch beside the search box: every word in any order, on
      every board, and a note found opens its journal at that note with the words marked. A plain
      substring search rather than full-text, because notes get written in Japanese, with each
      word escaped so *50%* means fifty per cent. The renders found the obvious highlighter
      invisible on one theme, so a word found wears the theme's accent instead, the user's pick
      over bold
- [x] A release window that has begun. A game announced for "2026" said it came out 276 days
      ago, because the calendar counted from the first day of the window. Now only a game with a
      real day counts down, and a window says what was announced and nothing more. Rendering
      the real catalogue found the bigger fault: ordered by first day, the calendar repeated its
      headings. Each window now sits at the last day it could come out, under a heading of its
      own. No test had caught it, because the test data never had the shape the API sends
- [x] "What should I play next?" A button in the backlog's header opens a picker: how long you
      want to play and genres to leave out, then a wheel of covers that spins onto one, or three
      suggestions, over the whole column rather than the hundred cards it loads. The pick is made
      before the wheel turns, which lets a test name it and lets reduced motion show the same
      pick with no spin. The real backlog was read before anything was drawn: six games, every one
      28 hours or more, so the planned evening and weekend held none of them and a fourth band was
      added. Each wheel's spin was recorded on a phone for the workshop, because motion is not a
      still, and the recordings caught a curve whose tail made the wheel look stopped a second early
- [x] Pictures in notes: pasted, dropped or picked, four to a note, and a note can be a picture
      alone. Each is shrunk in the browser before it is sent, and the server reads a file's type
      and size from its bytes rather than from what the browser claims. They are kept in Postgres,
      in two tables so the bytes sit apart from what a journal reads, and a test proves on the SQL
      that none of the eleven reads carrying notes touches them. The card's 28px thumbnail was the
      user's pick from renders over the words *A picture*. Measuring found two things a test could
      not show by itself: Chromium and Firefox both turn a phone photo upright whatever the code
      asks, and the test server keeps no request-size limit, so that limit is proved against the
      real server
- [x] An estimate that catches up. HowLongToBeat lists a game before it comes out, with no times
      on it, and the matcher compares names, so a game added from the release calendar was
      matched, kept its id, and never had an estimate: fifteen on the real board were like that,
      every one matched before its release. A circular arrow beside the HowLongToBeat id now asks
      again, there and then, and the journal says when it was last asked; the backfill runs by
      itself once a day, thirty days after each title's last ask. The arrow beside the box was the
      user's pick from renders over *Check now* in the line that says there is no estimate, and
      while it checks it turns in place, because a word there was wider and pushed the link onto
      a line of its own
- [x] The titles a column's header leaves out. A header counts what its figures could not add
      up, *1 with no estimate* and Completed's *2 without your hours*, and on your own board each
      count now opens a list of those titles, a cover and a name each, under the whole header at
      the column's width; a title in it opens its journal, at Hours played from the list without
      your hours. The count in the link colour was the user's pick from renders over a dotted
      underline. The lists come with the column, from the rows the sums already read, so a list
      cannot name a title its count did not count, and a share counts and names nothing
- [x] The titles behind a rating. The Stats page's Ratings chart counts the finishes at each
      whole point, and on your own page each rated column now opens them, in the panel, two
      across: a cover, a name and the exact rating, highest first, since a point holds a 9.0 and
      a 9.5 alike. The rating on a row was the user's pick from renders over a cover and a name,
      and a game finished twice at one point is two rows, each with its day, which was theirs
      too. The list and the count over its column are one filing, so they cannot disagree, and
      a share's chart is the picture it was
- [x] A Discover list from your ratings. A fifth tab, *From your ratings*, of what IGDB calls
      like the games you finished and rated 8 or more, less what is on your board, most like
      several of them first; each tile says why, *Because you rated Hollow Knight 9 and 2 more*,
      the user's pick from renders over *Like …*. A look at the real ratings came first and said
      to build it once a remake asks about its original, since IGDB files a remake under an id
      of its own; the same rule leaves your own games off when they come back under another
      number. Nothing fewer than ten people rated is offered, because the user would not rest it
      on IGDB's scores
- [x] A game's OpenCritic and Steam pages. Two rows in a game's journal, under HowLongToBeat's,
      say what critics and players think: *85 · Mighty · 91% recommend* from OpenCritic, the
      user's pick from renders over the score and tier alone, and *Very Positive · 94%* from
      Steam, each beside a link to its page. Measuring the providers first moved all three:
      Steam's review route was deprecated and its replacement needs no key, OpenCritic's pages
      may not be read and its API takes a key, which the app does without if it has to, and
      Wikidata ties most games to their OpenCritic page by IGDB's own name for them, with no
      matching. A box beside the score pins a page Wikidata does not have, and takes a whole
      address pasted from the browser. The built rows match the picked renders to the pixel
- [x] Hiding a game from Discover. An eye struck through on a tile's cover, under the pointer or
      the keyboard and always on a phone, hides that game from every Discover list for good,
      and the tile becomes a plain card with Undo until the page is left; *1 hidden* by the way
      back to the board opens the list of them, each with *Show again*. That one entry, never
      its series or its versions, both the user's picks over the recommendation, after a look at
      their own list found a third of it in no series and *Forza Horizon* waiting to be caught
      by the name. A hide is kept per account and left out after IGDB's answer, which stays one
      answer shared by everybody, and search still finds a hidden game, because somebody who
      typed its name asked for it.
      In the app: `2026-11-14-hide-from-discover`
- [x] A game finished long ago. The ✓ on a search result or a Discover tile asks *When did you
      finish it?* before it adds anything, *watch* on a film: a year, today, or *I don't
      remember*, with the hours if they are known, and the box starts at the year given last, so
      a sitting of one year's games is a press and an Enter each. The journal's Started and
      Finished each gained a Day | Year switch, on every board and every pass. A year is kept as a
      year, never a day nobody named and never this year: a card says *2019*, an earlier pass
      *Completed in 2019*, the Stats page files a year's undated finishes after December, and the
      spreadsheet has a column of years beside each date. Nineteen choices in three rounds of
      renders, every one the recommendation, and the built pieces match the picked renders to the
      pixel.
      In the app: `2026-11-14-finished-long-ago`
- [x] A journal from the Stats page. On your Stats page a finish opens its game's journal over
      the page: every cover in a year's months, and every row in a rating's list, which until now
      opened nothing. It is the board's drawer, whole, so a finish put back leaves its month while
      the drawer is still open, a rating changed moves its game along the chart, and a move lands
      last in its new column, where the board's own journal puts it. A cover rings in the accent
      under the pointer and a row's name is in the accent, both picked from renders of the user's
      own finishes. Reading the code first found the page could show its old numbers for 30
      seconds after a change on the board, and every write that can change a finish now clears them.
      In the app: `2026-11-20-journal-from-stats`
- [x] The picker, roomier. *Pick* opened its panel a tenth of the way down a desktop's window and
      448px across, which read as squished, so it is 576 across now and in the middle of the
      window, with a 400px wheel: at 300 a full wheel's covers had been smaller than the pick's
      own. Each length says *5 games* on a line of its own above its hours, in the board's word
      for a title. Rendering it found the plan wrong about a phone, where the taller chips would
      have put the panel's foot 19px off a 390 × 844 screen, so there it starts 16px from the
      top. All four choices were the recommendation.
      In the app: `2026-11-21-picker-roomier`
- [x] Settings, rearranged. The themes left Settings for a palette in the header, the user's own
      answer to the three places rendered for them, and Settings became a dialog behind a gear:
      every board's settings beside this board's, and what you have across the foot, each choice
      on one line. Seven settings came with it, five of them ones recommended against: your pace,
      shown and cleared; what a card shows; which board opens first; which boards the header
      names; dates day first; skipping the wheel's spin; and the games hidden from Discover. The
      journal opens as a modal now, the user's ask, and fills a phone's screen whichever is chosen.
      The renders found two bugs on main, a long title on the calendar widening a phone's page and
      the modal running off one, both fixed, and the built header and dialog match the picked
      renders to the pixel.
      In the app: `2026-11-21-settings-rearranged`
- [x] A theme of your own. *Make your own…* under the palette's list opens a panel beside the
      board with no scrim, so the board wears each colour as it is picked: the ground, the card
      and the accent, each a swatch and a box for a typed or pasted colour, made from one of the
      eight themes, which works out the other seventeen colours its own way. A colour that cannot
      be read on what it sits on says so in a tinted line under it, with the ratio and the bar it
      misses, and the theme can still be kept, because it is your own screen. It is one per
      browser, a tenth choice in the palette's list, *Your own · From Shelf Dark*, and the script
      that runs before the page paints stamps it, so it never flashes. The way the seventeen are
      worked out was measured before anything was drawn, by making each of the eight from each of
      the others with its own three colours; every one of the thirteen choices was the
      recommendation, and the built list and panel match the picked renders to the pixel.
      In the app: `2026-11-22-theme-of-your-own`
- [x] Collapsing a column. Every column side by side has an arrow before its heading, the chevron
      from the journal's heading, and a press leaves the column its header, its hours and its sort
      control with none of its cards, which is how Dropped had always folded. It is still a place
      to drop a card, and a collapse is remembered per board, so a Completed that grows with every
      finish stays out of the way: on the user's board that took the page at 1440 from 4,940px to
      2,400. Dropped starts collapsed as it always did and now stays open once opened; a share
      collapses for the visit only; and the calendar under the board folds by the same arrow in
      place of the word *Hide*. Eleven choices in a round of words and a round of renders, every
      one the recommendation, and the built board matches the picked renders to the pixel.
      In the app: `2026-11-22-collapse-a-column`
- [x] The README, refreshed. Every screenshot retaken on the demo account, cropped to what it is
      about and framed on a soft backdrop of the app's own colours, because the old ones were the
      whole window shrunk until its words could not be read. The first image is the board with
      the same board on a phone over its corner, and the tour gained sharing a board and Settings.
      A screenshot now opens bigger when pressed, in the theme the reader is in, which a
      `<picture>` never could on GitHub, and the picker's wheel is a 656px GIF in a column of its
      own: GitHub's page had drawn it 88px wide in its table cell, and 25 on a phone. All of it
      was measured on GitHub's own page, in Chrome and Firefox, light and dark, before anything
      was drawn, and every choice but one was the recommendation.
      In the app: none, since the README is GitHub's
- [x] The installed app's bottom bar. On an Android phone, the app installed from Chrome kept a
      paper-coloured bar along the bottom of the screen whatever the theme, while the bar along
      the top followed it. Chrome's own source said why: since Chrome 153 it paints that bar in
      the app's manifest colour, from the copy it keeps when it builds the app, and nothing on
      the page can reach it. So each theme now links a manifest of its own in its own colour, and
      Chrome builds the app again with it the next time it checks, a day or so after a change.
      System keeps the paper, since a bar that far behind could never follow a phone into dark
      mode at sunset, and a theme of your own takes the bar of the theme it was made from. Every
      choice was the recommendation.
      In the app: `2026-11-27-bottom-bar`
- [x] A column's Load more. A column past a hundred titles used to say *Showing 100 of 140* and
      offer no way to the rest. The same line now sits over a *Load more*, the Discover page's
      button word for word, which brings the next hundred, on your board and on a share; pressed
      from the keyboard, it lands on the first title it brought. Dragging in a column with only
      some of its titles loaded would have scattered the ones not loaded among the ones dragged,
      so the server now puts every title a drag did not send after the ones it did, in the order
      they had. That also ended something found on the user's own board while it was planned:
      each year's drags had interleaved Completed under All years, a 2025 game and a 2026 game
      turn about down the column. Built before the queue for adding many games at once, whose
      first import would take Completed past a hundred. Eight choices, every one the
      recommendation, and the built column matches the picked renders to the pixel.
      In the app: `2026-11-28-load-more`
- [x] A queue for adding many games at once. Entering a history of past games was one search and
      one add a game. The games board now has a queue, a page of its own beside Discover and
      Stats, where games wait without being on the board yet. They go in from a fourth part on
      every search result and Discover tile, or from a list of names pasted into a box, one a
      line, as you would write it: *MGSV*, *Link to the Past*, *totk*. Each line is looked up on
      IGDB, together with the other names IGDB keeps for a game, which is where that shorthand
      lives, and a line that could be two games asks *Which one?* rather than guessing: there are
      two *Resident Evil 4*s, and *Resident Evil 4 (2005)* picks between them by the year. On the
      user's own list of nine, seven matched and none wrongly. Then a box on every row, with Shift
      for a run, and a bar that adds what is selected to one column in one go, a finished history
      in the year it was finished, landing on the board in the order it was queued. Workshopped
      with the user's own list asked live and their board read from production, and every one of
      the thirty-one choices was the recommendation.
      In the app: `2026-11-28-queue`
- [x] The release calendar a month at a time. *Coming soon* was only ever an agenda, a row a
      title under its month or its quarter. A switch at the end of its heading now draws the same
      titles a month at a time: a game announced for a day is its cover on that day's square, one
      announced only for a month sits in a strip over its grid, and anything vaguer, a quarter, a
      year or no date at all, is listed under every month, so nothing is ever put on a day nobody
      named. Arrows run from this month to the last one with anything on a day, and it opens on
      the first that has a title. On a phone a day holds a dot for each game and a press lists
      them. There is no week view, and that was measured first: on the user's own calendar, 10 of
      the 13 weeks to its last release were empty. The choice is kept per board, a share switches
      for the visit, sixteen choices in two rounds were every one the recommendation, and the
      built month matches the picked renders to the pixel.
      In the app: `2026-12-03-calendar-month`
- [x] A sign-in page that says what the app is. The one stranger the app sends anywhere on
      purpose arrives from a share's *Make your own*, and the page asked them to sign in without
      saying to what: its heading was *Sign in*, the app's name was in the tab alone, and its
      sentence still spoke of *a game* with four boards live. Now the card says *HobbyTracker*
      and the README's first line, naming every board that is built, beside the README's own
      picture of the board with a phone over its corner, and the journal and the Stats page under
      them; on a phone the card comes first, so both buttons are on the first screen. Each
      picture sits on a backdrop made from the theme's own colours, because the README's own
      backdrop would have been a near-black mat on Blood Red's oxblood page, and each is the
      theme's light or dark rather than the device's, so Dusk on a light phone shows the dark
      pictures. The files are copies made for the sizes the page draws them, 108 KB on a
      desktop. And signing in now comes back to where you were going, where it always went to
      the first board; signing out does not, since leaving is not being turned away. Fourteen
      choices in two rounds of renders, twelve the recommendation, and the built page matches the
      picked prototype to the pixel in all eight themes.
      In the app: `2026-12-04-sign-in-page`
- [x] What's new, after a deploy. A deploy changed the app under whoever was using it, and nothing
      said so; a page left open across one could even go blank, because *Make your own…* asked
      for a part of the app the new build no longer had and nothing caught the failure, which was
      measured before anything was built. The app now ships a changelog beside this file, an entry
      in its own words for each change a person would notice, and keeps on each account the newest
      entry it has seen, so an entry read on the desktop is not news on the phone. The word *What's
      new* at the header's top right, or a line under it on a phone, offers whatever is newer until
      it is opened, and Settings keeps every entry. A page open across a deploy notices when it is
      looked at again, by the name of the script the server now hands out, and offers to reload
      rather than reloading by itself; *Make your own…* on one says why instead of going blank.
      The month before it was written up in the app's words too, the user's pick; fifteen of
      sixteen choices were the recommendation, and the built pieces match the picked renders to the
      pixel.
      In the app: `2026-12-05-whats-new`
- [x] Moving several cards at once. On the board a card moved one at a time, by a drag or its
      menu, so tidying a column, a few finished games out of Playing or a shelf of Backlog given
      up on, was a move a card. *Select* in a column's header now puts a box on each of its
      cards: a press anywhere on one ticks it, Shift ticks a run, and a bar floating at the
      window's foot, pinned to a phone's, moves what is ticked to another column together. The
      cards go one at a time through the route a drag uses, so every rule a move has holds and
      each is written down, and they land where a menu move lands one, at the foot of what the
      column has loaded, in the order they had. Into Completed the bar asks once when they were
      finished, a year, today or none, as the queue does, and the move route learned to take a
      finish; out of Completed it asks once for the lot whether they were finished at all. A move
      the server refuses stops there and says why, what moved staying moved. On every board at
      once, the user's pick over games first; eighteen choices in two rounds, every one the
      recommendation, and the built mode matches the picked renders to the pixel.
      In the app: `2026-12-06-moving-several-cards`
- [x] A beta before its release. IGDB marks where a game is in its life, and the app read *Alpha*
      and *Beta* as playable now, whatever the date beside them. So *Monster Hunter Wilds:
      Ascendance*, due in 2027, dropped off the calendar into the backlog after its open beta, and
      a search offered its ordinary add buttons in place of *Add to calendar*. An alpha or a beta
      with its release still to come is now not out: it waits on the calendar, and the nightly
      refresh, which asks about the calendar's titles alone, goes on asking for its date. One with
      no date at all is still out, because that is *Deadlock* and *Dwarf Fortress*, which people are
      playing, and it is most of them: counted on IGDB, 341 alphas and betas have a date to come and
      3,672 have none. The board, the calendar, search, Discover, the queue and the refresh all ask
      one expression what is out, so it was one change and every one of them followed.
      In the app: `2026-12-12-beta-before-release`
- [x] Closing sign-up. The site is public, and anybody who found the address could make an account:
      never a way into somebody else's journal, but a way to spend IGDB's limits, the server's disk
      and its welcome at HowLongToBeat, which has blocked unofficial clients before. Nobody new can
      now, and everybody with an account signs in as they did. When somebody you know wants to try
      the app, a switch in Settings, drawn for the account the app is run for and nobody else, opens
      sign-up for one person and closes itself, behind them or after a day: the user's pick over the
      recommended invite link. An opening is a row in the database, and the save that makes an
      account deletes it, so two people arriving at once get one place between them and the slower
      is turned away. The sign-in page says sign-up is closed before anybody tries, a refusal says
      which sign-in had no account, and a share offers a visitor a board of their own only while
      they could make one. Reading the code for it turned up two things nobody had reported:
      *Cancel* at Google or Discord ended on a page of raw JSON, and somebody with an account who
      pressed the other provider was given a second, empty board. Both now come back to the sign-in
      page. Six choices in two rounds, five of them the recommendation, and the built pages match
      the picked renders to the pixel.
      In the app: `2026-12-12-sign-up-closed`
- [ ] Books and music, on hold — each would be a sibling detail table plus its source integration
