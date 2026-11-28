import type {
  DiscoverListPage,
  GameReviews,
  HiddenTitle,
  LogEntry,
  LogStatus,
  OpenCriticVerdict,
  PasteOutcome,
  ReleasePrecision,
  SteamVerdict,
} from '../api/types';
import type { HltbEstimates } from '../journal/fields';
import type { Voiced } from '../lib/voice';
import type { Hobby } from '../shell/hobbies';

/**
 * What one hobby is, everywhere the app has to say something a person reads.
 *
 * The axis this splits on is the one `docs/` already splits on: the board, the journal and the
 * auth stack are the platform and know nothing about games or films; this directory is the
 * hobby. `docs/games-igdb.md` is the shape `docs/movies-tmdb.md` took, and `games.ts` is the
 * shape `movies.ts` took.
 *
 * It arrived with two implementations rather than one. A registry written while there was only
 * games would have been a guess about what varies; written now, every field below is something
 * that demonstrably does.
 */
export interface HobbyDefinition {
  slug: Hobby;

  /**
   * What a person calls each column. `InProgress` is the protocol and "Playing" is a label, and
   * the two are not the same string — a film in a column called Playing is the first thing
   * anybody would notice. There is exactly one of these per hobby now, where the board and the
   * drawer used to keep a copy each.
   */
  columnLabel: Record<LogStatus, string>;

  /** The sort control's word for `sort=length`. */
  lengthLabel: string;

  /**
   * A card's length badge, built from `LibraryItem.lengthHours`.
   *
   * The field is shared and the reading is not: a game's is an estimate of how long it takes
   * anyone, written `~41.82 h` with the tilde doing real work, and a film's is an exact runtime
   * written `1 h 52 m`.
   */
  formatLength(hours: number): string;

  /** How that badge reads aloud, which a bare number cannot do. */
  describeLength(hours: number): string;

  /** How a card counts more than one pass: playthroughs, viewings. */
  countPasses(count: number): string;

  /**
   * What a tile's ✓ asks before a title goes straight to the finished column (#24): *When did you
   * finish it?* The answer is a year, today, or that nobody remembers, so a game finished in 2019
   * is not stamped with this evening.
   *
   * The hobby's own verb, round three's pick at the #24 workshop: a film is watched, and a game, a
   * show and an anime are finished. A word here rather than a branch on the slug anywhere.
   */
  whenFinished: string;

  /**
   * What one of this board's titles is called, by how many: `game`, `games`. The word alone,
   * because whoever counts decides how the number is written — the account's warning keeps
   * each number on the same line as its word.
   */
  titleNoun(count: number): string;

  /**
   * How the remove confirmation names what it would take with it. `hasNotes` is whether any pass
   * carries a note, which is all a card knows: with one pass it decides whether the notes are
   * mentioned, and several passes always say *and their notes*.
   */
  describeRemoval(title: string, entryCount: number, hasNotes: boolean): string;

  /**
   * Which genre stands for a title, and what colour that is. One ordered list doing both jobs —
   * see {@link Genre}.
   */
  genres: readonly Genre[];

  search: {
    /** The box's accessible name. */
    label: string;
    placeholder: string;
    run(term: string): Promise<SearchHit[]>;
  };

  journal: JournalSection;

  /**
   * How this hobby says where you are *inside* a title, or null for one with no such idea.
   *
   * One nullable block carrying both halves, exactly as {@link TitleDetail.hltb} carries its
   * four figures and its id: they are one fact, and a hobby that wired the badge without the
   * spoken form would give a screen reader "S3 E7" to read out letter by letter.
   *
   * Paired with {@link PassFields.progress}, which is true if and only if this is not null —
   * the `setHltbId` and `hltb` rule, and `journal.test.ts` pins it. Wiring the control without
   * this puts a value on a pass nothing can display; wiring this without the control promises
   * a badge no pass can reach.
   */
  progress: {
    /** What a card prints beside the rating: `S3 E7`. Null when there is nothing to say. */
    format(season: number | null, episode: number | null): string | null;

    /** How that reads aloud, which `S3 E7` cannot do on its own. */
    describe(season: number | null, episode: number | null): string;
  } | null;

