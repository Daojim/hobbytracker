using System.Text.RegularExpressions;
using HobbyTracker.Api.Data;
using HobbyTracker.Api.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace HobbyTracker.Api.Tests.Data;

/// <summary>
/// The migration that brought <c>users.seen_change</c> (#36), run as production's deploy runs it:
/// over a database that already holds an account.
///
/// <para>
/// <b>Every account there when it runs starts at the entry before #36's in the app's
/// changelog</b>, #34's, the newest written for the past, so its next visit shows #36's alone:
/// the workshop's pick, that the people already using the app are told of it once. Left null,
/// each would read as a new account, whose first visit keeps the newest entry as seen and shows
/// nothing, so nobody already here would ever be told, and nothing would fail. The slug is read
/// from <c>frontend/src/news/changelog.ts</c>, so the migration and the changelog cannot part.
/// </para>
///
/// <para>
/// In a database of its own beside the suite's, because it migrates to before the column and on
/// again, which the suite's own database must never see.
/// </para>
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class SeenChangeMigrationTests(PostgresFixture postgres)
{
    private const string Database = "seen_change_migration";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Starts_every_account_already_there_at_the_entry_before_whats_new()
    {
        await RunAsync($"drop database if exists {Database} with (force)");
        await RunAsync($"create database {Database}");

        try
        {
            await using var db = new HobbyTrackerDbContext(
                new DbContextOptionsBuilder<HobbyTrackerDbContext>()
                    .UseNpgsql(Ours())
                    .UseSnakeCaseNamingConvention()
                    .Options);

            var migrations = db.Database.GetMigrations().ToList();
            var added = migrations.FindIndex(id => id.EndsWith("_AddSeenChange", StringComparison.Ordinal));
            added.ShouldBeGreaterThan(0, "a migration named AddSeenChange");

            var migrator = db.GetService<IMigrator>();
            await migrator.MigrateAsync(migrations[added - 1], Ct);
            await RunAsync("insert into users (display_name) values ('Here before')", Ours());

            await migrator.MigrateAsync(cancellationToken: Ct);
            await RunAsync("insert into users (display_name) values ('Made after')", Ours());

            (await SeenAsync()).ShouldBe([EntryBeforeWhatsNew(), null]);
        }
        finally
        {
            NpgsqlConnection.ClearAllPools();
            await RunAsync($"drop database if exists {Database} with (force)");
        }
    }

    /// <summary>
    /// The entry before #36's own in the app's changelog, read from its file: the slugs in the
    /// file's order, which is oldest first.
    /// </summary>
    private static string EntryBeforeWhatsNew()
    {
        var slugs = Regex.Matches(Repository.Read("frontend/src/news/changelog.ts"), @"slug: '([^']+)'")
            .Select(found => found.Groups[1].Value)
            .ToList();

        var whatsNew = slugs.FindIndex(slug => slug.EndsWith("-whats-new", StringComparison.Ordinal));
        whatsNew.ShouldBeGreaterThan(0, "the changelog has #36's own entry, and one before it");

        return slugs[whatsNew - 1];
    }

    /// <summary>Every account's marker, in the order the accounts were made.</summary>
    private async Task<List<string?>> SeenAsync()
    {
        await using var connection = new NpgsqlConnection(Ours());
        await connection.OpenAsync(Ct);
        await using var command = new NpgsqlCommand("select seen_change from users order by id", connection);
        await using var reader = await command.ExecuteReaderAsync(Ct);

        var seen = new List<string?>();
        while (await reader.ReadAsync(Ct))
        {
            seen.Add(await reader.IsDBNullAsync(0, Ct) ? null : reader.GetString(0));
        }

        return seen;
    }

    /// <summary>The database this test makes, on the suite's server.</summary>
    private string Ours() =>
        new NpgsqlConnectionStringBuilder(postgres.ConnectionString) { Database = Database }.ConnectionString;

    /// <summary>One statement, on the suite's own database unless another is named.</summary>
    private async Task RunAsync(string sql, string? connectionString = null)
    {
        await using var connection = new NpgsqlConnection(connectionString ?? postgres.ConnectionString);
        await connection.OpenAsync(Ct);
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync(Ct);
    }
}
