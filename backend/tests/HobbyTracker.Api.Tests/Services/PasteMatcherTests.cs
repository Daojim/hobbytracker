using System.Text.Json;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Services;

namespace HobbyTracker.Api.Tests.Services;

/// <summary>
/// What a line pasted into the queue's box matches: one title, a choice between some, or nothing.
///
/// <para>
/// <b>The cases are the workshop's, measured on 27 November 2026, not invented.</b> The user's own
/// list, pasted as they write it, and the lines added to reach the states theirs did not, each
/// asked of IGDB live through the app's own search, then IGDB asked by id for the alternative names
/// a search tile is never sent. <c>PasteMatcherCases.json</c> holds those answers in the order the
/// search gave them: IGDB's id, the name, the other names and the release year, for every title.
/// </para>
///
/// <para>
/// The rule is the one the workshop picked over five others: the name or one of IGDB's other
/// names, then the part after the colon when none is close; a tie asks, and a year in brackets
/// breaks it first. Seven of the user's nine lines matched, and none wrongly.
/// </para>
/// </summary>
public sealed class PasteMatcherTests
{
    /// <summary>The search's answer to each line, read once from the embedded cases.</summary>
    private static readonly IReadOnlyDictionary<string, IReadOnlyList<PasteCandidate>> Searched =
        LoadCases();

    [Theory]
    // The user's list, as they wrote it.
    [InlineData("MGSV", PasteOutcome.Found, 1985)] // Metal Gear Solid V: The Phantom Pain (2015)
    [InlineData("Link to the Past", PasteOutcome.Tie, 1026, 229416, 111858)] // 1991 · 2002 · Trump Anthology Episode 1
    [InlineData("Celeste", PasteOutcome.Found, 26226)] // Celeste (2018)
    [InlineData("sekiro", PasteOutcome.Found, 76882)] // Sekiro: Shadows Die Twice (2019)
    [InlineData("totk", PasteOutcome.Tie, 119388, 338073)] // 2023 · the 2025 Nintendo Switch 2 Edition
    [InlineData("a link between worlds", PasteOutcome.Found, 2909)] // The Legend of Zelda: A Link Between Worlds (2013)
    [InlineData("DMC4", PasteOutcome.Found, 112)] // Devil May Cry 4 (2008)
    [InlineData("persona 4", PasteOutcome.Found, 9600)] // Persona 4 (2008), never Golden
    [InlineData("origami king", PasteOutcome.Found, 133923)] // Paper Mario: The Origami King (2020)
    // The lines added to reach the states the list did not.
    [InlineData("Resident Evil 4", PasteOutcome.Tie, 974, 132181, 20065)] // 2005 · 2023 · 2011
    [InlineData("Resident Evil 4 (2005)", PasteOutcome.Tie, 974, 145191)] // both 2005
    [InlineData("Final Fantasy VII", PasteOutcome.Tie, 427, 207026, 207021)] // 1997 · 2015 · 1998
    [InlineData("Hollow Knight", PasteOutcome.Found, 14593)] // Hollow Knight (2017)
    [InlineData("The Elder Scrolls VI", PasteOutcome.Found, 81249)] // The Elder Scrolls VI: Sentinel, not out
    [InlineData("sekrio", PasteOutcome.NotFound)]
    // Ten more in the list's own shorthand.
    [InlineData("re4 remake", PasteOutcome.NotFound)]
    [InlineData("ff7 remake", PasteOutcome.Found, 11169)] // Final Fantasy VII Remake (2020)
    [InlineData("botw", PasteOutcome.Found, 7346)] // The Legend of Zelda: Breath of the Wild (2017)
    [InlineData("mgs3", PasteOutcome.Tie, 379, 479)] // Snake Eater (2004) · Subsistence (2005)
    [InlineData("pokemon red", PasteOutcome.Found, 1561)] // Pokémon Red Version (1996)
    [InlineData("smash bros", PasteOutcome.NothingClose, 1627, 90101, 1628)] // Melee · Ultimate · Brawl
    [InlineData("zelda", PasteOutcome.NothingClose, 7346, 1029, 1026)] // Breath of the Wild · Ocarina of Time · A Link to the Past
    [InlineData("witcher 3", PasteOutcome.Found, 1942)] // The Witcher 3: Wild Hunt (2015)
    [InlineData("p5r", PasteOutcome.Found, 114283)] // Persona 5 Royal (2019)
    [InlineData("ac unity", PasteOutcome.NotFound)]
    // The user's Castlevanias, each a version on their board of the original it shares a name with.
    [InlineData("Aria of Sorrow", PasteOutcome.Tie, 1134, 222412, 398836)] // 2003 · 2021 · 2008
    [InlineData("Castlevania: Circle of the Moon", PasteOutcome.Tie, 1132, 222410)] // 2001 · 2021
    [InlineData("Dawn of Sorrow", PasteOutcome.Tie, 1136, 315314, 398837)] // 2005 · 2024 · 2009
    public void Answers_every_line_as_the_workshop_measured(
        string line, PasteOutcome outcome, params int[] ids)
    {
        ShouldSay(Match(line), outcome, ids);
    }

    [Fact]
    public void Takes_shorthand_that_IGDB_keeps_as_another_name()
    {
        // A search tile is never sent IGDB's other names, and the user's shorthand is in them.
        // Without them the plan's own rule, names alone, matched two of the nine lines.
        ShouldSay(Match("MGSV"), PasteOutcome.Found, 1985);
        ShouldSay(Match("DMC4"), PasteOutcome.Found, 112);
        ShouldSay(Match("p5r"), PasteOutcome.Found, 114283);
    }

