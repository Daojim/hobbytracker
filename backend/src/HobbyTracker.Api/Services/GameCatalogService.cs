using System.Globalization;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Data;
using HobbyTracker.Api.Infrastructure;
using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Integrations.Igdb;
using HobbyTracker.Api.Integrations.Igdb.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Npgsql;

namespace HobbyTracker.Api.Services;

public interface IGameCatalogService
{
    Task<IReadOnlyList<GameDto>> SearchAsync(
        string search, int? limit, CancellationToken cancellationToken);

    /// <summary>
    /// What a line pasted into the queue's box matches: its words searched as the strip searches
    /// them, with every answer's other names, kept as a search keeps what it finds, and the line
    /// held against them by <see cref="PasteMatcher"/>. One line at a time, no faster than
    /// <see cref="IgdbOptions.MinMillisecondsBetweenPasteLines"/> allows.
    /// </summary>
    Task<PastedLineDto> MatchAsync(string line, CancellationToken cancellationToken);

    /// <summary>
    /// One page of a Discover list, in the list's order, starting at a place in it. Upserted
    /// exactly as a search is, so every title carries a media id a log entry can point at.
    /// From your ratings is made from the signed-in person's board, and says why each title is on it.
    /// </summary>
    Task<DiscoverListPage<GameDto>> DiscoverAsync(
        DiscoverList list, int from, CancellationToken cancellationToken);

    /// <summary>Returns null when no game with that media id exists.</summary>
    Task<GameDetailDto?> GetAsync(int mediaId, CancellationToken cancellationToken);

    /// <summary>
    /// Chooses the genre that stands for a game, or clears the choice back to the automatic
    /// pick. Null when no game with that media id exists.
    /// </summary>
    Task<GameDetailDto?> SetPrimaryGenreAsync(
        int mediaId, string? genre, CancellationToken cancellationToken);