  /**
   * Whether this hobby's board carries a calendar of what has not come out yet, and the words on
   * it. Null for a hobby with no such idea.
   *
   * **Only games sets it, and that is a fact about providers rather than about hobbies.** Films
   * and shows have release dates too; TMDB simply is not asked for them yet. So this says what
   * the board *renders*, and nothing more — the server decides which titles are on the calendar
   * by whether anything has filled their release columns, which for every other hobby is never.
   * There is no branch on the slug here or anywhere, and turning a hobby on is one entry in this
   * block plus the provider work that fills the columns.
   *
   * **Those two halves are one commit.** Filling a hobby's release columns without this set
   * would take its unreleased titles out of Backlog with nowhere to show them; setting this
   * without filling them renders a section that is always empty.
   */
  releases: {
    /** The section's heading, under the grid. */
    heading: string;

    /**
     * What a tile's add says for a title that is not out yet — the one add still written in
     * words, because it is the one whose destination is not a column.
     */
    addAction: string;

    /** How that button reads aloud, which two words on their own cannot. */
    describeAdd(title: string): string;

    /** The heading over the titles nobody has announced a date for. */
    noDateHeading: string;

    /** What the section says when there is nothing waiting: on your board, and on a share. */
    empty: Voiced<string>;

    /** The badge a card wears for a title that came out in the last few weeks. */
    newBadge: string;
  } | null;

  /**
   * Your queue (#32): titles waiting to go on the board, put there from a tile or found from a
   * pasted list, and added a selection at a time. Null for a hobby with no queue yet: no page, no
   * part on a tile and no line under the search box.
   *
   * **Only games sets it**, the rule that a feature reaches the games board first. A pasted line
   * is matched through the hobby's own provider on the server, so films would follow with TMDB's
   * by filling this in.
   */
  queue: QueueDefinition | null;

  /**
   * The Discover page: lists of what the provider would show somebody who has not typed
   * anything, offered from under an empty search box. Null for a hobby with no such page.
   *
   * **Only games sets it, and that is a fact about providers rather than about hobbies** — the
   * {@link releases} rule again. TMDB has trending and popular lists and MAL has rankings; nothing
   * asks them yet. The page names no hobby, so turning one on is this block plus the provider
   * method behind `GET /api/<hobby>/discover/<slug>`.
   */
  discover: {
    /** The page's heading, under the app's own. */
    heading: string;

    /** The line under an empty search box, and the words of the link inside it. */
    invitation: { prompt: string; link: string };

    /** The lists, in tab order. The page opens on the first. */
    lists: readonly DiscoverList[];

    /**
     * The games you hid from the page (#23): the list of them, a hide, and taking one back, each
     * by the media id a tile carries. The server leaves a hidden game off every list; the page
     * keeps one hidden on this visit in its place, as a card with Undo, until it is left.
     */
    hidden: {
      list(): Promise<HiddenTitle[]>;
      hide(mediaId: number): Promise<void>;
      show(mediaId: number): Promise<void>;
    };
  } | null;

  /**
   * The Stats page's words, or null for a hobby whose board has no Stats page yet — which also
   * takes the board's way in to it away.
   *
   * **Only games sets it, and that is the user's call rather than a fact about the data** — the
   * {@link columnHours} rule. The API answers stats for every hobby and has no idea which board is
   * asking. What was decided on 1 October 2026 was to build each feature on the games board first.
   */
  stats: {
    /** What the page counts, by how many: `game`, `games`. */
    noun(count: number): string;

    /**
     * Whose figures your hours are set against, by name: `HowLongToBeat`. The comparison also
     * needs {@link PassFields.hoursPlayed} and {@link columnHours}' words, the column header's
     * rule, so a hobby whose pass records no hours never compares, whatever it says here.
     */
    against: string;
  } | null;

