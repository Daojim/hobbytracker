using System.Globalization;
using System.Text.RegularExpressions;
using HobbyTracker.Api.Contracts;

namespace HobbyTracker.Api.Services;

/// <summary>One title a search answered a pasted line with, as the matcher reads it.</summary>
/// <param name="Id">Whatever the caller needs back: a media id from the paste's question.</param>
/// <param name="Title">The provider's name for it.</param>
/// <param name="OtherNames">The provider's other names for it, where its shorthand lives.</param>
/// <param name="ReleaseYear">The year it came out, which only a year in brackets ever reads.</param>
public sealed record PasteCandidate(
    int Id, string Title, IReadOnlyList<string> OtherNames, int? ReleaseYear);

/// <summary>
/// A line's outcome and the titles it names: the one found, or the choices, the most relevant
/// first. Empty when nothing was found.
/// </summary>
public sealed record PasteMatch(PasteOutcome Outcome, IReadOnlyList<int> Ids);

/// <summary>
/// Which title a line pasted into the queue's box means, or that it cannot say.
///
/// <para>
/// <b>It refuses to guess, as <see cref="HltbMatcher"/> does, and keeps its checks</b>
/// (<see cref="TitleComparison"/>): numerals agree outright, a candidate is 0.9 alike, and the
/// best is 0.05 ahead of the next or the line asks. A wrong title queued and added is a history
/// with a game in it nobody played, and a question costs a press.
/// </para>
///
/// <para>
/// <b>Where it differs is in what a name is.</b> People write a list in shorthand — <i>MGSV</i>,
/// <i>totk</i>, <i>DMC4</i>, <i>origami king</i> — and IGDB keeps most of it among a game's other
/// names, so each candidate is matched by its name or any of those. When none is close, the part
/// after a colon is tried, which is how people write a Zelda or a Paper Mario. The rule was picked
/// at #32's workshop on 27 November 2026, run over the user's own list against five others: seven
/// of nine matched and none wrongly. The cases are <c>PasteMatcherTests</c>'.
/// </para>
///
/// <para>
/// Pure and static, for <see cref="HltbMatcher"/>'s reason: the piece most likely to need a new
/// case, kept to adding a line to a test rather than arranging a world.
/// </para>
/// </summary>
public static partial class PasteMatcher
{
    /// <summary>
    /// How alike a name has to be. <see cref="Integrations.Hltb.HltbOptions"/>' value, calibrated
    /// there against a real library, and the one the workshop measured the user's list with.
    /// Constants rather than options: two matchers starting at one value is not one setting.
    /// </summary>
    public const double MatchThreshold = 0.9;

    /// <summary>How far ahead the best has to be before the line stops asking.</summary>
    public const double AmbiguityMargin = 0.05;

    /// <summary>How many choices a line offers, the most relevant first: the box draws three.</summary>
    public const int MostChoices = 3;

    /// <summary>
    /// A line's words, and a year in brackets at its end: <i>Resident Evil 4 (2005)</i>. The
    /// search is asked about the words alone, and the year only ever breaks a tie.
    /// </summary>
    public static (string Words, int? Year) Read(string line)
    {
        var match = YearAtTheEnd().Match(line);

        return match.Success
            ? (match.Groups["words"].Value, int.Parse(match.Groups["year"].Value, CultureInfo.InvariantCulture))
            : (line, null);
    }

    /// <summary>
    /// What the line matches among the search's answers to its words, which come in the search's
    /// own order, the most relevant first.
    /// </summary>
    public static PasteMatch Match(string line, IReadOnlyList<PasteCandidate> candidates)
    {
        if (candidates.Count == 0)
        {
            return new PasteMatch(PasteOutcome.NotFound, []);
        }

        var (words, year) = Read(line);
        var wanted = TitleComparison.Normalise(words);
        var numerals = TitleComparison.NumeralsIn(wanted);

        // Names first, and the part after a colon only when no name is close. Mixed into one
        // pass, Final Fantasy VII answered to Crisis Core: Final Fantasy VII as well as itself.
        var close = Close(candidates, wanted, numerals, NamesOf);

        if (close.Count == 0)
        {
            close = Close(candidates, WithoutArticle(wanted), numerals, SubtitlesOf);
        }

        if (close.Count == 0)
        {
            return new PasteMatch(
                PasteOutcome.NothingClose,
                [.. candidates.Take(MostChoices).Select(candidate => candidate.Id)]);
        }

        var tied = TiedWithTheBest(close);

        if (tied.Count > 1 && year is not null)
        {
            tied = NarrowedByYear(tied, year.Value);
        }

        return tied.Count == 1
            ? new PasteMatch(PasteOutcome.Found, [tied[0].Candidate.Id])
            : new PasteMatch(
                PasteOutcome.Tie,
                [.. tied.Take(MostChoices).Select(entry => entry.Candidate.Id)]);
    }

