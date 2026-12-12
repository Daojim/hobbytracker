/**
 * The wire shapes, mirroring `backend/src/HobbyTracker.Api/Contracts/` one for one.
 *
 * Names are camelCase because ASP.NET Core serialises them that way; `LogStatus` travels as its
 * exact enum name because `JsonStringEnumConverter` is registered with no naming policy. Keep
 * both halves in step — nothing here is checked against the server at build time.
 */

/**
 * Shared by every hobby on purpose, so cross-hobby views are writable at all.
 *
 * `InProgress` is the wire value. The board column is labelled "Playing"; that is a label and
 * this is the protocol, and the two are not the same string. `OnHold` likewise travels as one
 * word and reads as two.
 */
export type LogStatus = 'Backlog' | 'InProgress' | 'OnHold' | 'Completed' | 'Dropped';

/** `manual` is the default, and the only mode in which dragging to reorder means anything. */
export type LibrarySort = 'manual' | 'added' | 'title' | 'rating' | 'length';

/**
 * How precisely a title's release day is known.
 *
 * **Three states, not two, and the third is `null`.** `Unknown` means a provider was asked and
 * had no date to give; `null` on {@link LibraryItem.releasePrecision} means nobody has asked at
 * all, which reads as *released* and keeps such a title in Backlog. Anything reading a release
 * date must branch on this rather than on the dates being absent — they are absent for both.
 */
export type ReleasePrecision = 'Day' | 'Month' | 'Quarter' | 'Year' | 'Unknown';

/**
 * What the provider says about a title's life, which outranks its date.
 *
 * Mostly null, and mostly invisible: a title the provider calls released is not on the calendar
 * to be labelled. `Cancelled` is the one worth printing — see `releaseNote` in `lib/release.ts`.
 */
export type ReleaseStatus =
  | 'Released'
  | 'Alpha'
  | 'Beta'
  | 'EarlyAccess'
  | 'Offline'
  | 'Cancelled'
  | 'Rumored'
  | 'Delisted';

/** Every list endpoint returns this envelope. Search does not — see `searchGames`. */
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * A board column's answer: a page of its titles, and what its header says about all of them.
 *
 * The hours are the whole column's and the items are one page of it, so a header reads these
 * rather than adding up the cards it was handed. They come with the column, so everything that
 * refreshes a column's cards refreshes its header too.
 */
export interface LibraryPage extends PagedResult<LibraryItem> {
  hours: ColumnHours;
}

/**
 * A year of one hobby, for the Stats page. The API's `StatsDto`, which says why each is what it
 * is: every playthrough rather than every title, and instants rather than days.
 */
export interface Stats {
  /** Every pass finished in the year, oldest first; with no year, every one, undated last. */
  finished: Finish[];
  /** Your hours against the estimates over `finished`, by the column header's rules. */
  hours: ColumnHours;
  /** The passes started in the year, by where each is now. */
  completion: Completion;
  /** Your Backlog column as the board draws it, oldest first. The same for every year. */
  backlog: BacklogTitle[];
}

/** One finished pass. */
export interface Finish {
  mediaId: number;
  /** The name a card leads with. */
  title: string;
  coverUrl: string | null;
  /**
   * An instant. Render it through `lib/time`. Null for a pass finished with its date cleared, and
   * for one whose finish is kept as a year, which {@link completedYear} then carries.
   */
  completedAt: string | null;
  /**
   * The year it was finished in, where that is all anybody remembers (#24). The server sends a
   * year's kept finishes after its dated ones, and the page files them after December.
   */
  completedYear: number | null;
  rating: number | null;
  /** How long this pass took you. */
  hoursPlayed: number | null;
  /** How long the title takes, as its card prints it — `LibraryItem.lengthHours`. */
  lengthHours: number | null;
}

/**
 * What became of the passes started in the year. The share finished is worked out here rather
 * than sent, because none started has no share at all.
 */
export interface Completion {
  finished: number;
  /** Playing and On Hold. */
  going: number;
  dropped: number;
}

