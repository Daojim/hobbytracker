using HobbyTracker.Api.Integrations.Igdb;
using HobbyTracker.Api.Integrations.Igdb.Models;

namespace HobbyTracker.Api.Tests.Infrastructure;

/// <summary>
/// Stands in for IGDB so tests never touch the network.
///
/// That this is a two-line swap is a payoff from the IGDB work keeping IIgdbClient an interface:
/// the catalog service and the endpoint are exercised exactly as they run in production, with
/// only the outermost HTTP boundary replaced.
/// </summary>
public sealed class FakeIgdbClient : IIgdbClient
{
    private readonly List<(string Search, int Limit, bool OtherNames)> _calls = [];

    /// <summary>
    /// Every search this client was asked for, in order, and whether it asked for other names too,
    /// as a pasted line's question does.
    /// </summary>
    public IReadOnlyList<(string Search, int Limit, bool OtherNames)> Calls => _calls;

    /// <summary>Canned results per search term. Falls back to <see cref="DefaultResults"/>.</summary>
    public Dictionary<string, List<IgdbGame>> Results { get; } = new(StringComparer.OrdinalIgnoreCase);

    public List<IgdbGame> DefaultResults { get; set; } = [];

    /// <summary>Set to make the next call throw, for exercising the 502 path.</summary>
    public Exception? ThrowOnNextCall { get; set; }

    public Task<IReadOnlyList<IgdbGame>> SearchGamesAsync(
        string search, int limit, CancellationToken cancellationToken) =>
        SearchAsync(search, limit, otherNames: false);

    /// <summary>
    /// The same answers as <see cref="SearchGamesAsync"/>. Whatever other names a test gave a game
    /// are on it either way, as they would be on IGDB; only the real client's question differs.
    /// </summary>
    public Task<IReadOnlyList<IgdbGame>> SearchGamesWithOtherNamesAsync(
        string search, int limit, CancellationToken cancellationToken) =>
        SearchAsync(search, limit, otherNames: true);

    private Task<IReadOnlyList<IgdbGame>> SearchAsync(string search, int limit, bool otherNames)
    {
        _calls.Add((search, limit, otherNames));

        if (ThrowOnNextCall is { } exception)
        {
            ThrowOnNextCall = null;
            throw exception;
        }

        var results = Results.TryGetValue(search, out var found) ? found : DefaultResults;

        // Honour limit the way IGDB would, so tests can assert on it meaningfully.
        return Task.FromResult<IReadOnlyList<IgdbGame>>([.. results.Take(limit)]);
    }


    /// <summary>Every set of ids the backfill asked for, in order.</summary>
    public List<int[]> IdLookups { get; } = [];

    /// <summary>Canned results per IGDB id, for the backfill path.</summary>
    public Dictionary<int, IgdbGame> ById { get; } = [];

    public Task<IReadOnlyList<IgdbGame>> GetGamesAsync(
        IEnumerable<int> ids, CancellationToken cancellationToken)
    {
        var wanted = ids.ToArray();
        IdLookups.Add(wanted);

        if (ThrowOnNextCall is { } exception)
        {
            ThrowOnNextCall = null;
            throw exception;
        }

        return Task.FromResult<IReadOnlyList<IgdbGame>>(
            [.. wanted.Where(ById.ContainsKey).Select(id => ById[id])]);
    }

    // ------------------------------------------------------------------------------ discovery

    /// <summary>
    /// What each of the Discover page's four questions answers with: the whole ordering, in IGDB's
    /// order, which the fake slices the way IGDB does.
    ///
    /// <para>
    /// A null is a place IGDB ranked and then would not describe — PopScore's second question
    /// declining a game its ranking holds. Only <see cref="PlayingNow"/> can really have one,
    /// because the other three filter inside a single question, before IGDB counts places.
    /// </para>
    /// </summary>
    public List<IgdbGame?> NewReleases { get; set; } = [];

    public List<IgdbGame?> Anticipated { get; set; } = [];

    public List<IgdbGame?> MostRated { get; set; } = [];

    public List<IgdbGame?> PlayingNow { get; set; } = [];

    /// <summary>
    /// Every discovery question asked, in order: which list, from which place, how many places,
    /// and the window for the one list that has a window. Kept apart from <see cref="Calls"/> so a
    /// test about the once-a-day cache can count these without a search in the same test counting too.
    /// </summary>
    public List<(string List, int Offset, int Limit, DateTimeOffset? Since, DateTimeOffset? Until)> DiscoverCalls { get; } = [];

    public Task<IgdbSlice> GetNewReleasesAsync(
        DateTimeOffset since, DateTimeOffset until, int offset, int limit, CancellationToken cancellationToken) =>
        Discover(nameof(NewReleases), NewReleases, offset, limit, since, until);

