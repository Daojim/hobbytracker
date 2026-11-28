using System.Diagnostics;
using System.Globalization;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Integrations.Igdb;
using HobbyTracker.Api.Integrations.Igdb.Models;
using HobbyTracker.Api.Tests.Infrastructure;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace HobbyTracker.Api.Tests.Endpoints;

/// <summary>
/// <c>GET /api/games/match</c>: one line pasted into the queue's box, asked of IGDB as a search
/// with every answer's other names, kept as a search keeps what it finds, and held against those
/// answers by <c>PasteMatcher</c>, whose own cases are <c>PasteMatcherTests</c>'. These are the
/// route's: what it asks IGDB, what it keeps, and what it answers.
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class PastingTests(PostgresFixture postgres) : DatabaseTestBase(postgres)
{
    [Fact]
    public async Task Finds_the_game_a_line_names_by_another_name()
    {
        Igdb.SetResults("MGSV", Game(1985, "Metal Gear Solid V: The Phantom Pain", 2015,
            otherNames: ["MGSV", "The Phantom Pain"]));

        var line = await MatchAsync("MGSV");

        line.Outcome.ShouldBe(PasteOutcome.Found);
        var found = line.Found.ShouldNotBeNull();
        found.Title.ShouldBe("Metal Gear Solid V: The Phantom Pain");
        found.ExternalId.ShouldBe("1985");

        // The media id a queue keeps and an add sends: the row the search's upsert wrote.
        found.Id.ShouldBe(await MediaIdOfAsync("1985"));
        line.Choices.ShouldBeEmpty();
    }

    [Fact]
    public async Task Asks_igdb_once_about_the_lines_words_with_other_names_and_never_its_year()
    {
        // A year in brackets breaks a tie between the answers. In the question it would only
        // narrow IGDB's full-text search to games with a 2005 in their names.
        Igdb.SetResults("Resident Evil 4", Game(974, "Resident Evil 4", 2005));

        await MatchAsync("Resident Evil 4 (2005)");

        var call = Igdb.Calls.ShouldHaveSingleItem();
        call.Search.ShouldBe("Resident Evil 4");
        call.OtherNames.ShouldBeTrue();

        // The strip's own default, which the workshop measured every line with.
        call.Limit.ShouldBe(20);
    }

    [Fact]
    public async Task Asks_which_one_when_two_games_share_a_name_the_most_played_first()
    {
        Igdb.SetResults("Resident Evil 4",
            Game(974, "Resident Evil 4", 2005, ratings: 900),
            Game(132181, "Resident Evil 4", 2023, ratings: 1_500));

        var line = await MatchAsync("Resident Evil 4");

        line.Outcome.ShouldBe(PasteOutcome.Tie);
        line.Found.ShouldBeNull();

        // In the search's own order, IgdbRelevance's, which puts the more played first.
        line.Choices.Select(choice => choice.ExternalId).ShouldBe(["132181", "974"]);
    }

    [Fact]
    public async Task Lets_a_year_in_brackets_settle_a_tie()
    {
        Igdb.SetResults("Resident Evil 4",
            Game(974, "Resident Evil 4", 2005, ratings: 900),
            Game(132181, "Resident Evil 4", 2023, ratings: 1_500));

        var line = await MatchAsync("Resident Evil 4 (2005)");

        line.Outcome.ShouldBe(PasteOutcome.Found);
        line.Found.ShouldNotBeNull().ExternalId.ShouldBe("974");
    }

    [Fact]
    public async Task Offers_the_searchs_next_best_beside_a_game_found()
    {
        // What "Not this one" offers. The user's Persona 4 was the 2008 game, and Golden is the
        // one somebody might have meant instead.
        Igdb.SetResults("persona 4",
            Game(2985, "Persona 4 Golden", 2012, ratings: 2_000, otherNames: ["P4G"]),
            Game(9600, "Persona 4", 2008, ratings: 1_200),
            Game(9601, "Persona 4 Arena", 2012, ratings: 300),
            Game(9602, "Persona 4: Dancing All Night", 2015, ratings: 200),
            Game(9603, "Persona 4 Arena Ultimax", 2013, ratings: 100));

        var line = await MatchAsync("persona 4");

        line.Outcome.ShouldBe(PasteOutcome.Found);
        line.Found.ShouldNotBeNull().ExternalId.ShouldBe("9600");
        line.Choices.Select(choice => choice.ExternalId).ShouldBe(["2985", "9601", "9602"]);
    }

    [Fact]
    public async Task Offers_the_searchs_best_three_when_nothing_is_close()
    {
        Igdb.SetResults("smash bros",
            Game(1627, "Super Smash Bros. Melee", 2001, ratings: 900),
            Game(90101, "Super Smash Bros. Ultimate", 2018, ratings: 800),
            Game(1628, "Super Smash Bros. Brawl", 2008, ratings: 700),
            Game(1626, "Super Smash Bros.", 1999, ratings: 600));

        var line = await MatchAsync("smash bros");

        line.Outcome.ShouldBe(PasteOutcome.NothingClose);
        line.Found.ShouldBeNull();
        line.Choices.Select(choice => choice.ExternalId).ShouldBe(["1627", "90101", "1628"]);
    }

    [Fact]
    public async Task Says_so_when_the_search_finds_nothing()
    {
        var line = await MatchAsync("sekrio");

        line.Outcome.ShouldBe(PasteOutcome.NotFound);
        line.Found.ShouldBeNull();
        line.Choices.ShouldBeEmpty();
    }

    [Fact]
    public async Task Keeps_what_it_found_as_a_search_does_and_once()
    {
        // A lookup is a search, so a paste grows the catalogue as typing those names would, and
        // pasting a line twice writes nothing new.
        Igdb.SetResults("mgs3",
            Game(379, "Metal Gear Solid 3: Snake Eater", 2004, otherNames: ["MGS3"]),
            Game(479, "Metal Gear Solid 3: Subsistence", 2005, otherNames: ["MGS3"]));

        await MatchAsync("mgs3");
        await MatchAsync("mgs3");

        (await WithDbAsync(db => db.Media.CountAsync(Ct))).ShouldBe(2);
    }

    [Theory]
    [InlineData("/api/games/match")]
    [InlineData("/api/games/match?line=")]
    [InlineData("/api/games/match?line=%20%20")]
    public async Task Rejects_a_missing_or_blank_line(string url)
    {
        var response = await Client.GetAsync(url, Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        Igdb.Calls.ShouldBeEmpty();
    }

    [Fact]
    public async Task Reports_igdb_failure_as_502()
    {
        Igdb.ThrowOnNextCall = new IgdbException("IGDB rate limit exceeded (4 requests/second).");

        var response = await Client.GetAsync("/api/games/match?line=MGSV", Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.BadGateway);
    }

    [Fact]
    public async Task Asks_who_is_pasting()
    {
        var response = await AnonymousClient.GetAsync("/api/games/match?line=MGSV", Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        Igdb.Calls.ShouldBeEmpty();
    }

    [Fact]
    public async Task Asks_igdb_about_one_line_at_a_time_no_faster_than_the_floor()
    {
        // Lines come one after another, and the floor keeps a list of forty from being eighty
        // requests in the time IGDB allows four.
        using var paced = Factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration(
            (_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Igdb:MinMillisecondsBetweenPasteLines"] = "500",
            })));

        using var client = paced.CreateClient();
        client.DefaultRequestHeaders.Add(
            TestAuthHandler.UserHeader, UserId.ToString(CultureInfo.InvariantCulture));

        var elapsed = Stopwatch.StartNew();

        (await client.GetAsync("/api/games/match?line=MGSV", Ct)).EnsureSuccessStatusCode();
        (await client.GetAsync("/api/games/match?line=DMC4", Ct)).EnsureSuccessStatusCode();

        elapsed.Elapsed.ShouldBeGreaterThan(TimeSpan.FromMilliseconds(450));
        Igdb.Calls.Count.ShouldBe(2);
    }

    private async Task<PastedLineDto> MatchAsync(string line)
    {
        var response = await Client.GetAsync($"/api/games/match?line={Uri.EscapeDataString(line)}", Ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await ReadAsync<PastedLineDto>(response);
    }

    private Task<int> MediaIdOfAsync(string externalId) => WithDbAsync(db =>
        db.Media.Where(media => media.ExternalId == externalId).Select(media => media.Id).SingleAsync(Ct));

    private static IgdbGame Game(
        int id, string name, int year, int? ratings = null, string[]? otherNames = null) =>
        FakeIgdbClient.Game(id, name, releaseDate: new DateOnly(year, 6, 1),
            ratings: ratings, otherNames: otherNames);
}
