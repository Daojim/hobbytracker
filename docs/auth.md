# Auth and scoping

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

## Auth

Google and Discord sign-in, an httpOnly cookie session, and every pass and note scoped to the
person who wrote it.

| | |
|---|---|
| Session | **An httpOnly cookie with a date on it**, self-contained and encrypted — thirty days, sliding. Not a JWT, and no sessions table |
| Mechanism | **The framework's generic `AddOAuth`**, not the `AddGoogle` package and not hand-rolled |
| Providers | **Google and Discord**, both required at boot |
| Accounts | Real multi-user, one board each, and **sign-up is closed: the admin opens it in Settings for one person, and it closes itself**, behind them or after a day, the user's pick over an invite link, a switch left open until it is closed and a setting on the server alone. See **Closing sign-up** |
| Scoping | **An injected `ICurrentUser`**, not an EF global query filter |
| Existing data | **Discarded** when `user_id` became `NOT NULL`. The catalogue rows stayed |
| Deleting | **A tinted row under *Your data* on every board, opening into a warning that asks for the word *delete***, in any case, before its filled button works. It names the sign-in, counts each board in the hobby's own word, and says the nightly backups keep a copy for about two weeks. **`DELETE /api/account` deletes one `users` row and the database cascades the rest**; `SessionValidator` checks every cookie against its account, so every other device is signed out at its next request rather than left as a user with no row. Afterwards the sign-in card reads *Account deleted*. #8. See **Deleting an account** |
| Sharing | **One revocable read-only link per board, read by nobody, from a Sharing row in Settings that opens a dialog.** Every part but Backlog is a box (Playing, On Hold, Completed, Dropped, Coming soon, Stats), **stored as the list shown**, so anything added to the app later stays off existing shares; the owner's name is a box, off until ticked; **notes never**. A share is the board, its calendar and its Stats page, read-only, under a banner, the user's own pick over a heading, in words written to nobody, and **Stats is whole**. Unknown, stopped and switched off are **one 404**, and a share's years come only from the columns it shows. The token is plain text, so Settings can show it again, and stopping deletes the row. **Scoping stays at the call site**: `SharedController` is the one anonymous controller besides sign-in, and every read it makes names the token's owner; `ICurrentUser` is never swapped for one. #9. See **Sharing a board** |

### A provider is a config block

`Integrations/` has no `Auth/` folder, because there is no client to write: both Cookies and OAuth
are in the shared framework, which keeps the `state` parameter, the correlation cookie, PKCE and the
code exchange, and leaves us reading user-info and finding-or-creating the user. **A third provider
is two lines in `Program.cs`'s `Provider` local function, five values in `appsettings.json`, and a
line in `frontend/src/shell/providers.tsx`.**

- **One string does three jobs** — `AuthProviders.Google` is the OAuth scheme name, the `{provider}`
  route segment, and the value in `auth_identities.provider`. A mapping between them is a table that
  can disagree with itself, and the disagreement reads as one person collecting two boards.
- **`ExternalSignIn` reads both providers with no per-provider reader** — Google says `sub`/`name`,
  Discord `id`/`global_name` falling back to `username`. A short alias list is the whole difference.
- **Endpoints are settings, not constants**, for the reason `Igdb:BaseUrl` is: it lets the e2e suite
  point the *real* handler at a stub. Credentials go in **user-secrets**.
- **`ValidateDataAnnotations` does not recurse into nested option objects.** A `[Required]` on
  `AuthProviderOptions.ClientId` would look right and validate nothing, so `ValidateAuthOptions`
  checks the blocks by hand — which is also what lets a failed boot name `Auth:Google:ClientId`.

### The five traps, every one of which fails quietly

Each was found by running the thing, not by reading it.

- **The OAuth options must be resolved from the container, not read at build time.**
  `builder.Configuration` is still being assembled while `Program.cs` runs, so a value captured there
  misses any source added afterwards — which is exactly what `ApiFactory` does. It surfaced as **all
  153 endpoint tests 500ing on an empty ClientId**. The cookie's expiry and every provider's
  credentials resolve `IOptions` inside their configuring lambda, as `IgdbClient` already did.
- **The Vite proxy's `changeOrigin` is `false`, and that is load-bearing.** ASP.NET builds the OAuth
  redirect URI out of the incoming `Host`, so rewriting it sends the provider back to the API's own
  port — where the correlation cookie set on the app's port is not sent, and a session cookie would
  land somewhere the app cannot read.
- **`OnRedirectToLogin` is overridden to a 401.** Without it an unauthenticated API call gets a 302
  to a login page, fetch follows it, and the caller gets 200 and a lump of HTML, then fails parsing
  JSON miles from the cause. Since .NET 10 an `[ApiController]`, as every one here is, answers so by
  itself: the 403 beside it was taken out and `/api/sign-up` still refused with one.
- **`CorrelationCookie.SameSite` defaults to `None`**, which browsers refuse without `Secure`, so the
  flow fails on plain-http localhost naming nothing useful. `Lax` is enough — the callback is a
  top-level navigation — and the session cookie is `Lax` and **not `Strict`**, which would withhold
  it on exactly that navigation.
- **`Ok(null)` is a 204, not a 200 with a null body** (`HttpNoContentOutputFormatter`), and the caller
  then parses an empty string as JSON. `GET /api/auth/me` uses `JsonResult`.

**`/api/auth/me` answers 200 and null on purpose.** It is the frontend's "am I signed in" probe, so a
401 there would trip the very handler that redirects on a 401 — the query would send you to sign in
on the strength of its own answer. It is also **the Playwright readiness URL**, which has to stay
reachable before anybody has signed in. `returnUrl` is a **400** when not local rather than quietly
dropped; `Url.IsLocalUrl` catches `//evil.example`, which passes a naive leading-slash test.

### The cookie carries a date, and phones are why

**`IsPersistent` is set in the cookie scheme's `OnSigningIn`, and without it `ExpireTimeSpan` is
half a setting.** It limits the ticket *inside* the cookie. The cookie itself goes out with no
expiry unless the sign-in is persistent, and a browser keeps a cookie with no expiry only until it
restarts. For the app's first five weeks in production the thirty days were real on the server and
invisible to every browser.

- **A desktop hides it.** The browser stays open for days, and desktop Chrome brings dateless
  cookies back when it is set to continue where you left off.
- **A phone shows it at random.** Chrome on Android never brings them back: at startup it loads
  only the cookies with an expiry and deletes the rest, and Android restarts it whenever it wants
  the memory, whenever Chrome updates and whenever the phone does. The home-screen app runs inside
  Chrome, so it is the same. Read in Chromium's source:
  `ProfileImpl::ShouldRestoreOldSessionCookies` takes Android's *default* startup type, which is
  not *continue where you left off*.
- **Deploys took the blame, and were innocent.** A deploy is when you pick the phone up to look,
  long after Chrome was last open. The server's key ring held one key, made by the first deploy and
  read by every one since, and the tunnel's log held no request that failed to reach the app — so
  the key-ring trap in `docs/deploy.md` was checked, and it was not that.
- **On the scheme rather than at the challenge**, so any way of signing in gets it. The ticket
  records it, which is what makes each sliding renewal re-issue the cookie with a fresh expiry
  rather than a dateless one.
- **Sliding renews only past halfway.** At thirty days, under two weeks between visits never signs
  you out and a month away always does; in between, it depends on when the last renewal fell.
- **A session from before the change stays dateless until its next sign-in**, because a renewal
  copies the ticket it was handed. Each device signs in once more, and that one lasts.