  /**
   * What a column's header says about how long its titles take, or null for a hobby whose board
   * does not say yet.
   *
   * **Only games sets it, and that is the user's call rather than a fact about the data.** Every
   * hobby's cards carry a length and the API adds up every column's. What was decided on
   * 1 October 2026 was to build it on the games board first. The wording proposed for the other
   * three is in `docs/plans/games-board-next.md`, and turning one on is this block in its file.
   *
   * Completed's comparison is the pass's to allow rather than this block's: it needs
   * {@link PassFields.hoursPlayed}, so a hobby whose pass records no hours never reaches
   * `compared`, whatever it says here.
   */
  columnHours: {
    /** The column's titles added up: `~1,034 h to beat`. */
    total(hours: number): string;

    /** How that reads aloud, which a tilde and a letter cannot. */
    describeTotal(hours: number): string;

    /** Your hours against the estimate, on Completed: `90 h played vs ~94 h to beat`. */
    compared(played: number, length: number): string;

    /**
     * How that reads aloud — to you, *You played 90 hours*, and on a share, where the person
     * listening did not play anything, *90 hours played*.
     */
    describeCompared: Voiced<(played: number, length: number) => string>;

    /** How many titles a comparison is over: `over 7 games`. */
    over(titles: number): string;

    /**
     * The titles a comparison leaves out for having no hours logged: `2 without your hours`, and
     * on a share `2 without hours logged`.
     */
    withoutPlayed: Voiced<(titles: number) => string>;

    /** The titles any figure leaves out for having no length: `1 with no estimate`. */
    withoutLength(titles: number): string;
  } | null;

  /**
   * The spreadsheet a board downloads from Settings, in this hobby's words, or null for a hobby
   * whose board does not offer one yet — which also takes the row out of Settings.
   *
   * **Only games sets it, and that is the user's call rather than a fact about the data** — the
   * {@link stats} rule. The API answers the export for every hobby and has no idea which board is
   * asking. What was decided on 1 October 2026 was to build each feature on the games board first.
   *
   * Words only. Which columns the sheets have follows what the hobby already says about itself:
   * hours and a platform where {@link PassFields} has them, and HowLongToBeat's figures and link
   * where {@link JournalSection.setHltbId} says it has something to correct. So a films block
   * would bring films' words and none of a game's columns, with no condition added anywhere.
   */
  export: {
    /** What the file holds, under the row that downloads it. */
    holds: string;

    /** The three sheets, each named for what it has a row per: `Games`, `Playthroughs`, `Notes`. */
    sheets: { titles: string; passes: string; notes: string };

    /** One pass, as the column that numbers a title's passes: `Playthrough`. */
    pass: string;
  } | null;

  /**
   * A read-only link to this board, and the words only a share says, or null for a board that
   * cannot be shared yet — which also takes the Sharing group out of its Settings.
   *
   * **Only games sets it, and that is the user's call rather than a fact about the data** — the
   * {@link stats} rule. The API makes and answers a share of any board. What was decided on
   * 1 October 2026 was to build each feature on the games board first.
   *
   * The phrases a share says *in place of* the board's are not here: those are {@link Voiced}
   * pairs beside the board's own, so the two are read against each other.
   */
  share: {
    /** A shared board's heading: `Jimmy Dao’s games` with the name ticked, `Games` without. */
    heading(name: string | null): string;

    /** What the dialog says sharing does, in this board's word for what is on it. */
    explains: string;

    /** The data credits at a share's foot — in Settings on your board, which a visitor has not got. */
    credits: string;
  } | null;

  /**
   * "What should I play next?": a picker over the Backlog column, reached from its header, or
   * null for a board that does not offer one yet — which also takes the way in off the board.
   *
   * **Only games sets it, and that is the user's call rather than a fact about the data** — the
   * {@link stats} rule. Every board has a Backlog with lengths and genres on its rows. What was
   * decided on 1 October 2026 was to build each feature on the games board first, and a films
   * board would ask what to watch.
   *
   * The bands are the hobby's because the length is: a game's is HowLongToBeat's estimate, where
   * a film's would be a runtime nobody counts in weekends.
   */
  picker: {
    /**
     * The panel's heading, and the description and tooltip of *Pick*, the button in Backlog's
     * header that opens it.
     */
    question: string;

    /** What moves a pick to the column a title is under way in: `Start playing`. */
    start: string;

    /** How long you want to play, shortest first. See {@link LengthBand}. */
    bands: readonly LengthBand[];

    /** What a pick says where its length would be, when it has none: `no estimate`. */
    noLength: string;

    /** The titles a band leaves out for having no length: `1 with no estimate`. */
    withoutLength(titles: number): string;
  } | null;
}

