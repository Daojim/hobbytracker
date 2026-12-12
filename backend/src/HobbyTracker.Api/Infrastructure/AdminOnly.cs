using HobbyTracker.Api.Data;
using HobbyTracker.Api.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace HobbyTracker.Api.Infrastructure;

/// <summary>
/// For the account the app is run for and nobody else: <c>[Authorize(Policy = AdminOnly.Policy)]</c>
/// on a controller or an action, where a reviewer reads it. Nobody signed in is a 401, as on every
/// route, and anybody else signed in is a 403.
///
/// <para>
/// <b>The role is read from the account on each request</b>, not carried in the cookie. A cookie is
/// sealed at sign-in and lasts thirty days, so a role inside one would go on being believed for a
/// month after it was taken away, and one granted would not count until the next sign-in.
/// </para>
/// </summary>
public sealed class AdminOnly : IAuthorizationRequirement
{
    public const string Policy = "admin";

    /// <summary>Scoped, because it reads the database, and a singleton would hold one context.</summary>
    public sealed class Handler(HobbyTrackerDbContext db, ICurrentUser user)
        : AuthorizationHandler<AdminOnly>
    {
        protected override async Task HandleRequirementAsync(
            AuthorizationHandlerContext context, AdminOnly requirement)
        {
            if (!user.IsSignedIn)
            {
                return;
            }

            var userId = user.Id;

            if (await db.Users.AnyAsync(candidate =>
                    candidate.Id == userId && candidate.Role == User.AdminRole))
            {
                context.Succeed(requirement);
            }
        }
    }
}