- **`the session survives a reload` passed throughout**, because a reload keeps every cookie.
  `the session survives the browser restarting` is the restart — it keeps the cookies with a date
  and drops the rest, as Chrome on Android does — and it and `the browser is told when the session
  ends` were both red before the change.

### Scoping: an injected `ICurrentUser`, and why not a query filter

An EF `HasQueryFilter` would scope every read automatically, including the note queries that have no
user column. It is the wrong choice here: **it is invisible at the call site**, so nobody can review
it while reading the query; **a filter going wrong empties the board rather than erroring**;
`PostgresFixture.CreateDbContext()` builds a context by hand with no container to read a user out of;
and `HltbWorker` resolves a scope with no `HttpContext`, so its context would scope to nobody where
injection lets a path that needs no user simply never ask.

`ICurrentUser.Id` **throws** when nobody is signed in — every path that reads it is behind
`[Authorize]`, so reaching it anonymously is a wiring mistake, and a 500 naming it beats a board
quietly scoped to nobody. `IsSignedIn` exists for the background paths.

**The board's and the Stats page's reads take their owner as a parameter.**
`LibraryService.BoardQuery(ownerId)` and `StatsService.Passes(ownerId, hobby)` no longer read the
session inside, and every signed-in method passes `user.Id` at its call site, where a reviewer
reads it. That is the query-filter argument above carried one step further: a share passes its
token's owner instead, and nothing about the share ever touches `ICurrentUser`. See **Sharing a
board**.

**The rule: `log_entries` and `notes` are yours; `media`, `games` and the lookup tables are shared and
must stay shared.** Two people searching "Hollow Knight" get the same row — that is the point of the
upsert, and of `hltb_id` being stored once rather than per account.

Sixteen sites, of which three were subtler than the rest:

- **`LibraryService.BoardQuery` reaches `log_entries` three times, not once** — the `Any` filter, the
  `EntryCount`, and the `Latest` projection. Scoping only the first leaves the count including
  strangers' replays and `Latest` able to pick a stranger's entry; **`Latest` decides the column, so
  the symptom is your own Backlog title sitting under Completed.** Un-scoping `Latest` alone also
  breaks reordering, because `ReorderAsync` renumbers through `row.Latest`.
- **`NoteService` has no column to filter** — every query on `notes` reaches through
  `n.LogEntry!.UserId`, the search's included. That is what makes a note id enough on its own at
  the API.
- **`BoardPositions.TopOfColumnAsync` is `static` and takes the context**, so it is out of reach of
  injection and takes a `userId`. Left alone, one person's backlog decides where another's new cards
  land.

