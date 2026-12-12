namespace HobbyTracker.Api.Contracts;

/// <summary>
/// Whether somebody new can make an account, as anybody is told it: the sign-in page and a share
/// ask with nobody signed in. <b>Nothing else is here on purpose</b> — when it closes and who came
/// in last are the admin's, on <see cref="SignUpDto"/>.
/// </summary>
public sealed record SignUpOpenDto(bool Open);

/// <summary>
/// Sign-up as the admin's switch in Settings shows it.
/// </summary>
/// <param name="Open">Whether somebody new can make an account now.</param>
/// <param name="ClosesAt">
/// When it closes by itself, unless the next new account closes it first. Null while it is closed,
/// and null too while it is open for good, by <c>Auth:AllowNewAccounts</c> on the server, which
/// the switch cannot close and Settings says so.
/// </param>
/// <param name="Newest">
/// The newest account that is not the admin's own, or null when there is no other: who came in,
/// which is the one way to see that an opening went to the person it was opened for.
/// </param>
public sealed record SignUpDto(bool Open, DateTimeOffset? ClosesAt, NewestAccountDto? Newest);

/// <summary>An account by its display name, and when it was made.</summary>
public sealed record NewestAccountDto(string DisplayName, DateTimeOffset CreatedAt);
