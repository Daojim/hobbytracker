using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Data;
using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace HobbyTracker.Api.Services;

public interface ISignUpService
{
    /// <summary>Whether somebody new can make an account now. Asked with nobody signed in.</summary>
    Task<bool> IsOpenAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Whether the person signing in now may have an account, asked only once it is known that they
    /// have none. <b>When they come through an opening it is marked for deletion and not yet
    /// deleted</b>: the save that makes the account deletes it, so the two happen together or not
    /// at all, and that save fails when somebody else got there first.
    /// </summary>
    Task<bool> AdmitAsync(CancellationToken cancellationToken);

    /// <summary>Sign-up as the admin's switch shows it.</summary>
    Task<SignUpDto> StateAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Opens it for the next new account, or for a day. Open already, the day starts again.
    /// </summary>
    Task<SignUpDto> OpenAsync(CancellationToken cancellationToken);

    /// <summary>Closes it, whether or not it was open.</summary>
    Task<SignUpDto> CloseAsync(CancellationToken cancellationToken);
}

/// <summary>
/// Who may make an account: nobody new, unless sign-up is open.
///
/// <para>
/// <b>One class answers for the page and for the sign-in</b>, so a page cannot say that it is open
/// to somebody the sign-in then refuses. Three things let somebody new in:
/// </para>
/// <list type="bullet">
/// <item><c>Auth:AllowNewAccounts</c>, the server's own setting, which lets in everybody.</item>
/// <item>An opening the admin made in Settings, which lets in one person.</item>
/// <item>There being no account at all. An app with nobody in it is nobody's, and closed it would
/// lock out whoever had just installed it, with no admin there to open anything.</item>
/// </list>
/// </summary>
public sealed class SignUpService(
    HobbyTrackerDbContext db,
    IJournalClock clock,
    ICurrentUser user,
    IOptions<AuthOptions> options) : ISignUpService
{
    /// <summary>
    /// Long enough for a friend to get round to it that evening, and short enough that one
    /// forgotten is closed by the next.
    /// </summary>
    private static readonly TimeSpan LastsFor = TimeSpan.FromDays(1);

    public async Task<bool> IsOpenAsync(CancellationToken cancellationToken) =>
        options.Value.AllowNewAccounts
        || await Opening().AnyAsync(cancellationToken)
        || await NobodyYetAsync(cancellationToken);

    public async Task<bool> AdmitAsync(CancellationToken cancellationToken)
    {
        if (options.Value.AllowNewAccounts)
        {
            return true;
        }

        var opening = await Opening().SingleOrDefaultAsync(cancellationToken);

        if (opening is null)
        {
            return await NobodyYetAsync(cancellationToken);
        }

        db.SignUpOpenings.Remove(opening);
        return true;
    }

    public async Task<SignUpDto> StateAsync(CancellationToken cancellationToken)
    {
        var userId = user.Id;

        // No time when the setting holds it open, whatever opening there is as well: nothing here
        // closes that, and a time would promise that something does.
        DateTimeOffset? closesAt = options.Value.AllowNewAccounts
            ? null
            : (await Opening().AsNoTracking().SingleOrDefaultAsync(cancellationToken))?.ClosesAt;

        // Every account but the one asking, who knows about their own.
        var newest = await db.Users
            .AsNoTracking()
            .Where(candidate => candidate.Id != userId)
            .OrderByDescending(candidate => candidate.CreatedAt)
            .ThenByDescending(candidate => candidate.Id)
            .Select(candidate => new NewestAccountDto(candidate.DisplayName, candidate.CreatedAt))
            .FirstOrDefaultAsync(cancellationToken);

        return new SignUpDto(options.Value.AllowNewAccounts || closesAt is not null, closesAt, newest);
    }

    public async Task<SignUpDto> OpenAsync(CancellationToken cancellationToken)
    {
        var closesAt = clock.Now + LastsFor;

        // The row there is, whether it is open still or ran out long ago, and a new one only when
        // there is none.
        var moved = await db.SignUpOpenings.ExecuteUpdateAsync(
            set => set.SetProperty(opening => opening.ClosesAt, closesAt), cancellationToken);

        if (moved == 0)
        {
            db.SignUpOpenings.Add(new SignUpOpening { ClosesAt = closesAt });

            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception) when (exception.InnerException is PostgresException
                       {
                           SqlState: PostgresErrorCodes.UniqueViolation,
                       })
            {
                // Two tabs pressing Open at once. The other one's opening stands, made a moment
                // ago and for the same day, so there is nothing left to do.
            }
        }

        return await StateAsync(cancellationToken);
    }

    public async Task<SignUpDto> CloseAsync(CancellationToken cancellationToken)
    {
        await db.SignUpOpenings.ExecuteDeleteAsync(cancellationToken);
        return await StateAsync(cancellationToken);
    }

    // ------------------------------------------------------------------ internals

    /// <summary>The opening, while its day lasts: one row or none.</summary>
    private IQueryable<SignUpOpening> Opening()
    {
        var now = clock.Now;
        return db.SignUpOpenings.Where(opening => opening.ClosesAt > now);
    }

    private async Task<bool> NobodyYetAsync(CancellationToken cancellationToken) =>
        !await db.Users.AnyAsync(cancellationToken);
}