    public Task<IgdbSlice> GetAnticipatedAsync(
        DateTimeOffset now, int offset, int limit, CancellationToken cancellationToken) =>
        Discover(nameof(Anticipated), Anticipated, offset, limit);

    public Task<IgdbSlice> GetMostRatedAsync(int offset, int limit, CancellationToken cancellationToken) =>
        Discover(nameof(MostRated), MostRated, offset, limit);

    public Task<IgdbSlice> GetPlayingNowAsync(int offset, int limit, CancellationToken cancellationToken) =>
        Discover(nameof(PlayingNow), PlayingNow, offset, limit);

    private Task<IgdbSlice> Discover(
        string list,
        List<IgdbGame?> ordering,
        int offset,
        int limit,
        DateTimeOffset? since = null,
        DateTimeOffset? until = null)
    {
        DiscoverCalls.Add((list, offset, limit, since, until));

        if (ThrowOnNextCall is { } exception)
        {
            ThrowOnNextCall = null;
            throw exception;
        }

        // Offset and limit the way IGDB applies them, counting the places a null stands in.
        var places = ordering.Skip(offset).Take(limit).ToList();

        return Task.FromResult(new IgdbSlice(
            [
                .. places
                    .Select((game, index) => (Game: game, Place: offset + index))
                    .Where(ranked => ranked.Game is not null)
                    .Select(ranked => new IgdbRanked(ranked.Place, ranked.Game!)),
            ],
            Ended: places.Count < limit));
    }

    // ------------------------------------------------------------------ from your ratings
    //
    // Both questions are answered out of ById, as a lookup by id is, so a board's titles and the
    // games they name are one catalogue set up with SetGames.

    /// <summary>Every set of ids From your ratings' first question asked about, in order.</summary>
    public List<int[]> SimilarLookups { get; } = [];

    /// <summary>Every set of ids its second question asked about, and the floor it asked for.</summary>
    public List<(int[] Ids, int FewestRatings)> DiscoverableLookups { get; } = [];

    public Task<IReadOnlyList<IgdbGame>> GetSimilarGamesAsync(
        IEnumerable<int> ids, CancellationToken cancellationToken)
    {
        var wanted = ids.ToArray();
        SimilarLookups.Add(wanted);

        if (ThrowOnNextCall is { } exception)
        {
            ThrowOnNextCall = null;
            throw exception;
        }

        return Task.FromResult<IReadOnlyList<IgdbGame>>(
            [.. wanted.Where(ById.ContainsKey).Select(id => ById[id])]);
    }

    public Task<IReadOnlyList<IgdbGame>> GetDiscoverableAsync(
        IEnumerable<int> ids, int fewestRatings, CancellationToken cancellationToken)
    {
        var wanted = ids.ToArray();
        DiscoverableLookups.Add((wanted, fewestRatings));

        if (ThrowOnNextCall is { } exception)
        {
            ThrowOnNextCall = null;
            throw exception;
        }

        // The floor the way IGDB applies `total_rating_count >= n`: inside the question, and a game
        // nobody has rated carries no count at all, which no floor keeps. The Discover filter is the
        // client's clause and IgdbClientTests' to pin; nothing here stands in for it.
        return Task.FromResult<IReadOnlyList<IgdbGame>>(
        [
            .. wanted
                .Where(ById.ContainsKey)
                .Select(id => ById[id])
                .Where(game => game.TotalRatingCount is { } count && count >= fewestRatings),
        ]);
    }

    // -------------------------------------------------------------- a game's pages elsewhere

    /// <summary>Every id the question for a game's slug and Steam page was asked about, in order.</summary>
    public List<int> StoreLinkLookups { get; } = [];

    /// <summary>
    /// What that question finds, per IGDB id. An id absent from here is one IGDB does not know.
    /// Kept apart from <see cref="ById"/>, because the real question asks for other fields than a
    /// refresh does and a test should say which answer it is setting up.
    /// </summary>
    public Dictionary<int, IgdbGame> StoreLinks { get; } = [];

    public Task<IgdbGame?> GetStoreLinksAsync(int id, CancellationToken cancellationToken)
    {
        StoreLinkLookups.Add(id);

        if (ThrowOnNextCall is { } exception)
        {
            ThrowOnNextCall = null;
            throw exception;
        }

        return Task.FromResult(StoreLinks.GetValueOrDefault(id));
    }