/** A title in your Backlog column, and how long it has waited. */
export interface BacklogTitle {
  mediaId: number;
  title: string;
  coverUrl: string | null;
  /** When the pass was made: when this title went on your board, this time round. */
  loggedAt: string;
  /** When it last arrived in Backlog, from the column history. Null when the history does not say. */
  inBacklogSince: string | null;
}

/**
 * How long a column's titles take, and how long you took over the ones you logged hours for.
 * The API's `ColumnHours`, which says why each is what it is.
 *
 * A title with no figure is left out and counted, never added as nought. So a sum is null rather
 * than zero when no title has one, and a header with nothing to say prints nothing.
 */
export interface ColumnHours {
  /** `lengthHours`, the figure each card prints, added up over the titles that have one. */
  length: number | null;
  /** How many titles `length` is over. The rest of the column has no figure. */
  lengthTitles: number;
  /** Your hours, from each title's current pass, over the titles that have both figures. */
  played: number | null;
  /** The lengths of those same titles: what `played` is read against. */
  playedLength: number | null;
  /** How many titles `played` and `playedLength` are over. */
  playedTitles: number;
  /**
   * The titles `length` leaves out, because they have no figure, in the order the column shows
   * them: what *1 with no estimate* opens. Null where a header names no titles, which is a
   * share's and the Stats page's.
   */
  withoutLength: LeftOutTitle[] | null;
  /**
   * The titles the comparison leaves out, because they have a figure and none of your hours:
   * what Completed's *2 without your hours* opens. A title with neither figure is in
   * `withoutLength` alone. Null where `withoutLength` is.
   */
  withoutPlayed: LeftOutTitle[] | null;
}

/** A title a column's header leaves out of one of its figures, as its card names it. */
export interface LeftOutTitle {
  mediaId: number;
  /** The name a card leads with. */
  title: string;
  coverUrl: string | null;
}

/**
 * One page of a Discover list, and where the next one starts.
 *
 * Not a `PagedResult`: a page number can only find its page by multiplying, and two of the lists
 * drop titles after the provider has answered, so page two does not start at the 49th place. The
 * server says where it stopped, and that is all this side ever sends back. See
 * `Contracts/DiscoverListPage.cs`.
 */
/**
 * What a line pasted into the queue's box came to (#32): one title, a tie to choose from, the
 * search's best three when nothing is close, or nothing. `Contracts/PastedLine.cs`.
 */
export type PasteOutcome = 'Found' | 'Tie' | 'NothingClose' | 'NotFound';

/**
 * A pasted line's answer, from `GET /api/games/match`: the outcome, the title found, and the
 * choices, three at most — beside a title found, the search's next best, which *Not this one*
 * offers.
 */
export interface PastedLineDto<T> {
  outcome: PasteOutcome;
  found: T | null;
  choices: T[];
}

export interface DiscoverListPage<T> {
  titles: T[];
  /** The place the next page starts at, sent back as `from`; null when the list has run out. */
  next: number | null;
  /**
   * How many of your titles a list made from your board starts from — for From your ratings,
   * every title whose latest finish you rated 8 or more. **Nought is why such a list is empty**,
   * which the page says in words of its own. Null, or absent, on the four lists that are the same
   * for everybody.
   */
  seeds?: number | null;
  /**
   * Why each title is on a list made from your board: by media id, the titles of yours that point
   * at it, highest rated first and then by name. A map beside the titles rather than a field on
   * each, because a title is the same `Game` every list and search answers with. Null, or absent,
   * on the other four lists.
   */
  because?: Readonly<Record<number, readonly RatedTitle[]>> | null;
}

/**
 * A game you hid from Discover, as the list of them draws it: a cover and a name a row, the newest
 * hide first. See `Contracts/HiddenTitleDto.cs`.
 */
export interface HiddenTitle {
  mediaId: number;
  /** The name its tile leads with. */
  title: string;
  coverUrl: string | null;
}

/** One of your titles and what you rated its latest finish, as a tile on From your ratings names it. */
export interface RatedTitle {
  /** The name its card leads with. */
  title: string;
  rating: number;
}