    /// <summary>
    /// The candidates at least <see cref="MatchThreshold"/> alike by the forms given, the most
    /// alike first and the search's order among equals.
    /// </summary>
    private static List<(PasteCandidate Candidate, double Score)> Close(
        IReadOnlyList<PasteCandidate> candidates,
        string wanted,
        IReadOnlyList<int> numerals,
        Func<PasteCandidate, IEnumerable<string>> forms) =>
    [
        .. candidates
            .Select(candidate => (Candidate: candidate, Score: ScoreOf(candidate, wanted, numerals, forms)))
            .Where(entry => entry.Score >= MatchThreshold)
            .Select(entry => (entry.Candidate, Score: entry.Score!.Value))
            .OrderByDescending(entry => entry.Score),
    ];

    /// <summary>
    /// How alike the closest of a candidate's forms is, or null when none of them carries the
    /// line's numerals — so another name cannot smuggle a sequel past the rule.
    /// </summary>
    private static double? ScoreOf(
        PasteCandidate candidate,
        string wanted,
        IReadOnlyList<int> numerals,
        Func<PasteCandidate, IEnumerable<string>> forms)
    {
        var comparable = forms(candidate)
            .Where(form => form.Length > 0 && TitleComparison.NumeralsIn(form).SequenceEqual(numerals))
            .ToList();

        return comparable.Count == 0
            ? null
            : comparable.Max(form => TitleComparison.Similarity(wanted, form));
    }

    /// <summary>The name and every other name, normalised.</summary>
    private static IEnumerable<string> NamesOf(PasteCandidate candidate) =>
        new[] { candidate.Title }.Concat(candidate.OtherNames).Select(TitleComparison.Normalise);

    /// <summary>
    /// The part after the last colon of the name and of every other name, normalised and without
    /// a leading article, as the line is held for this pass: <i>a link between worlds</i> against
    /// <i>The Legend of Zelda: A Link Between Worlds</i>.
    /// </summary>
    private static IEnumerable<string> SubtitlesOf(PasteCandidate candidate) =>
        new[] { candidate.Title }
            .Concat(candidate.OtherNames)
            .Select(name => name.LastIndexOf(':') is var at and >= 0 ? name[(at + 1)..] : null)
            .OfType<string>()
            .Select(subtitle => WithoutArticle(TitleComparison.Normalise(subtitle)));

    private static string WithoutArticle(string normalised) =>
        LeadingArticle().Replace(normalised, string.Empty, 1);

    /// <summary>Every close candidate less than the margin behind the best.</summary>
    private static List<(PasteCandidate Candidate, double Score)> TiedWithTheBest(
        List<(PasteCandidate Candidate, double Score)> close) =>
        [.. close.Where(entry => close[0].Score - entry.Score < AmbiguityMargin)];

    /// <summary>
    /// A tie narrowed by the line's year, as <see cref="HltbMatcher"/> lets IGDB's year speak: a
    /// year apart is agreement, and further apart costs a tenth a year, three tenths at most.
    ///
    /// <para>
    /// <b>Only ever among the tied</b>, so the year breaks a tie and does nothing else. The
    /// workshop's port penalised every candidate, as <see cref="HltbMatcher"/> does, which gives
    /// every line it measured the same answer — and would refuse the one game called Celeste over
    /// <i>Celeste (2010)</i>, where the pick says a year never refuses a lone match. A year that
    /// rules out every one of them leaves the tie as it was, the name having matched.
    /// </para>
    /// </summary>
    private static List<(PasteCandidate Candidate, double Score)> NarrowedByYear(
        List<(PasteCandidate Candidate, double Score)> tied, int year)
    {
        List<(PasteCandidate Candidate, double Score)> still =
        [
            .. tied
                .Select(entry => (entry.Candidate,
                    Score: TitleComparison.PenalisedForYear(entry.Score, year, entry.Candidate.ReleaseYear)))
                .Where(entry => entry.Score >= MatchThreshold)
                .OrderByDescending(entry => entry.Score),
        ];

        return still.Count == 0 ? tied : TiedWithTheBest(still);
    }

    /// <summary>A year in brackets at the end of a line, after at least one word.</summary>
    [GeneratedRegex(@"^(?<words>.*?\S)\s*\((?<year>\d{4})\)\s*$")]
    private static partial Regex YearAtTheEnd();

    [GeneratedRegex("^(a|an|the) ")]
    private static partial Regex LeadingArticle();
}
