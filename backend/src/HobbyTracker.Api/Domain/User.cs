namespace HobbyTracker.Api.Domain;

/// <summary>
/// A person using the app. Holds profile only — credentials live in
/// <see cref="AuthIdentity"/>, so a user is never coupled to one login provider.
/// </summary>
public class User
{
    public int Id { get; set; }

    public required string DisplayName { get; set; }

    /// <summary>The role a new account is given, which is every account sign-in makes.</summary>
    public const string UserRole = "user";

    /// <summary>
    /// The role of the account the app is run for. Only ever set by hand, with an
    /// <c>UPDATE</c> on its row: nothing in the app grants it.
    /// </summary>
    public const string AdminRole = "admin";

    /// <summary>
    /// Coarse authorization role, <see cref="UserRole"/> or <see cref="AdminRole"/>. Two things
    /// read it: the cap on an account's pictures, which the admin's does not have, and
    /// <c>AdminOnly</c>, which keeps the switch that opens sign-up to the admin.
    /// </summary>
    public string Role { get; set; } = UserRole;

    public DateTimeOffset CreatedAt { get; set; }

    /// <summary>
    /// The newest entry of the app's changelog this account has seen, by its slug:
    /// <c>2026-12-05-whats-new</c> (#36). Whatever the changelog has after it is what is new to
    /// this account. Null until the app has shown it anything, which is a new account: its first
    /// visit keeps the newest entry as seen and shows nothing. The changelog is the app's
    /// (<c>frontend/src/news/changelog.ts</c>), so nothing here knows what a slug names.
    /// </summary>
    public string? SeenChange { get; set; }

    public ICollection<AuthIdentity> AuthIdentities { get; set; } = [];
    public ICollection<LogEntry> LogEntries { get; set; } = [];
}