    [Fact]
    public void Asks_between_two_games_of_one_name_and_never_picks_either()
    {
        // IGDB files Resident Evil 4 four times under that name: the 2005 original, the 2023
        // remake, the 2011 remaster and the 2005 PC and PS2 version. Every one scores 1.0, and
        // taking the first would be a coin flip that looks exactly like a confident match.
        var match = Match("Resident Evil 4");

        match.Outcome.ShouldBe(PasteOutcome.Tie);
        match.Ids.ShouldContain(974);
        match.Ids.ShouldContain(132181);
    }

    [Fact]
    public void Never_matches_the_next_numbered_game()
    {
        // Final Fantasy VIII is in the answer, 0.97 alike on letters, and the numerals refuse it.
        var match = Match("Final Fantasy VII");

        match.Ids.ShouldNotContain(425);
        PasteMatcher.Match("Final Fantasy VII", [Candidate(425, "Final Fantasy VIII", 1999)])
            .Outcome.ShouldNotBe(PasteOutcome.Found);
    }

    [Fact]
    public void Tries_the_part_after_a_colon_when_no_name_is_close()
    {
        // How people write a Zelda or a Paper Mario.
        ShouldSay(Match("a link between worlds"), PasteOutcome.Found, 2909);
    }

    [Fact]
    public void Leaves_the_part_after_a_colon_alone_while_a_name_is_close()
    {
        // Mixed into one pass, the workshop's first run had Final Fantasy VII answer to Crisis
        // Core: Final Fantasy VII and Dirge of Cerberus: Final Fantasy VII as well as itself.
        var afterAColon = Searched["Final Fantasy VII"]
            .Where(candidate => candidate.Title.EndsWith(": Final Fantasy VII", StringComparison.Ordinal))
            .Select(candidate => candidate.Id)
            .ToList();

        afterAColon.Count.ShouldBe(2); // Crisis Core and Dirge of Cerberus

        var match = Match("Final Fantasy VII");

        match.Outcome.ShouldBe(PasteOutcome.Tie);
        match.Ids.ShouldNotContain(id => afterAColon.Contains(id));
    }

    [Fact]
    public void Says_nothing_was_found_when_the_search_found_nothing()
    {
        ShouldSay(Match("sekrio"), PasteOutcome.NotFound);
    }

    [Fact]
    public void Offers_the_searchs_best_three_when_nothing_is_close()
    {
        // The workshop's pick over Not found: a press settles it, where Not found sends the
        // person off to retype a line the search had good answers for.
        ShouldSay(Match("smash bros"), PasteOutcome.NothingClose, 1627, 90101, 1628);
    }

    [Fact]
    public void Lets_a_year_in_brackets_settle_a_tie()
    {
        // The search is asked about the words alone, so the candidates are the bare name's.
        ShouldSay(
            PasteMatcher.Match("Castlevania: Circle of the Moon (2001)", Searched["Castlevania: Circle of the Moon"]),
            PasteOutcome.Found, 1132);
    }

    [Fact]
    public void Lets_a_year_in_brackets_narrow_a_tie_it_cannot_settle()
    {
        // Two of IGDB's four came out in 2005, so the year still asks, between those two.
        ShouldSay(Match("Resident Evil 4 (2005)"), PasteOutcome.Tie, 974, 145191);
    }

    [Fact]
    public void Never_lets_a_year_refuse_the_one_game_that_matches()
    {
        // A year breaks ties and does nothing else, HltbMatcher's rule. Wrong by eight years, it
        // still leaves Celeste the one game called Celeste.
        ShouldSay(PasteMatcher.Match("Celeste (2010)", Searched["Celeste"]), PasteOutcome.Found, 26226);
    }

    [Fact]
    public void Asks_about_a_version_rather_than_giving_the_tie_to_its_original()
    {
        // The user's Aria of Sorrow is IGDB's 2021 entry, the Advance Collection's. A rule that gave
        // a tie to the original matched eight of the nine lines and would have added the wrong one.
        var match = Match("Aria of Sorrow");

        match.Outcome.ShouldBe(PasteOutcome.Tie);
        match.Ids.ShouldContain(222412);
    }

    [Fact]
    public void Shows_three_choices_at_most()
    {
        // Resident Evil 4 ties five ways. The box draws three, the most relevant first.
        Match("Resident Evil 4").Ids.Count.ShouldBe(3);
    }

    private static PasteMatch Match(string line) => PasteMatcher.Match(line, Searched[line]);

    /// <summary>
    /// The outcome and the titles, in order. A record's own equality would compare the lists by
    /// reference, and fail on a right answer.
    /// </summary>
    private static void ShouldSay(PasteMatch match, PasteOutcome outcome, params int[] ids)
    {
        match.Outcome.ShouldBe(outcome);
        match.Ids.ShouldBe(ids);
    }

    private static PasteCandidate Candidate(int id, string title, int? year) =>
        new(id, title, [], year);

    private static IReadOnlyDictionary<string, IReadOnlyList<PasteCandidate>> LoadCases()
    {
        // Embedded rather than copied beside the build, so no output path can leave it behind.
        using var stream = typeof(PasteMatcherTests).Assembly.GetManifestResourceStream(
            "HobbyTracker.Api.Tests.Services.PasteMatcherCases.json")!;

        var cases = JsonSerializer.Deserialize<Dictionary<string, List<CaseCandidate>>>(
            stream, new JsonSerializerOptions(JsonSerializerDefaults.Web))!;

        return cases.ToDictionary(
            entry => entry.Key,
            entry => (IReadOnlyList<PasteCandidate>)
            [
                .. entry.Value.Select(candidate =>
                    new PasteCandidate(candidate.Id, candidate.Title, candidate.OtherNames, candidate.Year)),
            ]);
    }

    private sealed record CaseCandidate(int Id, string Title, int? Year, List<string> OtherNames);
}
