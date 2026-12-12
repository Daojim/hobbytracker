# The API

> Moved out of `README.md` on 1 November 2026, when the README became a tour. Every route the app
> serves, with two worked examples. **A route added or changed updates this file.**

Metadata comes from [IGDB](https://api-docs.igdb.com/) for games,
[TMDB](https://developer.themoviedb.org/) for films and television, and
[MyAnimeList](https://myanimelist.net/apiconfig/references/api/v2) for anime, and is cached
locally, so a journal entry always has something stable to point at even if the provider later
moves or deletes a record. Every provider gets a source row of its own, and TMDB gets two: films
and shows are numbered independently, so film 1396 and show 1396 are different titles that share
a number.

```console
$ curl -b jar "localhost:5173/api/games?search=hollow%20knight&limit=1"
```
```json
[{
  "id": 4,
  "title": "Hollow Knight",
  "coverUrl": "https://images.igdb.com/igdb/image/upload/t_cover_big/cobfzp.jpg",
  "platforms": ["Linux", "Mac", "Nintendo Switch", "Nintendo Switch 2", "PC (Microsoft Windows)",
                "PlayStation 4", "PlayStation 5", "Wii U", "Xbox One", "Xbox Series X|S"],
  "developers": ["Team Cherry"],
  "genres": ["Adventure", "Platform"],
  "primaryGenre": null,
  "externalId": "14593",
  "source": "igdb",
  "hltbAllStylesHours": 41.82,
  "hltbMainStoryHours": 27.0,
  "hltbMainExtraHours": 41.6,
  "hltbCompletionistHours": 65.59
}]
```

Logging a playthrough is a separate act from cataloguing the game, and a title can be logged more
than once — replays are first-class, not an overwrite.

```console
$ curl -b jar "localhost:5173/api/library?hobby=games"
```
```json
{
  "items": [{
    "mediaId": 14,
    "title": "Celeste",
    "hobby": "games",
    "currentStatus": "InProgress",
    "entryCount": 2,
    "latestRating": null,
    "lastActivity": "2026-08-15T23:47:00+00:00",
    "genres": ["Platform"],
    "primaryGenre": null,
    "lengthHours": 9.5,
    "latestNotePreview": "that B-side nearly broke me"
  }],
  "total": 1, "page": 1, "pageSize": 25
}
```

That game was completed in June and is being replayed now. `currentStatus` reflects the *current*
pass, so it appears under `?status=InProgress` and **not** under `?status=Completed`, even though
a completed entry sits in its history. `latestNotePreview` is the one field that does not follow
that rule: it is the last thing you wrote about the title whichever pass it was during, so a
replay you have not written on yet still carries last year's thought forward.

Timestamps are instants, and the app records days in `America/New_York` — see **Time** in
`docs/data-model.md`. A value sent without an offset is read as that wall-clock moment there, not
as UTC.

## Endpoints

Everything below `/api/auth` needs a session and answers **401** without one — which is where
the `-b jar` above comes from — except a share's reads, which anybody holding its link can make.
Sign in once and spend the cookie, as below.

| | |
|---|---|
| `GET /api/auth/{provider}/start?returnUrl=` | 302 to Google or Discord. A navigation, not a fetch. A sign-in that comes to nothing ends on the sign-in page, at `/signin?refused={provider}` when there is no account for it and sign-up is closed, and at `/signin?unfinished` when it was cancelled or failed |
| `GET /api/auth/me` | who is signed in, `{ id, displayName, seenChange, isAdmin }`, or 200 and a literal `null` — never 401. `seenChange` is the newest entry of the app's changelog the account has seen, by its slug, or null for an account shown nothing yet. `isAdmin` is whether this is the account the app is run for, which is the one Settings shows the sign-up switch |
| `GET /api/auth/sign-up` | whether somebody new can make an account, `{ open }`, and nothing more. Asked by the sign-in page and by a share with nobody signed in |
| `POST /api/auth/logout` | ends the session. POST, so an `<img>` cannot sign you out |
| `GET PUT DELETE /api/sign-up` | the admin's switch for sign-up: see it, open it for one new account or a day, close it. Each answers the state it leaves, `{ open, closesAt, newest }`: when it closes by itself, null while it is closed and null too while the server's own setting holds it open, and the newest account that is not the admin's, `{ displayName, createdAt }`. 403 for anybody but the admin |
| `GET /api/games?search=&limit=` | search IGDB, cache the results, return them ranked. Each game carries its `platforms` in full, sorted by name, and since #32 `platformShortNames`, the same platforms as IGDB shortens them in IGDB's order (a platform it never shortened keeping its full name), empty on a game kept before then until it is next searched or refreshed |
| `GET /api/games/match?line=` | what one line pasted into the queue's box matches: its words searched as `?search=` searches them, with IGDB's other names, the answers cached as a search caches them, and the line held against them. `{ outcome, found, choices }`: `Found` with the title and the search's next best, `Tie` with the tied titles, `NothingClose` with the search's best, or `NotFound` with nothing, three choices at most. A year in brackets at the end, `Resident Evil 4 (2005)`, is never searched for and only breaks a tie. One line every 700ms at most, for everybody at once; 400 for a blank line, and 502 when IGDB is unhappy |
| `GET /api/games/queue` | the games in your queue, in the order they went in, each as `?search=` answers it |
| `PUT /api/games/queue/{mediaId}` | put a game at the bottom of your queue, and not on your board. 204, and a second put is the first, keeping its place; 404 for a media id that is not a game. Adding from the queue is `POST /api/library/{mediaId}`, once a game |
| `DELETE /api/games/queue/{mediaId}` | take a game out of your queue. 204 whether or not it was in it |
| `GET /api/games/discover/{list}?from=` | a page of a Discover list — `new-releases`, `popular-now`, `most-anticipated`, `most-played` or `from-your-ratings` — as `{ titles, next, seeds, because }`, each title already in the catalogue. Send `next` back as `from` for the page after. `seeds` and `because` are null on the four lists that are the same for everybody; on `from-your-ratings`, made from your board, `seeds` counts the titles you finished and rated 8 or more (nought is why it is empty) and `because` maps each title's id to yours that point at it, highest rated first. An unknown list is a 404 |
| `GET /api/games/discover/hidden` | the games you hid from Discover, newest first, as `[{ mediaId, title, coverUrl }]`. Every list already leaves them out |
| `PUT /api/games/discover/hidden/{mediaId}` | hide a game from every Discover list, for you: that one entry, never its series or versions, and never out of a search. 204, and a second hide is the first, keeping its place; 404 for a media id that is not a game |
| `DELETE /api/games/discover/hidden/{mediaId}` | take a hide back: a hidden tile's Undo, and Show again in the list. 204 whether or not it was hidden |
| `GET /api/games/{id}` | one game plus everything you logged against it, when HowLongToBeat was last asked (`hltbCheckedAt`), and its OpenCritic and Steam pages (`openCriticId`, `steamAppId`) |
| `GET /api/games/{mediaId}/reviews` | what OpenCritic's critics and Steam's players say, as `{ openCriticId, steamAppId, openCritic, steam }`: the top critics' score, tier and share who recommend it, unrounded, and Steam's word with its counts. The first ask finds the two pages, Steam's from IGDB and OpenCritic's from Wikidata; each verdict is kept a day under the provider's id. A 200 whichever provider is unhappy, with that half null, and `openCritic` null without a key on the server |
| `PUT /api/games/{mediaId}/opencritic` | pin OpenCritic's number for a game, `{ openCriticId }`, or null to look again. Checked against OpenCritic when the server has a key: a number it does not know is a 400 naming it, and OpenCritic unreachable a 502 |
| `PUT /api/games/{mediaId}/genre` | choose the genre that colours a card, or null for automatic |
| `PUT /api/games/{mediaId}/hltb` | pin a HowLongToBeat entry by hand when the matcher would not guess |
| `POST /api/games/{mediaId}/hltb/refresh` | ask HowLongToBeat about one game again, there and then: its id fetched, or its name matched. 409 naming an id HowLongToBeat no longer has |
| `POST /api/games/refresh` | re-fetch every IGDB title on the board, batched at 500 |
| `POST /api/games/hltb/refresh` | queue the board for HowLongToBeat. Answers 202 straight away, and runs once a day by itself |
| `GET /api/movies?search=&limit=` | search TMDB, cache the results, return them in TMDB's order |
| `GET /api/movies/{id}` | one film plus everything you logged against it |
| `PUT /api/movies/{mediaId}/genre` | choose the genre that colours a card, or null for automatic |
| `POST /api/movies/refresh` | re-fetch every TMDB title on the board. One request per film |
| `GET /api/tv?search=&limit=` | search TMDB for shows, cache the results, return them in TMDB's order |
| `GET /api/tv/{id}` | one show, its seasons, and everything you logged against it |
| `PUT /api/tv/{mediaId}/genre` | choose the genre that colours a card, or null for automatic |
| `POST /api/tv/refresh` | re-fetch every TMDB show on the board. One request per show |
| `GET /api/anime?search=&limit=` | search MAL, cache the results, re-rank them by how many people log each |
| `GET /api/anime/{id}` | one anime and everything you logged against it |
| `PUT /api/anime/{mediaId}/genre` | choose the genre that colours a card, or null for automatic |
| `POST /api/anime/refresh` | re-fetch every MAL title on the board. One request per title |
| `GET POST /api/log-entries` | the journal — paged, filterable by status and title. Each date is a day or, as `startedYear` and `completedYear`, a year kept as a year, never both |
| `GET PUT DELETE /api/log-entries/{id}` | one pass. Deleting it moves its notes to the current pass, and takes them only with the title's last |
| `POST /api/log-entries/{entryId}/notes` | write a note against a pass — an append, never an overwrite. JSON, or a form when it carries pictures |
| `GET PUT DELETE /api/notes/{id}` | one note. Rewriting it does not move its date, and a form rewrite names the pictures it keeps |
| `GET /api/note-pictures/{id}`, and `thumbnail` under it | a picture in one of your notes, or the card's small copy of it. Never rewritten, so the browser keeps it |
| `GET /api/notes/search?q=&hobby=` | your notes on one board with every word of `q` in them, in any order and any case, newest first. Fifty at most, and it says when there were more |
| `GET /api/library?hobby=&status=&year=&sort=&page=&pageSize=` | your collection, or one board column, a page of 100 at most, with the hours its header says over the whole column and the titles each of its counts leaves out. Every sort ends on the newest pass first, so tied titles keep one order from page to page |
| `POST /api/library/{mediaId}` | put a title on your board in a column, dated as a drag into it would date it. An add to Completed can name its finish, `completedYear` or `undated: true`, and `hoursPlayed`. 409 if it is on your board already |
| `POST /api/library/{mediaId}/status` | move a title between columns — what a drag calls. `notFinished: true` puts a finish back on the pass it was made on. A move into Completed can name its finish as an add does, `completedYear` or `undated: true`, and a year before the pass's start is a 400 in the journal's words, *Cannot be earlier than Started.* |
| `DELETE /api/library/{mediaId}` | take a title off the board — every pass of yours against it |
| `PUT /api/library/order` | store one column's manual ranking: the titles sent first, in the order sent, and every other title in the column after them, in the order it had, since a board sends the pages it has loaded or one year |
| `GET /api/library/export?hobby=` | everything on your board, every pass and every note, for the spreadsheet. Not paged |
| `GET /api/stats?hobby=&year=` | a year in numbers: every playthrough finished, your hours against the estimates, what became of what you started, and how long the backlog has waited |
| `GET /api/stats/years?hobby=` | the years there is something to show for |
| `GET /api/account` | what deleting your account would take: each board's titles, every note, and which sign-in it is |
| `DELETE /api/account` | delete your account and everything that is yours, and sign this browser out. The catalogue stays |
| `PUT /api/account/seen-change` | keep `{ slug }` as the newest entry of the app's changelog you have seen, the day it deployed and a name, `2026-12-05-whats-new`. 204, and a 400 for anything not that shape. The app writes it when something new is opened, and on an account's first visit. The server knows nothing of the changelog, which the app ships |
| `GET POST PUT DELETE /api/share?hobby=` | your board's read-only link: see it, make it, change what it shows, stop it |
| `GET /api/shared/{token}`, and `library`, `years`, `upcoming`, `stats`, `stats/years` under it | a share, read with nobody signed in, for the token's owner. Reads only, and every refusal is one 404 |

## Driving it from a shell

To drive the API from a shell, spend a cookie:

```bash
# Sign in once into a jar, then spend it. The redirect chain ends on the board.
curl -c jar -L "localhost:5173/api/auth/google/start?returnUrl=/board" -o /dev/null
curl -b jar "localhost:5173/api/library?hobby=games"
```