**Deleting a pass reads the title's other passes, and that read needs both halves of the scope**
(#15). It finds the pass that keeps the deleted one's notes. Without the user,
somebody else's pass of the same game could be that pass, and your notes would be written into
their journal. Without the title, a pass of yours on another game could. `DeletingAPassTests` has
a case for each, and each went red with its predicate taken out.

**A picture has no owner of its own either, and is reached through its note and the note's pass**
(#18). A picture id is a number anybody can count up to, so the two picture
routes read `stored.Picture.Note.LogEntry.UserId`, and somebody else's picture is the same 404 as
one that does not exist. **A rewrite's kept ids are the one place a request names a stored
picture**, so they are checked against the note being rewritten: a rewrite of your own note
naming somebody else's picture is refused, and the picture stays where it was. The card's
picture and its count each carry the predicate the preview does, and the account's cap sums the
user's own pictures alone. `UserScopingTests` has a case for each route, for the pass and note a
form write names, for a kept id from another journal and for the card, and each went red with
its predicate taken out.

**The form write is the first a cross-site HTML form could send.** JSON cannot cross sites without
a preflight, which nothing here answers, but `<form enctype="multipart/form-data">` can. **The
session cookie being `SameSite=Lax` is what keeps such a post signed out**: a browser sends a Lax
cookie on a top-level navigation and never on a cross-site POST, so it arrives as nobody and is a
401. Lax was chosen for the sign-in's sake, above; it now carries this as well, and making the
cookie `None` would open it.

**Searching your notes reads every note of yours on a board, and needs both halves of its scope
too** (#6). Without the user, somebody else's note about the same game would be a
result, with its words, in your strip. Without the board, a note about a film would be a result on
the games board, opening a drawer that cannot open a film. `NoteSearchTests` has a case for each,
and each went red alone with its predicate taken out.

**Discover's From your ratings is the first Discover list that reads a board, and reads
`log_entries` twice, each needing the user** (#17). `BoardOfAsync` takes the
owner as a parameter and `DiscoverAsync` passes `user.Id` at its call site. Without the user on
which titles are on the board, a title on somebody else's board would be left off your list.
Without it on the latest finish's rating, their 10 on a game you both finished would be your seed.
`FromYourRatingsTests` has a case for each, and each went red alone with its predicate taken out.
**The cache had to stop being shared by list and day for it** — the four other lists are the same
for everybody, so that key would have handed one person's list to the next — and is kept under
the ids IGDB was asked about instead, so no key names a person. See **From your ratings** in
`docs/games-igdb.md`.

**A hide from Discover is yours on a title that is everybody's, and three reads and a delete each
need the user** (#23). The lists leave out what you hid: `HiddenFromAsync` takes
the owner as a parameter and `DiscoverAsync` passes `user.Id` at its call site, for the four lists
and for From your ratings. Without the user there, somebody else's hide would take a game off your
lists. The list of hides reads `discover_hides` by the user, and *Show again* deletes by the user
and the title together: without the user, taking your hide back would take theirs too.
`DiscoverHideTests` has a case for each, and each went red alone with its predicate taken out.
**The shared cache stays shared**: a hide is applied after IGDB's answer is kept, never in the
question or the key, so the four lists still ask IGDB once a day for everybody. See **Hiding a
game** in `docs/games-igdb.md`.

**Your queue is yours on titles that are everybody's, as a hide is, and its four queries each name
the user** (#32). `QueueService` reads the list, asks whether a game is *queued
already*, finds the place a game goes, and takes one out, each by `user.Id` where it asks. Without
the user on the list, somebody else's queue would be in yours. On *queued already*, the first
person to queue a game would stop the next, who would be told it was queued and find nothing
there. On the place, somebody else's queue would decide where yours ends. On taking out, taking a
game out of yours would take it out of theirs. `QueueEndpointTests` has a case for each, and each
went red alone with its predicate taken out, in this table:

| Fault put back | What goes red |
|---|---|
| The queue read for everybody | *your queue holds your games alone*, *somebody else's queue never keeps a game out of yours*, and *taking a game out leaves somebody else's queue holding it* |
| *Queued already* asked of everybody | *somebody else's queue never keeps a game out of yours*, *taking a game out leaves …*, and *deleting an account takes its queue and nobody else's* |
| The place counted over everybody | *numbers your queue after your own games alone* |
| Taking out by the title alone | *taking a game out leaves somebody else's queue holding it* |
| The queue open to anybody | *the queue needs a session*, a 500 from `ICurrentUser` |
| No cascade from `users` | *deleting an account takes its queue and nobody else's* |

**The paste's question needs no user**: `GET /api/games/match` is a search, writes only the shared
catalogue, and answers what it found. What a found line does about your board and your queue is
the page's, from your board's titles and your queue, each read through the session. **The queue is
never on a share**, which has no route to it. **Deleting an account takes the queue** by the
cascade on `queued_titles.user_id`, and the warning does not count it; see `docs/data-model.md`.

**Left unscoped deliberately:** `GameCatalogService.RefreshLibraryAsync` and
`HltbService.BackfillAsync` — both select on "any user has logged this" and write only shared
columns. Both carry a comment, because they read like missed sites. **404 rather than 403**
throughout: whether somebody else's pass exists is itself their business.

`Endpoints/UserScopingTests.cs` is 19 cases, all red before the scoping, each checked afterwards by
reverting **one** predicate at a time so every one fails exactly the tests that name it. **A scoping
test that was never red proves nothing.**

**`[Authorize]` is on every controller but `AuthController` and `SharedController`,
`GamesController` included** — the catalogue is shared but not public, and an anonymous search is
free IGDB traffic plus an unbounded write into `media`. That puts the maintenance refresh routes
behind a session, accepted rather than worked around. `SharedController` is the deliberate
exception, six reads and no writes: see **Sharing a board**.

### Closing sign-up

**Nobody new can make an account unless sign-up is open, and everybody with one signs in as
before.** What a stranger's account could cost was resources, never privacy: rows into `media`
without end, IGDB's and TMDB's limits, a gigabyte of pictures each in every nightly dump and, the
real risk, HowLongToBeat lookups from the server's own address, at a site with a history of blocking
unofficial clients. How each part was picked is `docs/plans/closing-sign-up.md`, and what the
switch, the sign-in page and a share look like is `docs/design.md`'s.

**One class decides, `SignUpService`**, for what a page says and for what a sign-in does, so the
two cannot disagree. Three things let somebody new in:

- **`Auth:AllowNewAccounts`**, the server's own setting, which leaves it open to everybody for good.
  False unless it is set: true on a development machine, and on a server only where
  `ALLOW_NEW_ACCOUNTS` says so (`docs/deploy.md`).
- **An opening**, the one row `sign_up_openings` can hold, saying when it closes. **The save that
  makes an account deletes it**, so the two happen together or not at all, and two people at one
  opening are settled by Postgres: the slower save finds no row to delete, a
  `DbUpdateConcurrencyException`. `AuthService` then looks for the account once more before it
  refuses, since the quicker one may be the same person in another tab.
- **There being no account at all.** A fresh install would otherwise lock out whoever installed it,
  with no admin there to open anything.

| Route | |
|---|---|
| `GET /api/auth/sign-up` | anonymous: `{ open }` and nothing else, for the sign-in page and a share |
| `GET /api/sign-up` | the admin's: `{ open, closesAt, newest }`, `newest` the newest account that is not their own. **403** for anybody else |
| `PUT /api/sign-up` | opens it for a day. Open already, the day starts again |
| `DELETE /api/sign-up` | closes it. Both answer **200** and the state they leave, so a press on *Closed* that finds a friend already in shows who it was |

- **The switch is the admin's by `AdminOnly`, the app's first authorization policy**, which reads
  `users.role` on each request: in the cookie, a role would be believed for thirty days after it was
  taken away. `SignUpController` is apart from `AuthController` for `AccountController`'s reason,
  below, and `GET /api/auth/me` says `isAdmin`, so nobody else's Settings asks a route that would
  refuse it.
- **An opening belongs to nobody**, so it does not go with the account that opened it: an admin who
  means to delete theirs and start again can open it first.
- **Somebody with an account who presses the other provider is refused too.** They used to be given
  a second, empty board.

**A sign-in that comes to nothing lands on the sign-in page, which reads why off the address**:
`/signin?refused=google`, or `/signin?unfinished` for a *Cancel* at the provider, a callback with no
sign-in behind it and a provider that failed. The callback is the handler's address and no page of
ours, so each of those was a 500 of raw JSON, shown to somebody in the middle of signing in.

**What fails quietly here**, each found by running it:

- **`context.Fail()` in `OnCreatingTicket` does nothing.** The generic handler never reads it, and
  signs the browser in as nobody. So a refusal is thrown, and `OnRemoteFailure` makes it the
  address.
- **A sign-in that failed is logged by `ExternalSignIn` or not at all.** The handler's own line is
  under the level the framework is logged at, and the page can only say to try again. A refusal and
  a *Cancel* are nobody's fault, and neither is logged as one.
- **The sign-in page asks whether sign-up is open after `useForgetSession`, never before.** That
  empties the cache, and a question on its way goes with it, unanswered: the line would be missing
  for exactly the people who have just signed out or deleted an account.
- **`useSignUpOpen` answers true, false, or undefined until it is known**, because a page makes a
  claim of it: *Make your own* waits for true and *closed* for false, and a server that cannot be
  reached leaves both unsaid.
- **A read of the switch can land after a press on it**, with the answer from before, so a press
  cancels it first. And Settings asks afresh each time it opens, whatever was kept: this is the one
  thing there that somebody else changes.

**Checked by putting each fault back**, one at a time in a copy of the tree. The server's, against
`SignUpTests` (20 cases), `SignInFailureTests` (8) and the classes they touch; *then* is the next
fault, planted in turn:

| Fault planted | Red |
|---|---|
| Everybody let in, opening or not | *somebody new is refused*, and eight more |
| Sign-up asked before whether they have an account | *somebody with an account signs in while it is closed*, *a returning account leaves it open*, and the callback's own |
| The opening left open behind them | *opened it lets the next new account in and closes behind them*, *two strangers at one opening*, and three more |
| The race not caught, then the second look left out | *two strangers at one opening* and *one person in two tabs*, then the second alone |
| The day never up, then open for the instant it closes, then shut an hour early | *an opening past its day*, twice, then *an opening lets somebody in until its day is up* |
| No first account | *with no account at all*, *nobody is told it is closed before there is an account* |
| The setting ignored by a sign-in, then by the switch, then a time promised for it | *the setting leaves it open to everybody*, each; the first takes eleven of `AuthServiceTests` with it |
| The page never told of an opening, then told who came in last | *anybody is told whether it is open*, each |
| Your own account named as the newest, then the oldest | *names the newest account that is not yours*, each |
| The switch anybody's who is signed in, then the policy asking only for an account | *only the admin*, each |
| Everybody told they are the admin | *says who the admin is to them alone* |
| Open for a week, then opening again changing nothing | *opening lasts a day, and opening again starts it again*, each |
| Two tabs pressing Open a 500, then a second opening allowed | *two tabs pressing open*, then `SchemaTests`' *rejects a second opening* |
| Closing that closes nothing | *closing it shuts the door* |
| `context.Fail()` for the exception, then a refusal told as a failure, then naming no provider, then logged as a fault | *somebody refused lands on the sign-in page*, each |
| A failure left to the handler, then not written down | *a callback with no sign-in behind it* and *a provider that fails*, each |
| *Cancel* treated as a failure | *cancelling at the provider*, on the log alone: it lands in the same place |

The app's 39 were each caught too, and that table is in `docs/plans/closing-sign-up.md`.

### Deleting an account

From #8. What the warning looks like is `docs/design.md`'s, under **Your data**.

| Route | |
|---|---|
| `GET /api/account` | what deleting would take: the titles on each board with anything on it, in `hobby_lu`'s order, every note, and which providers the account signs in with |
| `DELETE /api/account` | deletes the account and everything that is yours, and clears this browser's cookie. **204** |

**`AccountController`, not two actions on `AuthController`.** That controller is
`[AllowAnonymous]` at class level, and `[AllowAnonymous]` beats any `[Authorize]` on an action, so
a delete there would reach `ICurrentUser` with nobody signed in: a 500 where it means a 401.

**One statement, and the database takes the rest.** `AccountService.DeleteAsync` is an
`ExecuteDelete` on the `users` row, and the cascades do everything else: `users` to
`auth_identities` and `log_entries`, `log_entries` to `notes` and `status_changes`, `notes` to
`note_pictures` and those to `note_picture_bytes`; and `users` to `discover_hides` and to
`queued_titles`, neither counted by the warning. Nothing is loaded into memory, and no list kept in
the service can miss a table: the pictures needed no line in it, and
`SchemaTests.Deleting_an_account_takes_its_pictures_and_nobody_elses` holds the chain. The catalogue
stays, a HowLongToBeat id somebody pinned included, because it is everybody's. `ExecuteDelete`
passes the change tracker by, and `StatusHistoryRecorder` with it, which is `docs/data-model.md`'s
trap for *writing* a status and does not apply here: a deleted pass takes its history with it.

**A title counts once, however many passes it has had.** The warning says what you would lose as
the board shows it, so the count is `COUNT(DISTINCT media_id)` per board rather than passes.
**The pictures are counted apart from the notes they are in**, because a note that is a picture
alone is still one note: *…41 notes and 12 pictures*, the words picked at #18's workshop, and left
out when there are none. The
providers come in the order they were linked, and they are on this contract rather than on
`MeDto` because the warning is the one thing that reads them. The same person at Google and at
Discord is two accounts, and the provider is what tells them apart.

**The session is checked against the account on every request**, by `SessionValidator` on the
cookie scheme's `OnValidatePrincipal`. The cookie is self-contained, so deleting the account
changes nothing about the cookie every other device holds, and for as long as it lasts (thirty
days, renewed while used) that device would carry on as a user with no row. Its reads come back
empty, which looks like a board you emptied yourself, and its writes fail on the foreign key as a
500. The validator looks the user up by primary key and, when the row is gone, rejects the
principal and signs the session out, so the request answers as anybody signed out does (401 on an
`[Authorize]` route, null from `/api/auth/me`) and the browser is told to drop the cookie.

- **One lookup per request that carries a cookie, deliberately.** The security stamp's shape,
  looking again only every so often, leaves the window open for as long as the interval, writes
  500ing all the while. At this scale the lookup is not worth saving.
- **`/api/auth/me` already said null for a deleted account**, because `MeAsync` finds no row. So a
  second device that reloads lands on sign-in with or without the validator, and only its API
  calls show the difference. Both stale-session tests assert on an API call for that reason.

**The backend suite reaches the cookie scheme for the first time here.** It signs in by header
(`TestAuthHandler`), which never consults the cookie scheme or its events, so a test of
`OnValidatePrincipal` needs a host that reads cookies. `AccountEndpointTests.CookieHost` derives one
with `WithWebHostBuilder`, setting `DefaultScheme` back to the cookie scheme, and seals a ticket with
that host's own `TicketDataFormat`: the claim the sign-in puts there, persistent as every sign-in
is. Its client sends the cookie whatever a response says, which is what a second device does. The
response that clears the cookie goes to the device that deleted the account.

The two stale-session tests were red against the finished routes before the validator existed, for
exactly the trap the plan named: a read answered 200 and a write 500.

**Checked by putting each fault back**, one at a time against the finished feature.
`AccountEndpointTests` has 11 cases:

| Fault planted | Red |
|---|---|
| Titles not scoped to you | *counts nothing of anybody else's* |
| Notes not scoped to you | the same |
| Sign-ins not scoped to you | *says which sign-in the account is* |
| Sign-ins in name order | the same |
| Passes counted as titles | *counts the titles on every board and every note* |
| Boards in name order | the same. Anime is in the test because it is last in the nav and first by name |
| An empty board sent as nought | the three counting cases |
| Everybody deleted | *leaves everybody else's alone* |
| Only the passes deleted | *takes everything it owns*, and both stale-session cases |
| This browser not signed out | *signs this browser out* |
| Open to anybody | *nobody signed in can count or delete anything*, which got a 500 from `ICurrentUser` |
| No session check | both stale-session cases |
| Refused but not signed out | *a session whose account is gone is signed out* |
| Any account will do | the same. A second user exists in that test for this fault |

`e2e/account.spec.ts` signs a second browser in through the real flow and finds it refused after
the first deletes the account. With no session check, that case and only that case goes red.

#### The app's half

`frontend/src/account/`: the row and its warning (`DeleteAccount.tsx`), the sentence
(`warning.ts`, a pure function), and the delete itself (`useDeleteAccount.ts`).

- **A word to type, not a second press.** It is the one delete in the app that reaches past the
  board you are looking at, and the app cannot undo it. Any case and spaces either side count,
  since a phone capitalises a field's first letter, and Enter deletes once it matches.
- **The counts are asked for each time the warning opens, and kept for none of them**
  (`staleTime: 0, gcTime: 0`). The app holds an answer for five minutes by default, so a warning
  reopened in that time would print the first count however much had been added since. Until the
  answer arrives, and if it never does, the sentence goes without numbers. It never shows a wrong
  number.
- **The delete is held by the menu**, as the spreadsheet's mutation is, so a panel shut and
  opened again mid-delete finds it still going rather than the row. Where it lands needs none of
  that: callbacks given to `useMutation` run whatever is still mounted.
- **Done, it goes to `/signin` with `{ accountDeleted: true }`**, replacing the board's history
  entry, and the sign-in page, once drawn, clears the cache and writes the session as null, which
  is now true; the delete once did both itself, which **The frontend** below says held only by
  TanStack's internals. The card reads *Account deleted* and takes the keyboard, because the board
  it came from went from under it. Router state rides on the history entry, so reloading that page
  shows the same card (checked in a browser), and signing out still lands on the ordinary one.
- **The field is read-only and the buttons are held by `aria-disabled`** while it works, for the
  spreadsheet's measured reason: a real browser takes focus off a control the moment it is
  disabled.

Checked the same way, against `account/warning.test.ts` (10 cases), the 14 in
`theme/SettingsMenu.test.tsx`'s *deleting your account* and the five added to
`shell/SignInPage.test.tsx`:

| Fault planted | Red |
|---|---|
| A plain space between a number and its word | eight of the ten sentence cases |
| No thousands mark | *marks the thousands* |
| Nought notes counted | five sentence cases |
| A board with no words of its own called games | *calls a title on a board with no words of its own yet a title* |
| The comma whether or not a sign-in is named | *says your account when there is no sign-in to name* |
| Nought guessed while counting | that case, and the menu's *goes without numbers* and *counts afresh* |
| Any word will do | *does nothing until the field says delete* |
| Case matters, or spaces matter | *takes delete in any case and with spaces around it* |
| A count kept from last time | *counts afresh every time it opens* |
| The keyboard left on the row | *puts the keyboard in the field* |
| Cancel keeps the keyboard | *closes on Cancel, gives the keyboard back to the row* |
| Cancel works while deleting, or a second press while deleting | *reads Deleting… while it works* |
| The delete held by the warning | *is still deleting when the panel is shut and opened again* |
| The cache left as it was, or the session not written as nobody | *lands on the sign-in screen …* |
| No word to the sign-in screen | the four cases that land there |
| The group only where there is a spreadsheet | *is offered on every board* |
| The heading left unfocused | the sign-in page's *puts the keyboard on the heading*, and the menu's landing case |
| No scroll into view, or a scroll only as it opens (end to end, at 1440 × 900) | *the warning scrolls itself into view, buttons and all, once the counts are in* |

### What's new, kept on the account

From #36. What the app shows is
`docs/design.md`'s, under **What's new**, and a page left open across a deploy is
`docs/deploy.md`'s.

**`users.seen_change` is the newest entry of the app's changelog the account has seen**, by its
slug, `2026-12-05-whats-new`. **Per account rather than per browser**, the user's pick: an
entry read on the desktop is not news again on the phone. The changelog is the app's,
`frontend/src/news/changelog.ts`, shipped in its bundle, so the server keeps a slug and knows
nothing of what it names; what is newer, and what a marker naming no entry means, are the app's.

| Route | |
|---|---|
| `GET /api/auth/me` | carries it as `seenChange`, since every load asks this already: no request more |
| `PUT /api/account/seen-change` | `{ slug }`, written for the account asking. **204**, a **400** for anything not a slug's shape, its day and a lowercase name, or longer than the column, and a **401** with nobody signed in |

- **On `AccountController`, beside what deleting would take**, for that controller's reason:
  `AuthController` is `[AllowAnonymous]` at class level, so a write there would reach
  `ICurrentUser` with nobody signed in.
- **One `ExecuteUpdate` keyed on the account asking**, read from `ICurrentUser`, as every write
  here is. Keyed on anything else, it would decide what somebody else is told is new.
  `SeenChangeTests.Two_peoples_markers_never_meet` writes two and reads both back.
- **Null is an account the app has shown nothing yet.** Its first visit writes the newest slug and
  shows nothing, since everything the app ever gained is not news to somebody who just arrived.
  **Every account there when the column came was set by its migration**, `AddSeenChange`, to the
  entry before #36's, so each is shown #36's once, the user's pick. Left null they would all
  have read as new and been told nothing, with no error, which is why
  `SeenChangeMigrationTests` runs the migration over a database holding an account, in a database
  of its own, and holds the slug to the changelog's file.
- **Only the shape is checked**, and the last write wins. A page from before a deploy knows only
  the entries it was built with, so it writes an older slug than a newer page might; that costs a
  re-offer of something already read, and a marker naming no entry shows nothing.

`SeenChangeTests` has 15 cases, and each fault went red alone when put back:

| Fault planted | Red |
|---|---|
| The write keyed on everybody | *two people's markers never meet* |
| `me` answering no marker | every case that reads one back |
| No update in the migration, then its slug one entry off | the migration's case, each |
| The route open to anybody | *nobody signed in can write one*, a 500 from `ICurrentUser` |
| No pattern, then no length limit | the shape's cases, then *longer than the column*, a 500 from the column |

### Sharing a board

From #9. What the banner and the dialog look like is `docs/design.md`'s, under **Sharing a
board**. The
read-only columns and what a share's years are counted from are `docs/board.md`'s, and Stats on a
share is `docs/stats.md`'s.

| Route | |
|---|---|
| `GET /api/share?hobby=` | this board's link: its token, what it shows, and whether it shows your name. Or **200 and a literal `null`**, which is *No link yet* |
| `POST /api/share?hobby=` | make the link. **201**, or **409** when the board has one already |
| `PUT /api/share?hobby=` | rewrite what it shows, every box at once. The address does not change. **404** with no link |
| `DELETE /api/share?hobby=` | stop sharing: the row goes, and the address with it. **204**, or **404** with no link |
| `GET /api/shared/{token}` | anonymous: which board, what it shows, and the owner's name only when ticked |
| `GET /api/shared/{token}/library?status=&year=&sort=` | anonymous: one column as the owner's board draws it, less the note and the names of the titles its header's counts leave out. `status` is required and `year` is 1–9998 |
| `GET /api/shared/{token}/years` | anonymous: the year control's years, from the columns it shows |
| `GET /api/shared/{token}/upcoming` | anonymous: the release calendar, when it is shown |
| `GET /api/shared/{token}/stats?year=` | anonymous: a year of the owner's Stats page, whole, when it is shown. `year` is 1–9998 |
| `GET /api/shared/{token}/stats/years` | anonymous: the Stats page's own years, when it is shown |

**The owner's half is like every other route.** `ShareController` is `[Authorize]` and addressed
by hobby, never by an id, so "this board's link" can only mean your own, and `ShareService` scopes
by `ICurrentUser`. One link per board is the unique index on `(user_id, hobby_id)`. It also settles
two tabs pressing *Make the link* at once: the second insert fails with a 23505 naming that index,
and answers 409. The token is sixteen random bytes in base64url, twenty-two characters, kept in
plain text so Settings can show the address again. That was the user's call; see
`docs/data-model.md`.

**The visitor's half is the one deliberately anonymous controller besides sign-in, and what keeps
it safe is its constructor.** `SharedController` is `[AllowAnonymous]` and holds three interfaces
and nothing else:

- **`IShareLookup`**, which finds a share by its token. It is `ShareService`'s second face, and
  cannot reach the four owner's methods, every one of which acts as whoever is signed in.
- **`ISharedLibrary` and `ISharedStats`**, whose every read takes its owner from the caller. They
  are `LibraryService`'s and `StatsService`'s second faces, implemented explicitly beside the
  signed-in methods and sharing their private reads.

None of them writes, and none asks `ICurrentUser`. Every action finds the share, checks the part,
and passes `share.OwnerId` where it can be read. `Program.cs` registers each class under both of
its interfaces, so the narrowness costs a registration rather than a second class.

**Never swap `ICurrentUser` for a share's request.** The tempting shortcut, a middleware that makes
a share's request look as though its owner were signed in, would let any write a share could reach
act *as* the owner. Reads that name their owner make it unnecessary. `ICurrentUser.Id` throwing
with nobody signed in is the backstop rather than the design: a share's read that reached the
session would be a 500. `SharedBoardTests` reads most cases anonymously for that reason, and its
first as a signed-in stranger with a board of their own, where the same mistake would quietly
answer with theirs.

**Every refusal is the same 404.** A token nobody holds, a share that was stopped and a part
switched off all answer `NotFound()`, compared word for word in *an unknown link, a stopped one and
a part switched off answer alike*. Whether a link ever existed, and what its owner chose not to
show, are the owner's business. A stopped share is a deleted row, so unknown and stopped cannot be
told apart even in the code.

**No route a share reaches reads a note, and the SQL is where that is shown.** A share's cards come
through the board's own projection with the note's slot filled by a constant null, `NoNote`, so its
SQL never names `notes` (see `docs/board.md`, **Library is not the catalog**). A response cannot
tell a note never read from a note read and dropped: `CASE WHEN … THEN (SELECT … FROM notes …)`
gives the same JSON. So `Infrastructure/SqlRecorder.cs` records every command a host sends, and *no
route a share reaches reads a note* asserts on the commands, after first proving on the owner's own
board that the recorder can see a note being read.

**Nor a picture.** A share's cards fill all three of the note's slots with constants,
so its SQL names neither `notes` nor `note_pictures`, and the same test, now *…reads a note or a
picture*, proves it over a board with a picture in every note, after seeing the owner's board read
`note_pictures`. The picture routes are `[Authorize]`d like every route but a share's reads, so
somebody holding a share's link and a picture's id gets a 401, and the shared page's cards draw no
picture even if one arrived.

- **EF 10 prunes a conditional on a captured value before it writes any SQL.** A share's
  `showNotes ? note : null`, with the flag captured, sends no `notes` either, and planting it
  turned nothing red, correctly. The version of the fault that reaches the database is a condition
  on the row, and only the recorder sees it. `NoNote` does not rely on the pruning.

**The name is chosen in the query.** `FindAsync` selects `share.ShowsName ? DisplayName : null`,
so the name never leaves the database for a share that does not show it, and only
`GET /api/shared/{token}` carries it.

**The routing table says which routes are open to nobody.** *The only routes open to nobody are
signing in and reading a share* reads `EndpointDataSource` rather than the controllers, so a write
on the share's controller, or a new controller with no `[Authorize]`, changes its list:
`GET api/auth/me`, `GET api/auth/sign-up`, `GET api/auth/{provider}/start`, `POST api/auth/logout`,
and the share's six `GET`s. *A share answers reads and nothing else* sends POST, PUT, PATCH and
DELETE to every one of those six and gets 405.

**Deleting the account kills the share**, through the cascade from `users`, as it takes every pass.

**Checked by putting each fault back**, one at a time against the finished feature.
`ShareEndpointTests` has 16 cases and `SharedBoardTests` 16. Each row
turned red exactly the tests named, out of those 32; a row that says *then* is two forms planted in
turn:

| Fault planted | Red |
|---|---|
| A share's column read as whoever is signed in | *shows its owner's board and nobody else's*, quietly as the visitor's own Backlog with a 200, and six anonymous cases as 500s |
| A share's years read as whoever is signed in | that case, *years come only from the columns it shows*, and three anonymous |
| Its calendar read as whoever is signed in | *the calendar is on a share only when ticked*, and three anonymous |
| Its Stats read as whoever is signed in | *shows its owner's board*, *Stats … whichever columns*, and three anonymous |
| Its Stats years read as whoever is signed in | *Stats … whichever columns*, and three anonymous |
| The owner's note on a share's cards | *the owner's column less the note*, *no route a share reaches reads a note* |
| The header's titles named on a share | *the owner's column less the note and the titles left out*, *counts what a header leaves out and names none of it* |
| The Stats page's comparison naming its finishes | *counts what a header leaves out and names none of it*, on its Stats half |
| The note behind a condition on a captured flag | nothing, and correctly: EF 10 evaluates the flag and prunes the branch before writing any SQL. A probe showed no `notes` in the query |
| The note behind a condition on the row | *no route … reads a note*, on the SQL alone. Every answer was identical |
| The owner's note on the calendar | *no route … reads a note* |
| The name sent whether ticked or not | *the name is in no answer unless…*, *says which board it is*, *somebody else's link is not yours* |
| A column switched off still answered | *one 404*, *Backlog shows on every share…* |
| The calendar's part unchecked | those two, and *the calendar … only when ticked* |
| The Stats part unchecked, then the Stats years' | *one 404*, *Backlog shows…*, each |
| A part switched off answered with a 404 of its own | *one 404* alone |
| The years counted from every column | *years come only from…* |
| A share's Stats counting no drops | *Stats … whichever columns* |
| A write route on the anonymous controller | *answers reads and nothing else*, *the only routes open to nobody* |
| The owner's routes open to anybody | *nobody signed in can see, make, change or stop*, *the only routes open to nobody* |
| No cascade from `users` (Restrict, in the migration) | *deleting the account kills its share*, and none of `AccountEndpointTests`' 11 |
| No unique index on owner and hobby | *a board has one link* |
| The token stored hashed | *making a link…*, *kept as it was handed out*, *a board has one link*, *ticking a box…*: every case that reads the address back |
| Eight bytes, eleven characters | *making a link…* |
| Parts kept as ticked | *what was ticked, once each…* |
| A change merged into what was there | *ticking a box…* |
| A change handing out a new address | *ticking a box…*, and three that hold an address across a change |
| The owner's `GET` unscoped, then change and stop unscoped | *somebody else's link…*, each |
| Stopping that keeps the row | *stopping kills its address*, *sharing again…*, *one 404* |
| No bound on a shared column's year, then on its Stats year | *named and its year has a span*, each |
| A column that need not be named | the same |
| An unknown hobby made | *a hobby nobody has heard of* |
| Parts that need not be sent | *what a link shows has to be said* |
| "No link" answered as a 204 | four cases that read `null` |
| Backlog a part like the others | *Backlog shows on every share…* |
| The 409 bound to an index name that does not exist | *a board has one link*, as a 500 |
| The board's own note unscoped, through the refactor | `UserScopingTests`' *someone else's note never reaches my card*, alone of 51 |

**How they were planted:** snapshot the source, plant with `perl -0pi`, run the two classes, copy
the file back, and diff against the snapshot. The working tree is CRLF (`core.autocrlf`), so a
substitution that spans lines needs `\r?\n`.

#### The app's half

`frontend/src/share/`: the two pages (`SharedBoardPage`, `SharedStatsPage`), the frame they wear
(`SharedFrame`), a column with nothing in its hands (`SharedColumn`), the dead link's card, the row
in Settings and the dialog it opens, and the share's requests (`queries.ts`, `paths.ts`). The
share's words are `lib/voice.ts`; see `docs/design.md`.

- **The pages sit outside `RequireSession` and ask nothing of the session.** Every request goes to
  the share's own routes but one, `GET /api/auth/sign-up`, which says whether *Make your own* is
  there. None goes to `/api/library` or `/api/auth/me`: `test/share.ts` serves neither, so a page
  that asked would fail on MSW's unhandled request rather than quietly drawing somebody's board.
- **Everything a share reads is cached under `['shared', token, …]`, never under
  `['library', …]`.** An owner who opens their own link and follows *Make your own* lands on their
  board in the same app, holding the same cache, and a share's columns leave the note out. Kept
  under the board's keys, they would be what that board draws until something refetched it.
- **A dead link and an unreachable one are different cards.** A 404 is *This link doesn't open a
  board*. A 5xx, or no connection, is *This board didn't load* with *Try again*, because the link
  may be fine. As everywhere in the app, a 4xx is not retried and a 5xx is, three times.
- **The dialog writes one box at a time**, each write carrying whatever the boxes say when it goes,
  so two writes can never land in the wrong order. A write that fails says so, and the box springs
  back to what the link shows. *Make the link* and *Stop sharing* read *Making the link…* and
  *Stopping…* while they work, held by `aria-disabled`. A 409 shows the link another tab made.
- **Its keyboard is the journal's.** `lib/useModalPanel.ts`, moved out of `EntryDrawer`: the
  keyboard follows the panel in, Tab stays inside, and Escape closes it. Closing hands the keyboard
  back to the Settings button, since the row went with the panel.

Checked the same way, against `share/ShareDialog.test.tsx` (22), `share/SharedBoardPage.test.tsx`
(21) and `share/SharedStatsPage.test.tsx` (9), the share cases added to `SortSelect.test.tsx` (1),
`columnHours.test.ts` (2), `stats.test.ts` (1), `ComingSoon.test.tsx` (3) and `App.test.tsx` (1),
and two rows a palette in `index.css.test.ts`. The first sixteen were written after the code, for
four states rendered and picked once it was built, so each was checked red by planting the
alternative that was not picked, or the fault, rather than by deleting code:

| Fault planted | Red |
|---|---|
| A link that could not be made says nothing | *says so when the link could not be made…* |
| A box that could not be written says nothing | *says so when a box could not be written…* |
| A box that could not be written stays ticked | the same |
| Sharing that could not be stopped says nothing | *says so when sharing could not be stopped…* |
| *Make the link* keeps its words while it works | *reads Making the link…* |
| A second press makes a second link | the same |
| *Stop sharing* keeps its words while it works | *reads Stopping…* |
| A second press stops twice | the same |
| Cancel takes the question back while stopping | the same |
| An unreachable share shown as a dead link | *says a board that could not be reached is not a dead link…* |
| *Try again* asks nothing | the same |
| The app's red error line instead of the card | the same |
| The same two on the Stats page | its *says a board it could not reach the way the board does*, each |
| The note on *added* in the owner's words | *says what "added" means in the board's words…*, *says every number to nobody* |
| The note left off a share | *says what "added" means…* alone |
| *My order* on a share | `SortSelect`'s *calls the hand-made order Board order on a share*, and the page's *keeps a sort control…* and *addresses nobody* |
| A column's header handed the owner's voice | *addresses nobody* |
| The calendar handed the owner's voice | *addresses nobody* |
| The Stats panels handed the owner's voice | *says every number to nobody*, *says there is nothing to compare*, *says what "added" means* |
| The Stats heading handed the owner's voice | the first two of those, and *sits under the share's banner and heading* |
| Backlog's *at your pace* line on a share | *addresses nobody* |
| A share's card the board's `Card` | *shows each title as its card does, with nothing to press and no note*, *has nothing on it to carry anywhere* |
| The note printed | *shows each title … no note* |
| A share's column asking `/api/library` | ten of the page's cases, on unhandled requests |
| The switcher counting the owner's columns | *shows one column at a time under the switcher, counted from the share's own answers* |
| This browser's hidden columns applied to a share | *takes nothing from this browser's own Settings* |
| The banner carrying the name | *heads the board with the owner's name … only there*, and the Stats page's *sits under the share's banner* |
| The calendar's fold remembered | **nothing, the first time.** ComingSoon's own test passes `remembers={false}` itself, so nothing held the page to it. Now *folds for the visitor without remembering it* |
| A share's columns cached under the board's keys | **nothing, the first time.** Now *keeps what it reads under its token, and nothing in your own board's cache* |
| Its calendar cached under the board's key | that case |
| A box not written as it is ticked | *writes a box as it is ticked*, *sends the latest boxes…*, *says so when a box could not be written* |
| Two writes in flight | *sends the latest boxes once a write lands, rather than racing it* |
| Opening the dialog makes a link | eight cases, *makes nothing by being opened* among them |
| Copy writes a path rather than the whole address | *copies the whole address* |
| One press stops sharing | *asks before it stops sharing*, and the two cases that stop |
| Escape not closing | the dialog's *closes on Escape…*, and the journal's *closes on Escape*, because they share the hook |
| Closing leaves the keyboard nowhere | *closes on Escape, and hands the keyboard back to Settings* |
| The row on every board | *is offered on a board that can be shared, and on no other yet* |
| The boxes starting from every column, not this browser's board | *starts from what this browser's board shows…* |
| The name ticked to start with | that case, and *makes the link with what the boxes say* |
| The row saying nothing once shared | *says so once the board is shared* |
| A 409 treated as a failure | *shows the link another tab made, rather than making a second* |
| Ember's `--well`, then its `--sunken`, a red near its accent | *accent reads on well* and *muted reads on well*, then the same two on `sunken` |

**Two of those were planted badly first.** A bare `'Make the link'` in JSX renders its quotes, so
the two label faults first turned four and three tests red for the wrong reason, on buttons whose
names now had quote marks in them. Planted as `{'Make the link'}`, each turns its own case alone.

End to end, `e2e/share.spec.ts` has 4, the visitor in a second browser context with no cookie. All
four passed on their first full run but the first, which failed on its own locator: *Finished*
also matches *Finished each month*, so it asks with `exact: true`, as `stats.spec.ts` does.

| Fault planted | Red |
|---|---|
| Copy writes a path rather than the whole address | *copies the whole address* |
| One press stops sharing | *a box changes what the link shows … stopping asks first* |
| A share's column asking `/api/library`, which a visitor with no session is refused | three of the four |
| A share's card made carriable: the board's `Card`, inside the board's drag context and sensors | *a link made in Settings opens the board* (a card had buttons), and the phone case **once it counted what dnd-kit registers**. Before that the phone case passed: a card lifted with nothing to hear the drop moves nothing, so the gesture alone cannot see it |

### The frontend

- **The gate is a route wrapper**, `RequireSession`, not a check inside `BoardPage` — without one the
  board answers 401 for each of its columns and paints a red message in every one.
- **It renders nothing while the session is in flight rather than guessing.** Guessing "signed out"
  flashes the sign-in screen at a signed-in person on every reload; removing the guard fails three
  tests, not one.
- **It hands the sign-in page the address it turned away, and signing in comes back to it**
  (#34). What the page says and shows is `docs/design.md`'s, under **The sign-in page**. Signing in
  once always came back to `/board`, the board that opens first, wherever the session had ended.
  Now the gate's redirect carries `{ returnTo }` as router
  state, the way a delete carries `accountDeleted` (`shell/returnAddress.ts` owns the shape), and
  both providers' links send it as `returnUrl`, encoded, so a session that ended on the films board
  or a Stats page comes back to it. The page takes only a path on this site, what
  `Url.IsLocalUrl` takes on the server, which answers anything else with a 400: `//host` and
  `/\host` are another site to a browser.
- **Signing out carries no address, on purpose.** `useSignOut` goes to `/signin` itself, as a delete
  does, so signing in again opens the board that opens first, as `/signin` typed or bookmarked does:
  the user's pick, since signing out is leaving rather than being turned away. It used to leave the
  move to the gate, which would now carry the board just left.
- **Leaving forgets who was signed in only once the sign-in page is drawn.** Signing out and a
  delete each go to `/signin` saying so in the router state,
  `{ signedOut: true }` or `{ accountDeleted: true }`, and the page, reached either way, empties
  the cache and then writes the session as nobody, so the write survives the emptying
  (`useForgetSession`, in `shell/useSession.ts`). Reached any other way it forgets nothing, so a
  visitor the gate turned away from a share's *Make your own* still has the share to go back to.
- **Each used to forget it straight after its `navigate`, and that raced.** A navigation here is
  a transition: React Router 8's `BrowserRouter` hands React the new location in
  `startTransition`, and a navigation's `flushSync` is a data router's alone. TanStack tells
  whatever reads a query of a write on a `setTimeout` of its own. So signing out's write could
  reach the gate before the sign-in page was drawn, on the board being left; the cache emptied
  behind it, the gate asked the server again, and on the answer turned the board away with its
  address, which signing in would then come back to. `App.test.tsx`'s *is the board that opens
  first after signing out*, run alone, was once red 14 of 20; before the fix it was 0 of 20 on an
  idle machine and 7 of 20 with 23 of 24 cores busy, and after it 0 of 20 under the same load: the
  odds were the machine's load, and only the order could hold.
  A delete emptied the cache before it wrote, and a query emptied from the cache tells nobody
  reading it, so its gate never heard: safe by TanStack's internals rather than by anything
  here, and held to the same order now.
- **Two cases hold the order, one for each way of leaving, and a third the condition.**
  `watchForgetting` in `src/test/auth.ts` asks what is drawn at the moment of the write, which the
  cache tells its listeners in the same breath, where a component reading it hears on the timer.
  Both were red against the old order, whose write came before React could draw anything, so
  neither waits on timing, which no count of runs could have settled. The third has the gate send
  somebody to sign in, and finds the cache as it was.
- **No browser was seen meeting it.** The gate's second question had to come back before the
  sign-in page was drawn, which MSW, answering in the same process, managed under load and a
  network seldom would, and the end-to-end case for it passed in every full run recorded. It was
  fixed for being wrong, not for being met, so it has no entry in the app's changelog
  or in `docs/history.md`.
- **The workshop's own example cannot happen yet.** It was *Make your own* on a films share landing
  on the films board, but only the games board can be shared (`share` is `null` on every other
  hobby's definition), and while sign-up is closed no share has the link at all. The return address
  is there for the day a second board can be shared, and for every session that ends somewhere other
  than the first board.
- **The sign-in page's heading is *HobbyTracker*, as the board's header is.** A test that
  finds the sign-in screen by its heading finds the board as well, and one asserting the screen is
  absent passes for nothing; `App.test.tsx` finds it by a provider's link.
- **A probe that fails reads as signed out, which is a known gap rather than a decision.**
  `useSession` turns anything short of an answer into `me === null` — a 502, or a server it cannot
  reach, once the retries run out after about seven seconds — and `RequireSession` sends you to
  `/signin`, which never asks whether your cookie still works. So a blip asks you to sign in again
  on a session that was fine. Rare as things stand, since a deploy leaves `/api` down for about a
  second. Fixing it wants a screen for *cannot reach the server*, picked from renders first.
- **The session is a query, not a context.** There is no `createContext` anywhere in this codebase:
  the theme layer gets to be local state precisely because a component never asks what theme it is
  in, which is exactly what a session is not. TanStack dedupes, so the gate and the header asking
  separately is one request.
- **A 401 anywhere clears the session rather than surfacing as red text.** `createQueryClient` writes
  null to the session key rather than redirecting, because that module has no router and the session
  query already owns the answer. Nothing 4xx is retried. **`credentials: 'include'`** changes nothing
  today, and is there so the day the origins diverge is not also the day sign-in stops working.
- **Providers are a literal list** in `shell/providers.tsx`, and **each is a link, not a button** —
  signing in is a top-level navigation answered with a 302 that fetch cannot usefully follow.
- **The sign-in links are neutral, with the provider's own mark on the left** — the bordered-control
  idiom the app already wears, full colour only inside the mark. Drawing them in the accent made
  *Continue with Google* a green button with no Google about it, and `--accent` has no paired
  foreground, so a filled button would have meant inventing `--accent-fg` as five values and five new
  contrast rows. The marks are the first SVG in the codebase, both `aria-hidden` and
  `focusable="false"` so each link's accessible name stays exactly `Continue with Google`.
- **The ground is the whole viewport and the screen is a card on it** — `bg-sunken` sat on a
  `max-w-sm` `<main>` at first, so the theme's ground was a 384px strip with the browser's own colour
  either side. **`AppHeader` has no `banner` landmark** and never did: it renders inside `BoardPage`'s
  `<main>`, and a `<header>` nested in `main` is not a banner.

### `user_id` is `NOT NULL`, and what that cost

The development board was **discarded**, re-confirmed immediately before it ran rather than on the
strength of a decision taken earlier; `media` and `games` were untouched, so every title is one
search away. Two things had to change with the column:

- **`DeleteBehavior.SetNull` became `Cascade`.** EF refuses `SetNull` against a non-nullable foreign
  key and fails **model validation at boot**, not at runtime. Deleting an account now takes its
  journal with it, which is the honest reading, and it is what **Deleting an account** rests on.
- **The scaffolded `defaultValue: 0` was removed from the migration.** It would have emitted an
  `UPDATE` turning every unowned pass into user 0 *and* left a `DEFAULT 0` behind, so an insert
  omitting the owner would silently claim to be somebody. Without it the migration is a bare
  `SET NOT NULL` that fails immediately and says why. Checked with `ef migrations script`.

### Not built yet

Named so they are not rediscovered.

- **Linking a second provider to an existing account.** The schema has been ready since the first
  migration — `auth_identities` is unique on `(provider, provider_user_id)` and many rows may point at
  one user — and a test pins that two identities give one board. What does not exist is the deliberate
  act. Until it does, **the same person at two providers is two accounts**, which is correct rather
  than a gap. **Email is informational and never a login key**, because providers reuse addresses and
  trusting one to merge accounts would let anybody who can get an address at either walk into the
  other's journal.
- **The admin's role on the five refresh routes.** Any signed-in account can call them, and the
  IGDB and TMDB ones re-fetch every title *anybody* has logged. With sign-up closed that is whoever
  has an account already, and `[Authorize(Policy = AdminOnly.Policy)]` on each would close it.
- **Anything that grants the role.** `users.role` defaults to `"user"`, and `admin` is one `UPDATE`,
  in `docs/deploy.md`. Two things read it: `AdminOnly`, and the cap on an account's pictures, which
  the admin's does not have (#18).

### The test harnesses

**The backend suite signs a test in by header**, through `TestAuthHandler`, registered only under the
"Testing" environment — so nothing production authenticates with is what those tests trust. The
division is deliberate: they are about authorization and scoping, and the OAuth dance that decides
*who you are* is proved end to end against the stub instead. `DatabaseTestBase` creates a user after
the reset and signs `Client` in as them, which is why the tests that predate ownership needed no
edit; `ClientFor(userId)` gives a second person and `AnonymousClient` none. **Two hosts
read a real session cookie instead.** `AccountEndpointTests.CookieHost` does because the trap it
covers lives in the cookie scheme's events; see **Deleting an account**. `SignInFailureTests` runs
the framework's own OAuth handler too, the provider answering from memory, because where a failed
sign-in leaves the browser is the handler's to say. **It has to keep real time**: the cookie pairing
a callback with its sign-in is dated by the host's clock and dropped by the real one, so on the
suite's stopped clock every case ends in *Correlation failed*, and one about *Cancel* passes without
testing it. The case that signs somebody in by the same flow is what showed it.

**`Infrastructure/SqlRecorder.cs` is a host that records every command it sends**, beside the
interceptors production has, for a promise a response cannot keep: that a route did *not* read
something. A note left out by a `CASE` around the subquery that reads it gives the same JSON as one
never read. It is the share's, and see **Sharing a board** for the test that proves it can see a
read before trusting it to see none.

**`e2e/support/google-stub.mjs` is a provider, not an endpoint** — authorize, token and user-info,
with the real handler running against it unmodified — and it **enforces the protocol rather than
decorating it**. No `code_challenge` is a **400**, so turning PKCE off fails five specs rather than
passing quietly; a `code_verifier` that does not hash to it is a 400, the wrong `client_secret` a
401, user-info without its bearer a 401, and a code works exactly once. It serves **Discord's shape
at Discord's address** too, so the specs prove `ExternalSignIn` reads both rather than reading a
shape the stub was told to produce. `POST /__identity` chooses who signs in next, which is what makes
the two-user specs expressible, or that they press *Cancel*.

**Every spec signs in in its `beforeEach`, and seeds through `page.request`.** Playwright's standalone
`request` fixture keeps its own cookie jar, so signing the page in leaves the seeding anonymous.

**Three specs press a provider on the sign-in page itself**, in `auth.spec.ts`: one from
`/signin` with no address, one after a session ends on the films board, and one after signing out
of it. `nextSignIn` tells the stub who signs in next without starting the flow. Until then every
spec went straight to the start route, past the page, so nothing pressed one of its links.
`sign-up.spec.ts` presses one in each of its five.

**A component test that signs out needs the session probe to change its answer.** The sign-in
page empties the cache once it is drawn, and the test client keeps nothing nobody is reading, so
whatever mounts afterwards asks `/api/auth/me` again, and a stub that still answers somebody signs
them straight back in. The gate once asked in the middle of signing out, which was the race under
**The frontend**. `signOutServer` in `src/test/auth.ts` answers as the
server does, somebody until the sign-out and nobody after.

