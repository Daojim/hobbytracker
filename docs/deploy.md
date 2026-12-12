# Deployment

> Part of the HobbyTracker brief. The root is [`CLAUDE.md`](../CLAUDE.md) — how to work here, the
> boot traps, the map, and the decisions and traps that cross areas. Its map says which of these
> files a change needs.

**This file is the source of truth for deploying.** **Redeploying**, at the end, is the runbook a
session follows when it is asked to deploy. What it leaves out on purpose — which machine —
is said there too.

## Deploying it

Two containers behind one origin: **Caddy serves the built SPA and proxies `/api` to Kestrel**,
which is the topology development already has through the Vite proxy. That is the whole reason to
prefer it over teaching the API to serve static files — the browser sees one origin either way,
which is the property the `SameSite=Lax` httpOnly cookie and the deliberate absence of CORS both
rest on.

| | |
|---|---|
| Images | **One `Dockerfile`, two targets** — `api` (aspnet:10) and `web` (Caddy plus `frontend/dist`) |
| Compose | `deploy/compose.yml` — `api`, `db`, `caddy`, and `cloudflared` **behind a profile** |
| Redeploy | `deploy/scripts/deploy.sh` — **run, never automatic.** Pushing deploys nothing |
| Config | **Everything site-specific is an environment variable.** `deploy/.env.example` names them all |
| Origin | **Pinned from configuration**, not read off `X-Forwarded-*` |
| Migrations | Run themselves, **in Production only** |
| Session keys | Persisted to a bind mount, or every redeploy signs everybody out |
| Database | Publishes **no port at all**, not even on loopback |

**`deploy/.env` is where a deployment actually lives, and it is gitignored.** No hostname, no host
path and no secret is committed — this repository is public, and a compose file naming a private
machine's directory layout is a thing that cannot be taken back. The committed file is generic;
`.env` is what turns it into a deployment.

### One omission, three failures

Behind a proxy that terminates TLS the request reaches Kestrel as **plain HTTP, on whatever host
the proxy used**. Three separate things read `Request.Scheme` and `Request.Host`, and all three are
wrong at once:

- The OAuth handler builds an `http://` **redirect URI, which Google refuses** for any host but
  localhost. Sign-in is dead, and the refusal arrives on the provider's own page rather than in any
  log of ours.
- `CookieSecurePolicy.SameAsRequest` sees HTTP and issues the **session cookie without `Secure`**.
- `UseHttpsRedirection` thinks every request needs redirecting, **and loops**.

`PublicOrigin:Url` closes all three. `PublicOriginMiddleware` sets the scheme and host from it, and
**is inert when the setting is absent** — which is development and both test harnesses, so nothing
else in the suite is quietly running against an origin it never mentioned.

- **Pinned from configuration rather than read from `X-Forwarded-*`.** Forwarded headers have to be
  *trusted* to be believed, which means a `KnownProxies` list, which behind a tunnel is a container
  address that changes whenever the container does. A pin depends on nothing the network is doing —
  and the app really does have exactly one public address, so stating it is honest rather than a
  workaround.
- **It runs before `UseHttpsRedirection`, and that ordering is load-bearing.** That middleware
  decides from `Request.IsHttps`; `UseAuthentication` — where the callback's token exchange has to
  send *the same* `redirect_uri` the challenge sent — is later still. Being ahead of the first puts
  it ahead of both.
- **Pinning the origin disables the app's own HTTPS redirect, so the edge has to do it.**
  `UseHttpsRedirection` decides from `Request.IsHttps`, which the pin has already set true — so a
  request that genuinely arrived over plain HTTP is never redirected, and nothing in the app can
  tell. The proxy in front is the only party left that can still see the real scheme, and it has to
  be told to redirect (Cloudflare calls it *Always Use HTTPS*; it is off by default). Left off, the
  failure is silent and total: the page loads perfectly over `http://`, sign-in runs the entire
  OAuth dance, and then the session cookie — marked `Secure`, because the pin says the scheme is
  https — is dropped by the browser on arrival. You land back on the sign-in screen having done
  everything right, with nothing anywhere reporting a problem.
- **The challenge leg cannot catch a misplacement, and that is worth knowing rather than
  rediscovering.** `Challenge()` is issued from `AuthController`, which runs after the whole
  pipeline, so the redirect URI comes out right wherever the pin sits. It is the *callback* leg that
  breaks — late, after a sign-in has appeared to work. So `PublicOriginTests` pins the ordering
  through the redirect case instead, and that test was checked by moving the call one line down and
  watching it go red.
