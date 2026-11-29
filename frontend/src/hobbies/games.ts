import {
  discoverGames,
  getGame,
  getGameReviews,
  hiddenFromDiscover,
  hideFromDiscover,
  matchGameLine,
  putInQueue,
  queuedGames,
  refreshGameHltb,
  searchGames,
  setGameGenre,
  setGameHltbId,
  setGameOpenCriticId,
  showOnDiscover,
  takeOutOfQueue,
} from '../api/games';
import { formatHours, totalHours } from '../lib/hours';
import type { Game } from '../api/types';
import type { DiscoverList, HobbyDefinition, QueueTitle, SearchHit } from './types';

/**
 * A game as a tile reads it, however it was found — typed into the search box, or on the
 * Discover page's wall.
 *
 * One mapping for both, because both tiles decide between *Add* and *Add to calendar* from
 * `release`, and two copies would be free to disagree about the same title.
 */
const asHit = (game: Game): SearchHit => ({
  id: game.id,
  title: game.title,
  coverUrl: game.coverUrl,
  byline: [game.platforms.join(', '), game.developers.join(', ')],
  // Passed through rather than re-decided here. `released` is the server's answer to the
  // same question the Backlog column is partitioned on, and deriving a second one on the
  // client is how a tile ends up offering the calendar for a title that lands in Backlog.
  release: {
    released: game.released,
    day: game.releaseDate,
    precision: game.releasePrecision,
  },
});

/**
 * A game as the queue's lines and rows draw it (#32): its year and the first three platforms as
 * IGDB shortens them, *2015 · PS3, PS4, PC*, the user's pick at the build. A game kept before the
 * short names were has none until it is next searched or refreshed, and shows its full names.
 */
const asQueued = (game: Game): QueueTitle => {
  const platforms = game.platformShortNames.length > 0 ? game.platformShortNames : game.platforms;

  return {
    id: game.id,
    title: game.title,
    coverUrl: game.coverUrl,
    facts: [game.releaseDate?.slice(0, 4) ?? 'No date', platforms.slice(0, 3).join(', ')]
      .filter((part) => part !== '')
      .join(' · '),
    released: game.released,
  };
};

/**
 * One Discover list, asked for by the slug that is also its address. A list made from your board
 * says so with `yours`, and its page passes on how many of your titles it starts from and why each
 * title is on it, which the four lists that are the same for everybody do not send.
 */
const discoverList = (
  slug: string,
  label: string,
  blurb: string,
  yours?: DiscoverList['yours'],
): DiscoverList => ({
  slug,
  label,
  blurb,
  ...(yours === undefined ? {} : { yours }),
  run: async (from) => {
    const page = await discoverGames(slug, from);
    return {
      titles: page.titles.map(asHit),
      next: page.next,
      seeds: page.seeds ?? null,
      because: page.because ?? null,
    };
  },
});

/**
 * Games: IGDB, HowLongToBeat, and the words the board has always used.
 *
 * Everything here was somewhere else before movies existed — the column labels in
 * `board/columns.ts` and again in `EntryDrawer`, the genre list in `board/genres.ts`, the length
 * badge inline in `Card.tsx`. Gathering them changed none of them.
 */
