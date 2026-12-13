# Setting up, and finding your way

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

CLAUDE.md's **Start here** has the five things that cost a first run an hour and the commands that
boot the app. This file has the credentials those commands need, the stand-in for a sign-in
provider, a shell on the database, a route called from the command line, and the layout.

## Credentials

**Sign-in and metadata credentials are all required to boot**, and the host fails deliberately,
naming the missing key; **OpenCritic's key is the one exception.** All of them live in
user-secrets, never in `appsettings.json`.

```bash
# One-time: IGDB credentials. These are Twitch credentials — register an app at
# https://dev.twitch.tv/console/apps. Never put them in appsettings.json.
dotnet user-secrets set "Igdb:ClientId" "..."     --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Igdb:ClientSecret" "..." --project backend/src/HobbyTracker.Api

# One-time: TMDB credentials. One token, not a pair — TMDB's v4 read access token, from
# https://www.themoviedb.org/settings/api. No handshake and no expiry, which is why there is
# no auth handler behind it where IGDB has one.
dotnet user-secrets set "Tmdb:AccessToken" "..." --project backend/src/HobbyTracker.Api

# One-time: MAL credentials. A client id and nothing else — register an app at
# https://myanimelist.net/apiconfig. One header, no handshake, no expiry, and so no auth handler.
# There is deliberately no client secret: it signs the OAuth exchange this app never performs.
# Client-ID-only access is undocumented by MAL and was measured working; see docs/anime-mal.md.
dotnet user-secrets set "Mal:ClientId" "..." --project backend/src/HobbyTracker.Api

# Optional: OpenCritic's key, for the scores in a game's journal. A RapidAPI key, from
# https://rapidapi.com/opencritic-opencritic-default/api/opencritic-api — free for 200 requests a
# day. Without it the journal shows OpenCritic's link alone. Steam and Wikidata need no key.
dotnet user-secrets set "OpenCritic:ApiKey" "..." --project backend/src/HobbyTracker.Api

# One-time: sign-in credentials, one pair per provider. Both are required. Register the apps at
# https://console.cloud.google.com/apis/credentials and
# https://discord.com/developers/applications, each with
# http://localhost:5173/api/auth/{provider}/callback as an authorised redirect URI — the
# frontend's port, not the API's.
dotnet user-secrets set "Auth:Google:ClientId" "..."      --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Auth:Google:ClientSecret" "..."  --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Auth:Discord:ClientId" "..."     --project backend/src/HobbyTracker.Api
dotnet user-secrets set "Auth:Discord:ClientSecret" "..." --project backend/src/HobbyTracker.Api
```

## No provider app to hand

**The e2e Google stub doubles as a local provider:** `node frontend/e2e/support/google-stub.mjs`,
then point `Auth:Google:AuthorizationEndpoint`, `TokenEndpoint` and `UserInfoEndpoint` at
`http://localhost:5397/o/oauth2/v2/auth`, `/token` and `/v1/userinfo` in user-secrets.
`dotnet user-secrets remove` them to go back to the real thing.

## A second account, and the admin's

**Sign-up is open on a development machine**, by `Auth:AllowNewAccounts` in
`appsettings.Development.json`, because a second account is how to see somebody else's side of the
app. Set it to `false` there to see what production shows while it is closed, and make your account
the admin's, from a shell on the database, to be given the switch that opens it:
`update users set role = 'admin' where id = <id>;`. See **Closing sign-up** in `docs/auth.md`.

## A shell on the database

`docker compose exec db psql -U admin -d hobbytracker` for a shell. Credentials are `admin`/`password`
— a localhost throwaway, which is why they sit in `appsettings.Development.json` while the IGDB and
sign-in secrets do not.

## Calling a route from the command line

**Every route but a share's reads is `[Authorize]`d, so a bare `curl` gets a 401** — including the
maintenance refresh routes. Sign in in the browser and call them from its console, or drive `curl`
with a cookie jar:

