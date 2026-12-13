using HobbyTracker.Api.Domain;

namespace HobbyTracker.Api.Services;

/// <summary>
/// The order a title's passes are read in, and so which of them is current: the first.
///
/// One copy of it, because the card shows that pass, the drawer edits it and a drag moves it, and
/// reads that sorted differently would each be about a different pass with no error.
/// <c>PassOrderTests</c> fails on a sort by LoggedAt anywhere else in the API. See
/// <b>Library is not the catalog</b> in docs/board.md.
/// </summary>
internal static class PassOrder
{
    /// <summary>
    /// Most recently recorded first: <c>logged_at DESC, id DESC</c>. Only a sort. Whose passes
    /// they are, and of which title, is the caller's to say.
    ///
    /// <para>
    /// <b>A pass is current because it was recorded most recently, not because it happens to carry
    /// a date.</b> This used to prefer a dated entry over an undated one, which read well and was
    /// wrong. Leaving Completed for Backlog or Dropped writes an entry with no dates by rule, so it
    /// could never outrank the completion it replaced: the card sprang back to Completed and every
    /// retry added another orphan entry.
    /// </para>
    ///
    /// <para>
    /// <c>logged_at</c> is server-stamped on every insert and NOT NULL with a now() default, so it
    /// is always there to order by. The id breaks ties, which is not a detail: several entries
    /// written in the same instant is exactly what a test fixture on a stopped clock produces.
    /// </para>
    ///
    /// <para>
    /// <b>Not inside a projection</b>, where EF cannot translate a call to it. Make the sorted query
    /// first and use that inside, as <c>LibraryService.BoardQuery</c> does.
    /// </para>
    /// </summary>
    public static IOrderedQueryable<LogEntry> LatestFirst(this IQueryable<LogEntry> entries) =>
        entries
            .OrderByDescending(entry => entry.LoggedAt)
            .ThenByDescending(entry => entry.Id);
}
