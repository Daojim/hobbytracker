using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Data;
using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace HobbyTracker.Api.Services;

/// <summary>
/// Your queue (#32): the titles waiting to go on your board, in the order they went in. Putting a
/// game in, taking one out, and the games board's queue. Adding from it is the board's own add,
/// once a game, which the queue's page sends; nothing here touches a pass.
/// </summary>
public interface IQueueService
{
    /// <summary>The games in your queue, in its order, each as a search answers it.</summary>
    Task<IReadOnlyList<GameDto>> GamesAsync(CancellationToken cancellationToken);

    /// <summary>
    /// Puts a game at the bottom of your queue. False when no game has that media id. A game queued
    /// already stays where it is, so a second put is the first.
    /// </summary>
    Task<bool> PutGameAsync(int mediaId, CancellationToken cancellationToken);

    /// <summary>
    /// Takes a title out of your queue. One that was not in it is not an error, because what was
    /// asked for is already so.
    /// </summary>
    Task TakeOutAsync(int mediaId, CancellationToken cancellationToken);
}

/// <summary>
/// Every query here is one person's, and says so where it asks: the queue is yours on titles that
/// are everybody's, as a pass and a hide are. Without the user on the list, somebody else's queue
/// would be in yours; on <i>queued already</i>, the first person to queue a game would stop the
/// next; on the place it goes, somebody else's queue would decide where yours ends; and on taking
/// out, taking a game out of yours would take it out of theirs.
/// </summary>
public sealed class QueueService(
    HobbyTrackerDbContext db,
    IJournalClock clock,
    ICurrentUser user) : IQueueService
{
    public async Task<IReadOnlyList<GameDto>> GamesAsync(CancellationToken cancellationToken)
    {
        var userId = user.Id;

        // The games board's queue is the games in it: the derived set is an inner join under TPT,
        // so a title of another hobby in the same table is not read here.
        var queued = await db.QueuedTitles
            .AsNoTracking()
            .Where(entry => entry.UserId == userId)
            .Join(db.Games, entry => entry.MediaId, game => game.Id, (entry, game) => new { entry.Position, Game = game })
            // The order they went in, the first on top, the workshop's pick. By media id after that
            // only so the order is the same every time, should two ever share a place.
            .OrderBy(row => row.Position)
            .ThenBy(row => row.Game.Id)
            .Select(row => row.Game)
            .ToListAsync(cancellationToken);

        return [.. queued.Select(game => GameDto.From(game, clock.Today))];
    }

    public async Task<bool> PutGameAsync(int mediaId, CancellationToken cancellationToken)
    {
        // A game and only a game: this is the games board's queue, and a film put in it would be a
        // row its page never reads.
        if (!await db.Games.AnyAsync(game => game.Id == mediaId, cancellationToken))
        {
            return false;
        }

        var userId = user.Id;

        // Queued already, so nothing changes, not even its place, which would move it down the list.
        if (await db.QueuedTitles.AnyAsync(
                entry => entry.UserId == userId && entry.MediaId == mediaId, cancellationToken))
        {
            return true;
        }

        // One past the last of yours. Read then written, so two puts landing at once can share a
        // place; the order then falls to the media id, which is a place either way.
        var last = await db.QueuedTitles
            .Where(entry => entry.UserId == userId)
            .MaxAsync(entry => (int?)entry.Position, cancellationToken);

        db.QueuedTitles.Add(new QueuedTitle
        {
            UserId = userId,
            MediaId = mediaId,
            Position = last is { } place ? place + 1 : 0,
        });

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
                                                   {
                                                       SqlState: PostgresErrorCodes.UniqueViolation,
                                                   })
        {
            // Two puts of one game landed together and the other was written first. The key on
            // (user_id, media_id) turned that into this rather than two rows, and the game is
            // queued, which is all that was asked. The failed row is still tracked, so it goes.
            db.ChangeTracker.Clear();
        }

        return true;
    }

    public async Task TakeOutAsync(int mediaId, CancellationToken cancellationToken)
    {
        var userId = user.Id;

        await db.QueuedTitles
            .Where(entry => entry.UserId == userId && entry.MediaId == mediaId)
            .ExecuteDeleteAsync(cancellationToken);
    }
}