/**
 * One title in the collection — a title something has been logged against, which is not the same
 * as a title in the catalog. Searching IGDB stores every result, so most of `media` is metadata
 * for games nobody ever recorded anything about.
 */
export interface LibraryItem {
  mediaId: number;
  /**
   * The name on the card's heading, which is **not always `media.title`**.
   *
   * For three hobbies it is exactly that. For anime it is MAL's English title where there is
   * one and the romaji title where there is not — the name a person here calls the thing leads,
   * and the one MAL matched on goes to {@link subtitle}. The server decides it, in the two
   * projections and the title sort; nothing on the client picks between the two names for a
   * board row.
   */
  title: string;
  /**
   * A second line under the title on a card, for a hobby whose titles have two names.
   *
   * Anime is why it exists: MAL states a romaji title and, often but not always, an English
   * one. The English one is the heading and this is the romaji — which is what a MAL search
   * matches on, and so what you would type to find the thing again.
   *
   * Named for what it is on the row rather than for what anime means by it — the next hobby to
   * want one may not mean romaji by it. Null for every other hobby and null for an anime MAL
   * has only one name for, which land in the same place for different reasons: the card renders
   * nothing rather than an empty line for both.
   */
  subtitle: string | null;
  coverUrl: string | null;
  hobby: string;
  /** From the most recent entry: a replay under way beats an old completion. */
  currentStatus: LogStatus;
  /** More than one means replays. */
  entryCount: number;
  latestRating: number | null;
  /**
   * An instant, or null. Render it through `lib/time`, never `new Date(...).getFullYear()`. Null
   * where the date is kept as a year, which {@link lastActivityYear} then carries.
   */
  lastActivity: string | null;
  /**
   * The same date where it is kept as a year (#24): the finish's, or the start's when there is no
   * finish of either kind. Null whenever {@link lastActivity} is not, so a card is handed a day or
   * a year and never chooses. `formatPassDate` in `lib/passDate.ts` reads the pair.
   */
  lastActivityYear: number | null;
  /**
   * When the current pass finished, and null when it has no finish — which a Completed pass can,
   * once its finish date is cleared by hand. Apart from `lastActivity`, which falls back to the
   * start: the question a card asks before leaving Completed names the finish itself.
   */
  completedAt: string | null;
  /** The finish where it is kept as a year, and then `completedAt` is null. */
  completedYear: number | null;
  /** The title's genres, from whichever source its hobby uses. Null when the hobby has none. */
  genres: string[] | null;
  /** The chosen genre, or null to use the automatic pick. See src/hobbies/. */
  primaryGenre: string | null;
  /**
   * How long this title takes, in hours — the one number a card has room for.
   *
   * What that means is the hobby's: HowLongToBeat's headline figure for a game, the runtime for
   * a film. `sort=length` orders on this same field, so a column always agrees with its cards.
   * Formatting is per hobby — `~41.82 h` for a game, `1 h 52 m` for a film, recovered with
   * `Math.round(hours * 60)`.
   *
   * Null for a row whose hobby has nothing to say, for a game nothing has matched, and for one
   * matched before the number was fetched at all.
   */
  lengthHours: number | null;
  /**
   * Whether HowLongToBeat has yet to be asked about this title at all.
   *
   * Adding a title replies before the lookup has even begun — nothing a person does waits on
   * HowLongToBeat — so this is what lets the board tell "no estimate, and one may still arrive"
   * from "no estimate, and none is coming", and look again only while the first is true.
   *
   * The server reads it off `hltb_checked_at`, which is stamped on a refusal as well as on a
   * match. That is the whole of what makes waiting on it safe: a title HowLongToBeat has never
   * heard of stops being pending with nothing to show, where waiting on the hours would wait
   * for ever. Always false for a row that is not a game.
   */
  hltbPending: boolean;
  /**
   * Where you are, straight off the current pass like every other field on this row except the
   * note preview.
   *
   * Null for games and films, and the card does not decide that from the nulls — it asks the
   * hobby whether it formats progress at all. A game whose pass somehow carried a season still
   * prints nothing, which is the right way round: the hobby says what it has.
   */
  seasonNumber: number | null;
  episodeNumber: number | null;

