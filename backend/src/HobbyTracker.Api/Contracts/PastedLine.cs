namespace HobbyTracker.Api.Contracts;

/// <summary>
/// What a line pasted into the queue's box came to. <see cref="Services.PasteMatcher"/> decides
/// it, and the box says it: the title found, *Which one?* with the choices, or *Not found*.
/// </summary>
public enum PasteOutcome
{
    /// <summary>One title, clearly ahead of every other.</summary>
    Found,

    /// <summary>Titles that match the line equally, for the person to choose between.</summary>
    Tie,

    /// <summary>
    /// A search that found titles, none of them close enough to be the line's. The box offers the
    /// search's best three and says nothing is an exact match.
    /// </summary>
    NothingClose,

    /// <summary>A search that found nothing at all.</summary>
    NotFound,
}

/// <summary>
/// What a line pasted into the queue's box matched, from <c>GET /api/games/match</c>.
/// </summary>
/// <param name="Outcome">What the line came to.</param>
/// <param name="Found">The title, when the line found one; null otherwise.</param>
/// <param name="Choices">
/// What the box offers, the most relevant first, three at most: the tie, or the search's best
/// three when nothing is close, and beside a title found the search's next best, which <i>Not this
/// one</i> offers. Empty when nothing was found.
/// </param>
public sealed record PastedLineDto(
    PasteOutcome Outcome, GameDto? Found, IReadOnlyList<GameDto> Choices);