/**
 * One answer to "how long do you want to play?": a band of the length a card prints, in hours.
 *
 * **From `min` up to, but not including, `max`**, so each band starts where the one before it
 * stops and a title is in exactly one. A missing `min` is nought and a missing `max` is no end. A
 * title with no length is in no band: it is under *Any* alone, by the column header's rule that
 * a title with no figure is counted rather than treated as short.
 */
export interface LengthBand {
  /** The chip: `A weekend`. */
  label: string;

  /** Where it stops, under the label: `5–20 h`. */
  range: string;

  min?: number;
  max?: number;
}

/**
 * One list on the Discover page.
 *
 * `slug` is the list's address and the API's name for it at once —
 * `/board/games/discover/new-releases` and `GET /api/games/discover/new-releases` — so a tab is a
 * link, and cannot ask for a different list from the one it names.
 */
export interface DiscoverList {
  slug: string;

  /** The tab. */
  label: string;

  /** One line under the tabs, saying what the list holds and in what order. */
  blurb: string;

  /**
   * Set on a list made from your own board — From your ratings — and absent on the lists that are
   * the same for everybody.
   *
   * A list of yours is asked for afresh each time it is opened, because the board it is made from
   * can change while it is away: a rating given in the journal has to show the next time the tab
   * is opened, not five minutes later.
   */
  yours?: {
    /** What the list says when nothing on your board starts it yet, which the server says by `seeds: 0`. */
    empty: string;
  };

  /**
   * A page of the titles from a place in the list — `0` for the first, then whatever `next` the
   * page before said — in the list's order, read as the search strip reads a result. A list of
   * yours also says how many of your titles it starts from and why each title is on it.
   */
  run(from: number): Promise<DiscoverListPage<SearchHit>>;
}

/**
 * What the drawer over the board reads and writes, for one hobby.
 *
 * The two halves are not the same kind of thing and that is deliberate. {@link load} and
 * {@link setGenre} are dispatch — the same request against a different route. {@link fields} is
 * a *shape*: a film's pass has three of the six things a game's pass has, and the two missing
 * ones are absent rather than blank. That is why it is stated here rather than inferred from
 * whatever came back, which would make an unenriched film look like a hobby without platforms.
 */
export interface JournalSection {
  /** The title and every pass logged against it, in one request. */
  load(mediaId: number): Promise<TitleDetail>;

  /** Which genre stands for it on the board, or null for the automatic pick. */
  setGenre(mediaId: number, genre: string | null): Promise<unknown>;

  /**
   * Names the HowLongToBeat entry for a title by hand.
   *
   * Null for a hobby with nothing of the kind to correct — the same hobbies whose
   * {@link TitleDetail.hltb} is null, which is what the pin actually renders off. Two halves of
   * one fact, and a hobby that wired only one of them fails loudly at the mutation rather than
   * posting a film to `/api/games`.
   */
  setHltbId: ((mediaId: number, hltbId: number | null) => Promise<unknown>) | null;

  /**
   * Asks HowLongToBeat about a title again, there and then — the arrow beside the pin.
   *
   * Null exactly where {@link setHltbId} is, for its reason: it is a third part of the same fact,
   * and `journal.test.ts` holds all three together.
   */
  refreshHltb: ((mediaId: number) => Promise<unknown>) | null;

  /**
   * What critics and players say about a title, the box that pins the critics' page, and the words
   * both rows are written in — or null for a hobby whose journal has no such rows.
   *
   * Null exactly where {@link TitleDetail.reviews} is, for {@link setHltbId}'s reason: rows with
   * nothing behind them would draw links to nowhere, and a reader with no rows would ask for
   * nothing anybody reads. `journal.test.ts` holds the two together.
   */
  reviews: ReviewSection | null;

