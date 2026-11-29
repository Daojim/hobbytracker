using System.Globalization;
using System.Text;

namespace HobbyTracker.Api.Services;

/// <summary>
/// How alike two titles are, the checks <see cref="HltbMatcher"/> and <see cref="PasteMatcher"/>
/// share: one copy, so the two cannot come to disagree about what counts as the same name.
///
/// <para>
/// Written for HowLongToBeat, where IGDB's title is held against HowLongToBeat's, and lifted out
/// unchanged when a pasted line needed the same judgement: #32's workshop ported these line for
/// line and ran them over the user's own list before picking the paste's rule.
/// </para>
/// </summary>
public static class TitleComparison
{
    /// <summary>
    /// Folds away everything two sources are allowed to disagree about, and nothing else.
    ///
    /// Conservative deliberately. Aggressive normalising — dropping subtitles, stripping the word
    /// "edition", collapsing everything to letters — is how a matcher becomes confident about the
    /// wrong game, which is the one outcome either matcher exists to avoid.
    /// </summary>
    public static string Normalise(string value)
    {
        var folded = new StringBuilder(value.Length);

        foreach (var character in value.Normalize(NormalizationForm.FormD))
        {
            // Diacritics: HowLongToBeat writes "Pokémon" and its own alias says "Pokemon".
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            folded.Append(char.IsLetterOrDigit(character) ? char.ToLowerInvariant(character) : ' ');
        }

        var words = folded.ToString()
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        // A leading "The" is the one word the two sites drop from each other's titles often
        // enough to be worth knowing about. Dropped only at the front, so "Breath of the Wild"
        // keeps its own.
        if (words.Length > 1 && words[0] == "the")
        {
            words = words[1..];
        }

        // Roman numerals become the numbers they are, here rather than only where numerals are
        // compared. Otherwise the two rules disagree with each other: "Final Fantasy VII" and
        // "Final Fantasy 7" are the same game by the numeral rule and 0.82 alike by the letters,
        // which refuses a match this file has already decided is correct.
        return string.Join(' ', words.Select(word =>
            RomanNumerals.TryGetValue(word, out var number)
                ? number.ToString(CultureInfo.InvariantCulture)
                : word));
    }

    /// <summary>
    /// The numbers in an already-normalised title, in order. Normalise has turned the roman
    /// ones into digits, so there is only one shape to read here.
    /// </summary>
    public static IReadOnlyList<int> NumeralsIn(string normalised) =>
    [
        .. normalised.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Select(word => int.TryParse(word, CultureInfo.InvariantCulture, out var number)
                ? number
                : (int?)null)
            .Where(number => number.HasValue)
            .Select(number => number!.Value)
    ];

    /// <summary>
    /// One minus the edit distance as a fraction of the longer string, so identical is 1 and
    /// nothing in common is 0.
    /// </summary>
    public static double Similarity(string left, string right)
    {
        if (left == right)
        {
            return 1;
        }

        if (left.Length == 0 || right.Length == 0)
        {
            return 0;
        }

        return 1 - (double)EditDistance(left, right) / Math.Max(left.Length, right.Length);
    }

    /// <summary>
    /// The score, less whatever two release years disagree by.
    ///
    /// A year apart is agreement rather than evidence, because IGDB and HowLongToBeat disagree
    /// about regional release dates constantly; further apart is worth something when it can
    /// separate two candidates. Each matcher decides when that is, and neither lets it speak
    /// against a candidate standing on its own.
    /// </summary>
    public static double PenalisedForYear(double score, int? wantedYear, int? candidateYear)
    {
        if (wantedYear is not { } mine || candidateYear is not { } theirs)
        {
            return score;
        }

        var gap = Math.Abs(mine - theirs);

        return gap > 1 ? Math.Max(0, score - Math.Min(0.3, 0.1 * gap)) : score;
    }

    /// <summary>
    /// Only the forms that actually appear as sequel markers.
    ///
    /// Single L, C, D and M are left out on purpose. They are legal roman numerals, and reading
    /// them as such turns "L.A. Noire" into "50 a noire" — which then stops matching a candidate
    /// written "LA Noire", a disagreement the two sites are entitled to have.
    /// </summary>
    private static readonly Dictionary<string, int> RomanNumerals = new(StringComparer.Ordinal)
    {
        ["i"] = 1, ["ii"] = 2, ["iii"] = 3, ["iv"] = 4, ["v"] = 5,
        ["vi"] = 6, ["vii"] = 7, ["viii"] = 8, ["ix"] = 9, ["x"] = 10,
        ["xi"] = 11, ["xii"] = 12, ["xiii"] = 13, ["xiv"] = 14, ["xv"] = 15,
        ["xvi"] = 16, ["xvii"] = 17, ["xviii"] = 18, ["xix"] = 19, ["xx"] = 20,
    };

    /// <summary>
    /// Levenshtein, two rows at a time rather than a full matrix — titles are short, but there
    /// is no reason to allocate a rectangle to compare two of them.
    /// </summary>
    private static int EditDistance(string left, string right)
    {
        var previous = new int[right.Length + 1];
        var current = new int[right.Length + 1];

        for (var column = 0; column <= right.Length; column++)
        {
            previous[column] = column;
        }

        for (var row = 1; row <= left.Length; row++)
        {
            current[0] = row;

            for (var column = 1; column <= right.Length; column++)
            {
                var substitution = previous[column - 1]
                                   + (left[row - 1] == right[column - 1] ? 0 : 1);

                current[column] = Math.Min(
                    Math.Min(previous[column] + 1, current[column - 1] + 1), substitution);
            }

            (previous, current) = (current, previous);
        }

        return previous[right.Length];
    }
}
