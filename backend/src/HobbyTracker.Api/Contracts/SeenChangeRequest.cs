using System.ComponentModel.DataAnnotations;

namespace HobbyTracker.Api.Contracts;

/// <summary>
/// The newest entry of the app's changelog this account has now seen (#36), by its slug: the day
/// it deployed and a name, <c>2026-12-05-whats-new</c>.
///
/// <para>
/// The shape is checked and nothing more. The changelog is the app's, shipped in its bundle, so
/// the server cannot know which slugs name an entry, and a page from before a deploy names only
/// the entries it was built with: what is new, and what a marker naming no entry means, is the
/// app's to work out. A slug that is not one is a 400, and one longer than the column is too,
/// rather than a 500 from the database.
/// </para>
/// </summary>
// Validation attributes on the constructor parameter, not behind [property:]: see
// CreateLogEntryRequest for why MVC insists.
public sealed record SeenChangeRequest(
    [Required]
    [MaxLength(100)]
    [RegularExpression(@"^[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]+(?:-[a-z0-9]+)*$",
        ErrorMessage = "A changelog slug is its day and a name, e.g. 2026-12-05-whats-new.")]
    string Slug);