  /** Which of a pass's fields this hobby keeps at all. */
  fields: PassFields;
}

/**
 * The journal's two rows about what people say: OpenCritic's critics, with a box to pin its page,
 * and Steam's players. Games' alone, because they are the two sites a game's are on.
 */
export interface ReviewSection {
  /** What each page says, asked when the journal opens, and which pages it read. */
  load(mediaId: number): Promise<GameReviews>;

  /** Pins OpenCritic's number by hand, or takes the pin back with a null. */
  pin(mediaId: number, openCriticId: number | null): Promise<unknown>;

  words: ReviewWords;
}

/** The two rows' words, picked at #22's workshop on 12 November 2026. */
export interface ReviewWords {
  /** The box's label: `OpenCritic ID`. */
  criticsLabel: string;

  /** The way to OpenCritic's page: `View on OpenCritic`. */
  criticsLink: string;

  /** The second row's label: `Steam`. */
  playersLabel: string;

  /** The way to Steam's page: `View on Steam`. */
  playersLink: string;

  /**
   * What OpenCritic says: `85 · Mighty · 91% recommend`, or with no score, `Not out yet` for a
   * title that is not out and `Too few reviews` for one that is.
   */
  critics(verdict: OpenCriticVerdict, released: boolean): string;

  /** What Steam says: `Very Positive · 94%`, or Steam's own `No user reviews` with none. */
  players(verdict: SteamVerdict): string;
}

/**
 * Which controls a pass's form has.
 *
 * Absent, not relabelled, and not disabled: "your time" on a film is the runtime, which is a
 * fact about the film rather than about the evening, and what a film was watched on is not
 * worth a control. A form that renders neither submits `platform: null, hoursPlayed: null` —
 * correct rather than lossy, because PUT clears an absent field and a film's pass never holds
 * either.
 */
export interface PassFields {
  hoursPlayed: boolean;
  platform: boolean;

  /**
   * Where you are inside a title, and **which halves of it this hobby has**.
   *
   * Not hours by another name: nobody records how long an evening of television took, and the
   * show already says how long one episode runs. It is where you are, and it is the reason a
   * TV board is worth having at all.
   *
   * Three-valued rather than a boolean, because anime needs the episode half alone. A cour is
   * its own MAL entry — `Sousou no Frieren` and `Sousou no Frieren 2nd Season` are two ids and
   * two cards — so the cour *is* the title and "episode 7" says everything there is to say.
   * `ck_log_entries_episode_needs_season` forbade exactly that and was dropped for it; the rule
   * it held now lives here, in the shape of the form each hobby gets.
   *
   * - `false` — no such idea. A game, a film.
   * - `'season-episode'` — both dropdowns, the episode list sized from the chosen season.
   * - `'episode'` — the episode alone, sized from {@link TitleDetail.episodeCount}.
   *
   * Paired with {@link HobbyDefinition.progress}, which is non-null if and only if this is not
   * `false`; `journal.test.ts` pins the pairing.
   */
  progress: false | 'episode' | 'season-episode';
}

/**
 * What the drawer is handed about a title, whichever hobby it belongs to.
 *
 * Each hobby maps its own API shape into this in its own file, so a film's `directors` and a
 * game's `developers` arrive as one byline and the drawer has no branch in it. Nothing here is
 * a wire type: `GameDetail` and `MovieDetail` are siblings for the reason the schema chose
 * Table-Per-Type, and a shape carrying both hobbies' columns is the thing that decision refused.
 */
export interface TitleDetail {
  title: string;

  /**
   * The title's other name, under the heading, for a hobby whose titles have two.
   *
   * `LibraryItem.subtitle`'s counterpart, and the drawer opens off a card — a heading that
   * disagreed with the thing just clicked would read as the wrong title having been opened. For
   * anime that pair is MAL's English name leading and the romaji one under it.
   *
   * Null where the hobby has no such idea, and null for a title with only one name — the
   * {@link platforms} rule, stated per hobby rather than inferred.
   */
  subtitle: string | null;

  /** Who made it: a game's developers, a film's directors. */
  byline: readonly string[];

