using System.Text.RegularExpressions;
using HobbyTracker.Api.Tests.Infrastructure;

namespace HobbyTracker.Api.Tests.Services;

/// <summary>
/// That a title's passes are put in order by one sort, read off the API's own source.
///
/// The first of them is the current pass: the card shows it, the drawer edits it and a drag moves
/// it, so every read that picks one has to sort the same way. Ten of them each wrote the sort
/// out, and one that differed would have failed nothing. See <b>Library is not the catalog</b> in
/// docs/board.md.
///
/// What this cannot see is a read that sorts by something else, by the id alone say. That takes a
/// test that logs passes out of order and looks at which comes first.
/// </summary>
public sealed partial class PassOrderTests
{
    private const string Helper = "backend/src/HobbyTracker.Api/Services/PassOrder.cs";

    /// <summary>
    /// The one other sort that reads LoggedAt, the Stats page's backlog. It puts titles in the
    /// order they have waited, by the day a pass was logged only where nothing recorded when it
    /// reached Backlog, so it decides nothing about which pass is current.
    /// </summary>
    private const string BacklogByWait = "title => title.InBacklogSince ?? title.LoggedAt";

    [Fact]
    public void Only_LatestFirst_sorts_by_LoggedAt()
    {
        var sorts = SortsByLoggedAt();

        // Anything here is a copy written out by hand: call LatestFirst() instead.
        sorts.Where(sort => sort.File != Helper && sort.Key != BacklogByWait).ShouldBeEmpty();

        // And the helper's own is found, or a scan that had stopped reading the source would pass.
        sorts.ShouldContain(sort => sort.File == Helper);
    }

    private sealed record Sort(string File, int Line, string Key);

    private static IReadOnlyList<Sort> SortsByLoggedAt() =>
    [
        .. Repository.FilesUnder("backend/src/HobbyTracker.Api", "*.cs").SelectMany(file =>
        {
            var source = Repository.Read(file);

            return SortByLoggedAt().Matches(source).Select(found => new Sort(
                file,
                Line: source.AsSpan(0, found.Index).Count('\n') + 1,
                Key: found.Groups["key"].Value));
        }),
    ];

    /// <summary>
    /// A sort, or a pick of the greatest or least, with LoggedAt in its key. The key is read to
    /// its first closing bracket, which is far enough for any that is a field of a pass.
    /// </summary>
    [GeneratedRegex(@"\b(?:OrderBy|ThenBy|MaxBy|MinBy)(?:Descending)?\((?<key>[^)]*\bLoggedAt\b[^)]*)\)")]
    private static partial Regex SortByLoggedAt();
}
