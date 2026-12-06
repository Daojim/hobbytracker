using System.ComponentModel.DataAnnotations;
using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace HobbyTracker.Api.Contracts;

/// <summary>
/// Moving a title to a board column. The caller names the target column — the server decides
/// whether that edits the current entry or starts a new one, and works out the dates, so no
/// client has to know which entry is current.
///
/// <para>
/// <b><paramref name="NotFinished"/> is one thing more a caller can say</b>, and only about a
/// finished pass: the finish never happened. Leaving Completed then moves that pass rather than
/// starting a new one beside it, and takes its finish date away. Without it, leaving Completed is
/// a replay, as it always was. It means nothing to a pass that is not finished.
/// </para>
///
/// <para>
/// <b>A move into Completed can name its finish</b> (#37), as an add does since #24, because the
/// board's bar asks #24's question once for a selection: a year, <paramref name="CompletedYear"/>,
/// kept as the year it is; none, <paramref name="Undated"/>, for <i>I don't remember</i>; or
/// today, which is saying neither and what a drag and a card's menu send. Refused for any other
/// column, and in the add's words. A year before the pass's start is the one refusal an add cannot
/// meet, and it is the service's, which has the pass.
/// </para>
/// </summary>
// Validation attributes on the constructor parameters, not behind [property:] — see
// CreateLogEntryRequest for why MVC insists.
public sealed record StatusTransitionRequest(
    LogStatus Status,
    bool NotFinished = false,
    int? CompletedYear = null,
    bool Undated = false) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext) =>
        LogEntryRules.NamedFinish(
            Status,
            CompletedYear,
            Undated,
            "Only a move to Completed names a finish.",
            validationContext.GetRequiredService<IJournalClock>());
}

/// <summary>
/// Putting a title on your board, in a column. The caller names the column, as a move does: the
/// dates the first pass carries are worked out by the rule a drag into that column follows, so a
/// client cannot add something to Playing with no start.
///
/// <para>
/// <b>An add to Completed names its finish</b> (#24), because the check mark asks when: today,
/// which is a drag's rule and what saying nothing means; a year, <paramref name="CompletedYear"/>,
/// kept as the year it is; or none, <paramref name="Undated"/>, for <i>I don't remember</i>, the
/// state a finish cleared by hand already has. And the hours it took, if they are known. Only an
/// add to Completed says any of that — nothing else has a finish to name.
/// </para>
///
/// Any of the five columns. Which ones a tile offers is the client's decision, not the API's.
/// </summary>
// Validation attributes on the constructor parameters, not behind [property:] — see
// CreateLogEntryRequest for why MVC insists.
public sealed record AddToBoardRequest(
    LogStatus Status,
    int? CompletedYear = null,
    bool Undated = false,
    [PlaytimeHours] decimal? HoursPlayed = null) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        // The finish's rules, which a move into Completed shares since #37.
        foreach (var refusal in LogEntryRules.NamedFinish(
            Status,
            CompletedYear,
            Undated,
            "Only an add to Completed names a finish.",
            validationContext.GetRequiredService<IJournalClock>()))
        {
            yield return refusal;
        }

        if (Status != LogStatus.Completed && HoursPlayed is not null)
        {
            yield return new ValidationResult(
                "Only an add to Completed takes hours.", [nameof(HoursPlayed)]);
        }
    }
}

/// <summary>
/// The desired order of one board column as a board draws it, top first.
///
/// Sending the column rather than a move-plus-index is idempotent and immune to off-by-one bugs,
/// and at the size a personal backlog reaches the extra ids cost nothing. **What a board draws is
/// not always the whole column** (#35): its first pages until Load more brings the rest, or one
/// year of it. The titles not sent keep their order, below every title that was.
/// </summary>
public sealed record ReorderRequest(
    [Required(AllowEmptyStrings = false)] string Hobby,
    LogStatus Status,
    [MinLength(1)] IReadOnlyList<int> MediaIds);