    /// <summary>
    /// Re-fetches every IGDB-sourced title on the board and re-applies IGDB's metadata.
    ///
    /// The library, not the catalog: searching upserts every result, so `media` accumulates
    /// whatever has ever been typed into a search box, and asking IGDB about all of it would be
    /// slow and rude to a service that never agreed to serve us.
    /// </summary>
    Task<int> RefreshLibraryAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Re-fetches only the titles on a board that IGDB has not said are out yet — the nightly
    /// half of <see cref="RefreshLibraryAsync"/>, and the only thing in this app that asks a
    /// provider a question nobody typed.
    ///
    /// <para>
    /// <b>It deliberately leaves alone the titles nobody has asked about at all.</b> A null
    /// precision is exactly the set with no window to go stale, so sweeping it looks like the
    /// obvious improvement — and it never terminates: a title IGDB has stopped answering for
    /// never gets a precision, so it would be re-asked about every night, for ever. That is
    /// <c>games.hltb_checked_at</c>'s lesson, and the consequence is worth stating plainly: on
    /// the day this ships the calendar is empty until <c>POST /api/games/refresh</c> is run.
    /// </para>
    /// </summary>
    Task<int> RefreshUnreleasedAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Searches IGDB and folds the results into the local catalog.
///
/// The shape is "external source of truth, local cache": IGDB owns game metadata, and this
/// service keeps a copy of everything the user has actually looked at, so that log entries
/// have something stable to point at even if IGDB later moves or deletes a record.
/// </summary>
public sealed class GameCatalogService(
    HobbyTrackerDbContext db,
    IIgdbClient igdb,
    IOptions<IgdbOptions> options,
    ILogger<GameCatalogService> logger,
    ICurrentUser user,
    IJournalClock clock,
    IMemoryCache cache,
    IgdbPasteThrottle pasteThrottle) : IGameCatalogService
{
    public async Task<IReadOnlyList<GameDto>> SearchAsync(
        string search, int? limit, CancellationToken cancellationToken)
    {
        var wanted = limit ?? options.Value.DefaultSearchLimit;
        var found = await igdb.SearchGamesAsync(search, wanted, cancellationToken);

        if (found.Count == 0)
        {
            return [];
        }

        // Ranked here rather than asked for in the query: IGDB refuses a search carrying a
        // sort outright, with a 406 saying so. See IgdbRelevance for what it is fixing.
        //
        // Cut back to what was asked for only *after* ranking, and before the upsert. The
        // client answers two questions at once and so can hand back twice this many, and
        // trimming first would throw away the prefix matches that are usually the good ones.
        // Trimming before the upsert is what keeps the catalogue growing at the rate it
        // always did — searching still writes one row per result a person could have seen.
        List<IgdbGame> results = [.. IgdbRelevance.Rank(search, found).Take(wanted)];

        var stored = await UpsertAsync(results, cancellationToken);

        // Hand results back in the ranked order. IGDB's relevance is most of it and the
        // database has no idea it exists — reading the rows back in id order would put
        // whichever title we happened to see first at the top.
        return
        [
            .. results
                .Select(result => stored.GetValueOrDefault(ExternalIdOf(result)))
                .Where(game => game is not null)
                .Select(game => GameDto.From(game!, clock.Today))
        ];
    }

    public async Task<PastedLineDto> MatchAsync(string line, CancellationToken cancellationToken)
    {
        // The words alone: a year in brackets breaks a tie among the answers, and in the question
        // it would only narrow IGDB's full-text search to games with that number in their names.
        var (words, _) = PasteMatcher.Read(line);

        // The strip's own default, which the workshop measured every line with: a line's choices
        // are the search a person typing those words would have seen.
        var wanted = options.Value.DefaultSearchLimit;

        await pasteThrottle.WaitAsync(cancellationToken);
        var found = await igdb.SearchGamesWithOtherNamesAsync(words, wanted, cancellationToken);

        // Ranked and cut exactly as a search is, and kept the same way: a lookup is a search, so a
        // paste grows the catalogue as typing those names would, and every title it can offer has
        // a media id the queue can keep.
        List<IgdbGame> results = [.. IgdbRelevance.Rank(words, found).Take(wanted)];
        var stored = await UpsertAsync(results, cancellationToken);

        var ranked = results
            .Select(result => (Result: result, Game: stored.GetValueOrDefault(ExternalIdOf(result))))
            .Where(pair => pair.Game is not null)
            .Select(pair => (pair.Result, Game: pair.Game!))
            .ToList();

        // The year is the stored one, read from IGDB's first release date in UTC, which is the year
        // the workshop held the lines against. Other names are IGDB's answer and never stored.
        var match = PasteMatcher.Match(line,
        [
            .. ranked.Select(pair => new PasteCandidate(
                pair.Game.Id,
                pair.Game.Title,
                [.. (pair.Result.AlternativeNames ?? [])
                    .Select(other => other.Name)
                    .Where(name => !string.IsNullOrWhiteSpace(name))
                    .Select(name => name!)],
                pair.Game.ReleaseYear)),
        ]);

        var dtos = ranked.ToDictionary(pair => pair.Game.Id, pair => GameDto.From(pair.Game, clock.Today));

        if (match.Outcome != PasteOutcome.Found)
        {
            return new PastedLineDto(match.Outcome, null, [.. match.Ids.Select(id => dtos[id])]);
        }

        // Beside a title found, the search's next best: what Not this one offers, in the search's
        // order, as a line with nothing close offers its best three.
        var foundId = match.Ids[0];

        return new PastedLineDto(
            PasteOutcome.Found,
            dtos[foundId],
            [
                .. ranked
                    .Where(pair => pair.Game.Id != foundId)
                    .Take(PasteMatcher.MostChoices)
                    .Select(pair => dtos[pair.Game.Id]),
            ]);
    }

    /// <summary>How far back the Discover page's New releases reaches.</summary>
    private static readonly TimeSpan NewReleaseWindow = TimeSpan.FromDays(60);

    public async Task<DiscoverListPage<GameDto>> DiscoverAsync(
        DiscoverList list, int from, CancellationToken cancellationToken)
    {
        // The one list made from a board, and whose board is said here, where a reviewer reads it.
        // Everything below is the four lists that are the same for everybody.
        if (list == DiscoverList.FromYourRatings)
        {
            return await FromYourRatingsAsync(user.Id, from, cancellationToken);
        }

        var today = clock.Today;
        var size = options.Value.DiscoverListSize;

        // Twice the wall, on every list, because every list loses titles after IGDB has answered:
        // your hides go there and never into the question everybody shares, and two of the lists
        // lose more besides — PopScore's second question declines games its ranking holds, and
        // Most anticipated keeps only what the calendar calls upcoming. What is left still fills
        // a page. New releases and Most played asked for one place past the wall until hides came
        // (#23), their own filters being inside the question, and a page with two hides on it came
        // up short; the user picked twice the wall for them on 13 November 2026. Still one request
        // a page, so IGDB's four a second are untouched, and only the kept answer is longer.
        var asked = size * 2;

        // IGDB's answer is what is kept, never the rows it turns into. The rows are upserted on
        // every view instead, which is idempotent and almost always writes nothing — and it is what
        // keeps a tile's media id true. The end-to-end suite truncates `media` with RESTART
        // IDENTITY between specs while the API process lives on, so a cached id would go on
        // naming a row that is gone, or a different title once the sequence came round again.
        //
        // Keyed on the day as well as expiring, because New releases is a window that moves with
        // the date and whether a title is out changes at midnight. A failure is not kept: the
        // entry is only written once IGDB has answered.
        //
        // And on the place the page starts at, because each page is its own question. Keyed on
        // the list alone, page two would be answered with page one — and the wall drops a title it
        // already shows, so on screen that is a Load more that does nothing, with no error anywhere.
        var slice = await cache.GetOrCreateAsync(
            (nameof(DiscoverAsync), list, today, from),
            entry =>
            {
                entry.AbsoluteExpirationRelativeToNow =
                    TimeSpan.FromHours(options.Value.DiscoverCacheHours);

                return AskIgdbAsync(list, from, asked, cancellationToken);
            }) ?? new IgdbSlice([], Ended: true);

        // Your hides leave the list here, after IGDB's answer is kept and never inside it. What is
        // kept is everybody's, under the list, the day and the place, so a hide in the question or
        // in the key would hand one person's hides to the next to ask. And while the page is
        // filled rather than once it is cut, as the list's own rules are, so a hide leaves the page
        // reaching one place further rather than a title short.
        var hidden = await HiddenFromAsync(user.Id, cancellationToken);

        // Filtered and trimmed before the upsert, as a search is, so the catalogue grows by one
        // row per title a person could have seen and no more.
        var (shown, next) = Page(
            slice, game => !hidden.Contains(game.Id) && Keeps(list, game, today), size, from + asked);

        var stored = await UpsertAsync(shown, cancellationToken);

        return new DiscoverListPage<GameDto>(
            [
                .. shown
                    .Select(result => stored.GetValueOrDefault(ExternalIdOf(result)))
                    .Where(game => game is not null)
                    .Select(game => GameDto.From(game!, today))
            ],
            next);
    }

    private Task<IgdbSlice> AskIgdbAsync(
        DiscoverList list, int from, int asked, CancellationToken cancellationToken)
    {
        var now = clock.Now;

        return list switch
        {
            DiscoverList.NewReleases =>
                igdb.GetNewReleasesAsync(now - NewReleaseWindow, now, from, asked, cancellationToken),
            DiscoverList.PopularNow => igdb.GetPlayingNowAsync(from, asked, cancellationToken),
            DiscoverList.MostAnticipated => igdb.GetAnticipatedAsync(now, from, asked, cancellationToken),
            DiscoverList.MostPlayed => igdb.GetMostRatedAsync(from, asked, cancellationToken),

            _ => throw new ArgumentOutOfRangeException(nameof(list), list, null),
        };
    }

    /// <summary>
    /// What one page shows of IGDB's slice, and the place the next page starts at.
    ///
    /// <para>
    /// <b>The next page starts at the first title this one kept back</b> — at its place in IGDB's
    /// ordering, never at its position in the slice or a page's worth of places on. Titles are
    /// dropped after IGDB has answered — your hides from every list, and the calendar's rule from
    /// Most anticipated, whose page one already reaches past the 48th place to fill itself — and
    /// PopScore's slice has holes where its second question declined a game. Either way a page two
    /// starting at 48 would show titles twice.
    /// </para>
    ///
    /// <para>
    /// With nothing kept back, the next page starts where the slice ends — unless the ordering
    /// ended inside it, and then there is no next page at all.
    /// </para>
    /// </summary>
    private static (List<IgdbGame> Shown, int? Next) Page(
        IgdbSlice slice, Func<IgdbGame, bool> keeps, int size, int end)
    {
        List<IgdbGame> shown = [];

        foreach (var (place, game) in slice.Games)
        {
            if (!keeps(game))
            {
                continue;
            }

            if (shown.Count == size)
            {
                return (shown, place);
            }

            shown.Add(game);
        }

        return (shown, slice.Ended ? null : end);
    }

    /// <summary>
    /// Whether a title belongs on the list IGDB put it on, where that is the app's call rather than
    /// IGDB's. Only Most anticipated has one.
    ///
    /// <para>
    /// It keeps only what the calendar would call upcoming. IGDB's "no release date" includes
    /// undated alphas and betas and games in early access, which the board calls out, and rumours,
    /// which it keeps off the calendar — so without this a tile there would say "Add to calendar"
    /// and land in Backlog. An alpha or beta with its release still to come is upcoming, and stays.
    /// The same expression the calendar is drawn by decides.
    /// </para>
    ///
    /// <para>
    /// <b>And nothing cancelled</b>, which is where the list and the calendar part company. The
    /// calendar keeps a cancelled title somebody already tracks, because that is where they find
    /// out it is dead. A list of what people are waiting for has no business offering one: on 24
    /// September 2026 the live list carried one or two a page from page two on — Perfect Dark,
    /// Everwild, Scalebound, and five on page nine, Silent Hills among them.
    /// </para>
    /// </summary>
    private static bool Keeps(DiscoverList list, IgdbGame game, DateOnly today) =>
        list != DiscoverList.MostAnticipated
        || (!IsOut(game, today) && IgdbRelease.StatusOf(game) != ReleaseStatus.Cancelled);

    /// <summary>
    /// Whether the board would call this title out, decided before anything is written.
    ///
    /// <see cref="ReleaseWindow.IsOut"/> reads a row, so the window and status IGDB's answer maps
    /// to are put on one that is never stored — the same mapping <see cref="ApplyMetadata"/> uses,
    /// judged by the same expression the calendar is drawn by.
    /// </summary>
    private static bool IsOut(IgdbGame game, DateOnly today)
    {
        var window = IgdbRelease.WindowOf(game);

        return ReleaseWindow.IsOut(
            new Game
            {
                Title = game.Name ?? string.Empty,
                ReleaseDate = window.Start,
                ReleaseEnd = window.End,
                ReleasePrecision = window.Precision,
                ReleaseStatus = IgdbRelease.StatusOf(game),
            },
            today);
    }

    // ------------------------------------------------------------------------- from your ratings

    /// <summary>
    /// Discover's fifth list: what IGDB calls like the games you finished and rated 8 or more, less
    /// what is on your board. <see cref="FromYourRatings"/> is the rule; this does the reading, the
    /// asking and the storing.
    ///
    /// <para>
    /// <b>Two questions, each kept under what it asked.</b> The first is about every title on the
    /// board and is keyed on their IGDB ids; the second is about the games those name and is keyed
    /// on theirs. So a new rating re-ranks from the first answer and asks only the second again, an
    /// add asks both, and no key names a person — where keyed as the other four lists are, on the
    /// list and the day, the second person to open the tab would be handed the first one's list.
    /// Neither key carries the day, because what IGDB calls similar is fixed for a game.
    /// </para>
    ///
    /// <para>
    /// The whole list is worked out for every page and a page is a stretch of it, so where the next
    /// page starts is a place in it, as on the other lists, and a page further down asks IGDB nothing.
    /// </para>
    /// </summary>
    private async Task<DiscoverListPage<GameDto>> FromYourRatingsAsync(
        int ownerId, int from, CancellationToken cancellationToken)
    {
        var today = clock.Today;
        var board = await BoardOfAsync(ownerId, cancellationToken);
        var seeds = FromYourRatings.Seeds(board);

        // Nothing finished and rated 8 or more yet, which the page says in words of its own, and a
        // board that can name nothing is not asked about.
        if (seeds.Count == 0)
        {
            return new DiscoverListPage<GameDto>(
                [], Next: null, Seeds: 0, Because: new Dictionary<int, IReadOnlyList<RatedTitle>>());
        }

        var answers = await AskOnceAsync(
            nameof(IIgdbClient.GetSimilarGamesAsync),
            board.Select(title => title.IgdbId),
            igdb.GetSimilarGamesAsync,
            cancellationToken);

        var pointedAt = FromYourRatings.PointedAt(board, seeds, answers);

        var offered = await AskOnceAsync(
            nameof(IIgdbClient.GetDiscoverableAsync),
            pointedAt.Keys,
            (batch, token) => igdb.GetDiscoverableAsync(batch, FromYourRatings.FewestRatings, token),
            cancellationToken);

        // Your hides leave the list once everything that decides it is decided: after IGDB's two
        // answers, so neither question changes and a hide or an Undo asks IGDB nothing, and before
        // the list is cut into pages, so no page comes up short. Left out with the board instead,
        // in what the second question asks about, every hide would be a question of its own.
        var hidden = await HiddenFromAsync(ownerId, cancellationToken);
        List<IgdbGame> ranked =
        [
            .. FromYourRatings.Rank(offered, pointedAt).Where(game => !hidden.Contains(game.Id)),
        ];

        var size = options.Value.DiscoverListSize;

        // Trimmed before the upsert, as every list is, so the catalogue grows by one row per title a
        // person could have seen and no more.
        List<IgdbGame> shown = [.. ranked.Skip(from).Take(size)];
        var stored = await UpsertAsync(shown, cancellationToken);

        var titles = new List<GameDto>(shown.Count);
        var because = new Dictionary<int, IReadOnlyList<RatedTitle>>(shown.Count);

        foreach (var result in shown)
        {
            if (stored.GetValueOrDefault(ExternalIdOf(result)) is not { } game)
            {
                continue;
            }

            titles.Add(GameDto.From(game, today));

            // Keyed by the media id the tile carries. Every seed has a rating, or it would not be one.
            because[game.Id] =
            [
                .. pointedAt[result.Id].Select(seed => new RatedTitle(seed.Title, seed.LatestFinish!.Value)),
            ];
        }

        // Written as a subtraction so a `from` near int.MaxValue cannot overflow into a next page.
        return new DiscoverListPage<GameDto>(
            titles,
            Next: ranked.Count - size > from ? from + size : null,
            Seeds: seeds.Count,
            Because: because);
    }

    /// <summary>
    /// Every title on one person's games board that IGDB can be asked about, with the rating on its
    /// latest finished pass.
    ///
    /// <para>
    /// <b>Both halves of the scope are this query's</b>, because each reaches log_entries on its
    /// own. The board decides what is left out and the rating decides what starts the list: without
    /// the user on the first, a title on somebody else's board would be left off yours, and without
    /// it on the second, their 10 on a game you both finished would be your seed.
    /// </para>
    ///
    /// <para>
    /// <b>The latest finish is one more <c>logged_at DESC, id DESC</c></b>, the order every place
    /// that picks one of a title's passes agrees on — see <b>Library is not the catalog</b> in
    /// docs/board.md for the others and the grep that counts them. Finished means in Completed, as
    /// the Stats page counts a finish: a dropped pass can carry a completion date and is not one.
    /// </para>
    /// </summary>
    private async Task<IReadOnlyList<BoardTitle>> BoardOfAsync(
        int ownerId, CancellationToken cancellationToken)
    {
        var rows = await db.Games
            .AsNoTracking()
            .Where(game => game.SourceId == SeedData.Sources.Igdb
                           && game.ExternalId != null
                           && game.LogEntries.Any(entry => entry.UserId == ownerId))
            .Select(game => new
            {
                game.ExternalId,
                game.Title,
                LatestFinish = game.LogEntries
                    .Where(entry => entry.UserId == ownerId && entry.Status == LogStatus.Completed)
                    .OrderByDescending(entry => entry.LoggedAt)
                    .ThenByDescending(entry => entry.Id)
                    .Select(entry => entry.Rating)
                    .FirstOrDefault(),
            })
            .ToListAsync(cancellationToken);

        return
        [
            .. rows
                .Select(row => (Row: row, Parsed: int.TryParse(row.ExternalId, CultureInfo.InvariantCulture, out var id) ? id : (int?)null))
                .Where(row => row.Parsed.HasValue)
                .Select(row => new BoardTitle(row.Parsed!.Value, row.Row.Title, row.Row.LatestFinish)),
        ];
    }

    /// <summary>
    /// The IGDB ids of every game one person has hidden from Discover (#23), which every list leaves
    /// out: that entry alone, never its series or its versions.
    ///
    /// <para>
    /// A hide is kept by media id, which is what a tile carries, and a list is IGDB's answer before
    /// anything is stored, so a hide is read back as the IGDB id its title was stored under.
    /// </para>
    ///
    /// <para>
    /// <b>The owner is this query's whole scope.</b> Without it, somebody else's hide would take the
    /// game off your lists — on the four that are the same for everybody as much as on yours.
    /// </para>
    /// </summary>
    private async Task<IReadOnlySet<int>> HiddenFromAsync(int ownerId, CancellationToken cancellationToken)
    {
        var externalIds = await db.DiscoverHides
            .AsNoTracking()
            .Where(hide => hide.UserId == ownerId
                           && hide.Media!.SourceId == SeedData.Sources.Igdb
                           && hide.Media.ExternalId != null)
            .Select(hide => hide.Media!.ExternalId!)
            .ToListAsync(cancellationToken);

        return externalIds
            .Select(external => int.TryParse(external, CultureInfo.InvariantCulture, out var id) ? id : (int?)null)
            .Where(id => id.HasValue)
            .Select(id => id!.Value)
            .ToHashSet();
    }

    /// <summary>
    /// One of From your ratings' questions: asked of IGDB at most 500 ids at a time, and kept under
    /// the ids it asked about for as long as a Discover list's answer is kept.
    ///
    /// <para>
    /// What is kept is IGDB's answer and never the rows it becomes, as for every list: the end-to-end
    /// suite truncates <c>media</c> between specs while the API lives on, so a kept media id would
    /// name a row that is gone. The ids are sorted so one board asks one question however it was
    /// read, and a failure is not kept, because the entry is only written once IGDB has answered.
    /// </para>
    /// </summary>
    private async Task<IReadOnlyList<IgdbGame>> AskOnceAsync(
        string question,
        IEnumerable<int> ids,
        Func<int[], CancellationToken, Task<IReadOnlyList<IgdbGame>>> ask,
        CancellationToken cancellationToken)
    {
        int[] wanted = [.. ids.Distinct().Order()];

        // `where id = ()` is an APIcalypse syntax error, and there is nothing to ask about anyway.
        if (wanted.Length == 0)
        {
            return [];
        }

        return await cache.GetOrCreateAsync(
            (question, string.Join(',', wanted)),
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow =
                    TimeSpan.FromHours(options.Value.DiscoverCacheHours);

                List<IgdbGame> answers = [];

                foreach (var batch in wanted.Chunk(IdsPerRequest))
                {
                    answers.AddRange(await ask(batch, cancellationToken));
                }

                return (IReadOnlyList<IgdbGame>)answers;
            }) ?? [];
    }

