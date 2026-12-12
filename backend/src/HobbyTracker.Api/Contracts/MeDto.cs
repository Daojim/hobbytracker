using HobbyTracker.Api.Domain;

namespace HobbyTracker.Api.Contracts;

/// <summary>
/// Who is signed in, as the app needs to say it: a name for the header, and an id so the
/// frontend can tell one session from another.
///
/// Deliberately not the email or the provider. Nothing displays either yet, and a contract
/// carrying a field nothing reads is a promise somebody has to keep later for no reason.
///
/// <para>
/// <b><paramref name="SeenChange"/> is the newest entry of the app's changelog this account has
/// seen</b> (#36), or null for an account the app has shown nothing yet. Here rather than on a
/// route of its own because every load asks this already, so the header knows what is new with
/// no request more.
/// </para>
///
/// <para>
/// <b><paramref name="IsAdmin"/> is whether this is the account the app is run for</b>, which is what
/// Settings draws the sign-up switch by. Told here so that nobody else's Settings asks a route that
/// would refuse it. It opens nothing by itself: the routes behind the switch ask the account.
/// </para>
/// </summary>
public sealed record MeDto(int Id, string DisplayName, string? SeenChange, bool IsAdmin)
{
    public static MeDto From(User user) =>
        new(user.Id, user.DisplayName, user.SeenChange, user.Role == User.AdminRole);
}