  genres: readonly string[];
  primaryGenre: string | null;

  /**
   * Every pass, newest first — `logged_at DESC, id DESC`, which is the same rule the board
   * decides "current" by. The API's order, taken as given rather than re-derived here.
   */
  logEntries: LogEntry[];

  /** What a pass may say it was played on. Empty where the hobby has no such idea. */
  platforms: readonly string[];

  /**
   * Every season of it, lowest number first. Empty where the hobby has no such idea — the
   * {@link platforms} precedent, and stated rather than inferred for the same reason.
   *
   * The form's two dropdowns are built from this: the season list is these, and the episode
   * list is however many episodes the chosen one has.
   */
  seasons: readonly TitleSeason[];

  /**
   * How many episodes the title has, for a hobby that counts them without seasons.
   *
   * What {@link PassFields.progress} `'episode'` sizes its one dropdown from, where
   * `'season-episode'` sizes its second from whichever {@link seasons} entry was chosen. Null
   * where the hobby has no such idea *and* where it has one nobody has counted — MAL answers
   * nought for a cour that has not aired, and nought there means unknown.
   *
   * **Deliberately not solved with a synthetic one-season list.** That would look tidier and
   * would be the same mistake as writing `season_number = 1` on every anime pass: it puts a
   * fact in the column that nobody claimed, and every later reader — the card, the drawer,
   * whatever reads a pass next — then has to know to ignore it.
   *
   * Stated per hobby rather than inferred from whatever came back, on {@link platforms}' rule.
   */
  episodeCount: number | null;

  /**
   * Facts about the title itself, for the header band beside the genre — a film's runtime.
   *
   * Facts and not controls: everything else in that band is something you set. HowLongToBeat's
   * four figures are deliberately not here, because they sit beside your own hours where
   * comparing them is the entire point, and a film has nothing to compare against.
   */
  facts: readonly TitleFact[];

  /**
   * What a pass's hours are read against, and the id that can correct them. Null for a hobby
   * HowLongToBeat says nothing about — which is not the same as a game nothing has matched,
   * where this is present with four nulls inside it.
   */
  hltb: TitleHltb | null;

  /**
   * The title's pages where critics and players say what they think of it, and whether it is out —
   * what the journal's OpenCritic and Steam rows draw before anything is asked. Null for a hobby
   * with no such rows, which is not the same as a game with neither page, where this is present
   * with two nulls inside it: the box is on every game.
   */
  reviews: TitleReviews | null;
}

/** The two pages a game's reviews are read from, and the one fact their words need. */
export interface TitleReviews {
  /** OpenCritic's number, found or pinned, or null. The box holds it and the link is built from it. */
  openCriticId: number | null;

  /** The Steam store page, or null — and then there is no Steam row at all. */
  steamAppId: number | null;

  /**
   * Whether the title is out, which is the server's answer and never re-derived here: OpenCritic
   * with no score says *Not out yet* before and *Too few reviews* after.
   */
  released: boolean;
}

export interface TitleFact {
  label: string;
  value: string;

  /**
   * Where the value goes, for a fact that is a way *out of* the app rather than a statement
   * about the title. Absent on all but one: anime's MAL row, which opens the entry the card was
   * built from.
   *
   * Optional rather than nullable, so a hobby that has no such fact writes nothing. The drawer
   * renders a plain span without it — a band where every row had become an anchor would promise
   * a destination for a runtime and a genre.
   */
  href?: string;
}

/**
 * One season, as the pass form's dropdowns need it.
 *
 * `label` rather than a nullable name, because the form has to print *something* in the option
 * and the fallback is the hobby's business rather than the form's: TMDB leaves a season unnamed
 * often enough, and season 0 is called Specials by everyone who watches it and 0 by nobody.
 */
export interface TitleSeason {
  number: number;
  label: string;
  episodeCount: number;
}

/** HowLongToBeat's four figures and the stored id, which arrive together or not at all. */
export interface TitleHltb extends HltbEstimates {
  /** The pinned id, or null for a title nothing has matched. */
  id: number | null;