  /**
   * The window a publisher announced, as `YYYY-MM-DD` days rather than instants — and that is
   * the distinction to hold on to.
   *
   * A release date belongs to no timezone, so it must never be run through `lib/time.ts`:
   * `new Date('2026-09-26')` parses as midnight **UTC** and renders here as the 25th. Everything
   * that reads these lives in `lib/release.ts`, which reads the parts out of the string.
   *
   * **Read `releasePrecision`, never the dates, to decide what to show.** It is three-valued:
   * `null` is a title nobody has asked a provider about, `'Unknown'` is one the provider had no
   * date for, and the two mean different things while looking identical from the dates alone.
   * The first reads as *released* and is why a board that predates this feature is untouched.
   */
  releaseDate: string | null;
  releaseEnd: string | null;
  releasePrecision: ReleasePrecision | null;

  /**
   * What the provider says about the title's life, which outranks its date.
   *
   * Almost always null and almost always invisible — a title the provider calls released is not
   * on the calendar to be labelled. `'Cancelled'` is the one worth printing.
   */
  releaseStatus: ReleaseStatus | null;

  /**
   * The opening of the most recent thing you wrote about this title, cut by the server. The
   * whole of it lives in the drawer; this is a preview and is named so.
   *
   * The latest across *every* pass of yours, unlike everything else on this row — a replay you
   * have not written on yet still carries forward what you said the first time round.
   *
   * **Empty, not null, when the newest note is a picture alone.** Null is no note at all, and a
   * card reads it to know whether *Remove from board* takes notes with it.
   */
  latestNotePreview: string | null;

  /** The newest note's first picture, which the card draws from its thumbnail. */
  latestNotePicture: NotePicture | null;

  /** How many pictures the newest note has, which a screen reader hears for the thumbnail. */
  latestNotePictures: number;
}

export interface Game {
  id: number;
  title: string;
  coverUrl: string | null;
  platforms: string[];
  /**
   * The same platforms as IGDB shortens them, in IGDB's order: PS3, PS4, PC. What the queue's
   * lines and rows name a game's platforms with (#32). Empty on a game kept before they were.
   */
  platformShortNames: string[];
  developers: string[];
  genres: string[];
  /** The chosen genre, or null to use the automatic pick. See src/hobbies/. */
  primaryGenre: string | null;
  externalId: string | null;
  source: string;
  /**
   * HowLongToBeat's headline figure and its three tiers, in hours. Any can be null on its own —
   * an obscure title often has a main-story time and nothing else — and all four are null for a
   * title nothing has matched confidently.
   *
   * The headline is fetched, not averaged: on the real site it is a separate statistic over
   * every submission, and the mean of the three tiers is a different number HLTB also publishes.
   */
  hltbAllStylesHours: number | null;
  hltbMainStoryHours: number | null;
  hltbMainExtraHours: number | null;
  hltbCompletionistHours: number | null;

  /**
   * The window IGDB announced, and whether it says the game is out.
   *
   * `released` is the server's answer to the same question the board partitions Backlog on, sent
   * rather than derived here: a second copy of that rule on the client is free to disagree, and
   * the visible symptom would be a search tile offering to add a title to the calendar that then
   * lands in Backlog.
   *
   * `releasePrecision` is three-valued — see {@link ReleasePrecision}. Read it, never the dates:
   * both are null for a title nobody has asked IGDB about and for one IGDB calls TBD, and those
   * are different claims.
   */
  released: boolean;
  releaseDate: string | null;
  releasePrecision: ReleasePrecision | null;
}

export interface GameDetail extends Game {
  hltbId: number | null;

  /**
   * When HowLongToBeat was last asked about it, whatever it answered — an instant — or null for
   * a title nobody has asked about yet. A game matched before its release has an id and no
   * figures, and this is what says how long ago that was.
   */
  hltbCheckedAt: string | null;