- **A malformed value fails the boot naming `PublicOrigin:Url`**, the guard `Journal:TimeZone` and
  the sign-in credentials already get. **A path is refused too**: the callback is built from the
  scheme, the host and the handler's own `CallbackPath`, so a value carrying one would be silently
  losing a segment.

### The things that fail quietly here

- **A new *required* variable does not reach an existing deployment, and compose refuses the whole
  file rather than the one service.** Adding `TMDB_ACCESS_TOKEN` to `.env.example` updates the
  template; the `.env` that a running deployment actually reads is on the server and gitignored, so
  it stays as it was. `${TMDB_ACCESS_TOKEN:?…}` then fails at **interpolation**, which happens
  before compose selects a profile or looks at a single service — so the error names one variable
  and nothing starts, including the containers that had nothing to do with it. **This is the good
  failure**: it happens before anything is torn down, so the running site stays up. The bad version
  is the same variable without `:?`, which starts the API with an empty token and turns every search
  into a 401 nobody sees until they try one. **Check the server's `.env` before deploying a change
  that adds one**, and prove the value works from the server rather than assuming the paste landed.
- **OpenCritic's key is the bad version on purpose, so it fails quietly.** `OpenCritic__ApiKey:
  ${OPENCRITIC_API_KEY:-}` has no `:?`, because the app has something to show without it: the
  journal draws OpenCritic's link alone and asks OpenCritic nothing. That is the right answer for a
  development machine and the wrong one for production, where **a server whose `.env` lacks it
  starts cleanly and shows no score anywhere**, with no error and no log line, because nothing was
  asked that could fail. Required, it would refuse the whole file on such a server before compose
  picked a service. **Production's `.env` has it**; a new server needs it set, proved by opening a
  game's journal on the public site: a score beside *View on OpenCritic*, not the link alone. The
  key is the maintainer's, from their RapidAPI account. **Placed by a session only at the
  maintainer's request, and then without printing it**: a script reads it from their user-secrets
  and gives it to the server on stdin, printing only counts, a hash of every other line of `.env`
  before and after, and what OpenCritic answers when asked from the server with it; and the API
  container is checked with `test -n`, so nothing prints.
- **`ALLOW_NEW_ACCOUNTS` is the other optional one, and there missing is the safe answer.**
  `Auth__AllowNewAccounts: ${ALLOW_NEW_ACCOUNTS:-false}`, so a server whose `.env` has never heard of
  it closes sign-up by being deployed, and everybody with an account goes on as they were. Checked
  with `docker compose config`: unset and empty are both `false`. `true` leaves sign-up open to
  anybody who finds the address, for as long as it is there, and no press in the app closes it. A
  friend needs neither: the admin opens sign-up in Settings for one person. See **Closing sign-up**
  in `docs/auth.md`.
- **Data Protection keys have to outlive the container.** The session cookie is self-contained and
  encrypted with them, and a container filesystem goes with the container — so without somewhere
  durable, every redeploy signs **everybody** out, and there are a lot of redeploys.
  `DataProtection:KeyRingPath` is the setting; `SetApplicationName` sits beside it because keys are
  found by application name, so a rename orphans the ring exactly as losing the directory would.
- **That directory has to be writable by whoever the container runs as, and it is not an error when
  it is not.** Data Protection falls back to keys held only in memory and says so in a log line
  nobody is reading at the time. The compose file sets `user:` for this and for nothing else.
- **`AllowedHosts` has to keep `localhost` on the list, and forgetting it misdirects.** The compose
  file binds Caddy to `127.0.0.1` as the local debugging handle, and a request arriving that way
  carries `Host: localhost` — which the public hostname alone rejects with a bare 400 *"Invalid
  Hostname"* from host filtering, before any of this application runs. **Static files keep working**,
  because Caddy answers those itself and never reaches the API, so the symptom is a board that loads
  perfectly and an API that refuses every call on it. Only somebody already on the host can send that
  header, since the port is published nowhere else, so allowing it costs nothing.
- **Migrations are guarded to Production.** Both test harnesses already apply them their own way —
  `PostgresFixture` for the backend suite, a `dotnet ef database update` chained into the API's own
  command for Playwright — so an unguarded `Database.Migrate()` is a third caller racing them.
- **`cloudflared` is behind a compose profile.** `docker compose up -d` brings up an app answering
  on loopback and nowhere else; publishing it takes `--profile tunnel`, which somebody has to type.
  **It also sits on the app's own network and no other**, which is a stronger guarantee than a
  careful ingress list, because it holds even when the ingress is wrong.
- **A required variable inside a profiled service would block the whole file.** Compose interpolates
  everything before working out which services a profile selects, so `TUNNEL_TOKEN` is deliberately
  *not* marked required with `:?` — it would refuse to start the app at all until the tunnel existed.
- **`.dockerignore` must exclude `bin/` and `obj/`.** They hold Windows build output that would be
  copied over the restore the SDK stage just did inside the image, and the result is a publish
  mixing two platforms' artefacts rather than an error.
- **The three native npm dependencies resolve on Linux from a Windows lockfile**, checked rather
  than assumed: `@rolldown/binding`, `@tailwindcss/oxide` and `lightningcss` all ship per-platform
  binaries, and `package-lock.json` records every variant including `linux-x64-gnu`. `npm ci` is
  what keeps that true — `npm install` would rewrite the lockfile in the image.
- **`index.html` must never be cached and `/assets/*` always should.** Vite fingerprints everything
  under `assets`, so those files never change content; `index.html` is what names the current
  bundle, so a held copy pins a browser to the previous deployment with nothing saying so.
- **An address under `/assets/` that is no file is a 404 that says `no-store`**, never the page.
  It once fell through to `try_files` and was answered with `index.html`, under the year the path
  is given, and Cloudflare keeps a `.js` or a `.webp` at its edge by the extension: a picture asked
  for before the deploy that built it went on being the page at the edge after it until the
  maintainer purged the address. Nothing in ordinary use asks
  for a build's file before that build serves it, so only a probe met it, but a page left open
  across a deploy asks for chunks the new build no longer has, and is told 404 rather than handed
  the page. **`CaddyfileTests` runs the Caddyfile** in the Caddy the `Dockerfile`'s web target is
  built `FROM`, in front of a stand-in for the built SPA, and holds every kind of answer and its
  `Cache-Control`. It is in the backend suite, which needs Docker already for its Postgres.
- **A page left open across a frontend deploy is behind it, and it says so.** The new image holds
  the new build's files alone, so the page cannot load a part of the app it has not loaded yet:
  measured before the page could say so, with three builds swapped under an open page in the
  production image's Caddy, *Make your own…* asked for the theme panel's chunk by its
  old name, was told 404, and **the whole app went blank** in Chromium and Firefox alike, since
  nothing caught a failed `lazy` and React unmounted the root. Cancelling Vite's
  `vite:preloadError` saved nothing. That chunk is renamed by every change to the frontend, a look
  included, because it reads `index.css` and the page's script names it; the spreadsheet's writer,
  built from a package alone, keeps its name. **So a page that is behind should reload, and is
  told to**: when it comes back into view it asks for `index.html` again and compares the script
  it names with its own, the bundle's own name (`news/behind.ts`), and the header says *Updated*
  and *Reload*. A deploy of the API alone renames nothing and says nothing. Nothing reloads by
  itself, since a reload loses whatever is unsaved, and *Make your own…* loads its chunk before
  drawing it and says why in the palette's list when it cannot. **Measured again once it was
  built**, the same way, against two builds of the branch: before the swap the page says
  nothing; after it, *Updated* and *Reload*; and *Make your own…* says why in the list, which stays
  open, with the app still there, in Chromium and Firefox alike. **A new `lazy` anywhere needs the
  same catch**; see `docs/design.md`, **What's new**. Not measured: an image rebuilt only because
  `node:22` moved, which builds the same source again and would rename the script only if the
  build's output changed.
- **The manifest and the icons get `no-cache` along with `index.html`, and that is right for them.**
  They come from `frontend/public/` and keep their names from build to build, so a browser
  revalidates them and picks up a changed icon the next time it asks. Measured serving a build with
  the production image and this Caddyfile, the types came from the image's own
  `/etc/mime.types`: `application/manifest+json`, `image/png`, `image/svg+xml` and
  `image/vnd.microsoft.icon`. **A file outside `/assets/` that is not there comes back
  `200 text/html`**, by `try_files`, so a missing icon looks like success to anything that checks
  only the status.
- **A picture in a note is the first thing the API serves that Cloudflare would keep, and
  `private` is what stops it.** A note's pictures are read from
  `GET /api/note-pictures/{id}` and `/{id}/thumbnail`. Cloudflare keeps the file types it knows at
  its edge by default and hands its copy to anyone who asks, signed in or not, so the addresses end
  in no file extension, and the answer says `private, max-age=31536000, immutable`, which keeps
  every cache but the browser's out. `nosniff` goes with it. Checked through the e2e suite's Vite
  proxy, and at `<origin>` signed out after the deploy: a picture's address answered 401 with
  `cf-cache-status: DYNAMIC`, Cloudflare's word for an address nothing in the zone makes eligible
  for its cache. **And signed in**: a real picture's request, read in the network panel of the
  user's Firefox, answered
  `cf-cache-status: DYNAMIC` as well, not `HIT`, so Cloudflare kept no copy to hand anyone else.
- **Kestrel keeps the note form's size limit, and answers past it with a 400.** The form write
  refuses a request larger than any note can need, 8,716,288 bytes, before reading any of it. MVC
  reads the form, so the refusal arrives as one it could not read: a 400 under no field rather
  than a 413. A body sent anyway is answered while it is still arriving, and the connection drops;
  through Vite's proxy that was a 502 one time in four, which is why the e2e case asks with
  `Expect: 100-continue`. Caddy in front has not been measured doing it; the app never sends one.
- **Cloudflare turns the icons' `no-cache` into four hours.** Caddy sends `no-cache` for every file
  outside `/assets`, and `index.html` and the manifest reach a browser that way. The PNGs,
  `favicon.svg` and `favicon.ico` do not. Measured at `<origin>`, they arrive with
  `Cache-Control: max-age=14400` and `cf-cache-status: REVALIDATED`, while the server's loopback
  port still says `no-cache`. That is the zone's *Browser Cache TTL*, which overrides any origin
  header shorter than itself, on the file types Cloudflare caches by default. The edge revalidates
  with Caddy on every request, so a changed icon is served at once, as the journal icon's deploy
  measured. **A browser that already fetched the old icon keeps it for up to four hours.** The
  setting's other choice, *Respect Existing Headers*, would pass `no-cache` through. It is in
  Cloudflare's dashboard, outside this repository, and has not been changed.

## Redeploying

**This is the runbook.** Asked to deploy, a session follows it from the top. The one thing it
leaves out on purpose is which machine: the repository is public, and the host is a private home
server whose name, directory layout and public address do not belong in it. They are written
`<host>`, `<dir>` and `<origin>` below. **Their values are in the maintainer's machine-local
notes**: Claude Code's auto memory for this project, `hobbytracker-self-hosted-deployment.md`. That
is outside the repository, and it is the one place under `~/.claude` the 30-day cleanup does not
sweep. The hosting plan that held them before was deleted by that sweep.

### What gets deployed

- **`main`, and only `main`.** The server's clone tracks it, and the script fast-forwards it.
  Work on a branch gets there by being merged through its pull request first. A request to
  deploy is not a request to merge, so mention unmerged work rather than merging it.
- **Pushing deploys nothing.** There is no CI, no webhook and no watcher, deliberately. A rebuild
  drops the app for a few seconds, and deploying every push unattended spends the review a pull
  request was for.

### Before running it

Each check reads what `main` has gained since the commit the server is on:
`ssh <host> 'git -C <dir>/app rev-parse --short HEAD'`.

- **A new required environment variable.** Run
  `git diff <deployed>..main -- deploy/compose.yml deploy/.env.example`. A new `${NAME:?…}` has to
  be in the server's `.env` first; the first of **The things that fail quietly here** says what
  happens otherwise. **The value is the maintainer's to place**, never a session's to write. Hand
  over a command that moves it from where it already lives without printing it. **And a new
  optional one**, `${NAME:-}`, which nothing refuses without: `OPENCRITIC_API_KEY` is the first,
  and missing it costs the scores in silence. The second bullet there says why. `ALLOW_NEW_ACCOUNTS`
  is the second, and missing it is how sign-up is closed.
- **The admin's account is one `UPDATE`, the maintainer's.** `users.role` is `admin` on the account
  the app is run for, the user's choice for their own. It lifts the 1 GB cap on that account's
  pictures, and it puts the switch that opens sign-up in its Settings, at the next load of the page
  and with no sign-in. Nothing in the app grants it. The maintainer runs it, naming their own row:
  `update users set role = 'admin' where id = <id>;`, through the database's own credentials as
  **Proving it** shows. Until then that account is capped like any other, which for a while costs
  nothing, 1 GB being over ten thousand of the user's pictures, and nobody can open sign-up. **A
  session cannot run it for them**: one tried, and Claude Code's auto mode refused it as a
  permission grant.
- **A migration that adds a column a provider owns needs that provider's refresh, once, after the
  deploy**, CLAUDE.md's rule. The last was `AddPlatformShortNames`, which gave every game kept
  before it `'{}'` for `platform_short_names`, so the queue named those games' platforms in full
  until each was next searched or seen on Discover, and `POST /api/games/refresh` mended them all.
  It is behind a session, so the user runs it from the browser's console while signed in, as
  CLAUDE.md's **Start here** shows, **once the deploy is proved and the timers have run**, so it
  does not ask the provider beside the release sweep. **A route a parameter cannot match proves
  itself anonymously**: the queue's `GET /api/games/queue` and `GET /api/games/match` answered an
  empty 404 before their deploy, since `{id:int}` matches neither word, and 401 after.
- **A migration.** Run
  `git diff --stat <deployed>..main -- backend/src/HobbyTracker.Api/Data/Migrations`. It applies
  itself when the new API starts, and nothing runs it backwards on the server, so the last nightly
  backup is the undo. Know when that ran before deploying one that drops or renames anything.
  **Record the newest migration production has**, with the query under **Proving it**: for a change
  that is only a migration, that is the one before-and-after there is.
- **What the public site serves now**, recorded so the check afterwards proves something. That is
  the `/assets/index-*.js` and `.css` that `<origin>/` names, and how many times a string the
  change adds appears in them: zero, now. For a new API route, record what its method answers
  anonymously: anything but 401 before — it was 405 for the add route — and 401 after, because
  every route but sign-in and a share's reads is behind `[Authorize]`. **A new anonymous route can
  answer 404 before and after**, as a share's does for a token nobody holds, so record its body as
  well. An unmatched route's 404 is empty, and a controller's `NotFound()` is
  `application/problem+json`: that is how #65's `GET /api/shared/{token}` was told apart. **A new
  route that an existing route's parameter already matches answers 401 before as well**, and so
  proves nothing: #23's `GET /api/games/discover/hidden` was read as a list called *hidden* by
  `discover/{list}` before the deploy, and #17's new list slug likewise. Record a method nothing
  matched instead — #23's `PUT` and `DELETE` went an empty 404 to a 401 — or count names in the
  DLL. For a backend change with neither a route nor a migration, record the count under
  **Proving it**: a name the change adds, in the DLL that is running.

  **Not by asking for a file the new build adds**, a picture under `/assets/` or a chunk a local
  build names: before the deploy its address is not a file, so the answer proves nothing, a 404
  that says `no-store`. It was once the page, under the year `/assets/` is given, and Cloudflare's
  edge kept it by the address's extension: a proof that asked for one picture early saw the edge
  go on handing out the page for it after the deploy until the maintainer purged the address in
  Cloudflare's dashboard.

### Running it

```bash
ssh -o BatchMode=yes <host> 'cd <dir> && ./scripts/deploy.sh'
```

- **`BatchMode`**, so a key problem fails at once instead of waiting on a password prompt nobody
  is there to answer.
- **About four minutes**, nearly all of it the two image builds. Run it in the foreground and
  allow ten.
- **What it prints**: the commits it moved through (`<before> -> <after>` and their one-line
  log, or `already at …` when there is nothing new), the build, then
  `waiting for the api. -- ok` and `deployed <sha>`. It exits 0.
- **Only a container whose image changed is recreated.** A frontend-only change recreates Caddy,
  and the API keeps the uptime it had; a backend-only one recreates the API and leaves Caddy
  running.
- **An image can change when nothing of its own has.** The build checks every `FROM` tag against
  its registry, so when Microsoft has published new `aspnet:10.0` and `sdk:10.0` images, the API is
  rebuilt on them and recreated: a frontend-only change once showed both base images downloaded
  and *api Recreated*. That is a .NET patch arriving
  unannounced, which is usually what you want. It also means a frontend-only deploy is not
  promised to leave the API's uptime alone.
- **A change to both recreates the API first.** `caddy` has `depends_on: [api]`, and the log reads
  *api Recreated, caddy Recreated, api Started, caddy Started*. So a bundle that reads
  something new from the API never meets the API from before it. The only mix is the other way
  round: a page loaded before the deploy talks to the new API until it is reloaded. That is safe
  while a change only adds to a response, and not when it renames or removes something.
- **Never a bare `git pull` on the server.** A running container goes on executing the image it
  started with, and the script's `up -d --build` is what rebuilds.

What the script does, in order:

1. Refuses a clone with local edits.
2. Fast-forwards the clone with `--ff-only`, so a diverged clone stops rather than gaining a merge
   commit on a server nobody is watching.
3. Copies `compose.yml` out of the clone, since the file the server reads is a copy, and a change
   in the repository reaches it no other way.
4. Runs `docker compose --profile tunnel up -d --build`, which builds every image before it
   touches a container.
5. Asks `/api/auth/me` on the loopback debug port every two seconds for a minute, because *up* is
   not the same as *answering*.
6. Only then copies the newer scripts over itself.

**The whole body is wrapped in a function** for that last step. Bash reads a script a piece at a
time as it runs, so wrapping is what makes it parse the whole file before any of it executes.

### Proving it

`deployed` means the API answered on the server's loopback port. It does not mean the public site
serves the new build, so prove that from outside:

- **`<origin>/` names new `/assets/index-*` files.** Vite fingerprints them, so a new build has
  new names, and `index.html` is never cached, so this is what a browser is handed.
- **The string recorded beforehand is in them now.** Count it with `grep -F`, never a regex. An
  escaped `\:` in a class name once matched nothing, and nothing matched looks exactly like
  absent. **Choose the strings from a local build**, which shows which ones survive minification
  whole. **A local build does not predict the script's name**: from the same source it is named
  one thing locally and another on the server. **A chunk built from a dependency alone keeps its
  name**, as the spreadsheet's lazily loaded writer did, so a new chunk can be asked for by name,
  and it should come back as JavaScript, not as `try_files`' page. **So does the stylesheet**, every
  time it was compared, so a CSS change can be counted in the stylesheet the origin names: the
  page's ground, `html{background-color:var(--sunken)}`, went 0 then 1.
- **`<origin>/api/auth/me` answers 200**, with `null` when nobody is signed in.
- **A page open across a frontend deploy says *Updated***. Leave a signed-in tab on `<origin>`
  before the deploy; after it, look at another tab and come back, and the header says *Updated*
  and *Reload*, or a line does on a phone. A deploy that leaves Caddy's image as it was says
  nothing, which is right: the page is not behind. A session has no sign-in of its own at
  `<origin>`, so **the tab is the maintainer's: ask for one before running the script**, or the
  deploy goes unseen, as the first one it could have shown did.
- **A change to the manifest or the icons is served as what it is.** `curl -I
  <origin>/manifest.webmanifest` says `application/manifest+json`, and `curl -I
  <origin>/icon-512.png` says `image/png`. `text/html` means the file is missing and `try_files`
  answered with the page. **There is a manifest per theme**, and each is asked:
  `manifest-frost.webmanifest` and the six beside it, the names `manifestOf` in `theme.ts` gives.
- **A change to the icons alone is proved by their bytes.** The bundle keeps its name, which
  proves nothing either way. Hash each icon `<origin>` serves against the committed file, before
  the deploy and after it, for all six: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`,
  `apple-touch-icon.png`, `favicon.svg` and `favicon.ico`.

  ```bash
  curl -s <origin>/icon-512.png | sha256sum
  git show <sha>:frontend/public/icon-512.png | sha256sum
  ```

  Read the blob with `git show` rather than the working copy, where Git on Windows may have
  rewritten an SVG's line endings.
- **A new file under `/assets/` is proved by its bytes too, and asked for only after the
  deploy.** Its fingerprinted address is in the new bundle, so read it from there and ask for it
  by name: it should come back as what it is, `image/webp` for the sign-in page's pictures, and
  hash equal to the committed file read with `git show`. A 404 says the build has no such file.
  **`text/html` with `cf-cache-status: HIT`** where the server itself answers the file is an edge
  copy of the page from before `/assets/` answered 404, and only a purge in Cloudflare's dashboard
  clears it.
- **A change to the Caddyfile is proved by what it answers**, since the bundle keeps its name when
  the build has not changed. Ask Caddy itself, past Cloudflare, on the loopback debug port, before
  the deploy and after it, then `<origin>` after it, for each kind of address the change touches:

  ```bash
  ssh -o BatchMode=yes <host> 'curl -s -D - -o /dev/null http://127.0.0.1:8081/assets/<name>'
  ```

  The port is compose's `DEBUG_PORT`, 8081 unless `.env` says otherwise. **Not `wget` inside
  Caddy's container**: busybox's prints a 404's status line and none of its headers, so it cannot
  show the one that matters. **Ask for an address that is no file at the server alone before the
  deploy**, since through the edge the old Caddyfile's answer is the one Cloudflare would keep.
  Afterwards, ask `<origin>` for a made-up one twice. **Measured by the deploy that made the 404**:
  a made-up `.webp` and `.js` each answered 404 with `no-store` and
  `cf-cache-status: BYPASS` both times, and the zone's *Browser Cache TTL*, which turns the icons'
  `no-cache` into four hours, passed `no-store` through as it was.
- **A new route answers 401**, and a new anonymous one its controller's 404, with a body, where
  there was an empty one.
- **A backend change with no new route and no migration is proved inside the container.** Nothing
  outside can tell the new API from the old one, and the bundle names prove nothing either way. So
  count a name the change adds in the DLL that is running, before the deploy and after it:

  ```bash
  ssh -o BatchMode=yes <host> 'cd <dir> && docker compose exec -T api grep -a -c set_IsPersistent /app/HobbyTracker.Api.dll'
  ```

  That said 0 before the session cookie gained its date and 1 after it. **Count a member name,
  never a string literal.** A method or a type is in the DLL under its own name, and a property the
  change sets under `set_` and its name, all as UTF-8. A literal is stored as UTF-16, so `grep`
  counts 0 for one that is there, and 0 looks exactly like absent. Measured: `set_IsPersistent` is
  found as UTF-8 and not as UTF-16, and the literal `"hobbytracker.session"` the other way round. Read
  the number rather than the exit code, too: `grep -c` exits 1 when it counts 0.
- **A new migration is the newest in production's history.** A backend-only deploy leaves the
  bundle names exactly as they were, which proves nothing either way, so ask the database. Use the
  container's own credentials, so none crosses a screen:

  ```bash
  ssh -o BatchMode=yes <host> 'cd <dir> && docker compose exec -T db sh -c "psql -U \$POSTGRES_USER -d \$POSTGRES_DB -tA"' <<'SQL'
  select max(migration_id) from "__EFMigrationsHistory";
  SQL
  ```

  **The column is `migration_id`.** The snake_case convention reaches EF's own history table too,
  so `"MigrationId"` is an error. Beside it, `docker compose ps` shows the API created minutes ago,
  and its log names the migration it applied: `docker compose logs api | grep "Applying migration"`.
- **A new worker on a timer is proved by its first run in the API's log**, once its startup delay
  has passed. Nothing outside can tell it is running, and a count in the DLL says only that it was
  built. A worker that is switched off says so at startup, so no such line in the startup log is
  the first half; the run is the second. The daily HowLongToBeat backfill said `Queued 33 titles
  for HowLongToBeat.` five minutes after the API started:
  `docker compose logs api --since 15m | grep "Queued"`. **After a run that queues many titles,
  read the log for 429s and failures** before calling it done, because the worker logs and
  swallows each one.
- **The API's log is read by its levels**, `grep -cE '^api-1  \| (warn|fail|crit):'` over
  `docker compose logs api --since 20m`, and never by a bare `grep -i crit`. The SQL the log
  prints names `opencritic_id`, so a bare one counts a critical line where there is none: a log of
  32 `info` lines and nothing else once read as a failure that way.

### When it fails

| It says | Which means | So |
|---|---|---|
| `app/ has local changes; refusing to deploy over them` | Somebody has been debugging on the server | Stop and ask the maintainer. Never discard the changes |
| The `git pull --ff-only` fails | The server's clone has diverged from `main` | Stop and ask |
| `Could not resolve host: github.com`, at that pull | The server's own DNS is failing, not its clone: `getent hosts github.com` there answers nothing | Nothing was touched. The app's containers resolve through the same resolver, so their provider lookups are failing too, and the tunnel's own lookups fail while the connections it already has keep the site up. The fix is on the host, as root, which is the maintainer's: ask. Then check that names resolve on the host and in the API's container, and run it again from the top |
| A required variable is missing a value | The `.env` check above was skipped | Nothing was touched and the site is still up. The maintainer adds the value, and it runs again |
| An image fails to build | A broken build | Compose stops before recreating anything, so the old containers go on serving. Fix it on `main` and run again |
| `the api never answered … deploy did NOT complete cleanly` | The new API is not answering — usually a migration that failed, or a setting it refuses at boot and names | Run `cd <dir> && docker compose logs api --tail 50` on the server. The site is down, so roll back while it is fixed |

### Rolling back

This has not been needed yet, so it describes the mechanism rather than a rehearsed drill.

- **Ordinarily, revert the merge on `main` through a pull request and deploy that.** The history
  stays true, and the script needs nothing unusual.
- **In a hurry, on the server**: `git -C app checkout <good-sha>`, `cp app/deploy/compose.yml
  ./compose.yml`, then `docker compose --profile tunnel up -d --build`. Put the clone back on
  `main` before the next `deploy.sh`, whose `git pull` cannot run on a detached head.
- **Migrations do not roll back with the code.** An older API usually runs against a schema
  that has gained a column. One that dropped or renamed something needs the backup.

### Backups

`scripts/backup.sh` runs from the deploying user's crontab at 04:30 every night, **by the server's
clock, which is UTC**: 00:30 Eastern in summer and 23:30 in winter. So a note written at 2 AM
Eastern is in the next night's dump, not that morning's. It pipes a `pg_dump` through `gzip` into
`BACKUP_DIR`, on a different physical disk from the database. Each dump is written under a partial
name and tested before it counts, and 14 days are kept. A dump is plain SQL.

**The dump carries every picture in every note, every night**, because they are kept in Postgres
(see `docs/data-model.md`). A picture is already compressed, so `gzip` does little for it, and a
plain dump writes `bytea` as hex on its row's one line, two characters a byte, which `gzip` then
takes back down to about the picture's own size. Measured before any picture: the latest dump was
171,519 bytes for everything ever logged, and the backup disk had 870 GB free. One screenshot is
about 90 KB, so a few hundred pictures will outweigh the rest of the database, and fourteen days of
dumps hold each picture fourteen times, which the disk will not notice for a long while. **A row's
restore is as before**: a picture's row is one line of the `COPY` block, its bytes included.

**A restore that turns the database back reuses picture ids, and a browser keeps a picture for a
year.** The picture routes answer `immutable`, on the ground that a new picture is a new id, and
that stops being true if the sequences go back with the rows. Restoring rows, as below, leaves
the sequences where they are and changes nothing. A whole restore to an earlier night would let a
new picture take the id of one written after that night, and a browser that showed the old one
would show it again. Clearing the site's data in that browser is the fix, if it ever happens.

**The first restore** put back a pass and its nine notes, deleted together by a cascade (#15 in
`docs/plans/games-board-next.md`), from that night's dump. Three things it found:

- **Restore the rows, not the database.** A whole restore would throw away everything written
  since the dump. The rows came out of the dump's `COPY` block unchanged, by `awk`, and went back
  through `COPY ... FROM stdin` in one transaction, behind a guard that refused if anything had
  changed since it was read. The script ended in a psql variable, `:end_with;`, and ran with
  `-v end_with=rollback` before `-v end_with=commit`, so what was tested is what ran. A dump taken
  by hand first, with `scripts/backup.sh`, made the restore itself undoable.
- **The deleted rows could not be read back off the disk.** `n_dead_tup` still counted them, and
  nothing had vacuumed the table, but Postgres prunes dead rows from a nearly full page when it
  next reads it. In the WAL the prune is the very next record after the delete.
- **The WAL was a second copy, and the one that proved the dump current.** On a database this
  quiet, one 16 MB segment held every change for nearly four weeks. `pg_waldump --relation` listed
  every write to the table in that time, and `--save-fullpage` saved the page as the delete found
  it, with the notes still on it. They matched the dump character for character, and nothing had
  written to them after it was taken. It reads the WAL and writes only those pages, into a
  directory of its own to be removed afterwards. The relation is `1663/<database oid>/<relfilenode>`,
  the two numbers `pg_relation_filepath` gives:

  ```bash
  ssh -o BatchMode=yes <host> 'cd <dir> && docker compose exec -T -u postgres db sh -c "mkdir -p /tmp/fpi && /usr/lib/postgresql/17/bin/pg_waldump -p \$PGDATA/pg_wal -R 1663/<db>/<rel> --save-fullpage=/tmp/fpi <segment>"'
  ```

### Still open

**What limits who can sign up is the app, and nothing in front of it.** Sign-up is closed unless the
admin opens it for one person (`docs/auth.md`, **Closing sign-up**), so no Cloudflare Access
allowlist is set up and none is needed for that. The sign-in page and a share are still anybody's to
read.

**Where a deployment is not code**: moving nameservers, creating the tunnel, registering the
production redirect URIs on both provider apps, and writing `.env`. None of those live here, and
`deploy/.env.example` names every value `.env` needs.