    public async Task<GameDetailDto?> GetAsync(int mediaId, CancellationToken cancellationToken)
    {
        // Querying the derived DbSet is what makes this correct under TPT: it emits an INNER
        // JOIN of media and games, so a media row with no game detail — a film, once movies
        // lands — is not found here rather than returned with empty game fields.
        var game = await db.Games
            .AsNoTracking()
            .FirstOrDefaultAsync(candidate => candidate.Id == mediaId, cancellationToken);

        if (game is null)
        {
            return null;
        }

        var userId = user.Id;

        // logged_at DESC, id DESC — the same order the board decides "current" by, so the
        // first entry here *is* the pass the board is showing. A detail view that ordered by
        // anything else would offer to edit one entry while the card reported another.
        var entries = await db.LogEntries
            .AsNoTracking()
            .Include(entry => entry.Media)
            .Include(entry => entry.Notes).ThenInclude(note => note.Pictures)
            // The game above is shared catalogue; these are yours. This is the one query in the
            // codebase that spans both, and the split is the whole rule in miniature.
            .Where(entry => entry.MediaId == mediaId && entry.UserId == userId)
            .OrderByDescending(entry => entry.LoggedAt)
            .ThenByDescending(entry => entry.Id)
            .ToListAsync(cancellationToken);

        return GameDetailDto.From(game, entries, clock.Today);
    }