    /// <summary>
    /// A game's slug and Steam pages, the way IGDB answers the question for them: the store page as a
    /// <c>websites</c> row of Steam's type, and Steam's ids as <c>external_games</c> rows of Steam's
    /// source. A Steam id is a string on the wire, as it is on IGDB.
    /// </summary>
    public static IgdbGame Links(
        int id,
        string? slug,
        int? storePage = null,
        params int[] steamIds) => new()
        {
            Id = id,
            Slug = slug,
            Websites = storePage is { } app
                ?
                [
                    new IgdbWebsite { Url = "https://example.com/", Type = 1 },
                    new IgdbWebsite { Url = $"https://store.steampowered.com/app/{app}/", Type = 13 },
                ]
                : [new IgdbWebsite { Url = "https://example.com/", Type = 1 }],
            ExternalGames =
            [
                new IgdbExternalGame { Uid = "1558393671", ExternalGameSource = 5 },
                .. steamIds.Select(steam => new IgdbExternalGame
                {
                    Uid = steam.ToString(System.Globalization.CultureInfo.InvariantCulture),
                    ExternalGameSource = 1,
                }),
            ],
        };

    public void SetResults(string search, params IgdbGame[] games) =>
        Results[search] = [.. games];

    /// <summary>
    /// What a lookup by id will find, replacing whatever was there. Passing nothing is a real
    /// case rather than a degenerate one: IGDB stops answering for entries that get merged or
    /// withdrawn, and a refresh has to leave those rows as they were.
    /// </summary>
    public void SetGames(params IgdbGame[] games)
    {
        ById.Clear();

        foreach (var game in games)
        {
            ById[game.Id] = game;
        }
    }

    /// <summary>Builds an IGDB game the way the real API shapes one.</summary>
    /// <param name="releaseDate">
    /// Taken as a day and sent as midnight UTC of it, which is how IGDB sends one. For a vague
    /// <paramref name="dateFormat"/> give the day IGDB would give — the <i>last</i> of the
    /// window, so "Q3 2026" is 30 September — since reproducing that is most of the point.
    /// </param>
    /// <param name="dateFormat">
    /// One of IGDB's eight: YYYYMMDD, YYYYMM, YYYY, YYYYQ1-Q4, TBD. Null alongside a date means
    /// a game whose release_dates rows IGDB has pruned, which is a real shape and its own test.
    /// </param>
    /// <param name="similarGames">What IGDB calls like it, by id. Ten on the live API, always.</param>
    /// <param name="parentGame">
    /// The game it is a version of, carrying that game's own similar games — the shape
    /// <c>parent_game.similar_games</c> asks for. Build it with this method too.
    /// </param>
    /// <param name="ratings">How many people have rated it: <c>total_rating_count</c>.</param>
    public static IgdbGame Game(
        int id,
        string name,
        string? coverImageId = null,
        string[]? platforms = null,
        string[]? developers = null,
        string[]? genres = null,
        DateOnly? releaseDate = null,
        string? dateFormat = null,
        string? gameStatus = null,
        int[]? similarGames = null,
        IgdbGame? parentGame = null,
        int? ratings = null,
        string[]? otherNames = null,
        string?[]? platformShortNames = null) => new()
        {
            Id = id,
            Name = name,
            AlternativeNames = otherNames is null
                ? null
                : [.. otherNames.Select(other => new IgdbAlternativeName { Name = other })],
            SimilarGames = similarGames is null ? null : [.. similarGames],
            ParentGame = parentGame,
            TotalRatingCount = ratings,
            FirstReleaseDate = releaseDate is { } day
                ? new DateTimeOffset(day.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).ToUnixTimeSeconds()
                : null,
            ReleaseDates = dateFormat is null
                ? null
                :
                [
                    new IgdbReleaseDate
                    {
                        // A TBD row carries no date at all, which is what IGDB actually sends
                        // and what the matching has to walk over.
                        Date = releaseDate is { } announced
                            ? new DateTimeOffset(announced.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero).ToUnixTimeSeconds()
                            : null,
                        DateFormat = new IgdbDateFormat { Format = dateFormat },
                    },
                ],
            GameStatus = gameStatus is null ? null : new IgdbGameStatus { Status = gameStatus },
            Cover = coverImageId is null ? null : new IgdbCover { ImageId = coverImageId },
            Platforms =
            [
                .. (platforms ?? []).Select((p, at) =>
                    new IgdbPlatform { Name = p, Abbreviation = platformShortNames?[at] }),
            ],
            Genres = [.. (genres ?? []).Select(g => new IgdbGenre { Name = g })],
            InvolvedCompanies =
            [
                .. (developers ?? []).Select(d => new IgdbInvolvedCompany
                {
                    Developer = true,
                    Company = new IgdbCompany { Name = d },
                }),
            ],
        };
}