  /**
   * OpenCritic's number for the game, found through Wikidata or pinned in the journal, or null
   * for none yet. The journal's box holds it and its link is built from it, so both are there the
   * moment the journal opens, while what OpenCritic says is still being asked.
   */
  openCriticId: number | null;

  /** The game's Steam store page, or null for none — and then the journal has no Steam row. */
  steamAppId: number | null;
  logEntries: LogEntry[];
}

/**
 * What OpenCritic's critics and Steam's players say about a game, and which page each was read
 * from — `GET /api/games/{id}/reviews`, asked when the journal opens.
 *
 * **The ids come with the verdicts**, though the journal's read carries them too: the first time a
 * journal asks, this is what finds them, so an answer naming other pages than the read is how the
 * drawer learns the read is out of date. A page with no verdict is a link alone — OpenCritic
 * without a key on the server, or a provider that could not be read that day.
 */
export interface GameReviews {
  openCriticId: number | null;
  steamAppId: number | null;
  openCritic: OpenCriticVerdict | null;
  steam: SteamVerdict | null;
}

/**
 * OpenCritic's verdict, unrounded: the words are the hobby's to write. A null score is OpenCritic
 * having none yet, which the journal says as *Not out yet* or *Too few reviews*.
 */
export interface OpenCriticVerdict {
  topCriticScore: number | null;
  /** Mighty, Strong, Fair or Weak, or null with no score. */
  tier: string | null;
  /** The share of critics who recommend it, or null with too few reviews for one. */
  percentRecommended: number | null;
}

/** Steam's verdict, as its store page shows an English reader: its word, and the counts behind it. */
export interface SteamVerdict {
  /** Steam's own word: *Very Positive*, or *No user reviews* for a game not out. */
  summary: string;
  positive: number;
  /** Nought for a game nobody has reviewed. */
  total: number;
}

/**
 * A film, as `/api/movies` answers one. `Game`'s sibling rather than its generalisation: what a
 * film is and what a game is genuinely differ, and one shape carrying both would be the
 * mostly-null swamp the schema refused when it chose Table-Per-Type.
 */
export interface Movie {
  id: number;
  title: string;
  coverUrl: string | null;
  releaseYear: number | null;
  /**
   * Minutes. Null for a film TMDB has no runtime for — and null on a title only ever searched
   * for, because TMDB's search endpoint does not carry it. It arrives when the film is added.
   */
  runtimeMinutes: number | null;
  genres: string[];
  /** The chosen genre, or null to use the automatic pick. See src/hobbies/. */
  primaryGenre: string | null;
  /** The byline under the drawer's title. Plural because films are co-directed. */
  directors: string[];
  externalId: string | null;
  source: string;
}

export interface MovieDetail extends Movie {
  logEntries: LogEntry[];
}

export interface TvShow {
  id: number;
  title: string;
  coverUrl: string | null;
  /** The year it first aired. The one thing here that search does carry. */
  firstAirYear: number | null;
  /**
   * The year it last aired, or null for a show still running.
   *
   * Null is meaningful and is not missing data: the drawer reads the pair as `2022–` rather
   * than inventing an end, and a run inside one year reads as that year once.
   */
  lastAirYear: number | null;
  /**
   * TMDB's own word for where the show stands — Returning Series, Ended, Canceled, In
   * Production, Planned, Pilot. Theirs to change, so it is carried verbatim and made readable
   * here, exactly as a runtime in minutes is.
   *
   * `airStatus` and never `status`: `LogEntry.status` is where *you* are on a title, and two
   * fields of that name a few lines apart is a mistake waiting for whoever types the shorter
   * one out of habit. The column is named the same way for the same reason.
   */
  airStatus: string | null;
  numberOfSeasons: number | null;
  /** Across the whole run. `TvSeason.episodeCount` is a different number about one season. */
  numberOfEpisodes: number | null;
  /**
   * How long one episode runs, in minutes. Null for a show nobody has timed — never nought,
   * which is what a check constraint on the column is there to keep true.
   */
  episodeRuntimeMinutes: number | null;
  genres: string[];
  /** The chosen genre, or null to use the automatic pick. See src/hobbies/. */
  primaryGenre: string | null;
  /** The byline under the drawer's title. Plural because shows are co-created, and routinely
   * empty: TMDB carries no creator for most documentaries and most non-US productions. */
  creators: string[];
  externalId: string | null;
  source: string;
}