    public async Task<GameDetailDto?> SetPrimaryGenreAsync(
        int mediaId, string? genre, CancellationToken cancellationToken)
    {
        var game = await db.Games
            .FirstOrDefaultAsync(candidate => candidate.Id == mediaId, cancellationToken);

        if (game is null)
        {
            return null;
        }

        // Blank and absent are the same thing here: both mean "go back to the automatic pick",
        // and storing an empty string would be a third state nothing knows how to read.
        game.PrimaryGenre = string.IsNullOrWhiteSpace(genre) ? null : genre.Trim();
        await db.SaveChangesAsync(cancellationToken);

        return await GetAsync(mediaId, cancellationToken);
    }

    /// <summary>
    /// IGDB caps a response at 500, so ask about at most that many ids at a time: a refresh, and
    /// both of From your ratings' questions.
    /// </summary>
    private const int IdsPerRequest = 500;

    public Task<int> RefreshLibraryAsync(CancellationToken cancellationToken) =>
        RefreshAsync(OnSomebodysBoard(), cancellationToken);

    public Task<int> RefreshUnreleasedAsync(CancellationToken cancellationToken) =>
        RefreshAsync(
            // The same set the calendar is drawn from, asked of the database with the same
            // expression rather than one that looks like it. See ReleaseWindow.NotOutOn.
            OnSomebodysBoard().Where(ReleaseWindow.NotOutOn<Game>(clock.Today, game => game)),
            cancellationToken);

