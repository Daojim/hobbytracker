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