  /**
   * The instant HowLongToBeat was last asked, whatever it answered, or null for never. What the
   * line under the pin reads on a title with no figures: the day of the last ask is the reason
   * to press for another.
   */
  checkedAt: string | null;
}

/**
 * One entry in a hobby's genre list.
 *
 * The order decides the automatic pick — the first entry a title has wins — and each entry
 * carries its own colour, so adding a genre is one line in a hobby file and one token in
 * index.css.
 *
 * Deliberately on the client rather than the server. A priority order there plus a palette here
 * would be two orderings that have to agree, which is the failure this codebase has already paid
 * for once over which pass the board calls current. Here they are the same array.
 */
export interface Genre {
  /**
   * The source's own name, matched case-insensitively. IGDB writes "Role-playing (RPG)" and TMDB
   * writes "Science Fiction"; both are exact strings from the provider rather than anything this
   * app invented, so a rename upstream unpaints a genre rather than silently mispainting one.
   */
  name: string;

  /**
   * What the picker's chips call it, where the source's own name runs long: `RPG` for IGDB's
   * `Role-playing (RPG)`. Absent where the name is short already. Display only: everything that
   * matches a genre matches on {@link name}.
   */
  short?: string;

  /**
   * A whole class name, or null for a genre that is named but not painted.
   *
   * Whole because Tailwind scans source text: an interpolated `bg-genre-${x}` generates nothing
   * and the stripe renders transparent, which is a failure with no symptom. Null is the honest
   * way to say "no colour has been chosen for this yet" — the card still prints the name, and
   * the stripe stays the transparent placeholder it already renders for an ungenred title, so
   * nothing shifts left of its neighbours.
   */
  stripe: string | null;
}

/**
 * What the search strip needs, whichever hobby found it.
 *
 * A film and a game answer with genuinely different things — platforms and developers against a
 * year and a director — so the strip is handed lines to print rather than a shape to interpret.
 * That keeps `SearchResult` from growing a branch per hobby for the sake of two lines of text.
 */
export interface SearchHit {
  /** The media id, which is what `POST /api/library/{mediaId}` puts on your board. */
  id: number;
  title: string;
  coverUrl: string | null;

  /** Up to two lines under the title. Empty entries are not rendered. */
  byline: readonly string[];

  /**
   * Whether the provider says this is out, and when — so the tile can offer to put an unreleased
   * title on the calendar rather than into a Backlog it would not appear in.
   *
   * **`released` is the server's answer and is never re-derived here.** It is the same rule the
   * board partitions on, and a second copy of it on the client is free to disagree — which would
   * show *Add to calendar* on a title that then landed in Backlog, or the reverse.
   *
   * Null for a hobby whose provider is not asked about release dates, which is every hobby but
   * games. A tile with none simply says *Add*.
   */
  release: {
    released: boolean;
    day: string | null;
    precision: ReleasePrecision | null;
  } | null;
}

/** A board's queue (#32): its words, and where it is read, written and matched. */
export interface QueueDefinition {
  /** The line under the page's heading. */
  lead: string;

  /** The paste box's name, and the example in it while it is empty. */
  paste: { label: string; placeholder: string };

  /** The line under an empty search box, and the words of the link inside it. */
  invitation: { prompt: string; link: string };

  /** The queue's titles, in the order they went in. */
  list(): Promise<QueueTitle[]>;
  put(mediaId: number): Promise<void>;
  takeOut(mediaId: number): Promise<void>;

  /** What one pasted line matches, through the hobby's own search on the server. */
  match(line: string): Promise<PastedLine>;
}

/** A title as the queue's lines and rows draw it. */
export interface QueueTitle {
  /** The media id, which a put, a take-out and an add all send. */
  id: number;
  title: string;
  coverUrl: string | null;

  /** The line under its name, the hobby's to write: `2015 · PS3, PS4, PC`. */
  facts: string;

  /** The server's answer to whether it is out. A title not out is never queued. */
  released: boolean;
}

/** What a pasted line came to, in the queue's own titles: the API's `PastedLineDto`, drawn. */
export interface PastedLine {
  outcome: PasteOutcome;
  found: QueueTitle | null;
  choices: readonly QueueTitle[];
}