    /// <summary>
    /// Titles something has been logged against, and that IGDB can be asked about.
    ///
    /// Pointedly not the catalogue: searching upserts every result, so <c>media</c> accumulates
    /// whatever has ever been typed into a search box. <c>LogEntries.Any()</c> is deliberately
    /// not scoped to the current user — a refresh is maintenance over everybody's boards, and
    /// there is no caller to scope it to when the nightly sweep runs it.
    /// </summary>
    private IQueryable<Game> OnSomebodysBoard() => db.Games
        .Where(game => game.SourceId == SeedData.Sources.Igdb
                       && game.ExternalId != null
                       && game.LogEntries.Any());

    private async Task<int> RefreshAsync(
        IQueryable<Game> games, CancellationToken cancellationToken)
    {
        var wanted = await games
            .Select(game => game.ExternalId!)
            .ToListAsync(cancellationToken);

        var ids = wanted
            .Select(external => int.TryParse(external, CultureInfo.InvariantCulture, out var id)
                ? id
                : (int?)null)
            .Where(id => id.HasValue)
            .Select(id => id!.Value)
            .ToList();

        var refreshed = 0;

        foreach (var batch in ids.Chunk(IdsPerRequest))
        {
            var results = await igdb.GetGamesAsync(batch, cancellationToken);
            if (results.Count == 0)
            {
                continue;
            }

            // Straight back through the upsert every search uses, so a refreshed row and a
            // searched one are written by the same code — including its care about what IGDB
            // does not own. A title IGDB no longer returns is simply not in the results, and
            // keeps whatever was last known about it.
            var stored = await UpsertAsync(results, cancellationToken);
            refreshed += stored.Count;
        }

        return refreshed;
    }