/** One season, as the journal's two dropdowns need it. Season 0 is Specials and is real. */
export interface TvSeason {
  seasonNumber: number;
  /** TMDB's name for it, or null — in which case the client names it from the number. */
  name: string | null;
  episodeCount: number;
}

export interface TvShowDetail extends TvShow {
  /**
   * Every season, lowest number first so Specials leads.
   *
   * The addition a film has no counterpart for, and the reason the drawer reaches this endpoint
   * rather than reading the board row: the season dropdown is built from this list, and the
   * episode dropdown's length comes from whichever entry is chosen.
   */
  seasons: TvSeason[];
  logEntries: LogEntry[];
}

/**
 * One anime, from MAL.
 *
 * The one shape here that is complete straight out of a search: MAL's search and detail
 * endpoints take the same `fields` and answer with the same node, where TMDB's `/search/*`
 * carries neither runtimes nor genre names. So there is nothing filled in later, and nothing
 * on this type that only the detail call knows.
 */
export interface Anime {
  id: number;
  /**
   * The romaji title — `Sousou no Frieren`. What MAL's own search matches on, and therefore
   * what `media.title` holds and what a catalogue endpoint answers with.
   *
   * It is **not** what leads a card or the drawer's heading; {@link englishTitle} is, where
   * there is one. This is the line under it.
   */
  title: string;
  /**
   * The English title, and **null is the ordinary case rather than a gap**: plenty of anime
   * have no official English title at all.
   *
   * It leads wherever a person reads a title — the card's heading, the drawer's, the search
   * tile — with {@link title} underneath, and reaches the board row as `LibraryItem.title`
   * already chosen. Null falls back to {@link title}, so nothing anywhere renders empty.
   */
  englishTitle: string | null;
  coverUrl: string | null;
  /** MAL's own word for the shape of it: `tv`, `movie`, `ova`, `ona`, `special`. */
  mediaType: string | null;
  /**
   * How many episodes the cour has, or null for one nobody has counted — never nought, which
   * is what MAL answers for an entry that has not aired and what a check constraint on the
   * column keeps out.
   *
   * It is also what the journal's episode control is sized from, where a show reads a chosen
   * season's count. A cour is its own MAL entry, so there is no season to choose.
   */
  episodeCount: number | null;
  /**
   * One episode in **seconds**, which is MAL's own unit carried through untouched — the client
   * divides it for display, exactly as it recovers a film's runtime from hours.
   */
  episodeRuntimeSeconds: number | null;
  /** Which cour it began in — `fall`, with {@link startYear} beside it. */
  startSeason: string | null;
  startYear: number | null;
  /**
   * `finished_airing`, `currently_airing`, `not_yet_aired`. MAL's vocabulary, made readable
   * here — and `airStatus` rather than `status` for `TvShow.airStatus`'s reason exactly.
   */
  airStatus: string | null;
  /** What it was adapted from: `manga`, `light_novel`, `original`. */
  sourceMaterial: string | null;
  genres: string[];
  /** The chosen genre, or null to use the automatic pick. See src/hobbies/. */
  primaryGenre: string | null;
  /** Who animated it. The byline under the drawer's title. */
  studios: string[];
  /** MAL's mean user score, out of ten — the same scale a pass's own rating uses. */
  meanScore: number | null;
  externalId: string | null;
  source: string;
}

/**
 * One anime and every pass against it.
 *
 * **No seasons list, and that absence is the decision.** A cour is its own MAL entry, so the
 * drawer's episode control is sized from {@link Anime.episodeCount} directly and there is
 * nothing to choose a season from.
 */
export interface AnimeDetail extends Anime {
  logEntries: LogEntry[];
}

