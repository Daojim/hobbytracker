# Closing sign-up

Asked for on 12 December 2026: then the first item of `docs/plans/open-items.md`, with one addition
in the user's words, *an easy way to re-open sign-ups if someone I know is interested in trying it*.
It follows `docs/plans/rules.md`.

## Status

| Step | State |
|---|---|
| 1. Branch `closing-sign-up` from `origin/main` (7d5e98d, #137) | done |
| 2. Round one, four questions; round two, four from renders | done; answers in **Picked** |
| 3. The server, tests first | done |
| 4. The app, tests first | done |
| 5. End to end, and each guard checked by putting its fault back | done; 71 faults, each caught |
| 6. The docs, `docs/history.md` and the app's changelog | done |
| 7. The suites on the finished tree | done: backend 1,315, Vitest 2,078, the typecheck and the production build clean, and e2e 331 of 331 in Chromium |
| 8. The commit, the PR, the merge and the deploy | done: PR #138, deployed 12 December 2026; see **Deployed** |

## Where the build stands

**Finished**, over two sessions on 12 December 2026, the second picking it up after the machine was
turned off mid-run. How it works, what fails quietly and the server's fault table are
`docs/auth.md`'s, under **Closing sign-up**; the look is `docs/design.md`'s.

**What is built**:

| | |
|---|---|
| Server | `Services/SignUpService.cs`, which decides; `Controllers/SignUpController.cs`, the admin's three routes; `GET /api/auth/sign-up` on `AuthController`; `Infrastructure/AdminOnly.cs`, the policy; `Domain/SignUpOpening.cs` and its configuration; the migration `AddSignUpOpenings`; `AuthService` and `ExternalSignIn` changed |
| App | `account/SignUpSwitch.tsx`, the switch; `shell/useSignUpOpen.ts`, the question two pages and the warning ask; `api/signUp.ts`; `shell/SignInPage.tsx`, `share/SharedFrame.tsx`, `share/DeadLink.tsx` and `account/DeleteAccount.tsx` changed |
| Moved, not changed | `Choice` and `LINE` out of `theme/SettingsMenu.tsx` into `theme/Choice.tsx`; Copy's two seconds out of `share/ShareDialog.tsx` into `lib/useCopy.ts` |
| Deployment | `Auth__AllowNewAccounts: ${ALLOW_NEW_ACCOUNTS:-false}` in `deploy/compose.yml`, and the line in `.env.example` |
| Tests | `SignUpTests`, `SignInFailureTests`, `SignUpSwitch.test.tsx`, `e2e/sign-up.spec.ts`, and cases added where each changed file had its own |

**Decided while building**, and not in the picks:

- **A press on the answer the switch already has does nothing.** Opening again to start the day
  again is the API's, reached from a second device; on the switch it is closed and opened.
- **`DELETE /api/sign-up` answers 200 and the state it leaves**, where every other delete here is a
  204: a press on *Closed* that finds a friend already in shows who it was.
- **Where the server's setting holds it open, Settings says so in a sentence and draws no switch**,
  since no press could close it: *Open to everyone*, and *The server's own setting holds it open, so
  it isn't closed from here.* Never seen on a server that leaves the setting out. **Rendered once it
  was built and not shown to the user**: at 1440 and 390, light and dark, it sits in the column as the
  choices over it do.
- **The newest account is the newest that is not the admin's own**, so alone there is nobody to name.
- **An opening belongs to nobody**, and outlives the account that made it.
- **Everybody with an account is told, in the app's changelog**: the user's decision, its words as
  drafted, over saying nothing because the switch is the admin's alone.
- **Both suites run closed, as production does**; `docs/testing.md` says how a test signs up a second
  person.

**The built pages match the picked renders to the pixel**: the switch closed and open, the sign-in
page closed and open, the refused card and the unfinished line, each at 1440 and 390 in Shelf Light
and Shelf Dark, 24 in all with nothing differing, and a pair that should differ found differing.

**In Firefox**, `sign-up`, `auth`, `account`, `share` and `whats-new` passed 38 of 40. The other two
are `share.spec.ts`'s and Chromium's alone, one asking to read the clipboard and one for its
debugging protocol, and were so before this.

**Two full runs each lost one request to a refused connection** before the clean one, in a spec of
the board and one of the delete. It was the machine, and `docs/testing.md` has it under **Specs known
to flake**. The delete's showed what the app does then: *Couldn't delete your account. Try again.*,
the field still reading *delete*.

### The app's faults

One at a time, in a copy of the tree, against 213 cases: `src/account`, `src/share`,
`SignInPage.test.tsx`, `SettingsMenu.test.tsx` and `time.test.ts`. Thirty-nine, each caught; *then*
is the next fault, planted in turn. The server's are in `docs/auth.md`.

| Fault planted | Red |
|---|---|
| The question asked before the cache is emptied | *says so to somebody who has just signed out*, and the three *Account deleted* cases that wait for the answer |
| *Closed* said before it is known, then while it is open | *says nothing it does not know*, then *says nothing of it while sign-up is open* |
| A refusal shown as an ordinary visit | *says sign-up is closed, as the heading of the card alone*, *tells somebody who was sent here what to ask for*, and all four of *says which sign-in had no account* |
| A refusal that names no provider, then one named by whatever the address says | *says which sign-in had no account*, for Google and Discord, then for one nobody has heard of as well |
| A friend not told what to ask for | *tells somebody who was sent here what to ask for* |
| An unfinished sign-in not said, then said quietly | *says so on the ordinary page, whichever way it failed to*, each |
| Every visit said to be unfinished | *says nothing of the kind on an ordinary visit* |
| A new account promised after a delete whatever, then before it is known | *does not promise a new account*, then *promises nothing either way until it knows* |
| A share offering a board whatever, then before it knows, then never | *offers none of your own while sign-up is closed* and *offers none until it knows*, then the second alone, then *says in a banner that the board is shared … and offers one of your own* |
| A dead link offering one whatever, then never | *offers a board of your own on a dead link, only while sign-up is open*, each |
| The delete's warning silent about sign-up, then sure before it knows, then its line not read out | *says you could not start another account*, then *says nothing of it until it knows*, then the first again |
| The switch drawn for everybody, then for nobody | *is drawn for nobody else, whose Settings never asks about it*, then *is the admin's, one more choice in Every board* |
| An answer kept from last time | *asks afresh each time Settings opens, whatever was kept* |
| A read from before the press believed | *is not put back by a read that was asked before the press and answers after it* |
| The rest of the app not told | *tells the rest of the app what a press left* |
| A second press taken, then nothing shown until the server answers | *shows the answer pressed while it is on its way, and takes no second press*, each |
| A press on the answer it has sent anyway | that case, and *does nothing on a press of the answer it already has* |
| Nobody named | *names the newest account while it is closed*, *shows who came in when closing it finds it closed already* |
| The day it closes read in UTC, then always *tomorrow* | *reads the day it closes here, not in UTC*, then *says today once it closes today* |
| A failure not said, then both said alike | *says so when it could not open* and *… could not close*, then the second alone |
| The page's address copied, then *Copied* for good | *copies the address to send*, each; the first takes *shows the address to copy by hand* with it |
| A copy the browser refused not said | *shows the address to copy by hand when the browser will not* |
| A switch offered for what the setting holds open | *says it is open to everyone, with no switch* |
| A guess drawn before the answer, then the choice not described | *draws nothing until it knows*, then *says it is closed, and what opening it does* |

And end to end, the delete's warning not scrolled for the line about sign-up: `account.spec.ts`'s *and
again when the line about sign-up comes in after them*, at 800 tall and not at 900.

### Deployed

**12 December 2026, at about 17:00 Eastern, the day its slug names** (PR #138): `cc7e807` to
`8ef7205`, carrying the docs of PR #137, by `docs/deploy.md`. Both halves, one migration and no line
added to the server's `.env`, so the deploy itself closed sign-up. api and caddy were both recreated,
api first, in under 20 seconds.

- **`GET /api/auth/sign-up` went from an empty 404 to `{"open":false}`**, and `GET`, `PUT` and
  `DELETE /api/sign-up` from an empty 404 to a 401. `Auth__AllowNewAccounts` is `false` in the running
  container.
- **A cancelled sign-in went from a 500 of raw JSON to the sign-in page**:
  `<origin>/api/auth/google/callback?error=access_denied`, and Discord's, each a 302 to
  `/signin?unfinished`. Asked for with no sign-in behind it, each is a failure and not a *Cancel*, and
  was logged as one, the only two warnings in the log.
- **The migration** applied itself, `AddSeenChange` to `AddSignUpOpenings`, and the log names it. In the
  running DLL `AdmitAsync`, `SignUpOpening` and `AdminOnly` each went 0 to 2.
- **The bundle** went `index-B0uN2PkN.js` to `index-BKBCQ54o.js`, the changelog's slug and seven more
  strings each 0 and then the local build's count. The stylesheet went to `index-CLuJonZ3.css`, the
  local build's byte for byte.
- **Signed out, in Chromium and Firefox alike**: the line under the buttons, the refused card, the
  unfinished line, and a dead share with no *Make your own board*.
- **The user's signed-in tab, open before the script ran, said *Updated***, and after *Reload* *Sign-up*
  was under *Dates* in their Settings, the newest account named under it.

## What it is

**Nobody new can make an account unless sign-up is open, and every account there already keeps
working.** The account the app is run for opens it from Settings, and it closes itself: after the
next new account, or after a day, whichever comes first.

### Picked

Round one, by meaning, before anything was drawn:

| Question | Pick |
|---|---|
| How somebody you know gets an account | **A switch in Settings that closes itself**, over the recommended invite link, over a switch left open until it is closed, and over a setting on the server alone |
| A share's *Make your own →* and a dead link's *Make your own board* while it is closed | **Hidden**, and back while it is open |

Round two, from renders, at https://claude.ai/artifact/RGfwReXEQNcePa7wjEvT2h; all four the
recommendation:

| Question | Pick |
|---|---|
| The control | **A switch line**, *Sign-up*, *Closed* \| *Open*, under *Dates*, over a group of its own with the address in a box |
| Who got in | **Named**: *Newest account: Dana Reyes, Dec 12, 2026.* under the switch while it is closed |
| The sign-in page while it is closed | **A line under the buttons**, over saying nothing until a sign-in is refused |
| A refused sign-in | **The card alone**, *Sign-up is closed* as its heading, over the whole page with a notice |

### What reading the code found

None of these was in the plan, and each says something untrue, or fails badly, once sign-up is
closed. They were drawn with the rest and go with it.

- **A cancelled sign-in ends on raw JSON today.** Measured against the e2e stub: *Cancel* at
  either provider, and a callback with no sign-in behind it, each answered a 500 of
  `application/problem+json` to a browser. A refusal leaves by the same door, so both are mended by
  one handler: *That sign-in didn't finish. Try again.*, on the sign-in page.
- **Somebody with an account who presses the other provider** was given a second, empty board. They
  are refused now, so the card's words speak to them as well as to a stranger.
- ***Account deleted* promised that *signing in again starts a new, empty account***, and the
  warning before it let somebody delete to start afresh.
- **A fresh install would lock its owner out**, with nobody there to open it.

## How it works

`docs/auth.md`, **Closing sign-up**, which is where this section's design went once it was built.

## Tests, first

**`SignUpTests`** (backend, the service and the routes):

- Somebody new is refused while it is closed, and no account, identity or opening is left behind.
- Somebody with an account signs in while it is closed.
- Opened, the next new account is let in, and it is closed behind them.
- A returning account leaves an opening as it was.
- An opening past its day lets nobody in.
- Two strangers at one opening make one account.
- One person in two tabs at one opening makes one account, and neither tab is refused.
- With no account at all, the first is let in.
- The setting leaves it open for everybody, and uses no opening up.
- What anybody is told is whether it is open, and nothing more.
- Opening lasts a day, and opening again starts the day again.
- Closing it twice is the same as once.
- The newest account is somebody else's, never your own, and none when you are alone.
- Only the admin can see, open or close it: 401 with nobody signed in, 403 for anybody else.

**`SignInFailureTests`** (backend, the real OAuth handler, against a provider that answers from
memory): a refusal lands on `/signin?refused=google` with no session cookie; *Cancel*, a callback
with no sign-in behind it, and a provider that fails each land on `/signin?unfinished`, and the last
two are logged.

**The app** (Vitest): the line under the buttons, only once it is known to be closed; the refused
card for each provider, and for one nobody has heard of; the unfinished line; the two *Account
deleted* sentences; the warning's line; the banner and the dead link with and without their link;
the switch, its line, *Copy the address*, the newest account, both failures, and that nobody but the
admin is shown it or asks for it.

**End to end** (`e2e/sign-up.spec.ts`), on a suite that now runs closed, as production does: a
stranger refused; the admin opening it in Settings, a friend signing up in another browser, and it
closing behind them; *Cancel* at the provider.