    /// <summary>
    /// Inserts games we have not seen and refreshes the ones we have, keyed on
    /// (source, external id). Returns every affected row by external id.
    /// </summary>
    private async Task<Dictionary<string, Game>> UpsertAsync(
        IReadOnlyList<IgdbGame> results, CancellationToken cancellationToken)
    {
        // IGDB can repeat an id across relevance tiers, and two tracked entities sharing a
        // key throw on save — so collapse duplicates before they reach the change tracker.
        var incoming = results
            .Where(result => !string.IsNullOrWhiteSpace(result.Name))
            .GroupBy(result => result.Id)
            .Select(group => group.First())
            .ToList();

        var externalIds = incoming.Select(ExternalIdOf).ToList();

        // Querying the derived DbSet under TPT emits an INNER JOIN of media and games, so
        // this returns only rows that already carry game detail, fully materialised.
        var tracked = await db.Games
            .Where(game => game.SourceId == SeedData.Sources.Igdb
                           && externalIds.Contains(game.ExternalId!))
            .ToDictionaryAsync(game => game.ExternalId!, StringComparer.Ordinal, cancellationToken);

        foreach (var result in incoming)
        {
            var externalId = ExternalIdOf(result);

            if (!tracked.TryGetValue(externalId, out var game))
            {
                game = new Game
                {
                    HobbyId = SeedData.Hobbies.Games,
                    SourceId = SeedData.Sources.Igdb,
                    ExternalId = externalId,
                    Title = result.Name!,
                };

                db.Games.Add(game);
                tracked[externalId] = game;
            }

            ApplyMetadata(result, game);
        }

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            // Another request inserted one of these titles between our read and our write.
            // The partial unique index on (source_id, external_id) is what turns that race
            // into a clean failure instead of a duplicate row; the loser just re-reads.
            logger.LogInformation(
                "Concurrent insert detected during IGDB upsert; re-reading the winning rows.");

            // The failed Added entities are still tracked and would shadow the real rows.
            db.ChangeTracker.Clear();

            return await db.Games
                .AsNoTracking()
                .Where(game => game.SourceId == SeedData.Sources.Igdb
                               && externalIds.Contains(game.ExternalId!))
                .ToDictionaryAsync(game => game.ExternalId!, StringComparer.Ordinal, cancellationToken);
        }