/**
 * One thing written down during a pass. Several per pass is the point: this replaced a single
 * text field, where writing a second thought destroyed the first.
 */
export interface Note {
  id: number;
  logEntryId: number;
  /** The words. Empty, never null, on a note that is a picture alone. */
  body: string;
  /** An instant. Stamped when you wrote it, and rewriting the body does not move it. */
  writtenAt: string;
  /** Its pictures in their order, four at most. The bytes are read one at a time; see `pictureUrl`. */
  pictures: NotePicture[];
}

/**
 * A picture in a note: which one, and its size in pixels, which it is drawn at before it
 * arrives so that nothing below it moves when it does.
 */
export interface NotePicture {
  id: number;
  width: number;
  height: number;
}

/**
 * A note a search of your notes found: the note, and what the board shows it under — the title
 * as its card names it — and opens, that title's journal.
 */
export interface NoteMatch {
  id: number;
  logEntryId: number;
  mediaId: number;
  /** The name a card leads with, which for anime is MAL's English one where there is one. */
  title: string;
  /** The card's second name, the romaji under an English anime title. Null for every other. */
  subtitle: string | null;
  coverUrl: string | null;
  /** The whole note. Which part of it a result shows is `snippetOf`'s to decide. */
  body: string;
  /** An instant, as on {@link Note}. */
  writtenAt: string;
}

/**
 * The notes on one board with every word of a search in them, newest first and flat. The board
 * groups them under their titles, in this order.
 */
export interface NoteSearchResult {
  /** At most fifty, the most recent. */
  notes: NoteMatch[];
  /** Whether there were more than fifty. */
  more: boolean;
}

export interface LogEntry {
  id: number;
  mediaId: number;
  mediaTitle: string;
  status: LogStatus;
  rating: number | null;
  /** Everything written during this pass, newest first. */
  notes: Note[];
  /** What it was played on. Free text: IGDB names the platforms, but its list is not the record. */
  platform: string | null;
  /** How long this pass took you, in hours. Null until recorded. */
  hoursPlayed: number | null;
  /** Instants. A value sent without an offset is read as Eastern by the server. */
  startedAt: string | null;
  completedAt: string | null;
  /**
   * The year a date is kept as, when that is all anybody remembers (#24) — and then its instant
   * is null. A date is a day or a year, never both. **Never run through `lib/time.ts`**: a kept
   * year was never an instant, and belongs to no zone. `lib/passDate.ts` reads a pass's date
   * whichever kind it is.
   */
  startedYear: number | null;
  completedYear: number | null;
  /**
   * Where you are in a show, on the pass rather than on the title — so a rewatch begins again,
   * as a replay does. Null for the hobbies with no such idea, and an episode never travels
   * without its season: the API refuses that pair, and so does the form.
   */
  seasonNumber: number | null;
  episodeNumber: number | null;
  /** When the entry was written. Server-stamped, and not accepted on the way in. */
  loggedAt: string;
}

/**
 * One title on your board as the spreadsheet export reads it: what the catalogue says about it,
 * and every pass of yours with every note. The API's `ExportTitleDto`, which says why each is
 * there.
 *
 * Facts rather than words — the column a status is called, the genre a title is painted as, what
 * a release window reads as and which day an instant fell on here are all worked out on this
 * side, by the code that says each of them on the board.
 */
export interface ExportTitle {
  mediaId: number;
  /** The name a card leads with. */
  title: string;
  genres: string[] | null;
  /** The genre you chose for it, or null for the automatic pick. */
  primaryGenre: string | null;
  /** A game's developers. Null for a title of a hobby with no such idea. */
  developers: string[] | null;
  /** A day, never an instant. Read with `releasePrecision`, where null means nobody has asked. */
  releaseDate: string | null;
  releasePrecision: ReleasePrecision | null;
  hltbMainStoryHours: number | null;
  hltbMainExtraHours: number | null;
  hltbCompletionistHours: number | null;
  hltbAllStylesHours: number | null;
  hltbId: number | null;
  /**
   * Every pass of yours, newest first — `logged_at DESC, id DESC`, the rule the board decides
   * "current" by, so the first is the one the card shows. Taken as given rather than re-sorted.
   */
  passes: LogEntry[];
}