```bash
# Sign in once into a jar, then spend it. The redirect chain ends on the board.
curl -c /tmp/jar -L "http://localhost:5173/api/auth/google/start?returnUrl=/board" -o /dev/null
curl -b /tmp/jar -X POST http://localhost:5173/api/games/refresh
```

## Updating the packages

`npm outdated` and `npm audit` in `frontend/`, and `dotnet list backend/HobbyTracker.slnx package
--outdated --highest-minor`: without the last flag it names 11 alone and hides 10's patches. A new
EF Core takes the `dotnet-ef` tool with it, and the pins in CLAUDE.md and the README; a new
Playwright needs `npx playwright install`. Then the suites, and `docker build --target web .`, which
installs the lockfile on Linux as production does. What is held back, and why, is in
`docs/plans/open-items.md`.

## The layout

```
/                        monorepo root
├── Dockerfile            two targets: the API, and Caddy serving the built SPA
├── .dockerignore         keeps a Windows bin/ and node_modules out of the build context
├── docker-compose.yml    local Postgres 17
├── deploy/               compose.yml, Caddyfile, .env.example, scripts/deploy.sh and backup.sh
├── global.json           opts dotnet test into Microsoft.Testing.Platform
├── .claude/rules/        a rule per area, loaded when a file it names is read or edited
├── frontend/
│   ├── index.html        stamps the chosen theme, and the bar's colour, before the bundle loads
│   ├── vite.config.ts    /api proxy to :5201, and the Vitest config
│   ├── playwright.config.ts  starts eight stubs, the API and Vite itself
│   ├── e2e/              specs, and in support/ a stub for each provider and for sign-in
│   ├── icons/            the icon's drawings; `npm run icons` renders public/'s PNGs from them
│   ├── public/           a manifest per theme and the icons, copied into dist as they are
│   └── src/
│       ├── api/          one module per resource, mirroring Contracts/
│       ├── lib/time.ts   instants → Eastern, pinned. Never new Date().getFullYear()
│       ├── lib/release.ts  release DAYS, which are not instants — a publisher's calendar
│       │                 day belongs to no zone. Never new Date('2026-09-26')
│       ├── lib/passDate.ts  a pass's date: a day, or a year kept as the year it is, which
│       │                 never goes through lib/time. Hand it both halves
│       ├── lib/hours.ts  formatHours and formatMinutes — display, so board/ need not reach
│       │                 into journal/
│       ├── lib/useWheelStep.ts  a non-passive wheel listener; React's onWheel cannot cancel
│       ├── lib/useSelection.ts  ticks by id with Shift for a run, Shift read from the key: the
│       │                 queue's, and the board's Select mode's
│       ├── lib/useOverlayHistory.ts  the drawer's openness as a history entry, so Back closes it
│       ├── lib/storage.ts  localStorage that may refuse, read and written without throwing
│       ├── lib/preferenceStore.ts  a stored preference two components share, with no provider
│       ├── lib/pace.ts   how much you play: "How long will it take me?" and Backlog's line
│       ├── lib/voice.ts  who a page's words are to: the owner, or — on a share — nobody
│       ├── lib/useModalPanel.ts  a modal panel's keyboard: the journal's, the share dialog's,
│       │                 the picker's and a note picture's lightbox
│       ├── lib/useCopy.ts  a copy to the clipboard, and *Copied* for two seconds
│       ├── lib/shrink.ts a picture redrawn in the browser before it is sent; jsdom has no
│       │                 canvas, so Vitest replaces it and Playwright proves it
│       ├── hobbies/      ONE FILE PER HOBBY — every word a person reads, the genre list,
│       │                 search dispatch, and which fields a pass of that kind has
│       ├── board/        keys.ts owns every query key, sensors.ts the drag's activation
│       │                 distance, useBoard the writes, grid.ts the tracks the columns and the
│       │                 calendar share, hiddenColumns.ts what Settings takes off a board,
│       │                 useSelecting.ts and SelectBar.tsx a column's Select mode and its bar
│       ├── journal/      the drawer over the board
│       ├── search/       the bar and result strip above the board, and the add both surfaces share
│       ├── discover/     the Discover page: a wall of what is popular, or like what you rated
│       │                 highest, one list at a time
│       ├── pick/         "What should I play next?": draw.ts is its arithmetic, Wheel.tsx the
│       │                 wheel, PickPanel.tsx the panel over the board
│       ├── queue/        the queue's page: the box a list is pasted into (usePaste its lines),
│       │                 the queue and its bar, and useQueued, which the tiles' quarter reads
│       ├── stats/        the Stats page; stats.ts is its arithmetic, done in hundredths
│       ├── export/       the spreadsheet: sheets.ts builds the three sheets in the hobby's words,
│       │                 download.ts loads the writer only when the row in Settings is pressed
│       ├── account/      deleting your account: the tinted row and its warning, the sentence
│       │                 (warning.ts), and the delete the Settings menu holds; and the admin's
│       │                 switch for sign-up (SignUpSwitch.tsx)
│       ├── news/         what's new: changelog.ts, the app's changelog beside docs/history.md;
│       │                 the header's word and a phone's line (WhatsNew.tsx), Settings' list of
│       │                 every entry, and behind.ts, whether the page is behind its deploy
│       ├── share/        a share link: its row in Settings and the dialog, and the two pages a
│       │                 visitor reads outside the session gate, under query keys of their own
│       ├── shell/        header, sign-in screen, session gate, hobbies, providers
│       ├── theme/        the eight themes, two densities, and the menu that picks them; a theme
│       │                 of your own: its arithmetic, the pairs it is held to, and the panel
│       └── test/         MSW server, fixtures, and the render helper
└── backend/
    ├── Directory.Packages.props   ALL package versions (central management)
    ├── Directory.Build.props      keeps bin/ and obj/ out of the source globs whatever
    │                              BaseOutputPath is. Not optional — see docs/testing.md
    ├── src/HobbyTracker.Api/
    │   ├── Program.cs        composition root — DI wiring lives here, nowhere else
    │   ├── Domain/           EF entities, no attributes, no persistence concerns
    │   ├── Data/             DbContext, SeedData, Configurations/, Migrations/
    │   ├── Integrations/Igdb/   client, auth handler, wire DTOs
    │   ├── Integrations/Hltb/   session, client, throttle, wire DTOs
    │   ├── Integrations/Tmdb/   client, image helper, wire models for films AND shows — no auth
    │   │                        handler, because a v4 read token never expires. (And no
    │   │                        Integrations/Auth: the OAuth handler is the framework's)
    │   ├── Integrations/Mal/    client, options, ONE wire model — search and detail answer the
    │   │                        same node, so there is nothing for a second one to say. No auth
    │   │                        handler and no image helper: a client id never expires, and MAL
    │   │                        sends full cover URLs where TMDB sends bare paths
    │   ├── Integrations/OpenCritic/  client and options — the key optional and stamped per
    │   │                        request, because whether there is one decides whether there is a
    │   │                        request at all
    │   ├── Integrations/Steam/       client and options, keyless: the review summary alone
    │   ├── Integrations/Wikidata/    client and options, keyless: IGDB's slug to OpenCritic's ids
    │   ├── Services/         orchestration (provider → database → DTO), and AuthService
    │   ├── Contracts/        what the API accepts and returns
    │   ├── Controllers/
    │   └── Infrastructure/   cross-cutting: exception handlers, the journal clock, JSON,
    │                         the HowLongToBeat queue + worker, AuthOptions, ICurrentUser
    └── tests/HobbyTracker.Api.Tests/
        ├── Infrastructure/   container fixture, host factory, fakes, TestAuthHandler
        └── Data/  Services/  Integrations/  Endpoints/
```
