using HobbyTracker.Api.Integrations.Hltb;

namespace HobbyTracker.Api.Services;

/// <summary>
/// Decides which of HowLongToBeat's candidates is the game, or that none of them is.
///
/// This is the work of the HowLongToBeat feature; fetching is not. The two sites disagree about
/// titles constantly — remasters, anniversary editions, subtitle punctuation, paired releases
/// filed as one entry — and a wrong number here is worse than no number, because the whole point
/// is answering "can I finish this before the weekend is out". So refusing is an ordinary outcome
/// rather than a failure, and the two ways of refusing are deliberate and different:
///
///   * the numerals must agree, outright. "Final Fantasy VII" against "Final Fantasy VIII" scores
///     about 0.97 on letters alone, so no threshold worth having could separate them.
///   * the winner must beat the runner-up by a margin. HowLongToBeat lists "Resident Evil 4"
///     twice under exactly that title, for 2005 and for 2023; picking either on a tie is a coin
///     flip that looks from outside exactly like a confident match.
///
/// Pure and static on purpose. It is the piece most likely to need adjusting as odd titles turn
/// up, and having nothing to fetch or stub is what keeps that a matter of adding a line to the
/// test file rather than arranging a world first.
/// </summary>
public static class HltbMatcher
{
    /// <summary>
    /// The best candidate, or null when none of them is convincing enough to write down.
    /// </summary>
    /// <param name="title">The title as IGDB has it.</param>
    /// <param name="releaseYear">
    /// IGDB's release year, when known. It separates two identical titles and does nothing else:
    /// a lone candidate is never refused over it, because HowLongToBeat files a re-release under
    /// the original's entry and dates it from the original's release. Without a year, two identical
    /// titles are refused rather than guessed between.
    /// </param>
    public static HltbGame? Match(
        string title,
        int? releaseYear,
        IReadOnlyList<HltbGame> candidates,
        HltbOptions options)
    {
        if (candidates.Count == 0)
        {
            return null;
        }

        var wanted = TitleComparison.Normalise(title);
        var wantedNumerals = TitleComparison.NumeralsIn(wanted);

        // Scored on the title alone first, because whether the year is allowed a say depends on
        // how many candidates survive this.
        var scored = candidates
            .Select(candidate => (Candidate: candidate, Score: ScoreOf(candidate, wanted, wantedNumerals)))
            .Where(entry => entry.Score is not null)
            .Select(entry => (entry.Candidate, Score: entry.Score!.Value))
            .ToList();

        // The year is a tie-breaker, so it only speaks when there is a tie to break.
        //
        // Letting it veto a lone candidate refuses the only answer either site has, and it did:
        // HowLongToBeat files a re-release under the entry for the original and dates that entry
        // from the original's release, so "Paper Mario: The Thousand-Year Door" came back as one
        // candidate dated 2004 against IGDB's 2024, scored 1.0 on the title, and was thrown away
        // at 0.7. The threshold leaves 0.1 of headroom and the penalty starts at 0.2, so any gap
        // past a year was a disqualification wearing a penalty's clothes.
        if (scored.Count > 1)
        {
            scored = [.. scored.Select(entry => (entry.Candidate,
                Score: TitleComparison.PenalisedForYear(entry.Score, releaseYear, entry.Candidate.ReleaseYear)))];
        }

        scored = [.. scored.OrderByDescending(entry => entry.Score)];

        if (scored.Count == 0 || scored[0].Score < options.MatchThreshold)
        {
            return null;
        }

        // One candidate has nothing to be ambiguous against, so the margin has no opinion on it.
        if (scored.Count > 1 && scored[0].Score - scored[1].Score < options.AmbiguityMargin)
        {
            return null;
        }

        return scored[0].Candidate;
    }

    /// <summary>
    /// How much this candidate looks like the title, or null if it is disqualified outright.
    ///
    /// Scored against the candidate's own name and every alias it carries, because which of them
    /// IGDB happens to use is not something the two sites ever agreed on — but only the variants
    /// whose numerals match, so an alias cannot smuggle a sequel past the rule.
    /// </summary>
    private static double? ScoreOf(
        HltbGame candidate, string wanted, IReadOnlyList<int> wantedNumerals)
    {
        var comparable = new[] { candidate.Name }
            .Concat(candidate.Aliases)
            .Select(TitleComparison.Normalise)
            .Where(name => name.Length > 0 && TitleComparison.NumeralsIn(name).SequenceEqual(wantedNumerals))
            .ToList();

        if (comparable.Count == 0)
        {
            return null;
        }

        return comparable.Max(name => TitleComparison.Similarity(wanted, name));
    }
}