/** Note the absence of `loggedAt`: it is the server's to decide, not a caller's to claim. */
export interface CreateLogEntry {
  mediaId: number;
  status: LogStatus;
  rating?: number | null;
  platform?: string | null;
  hoursPlayed?: number | null;
  startedAt?: string | null;
  completedAt?: string | null;
  /** A date kept as a year (#24), beside a null instant. PUT clears one it is not sent. */
  startedYear?: number | null;
  completedYear?: number | null;
  seasonNumber?: number | null;
  episodeNumber?: number | null;
}

/** PUT, so anything left out is *cleared* rather than left alone. */
export type UpdateLogEntry = Omit<CreateLogEntry, 'mediaId'>;

export interface ReorderColumn {
  hobby: string;
  status: LogStatus;
  /** The whole column, top first. Ids that have since moved out are ignored, not rejected. */
  mediaIds: number[];
}

/**
 * Who is signed in.
 *
 * A name for the header and an id to tell one session from another, and deliberately not the
 * email or the provider: nothing displays either yet, and a contract carrying a field nothing
 * reads is a promise somebody has to keep later for no reason.
 */
export interface Me {
  id: number;
  displayName: string;

  /**
   * The newest entry of the app's changelog this account has seen, by its slug (#36), or null
   * for an account the app has shown nothing yet. What comes after it in `news/changelog.ts` is
   * what is new to this account.
   */
  seenChange: string | null;

  /**
   * Whether this is the account the app is run for, which is the one Settings shows its sign-up
   * switch to. It opens nothing by itself: the routes behind the switch ask the account.
   */
  isAdmin: boolean;
}

/**
 * Sign-up, as the admin's switch in Settings shows it: `GET /api/sign-up`, and what each press on
 * it answers.
 */
export interface SignUp {
  /** Whether somebody new can make an account now. */
  open: boolean;

  /**
   * When it closes by itself, unless the next new account closes it first. Null while it is
   * closed, and null too while the server's own setting holds it open, which no press can change.
   */
  closesAt: string | null;

  /** The newest account that is not yours, or null when there is no other. */
  newest: { displayName: string; createdAt: string } | null;
}

/**
 * What deleting your account would take with it: `GET /api/account`.
 *
 * Facts, which `account/warning.ts` puts into words — the hobbies' own words for a title, from
 * `hobbies/`. The provider rides here and not on {@link Me}, because the warning is the one
 * thing that reads it.
 */
export interface Account {
  /** The providers this account signs in with, in the order they were linked: `google`. */
  signedInWith: string[];
  /** Every board with anything on it, in the nav's order. An empty board is left out. */
  boards: BoardTitles[];
  /** Every note on every board. */
  notes: number;
  /** Every picture in those notes, counted apart from them. */
  pictures: number;
}

/** How many titles one board holds: each title once, however many passes it has had. */
export interface BoardTitles {
  hobby: string;
  titles: number;
}

/**
 * Something a share can show besides Backlog, which every share shows: four columns, by their
 * `LogStatus` names, then the calendar and the Stats page. A share stores the parts it shows, so a
 * part added to the app later is off every existing share until its owner ticks it.
 */
export type SharePart = 'InProgress' | 'OnHold' | 'Completed' | 'Dropped' | 'Upcoming' | 'Stats';

/**
 * Your board's share link, as Settings shows it: `GET /api/share?hobby=`. The address is built
 * here rather than sent, because only the browser knows which origin it is on.
 */
export interface Share {
  token: string;
  parts: SharePart[];
  showsName: boolean;
}

/**
 * A share, as anybody holding its link reads it: `GET /api/shared/{token}`. `name` is null unless
 * the owner ticked it, and no other route of a share carries it.
 */
export interface SharedBoard {
  hobby: string;
  parts: SharePart[];
  name: string | null;
}