        return tracked;
    }

    /// <summary>
    /// Copies IGDB-owned fields onto the entity. Deliberately leaves the hltb_* columns and
    /// primary_genre alone: those are written by HltbService and by the reader respectively,
    /// and both must survive every refresh from IGDB. A search re-running over a title that has
    /// already been matched to HowLongToBeat must not undo that work.
    /// </summary>
    private static void ApplyMetadata(IgdbGame source, Game target)
    {
        target.Title = source.Name!;
        target.CoverUrl = IgdbImage.CoverUrl(source.Cover?.ImageId);

        // Read in UTC rather than the journal zone. This is compared against HowLongToBeat's
        // release_world, which is a bare year belonging to no timezone at all, so localising
        // would only invent a distinction the other side of the comparison cannot carry.
        target.ReleaseYear = source.FirstReleaseDate is { } seconds
            ? DateTimeOffset.FromUnixTimeSeconds(seconds).UtcDateTime.Year
            : null;

        // The release calendar's window, which is a different fact from the year above however
        // much the two look like duplicates. The year is a bare number compared against
        // HowLongToBeat's release_world; this is a span of days with a precision attached, and
        // repointing one at the other re-breaks the matcher on a December release.
        //
        // Written every time rather than only when absent: a date that slips is the whole reason
        // the daily refresh exists, and it slips in both directions — a dated game pulled back to
        // TBD has to lose its window, not keep a date the publisher has withdrawn. All three
        // move together or ck_media_release_window refuses the row.
        var window = IgdbRelease.WindowOf(source);
        target.ReleaseDate = window.Start;
        target.ReleaseEnd = window.End;
        target.ReleasePrecision = window.Precision;
        target.ReleaseStatus = IgdbRelease.StatusOf(source);

        target.Platforms =
        [
            .. (source.Platforms ?? [])
                .Select(platform => platform.Name)
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .Select(name => name!)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Order(StringComparer.OrdinalIgnoreCase)
        ];

        // The same platforms as IGDB shortens them, PS3 for PlayStation 3, which is how the
        // queue's lines and rows name them (#32). In IGDB's order rather than sorted, the order
        // the picked renders drew, and a platform IGDB never shortened keeps its full name, so
        // the line is never a platform short.
        target.PlatformShortNames =
        [
            .. (source.Platforms ?? [])
                .Select(platform => string.IsNullOrWhiteSpace(platform.Abbreviation)
                    ? platform.Name
                    : platform.Abbreviation)
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .Select(name => name!)
                .Distinct(StringComparer.OrdinalIgnoreCase)
        ];

        target.Developers =
        [
            .. (source.InvolvedCompanies ?? [])
                .Where(company => company.Developer
                                  && !string.IsNullOrWhiteSpace(company.Company?.Name))
                .Select(company => company.Company!.Name!)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Order(StringComparer.OrdinalIgnoreCase)
        ];

        target.Genres =
        [
            .. (source.Genres ?? [])
                .Select(genre => genre.Name)
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .Select(name => name!)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Order(StringComparer.OrdinalIgnoreCase)
        ];
    }

    private static string ExternalIdOf(IgdbGame game) =>
        game.Id.ToString(CultureInfo.InvariantCulture);

    private static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation
        };
}