export const GAMES: HobbyDefinition = {
  slug: 'games',

  columnLabel: {
    Backlog: 'Backlog',
    InProgress: 'Playing',
    OnHold: 'On Hold',
    Completed: 'Completed',
    Dropped: 'Dropped',
  },

  // Named for what it answers rather than for the column behind it: "Hours" alone would read as
  // the hours you have put in, which is a different number and one the drawer also shows.
  lengthLabel: 'Time to beat',

  // The tilde is doing real work. The drawer prints "31.5 h" for what a pass took *you*, so an
  // unmarked number on a card would read as the same kind of claim about a game you have not
  // started.
  formatLength: (hours) => `~${formatHours(hours)}`,
  describeLength: (hours) => `About ${hours} hours to finish`,

  countPasses: (count) => `${count} playthroughs`,
  whenFinished: 'When did you finish it?',
  titleNoun: (count) => (count === 1 ? 'game' : 'games'),

  describeRemoval: (title, entryCount, hasNotes) =>
    entryCount > 1
      ? `Takes ${title} off your board — all ${entryCount} playthroughs, and their notes.`
      : hasNotes
        ? `Takes ${title} off your board, and its notes.`
        : `Takes ${title} off your board.`,

  /**
   * Ordered specific before generic. Nineteen of IGDB's twenty-three since 28 October 2026, and
   * every placement was measured against IGDB's 9,900 best-known games before it was chosen.
   * `Indie`, `Point-and-click`, `MOBA` and `Pinball` were left out when the user was shown the
   * whole list; Indie in particular says nothing about what an evening with the game is like. A
   * journal can still pick one, and the drawer lists them under *No colour*. Nineteen hues is far
   * more than anyone can tell apart at a glance, which is why the card prints the genre's name as
   * well as painting it.
   */
  genres: [
    // Above RPG, and that is the one placement here worth defending. Visual Novel is the most
    // specific thing IGDB says about a game — it names the form rather than the subject matter,
    // and a game that is one is an evening of reading however else it is tagged. RPG is one of
    // IGDB's broadest words: it covers Skyrim, Diablo and Disco Elysium alike. A game carrying
    // both is usually a visual novel with battles in it. One line to move if that reads wrong.
    { name: 'Visual Novel', stripe: 'bg-genre-visual-novel' },
    // Above RPG too, for Visual Novel's reason: each names the form. The 149 well-known games
    // these two places decide are nearly all rhythm or card games IGDB also calls an RPG, a
    // Shooter or a Platform game — Rez, Crypt of the NecroDancer, Slay the Spire, Yu-Gi-Oh!. The
    // misses are a few RPGs with a card or music side to them: Final Fantasy VIII, Deltarune.
    { name: 'Music', stripe: 'bg-genre-music' },
    { name: 'Card & Board Game', short: 'Card & Board', stripe: 'bg-genre-card-board' },
    { name: 'Role-playing (RPG)', short: 'RPG', stripe: 'bg-genre-rpg' },
    { name: 'Shooter', stripe: 'bg-genre-shooter' },
    { name: 'Platform', stripe: 'bg-genre-platform' },
    { name: 'Fighting', stripe: 'bg-genre-fighting' },
    { name: "Hack and slash/Beat 'em up", short: "Beat 'em up", stripe: 'bg-genre-brawler' },
    { name: 'Racing', stripe: 'bg-genre-racing' },
    // Below Racing, or Forza Horizon and Need for Speed turn Sport. Above Simulator, which had
    // painted 162 of the well-known sports games, Wii Sports among them.
    { name: 'Sport', stripe: 'bg-genre-sport' },
    // Just above Strategy, which nearly all of them carry as well, and below the action genres on
    // purpose. IGDB's best-known Tactical games are shooters (Counter-Strike, Far Cry) and its
    // Turn-based tag sits on turn-based JRPGs, so higher up either would recolour those. A Fire
    // Emblem stays an RPG until its journal picks Tactical: the user chose that over putting
    // Tactical above RPG. Tactical leads the three so a tactics game reads as one.
    { name: 'Tactical', stripe: 'bg-genre-tactical' },
    { name: 'Turn-based strategy (TBS)', short: 'TBS', stripe: 'bg-genre-turn-based' },
    { name: 'Real Time Strategy (RTS)', short: 'RTS', stripe: 'bg-genre-real-time' },
    { name: 'Strategy', stripe: 'bg-genre-strategy' },
    { name: 'Simulator', stripe: 'bg-genre-simulator' },
    { name: 'Puzzle', stripe: 'bg-genre-puzzle' },
    // Low, so it colours party and trivia games and not Banjo-Kazooie, which IGDB tags for its
    // quiz.
    { name: 'Quiz/Trivia', stripe: 'bg-genre-quiz' },
    { name: 'Adventure', stripe: 'bg-genre-adventure' },
    // Last, where it colours only what nothing else describes: Pac-Man, WarioWare, Fruit Ninja,
    // none of which had a colour before. Higher up it takes games better described by something
    // else, because IGDB uses the word for a style as often as for a genre: above Puzzle, Peggle
    // and Tetris 99; above Racing, Mario Kart.
    { name: 'Arcade', stripe: 'bg-genre-arcade' },
  ],

  search: {
    label: 'Search games',
    placeholder: 'Search to add a game — Hollow Knight, Celeste, Outer Wilds…',
    run: async (term) => (await searchGames(term)).map(asHit),
  },

  journal: {
    load: async (mediaId) => {
      const game = await getGame(mediaId);

      return {
        title: game.title,
        // One name, so no second line. Stated rather than inferred, for the reason `seasons`
        // is: a hobby with two names that left this out would look exactly like this one.
        subtitle: null,
        // The developer alone. The platforms were in this line while it was the game's only
        // byline, but they have a control of their own further down — a list of them under the
        // title was a spec sheet where a name belongs.
        byline: game.developers,
        genres: game.genres,
        primaryGenre: game.primaryGenre,
        logEntries: game.logEntries,
        platforms: game.platforms,
        // A game is one thing you finish, not a run you are partway through in a way anybody
        // numbers. `[]` rather than a null, on the same rule `platforms` follows for a film.
        seasons: [],
        episodeCount: null,
        // Nothing about a game is a fixed fact worth a line here: its length is HowLongToBeat's
        // guess and belongs beside your own hours, and its release year is on no card yet.
        facts: [],
        hltb: {
          id: game.hltbId,
          checkedAt: game.hltbCheckedAt,
          hltbAllStylesHours: game.hltbAllStylesHours,
          hltbMainStoryHours: game.hltbMainStoryHours,
          hltbMainExtraHours: game.hltbMainExtraHours,
          hltbCompletionistHours: game.hltbCompletionistHours,
        },
        // What the OpenCritic and Steam rows draw before anything is asked: the box's number and
        // both links. `released` is the server's answer, passed through rather than re-decided.
        reviews: {
          openCriticId: game.openCriticId,
          steamAppId: game.steamAppId,
          released: game.released,
        },
      };
    },

    setGenre: setGameGenre,
    setHltbId: setGameHltbId,
    refreshHltb: refreshGameHltb,

    // What critics and players say, picked at #22's workshop on 12 November 2026 from renders of
    // the real drawer with real scores: OpenCritic's words the user's pick over the recommendation
    // (85 · Mighty), knowing they take two lines in the drawer and three on a phone; every other
    // choice the recommendation. See docs/games-reviews.md.
    reviews: {
      load: getGameReviews,
      pin: setGameOpenCriticId,
      words: {
        criticsLabel: 'OpenCritic ID',
        criticsLink: 'View on OpenCritic',
        playersLabel: 'Steam',
        playersLink: 'View on Steam',

        // The top critics' average rounded, OpenCritic's tier, and the share who recommend it,
        // each left out where OpenCritic has none. With no score at all, a game not out is not
        // out yet, and one that is has too few reviews — Rabbit and Steel, out since May 2024
        // with three, which a plain "No score yet" would have misdescribed.
        critics: (verdict, released) =>
          verdict.topCriticScore === null
            ? released
              ? 'Too few reviews'
              : 'Not out yet'
            : [
                String(Math.round(verdict.topCriticScore)),
                verdict.tier,
                verdict.percentRecommended === null
                  ? null
                  : `${Math.round(verdict.percentRecommended)}% recommend`,
              ]
                .filter((part) => part !== null)
                .join(' · '),

        // Steam's own word and the share positive, rounded. With no reviews Steam's word is
        // "No user reviews", which is said as it is: a share of nought would be a claim.
        players: (verdict) =>
          verdict.total === 0
            ? verdict.summary
            : `${verdict.summary} · ${Math.round((100 * verdict.positive) / verdict.total)}%`,
      },
    },

    fields: { hoursPlayed: true, platform: true, progress: false },
  },

  // Replays are passes, not positions. Being eleven hours into Hollow Knight is a number the
  // pass already carries, and it is not a place in a list of episodes.
  progress: null,

  // The one hobby with a release calendar, and only because IGDB is the only provider asked for
  // a release window. Films and shows have one too; nothing has gone and fetched it.
  releases: {
    heading: 'Coming soon',
    addAction: 'Add to calendar',
    describeAdd: (title) => `Add ${title} to your release calendar`,
    noDateHeading: 'No date yet',
    empty: {
      own: 'Nothing on your board is waiting to come out.',
      shared: 'Nothing on this board is waiting to come out.',
    },
    newBadge: 'New',
  },

  // Workshopped on 27 November 2026, every pick the recommendation, and asked again at the build
  // for what round two did not draw. See #32 in docs/plans/games-board-next.md.
  queue: {
    lead: 'Games waiting to go on your board, a few or a whole history at once. Nothing here is on it yet.',
    paste: {
      label: 'Paste a list of games',
      placeholder: 'One game a line, as you would write it:\nMGSV\nLink to the Past\nResident Evil 4 (2005)',
    },
    invitation: { prompt: 'Adding a lot at once?', link: 'Open your queue' },
    list: async () => (await queuedGames()).map(asQueued),
    put: putInQueue,
    takeOut: takeOutOfQueue,
    match: async (line) => {
      const answer = await matchGameLine(line);
      return {
        outcome: answer.outcome,
        found: answer.found === null ? null : asQueued(answer.found),
        choices: answer.choices.map(asQueued),
      };
    },
  },

  // The one hobby with a Discover page, and only because IGDB is the only provider asked for
  // lists. Each list and the query behind it was measured against the live API before it was
  // chosen — see **Discovery** in docs/games-igdb.md, which also says why ten of PopScore's
  // eleven lists were not.
  discover: {
    heading: 'Discover games',
    invitation: { prompt: 'Not sure what to add?', link: 'Browse popular games' },
    lists: [
      discoverList(
        'new-releases',
        'New releases',
        'Out in the last two months, the most anticipated first.',
      ),
      discoverList(
        'popular-now',
        'Popular now',
        'What people on IGDB say they are playing, recalculated daily.',
      ),
      discoverList(
        'most-anticipated',
        'Most anticipated',
        'Not out yet, the most anticipated first. Adding one puts it on your release calendar.',
      ),
      discoverList(
        'most-played',
        'Most played',
        'The games the most people have rated, of all time.',
      ),
      // The one list made from your board, picked at the #17 workshop on 7 November 2026: last,
      // so the page still opens on New releases, and under it a second sentence saying what comes
      // first. Its own line when nothing starts it yet, which the page's "Nothing on this list
      // right now" would leave unexplained.
      discoverList(
        'from-your-ratings',
        'From your ratings',
        'Games like the ones you finished and rated 8 or more. Those like several of them come first.',
        {
          empty:
            'Nothing here yet. Finish a game and rate it 8 or more, and games like it will show up here.',
        },
      ),
    ],
    // That one IGDB entry, never its series or its versions, and off every list but never out of
    // a search — all the user's picks at the #23 workshop on 13 November 2026.
    hidden: { list: hiddenFromDiscover, hide: hideFromDiscover, show: showOnDiscover },
  },

  // The Stats page. Your hours are set against HowLongToBeat's figures, the ones a card prints.
  stats: {
    noun: (count) => (count === 1 ? 'game' : 'games'),
    against: 'HowLongToBeat',
  },

  // "To beat" is the sort control's word, for the sort control's reason: a bare "h" reads as
  // hours you have put in. Your own hours carry no tilde, as the drawer writes them, which is what
  // tells the two sides of Completed's comparison apart at a glance.
  columnHours: {
    total: (hours) => `~${totalHours(hours)} h to beat`,
    describeTotal: (hours) => `About ${totalHours(hours)} hours to beat`,
    compared: (played, length) =>
      `${totalHours(played)} h played vs ~${totalHours(length)} h to beat`,
    describeCompared: {
      // "You played", not "hours played": that is the drawer's input's label, and an accessible
      // name containing it answers to a search for the input — Playwright's getByLabel matches
      // an aria-label by substring — as soon as the board behind the drawer compares anything.
      own: (played, length) =>
        `You played ${totalHours(played)} hours, against about ${totalHours(length)} hours to beat`,

      // A share has no drawer behind it, so the trap above cannot spring there, and "you" would
      // be the person reading. The #9 workshop's words.
      shared: (played, length) =>
        `${totalHours(played)} hours played, against about ${totalHours(length)} hours to beat`,
    },
    over: (titles) => `over ${titles} ${titles === 1 ? 'game' : 'games'}`,
    withoutPlayed: {
      own: (titles) => `${titles} without your hours`,
      shared: (titles) => `${titles} without hours logged`,
    },
    withoutLength: (titles) => `${titles} with no estimate`,
  },

  // The spreadsheet in Settings. Each sheet is named for what it has a row per, which is why a
  // films board would say Films and Viewings where this says Games and Playthroughs.
  export: {
    holds: 'Every game, playthrough and note on this board, as an Excel file.',
    sheets: { titles: 'Games', passes: 'Playthroughs', notes: 'Notes' },
    pass: 'Playthrough',
  },

  // A read-only link to the board, from Settings, picked at the #9 workshop on 4 October 2026.
  // The heading names the owner once, when they ticked it, and the banner above it never does.
  // The credits are the providers this board's data comes from, which on your own board sit in
  // Settings — and a visitor has no Settings.
  share: {
    heading: (name) => (name === null ? 'Games' : `${name}’s games`),
    explains:
      'Anyone with the link sees your games, read-only. You choose what’s on it, and your notes never are.',
    credits: 'Game data from IGDB, and estimates from HowLongToBeat.',
  },

  // "What should I play next?", picked at the #16 workshop on 25 October 2026. The bands are
  // occasions in the hours a card prints, so any card can be held against a chip, and your pace
  // stays out of them: a pace is a daily average, and a weekend's play is not two average days.
  // Where they stop came from the real backlog. Its six games all take 28 hours or more, so an
  // evening and a weekend held none of them, and the fourth band is what splits the rest.
  picker: {
    question: 'What should I play next?',
    start: 'Start playing',
    bands: [
      { label: 'An evening', range: 'under 5 h', max: 5 },
      { label: 'A weekend', range: '5–20 h', min: 5, max: 20 },
      { label: 'A few weeks', range: '20–50 h', min: 20, max: 50 },
      { label: 'A long haul', range: '50 h or more', min: 50 },
    ],
    noLength: 'no estimate',
    withoutLength: (titles) => `${titles} with no estimate`,
  },
};
