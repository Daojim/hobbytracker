using System.Net.Http.Json;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace HobbyTracker.Api.Tests.Endpoints;

/// <summary>
/// Your queue (#32): games waiting to go on your board, kept per account in the order they went
/// in, and nothing in it on the board until it is added. Workshopped on 27 November 2026; see #32
/// in docs/plans/games-board-next.md.
///
/// <para>
/// <b>The titles are everybody's and the queue is yours</b>, as a pass is: every read and write
/// names the user where it asks, and each of those sites has a case below with somebody else's
/// queue in it, each red with its predicate taken out. Adding from the queue is the board's own
/// add, once a game, which <c>AddingToBoardTests</c> holds; the page sends it.
/// </para>
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class QueueEndpointTests(PostgresFixture postgres) : DatabaseTestBase(postgres)
{
    private const string QueueRoute = "/api/games/queue";

    // -------------------------------------------------------------------------- the queue

    [Fact]
    public async Task Nothing_queued_is_an_empty_queue()
    {
        (await QueueAsync()).ShouldBeEmpty();
    }

    [Fact]
    public async Task Keeps_a_game_in_the_queue_and_off_the_board()
    {
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await PutAsync(celeste);

        var queued = (await QueueAsync()).ShouldHaveSingleItem();
        queued.Id.ShouldBe(celeste);
        queued.Title.ShouldBe("Celeste");

        // A list kept apart from the board: nothing in it is on the board until it is added.
        (await WithDbAsync(db => db.LogEntries.CountAsync(Ct))).ShouldBe(0);
    }

    [Fact]
    public async Task Reads_in_the_order_the_games_went_in()
    {
        // A pasted list reads as it was written, and a game queued from a tile goes to the bottom.
        var mgsv = await GivenGameAsync("Metal Gear Solid V: The Phantom Pain", externalId: "1985");
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");
        var sekiro = await GivenGameAsync("Sekiro: Shadows Die Twice", externalId: "76882");

        await PutAsync(mgsv);
        await PutAsync(celeste);
        await PutAsync(sekiro);

        (await QueueAsync()).Select(game => game.Id).ShouldBe([mgsv, celeste, sekiro]);
    }

    [Fact]
    public async Task Leaves_a_game_queued_again_where_it_was()
    {
        // A line whose match is queued already says so and goes in once, and two tabs pressing
        // the queue's part are one press.
        var mgsv = await GivenGameAsync("Metal Gear Solid V: The Phantom Pain", externalId: "1985");
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await PutAsync(mgsv);
        await PutAsync(celeste);
        await PutAsync(mgsv);

        (await QueueAsync()).Select(game => game.Id).ShouldBe([mgsv, celeste]);
    }

    [Fact]
    public async Task Takes_a_game_out_and_puts_the_next_one_in_at_the_bottom()
    {
        var mgsv = await GivenGameAsync("Metal Gear Solid V: The Phantom Pain", externalId: "1985");
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");
        var sekiro = await GivenGameAsync("Sekiro: Shadows Die Twice", externalId: "76882");

        await PutAsync(mgsv);
        await PutAsync(celeste);
        await TakeOutAsync(mgsv);
        await PutAsync(sekiro);
        await PutAsync(mgsv);

        (await QueueAsync()).Select(game => game.Id).ShouldBe([celeste, sekiro, mgsv]);
    }

    [Fact]
    public async Task Taking_out_a_game_that_was_not_queued_is_no_error()
    {
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await TakeOutAsync(celeste);

        (await QueueAsync()).ShouldBeEmpty();
    }

    [Fact]
    public async Task Queuing_a_title_that_is_not_a_game_is_not_found()
    {
        // The games board's queue. A film would go in a films queue, when films have one.
        var film = await GivenMovieAsync("Arrival");

        (await Client.PutAsync($"{QueueRoute}/{film}", content: null, Ct)).StatusCode
            .ShouldBe(HttpStatusCode.NotFound);
        (await Client.PutAsync($"{QueueRoute}/987654", content: null, Ct)).StatusCode
            .ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Answers_each_game_as_a_search_does()
    {
        // The page draws a queued game as it draws a pasted line's: its cover, year and platforms.
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await PutAsync(celeste);

        var queued = (await QueueAsync()).ShouldHaveSingleItem();
        queued.Source.ShouldBe("igdb");
        queued.ExternalId.ShouldBe("26226");
        queued.Released.ShouldBeTrue();
    }

    // ----------------------------------------------------------------------------- yours

    [Fact]
    public async Task Your_queue_holds_your_games_alone()
    {
        var other = await GivenUserAsync("Somebody Else");
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");
        var sekiro = await GivenGameAsync("Sekiro: Shadows Die Twice", externalId: "76882");

        await PutAsync(celeste);
        await PutAsync(sekiro, ClientFor(other));

        (await QueueAsync()).Select(game => game.Id).ShouldBe([celeste]);
    }

    [Fact]
    public async Task Somebody_elses_queue_never_keeps_a_game_out_of_yours()
    {
        // Queued already is asked of your queue. Asked of everybody's, the first person to queue a
        // game would stop anybody else queuing it.
        var other = await GivenUserAsync("Somebody Else");
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await PutAsync(celeste, ClientFor(other));
        await PutAsync(celeste);

        (await QueueAsync()).Select(game => game.Id).ShouldBe([celeste]);
    }

    [Fact]
    public async Task Numbers_your_queue_after_your_own_games_alone()
    {
        // Your place in the queue is counted from yours, so nobody else's queue moves where your
        // next game goes.
        var other = await GivenUserAsync("Somebody Else");
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");
        var sekiro = await GivenGameAsync("Sekiro: Shadows Die Twice", externalId: "76882");
        var hades = await GivenGameAsync("Hades", externalId: "113112");

        await PutAsync(celeste, ClientFor(other));
        await PutAsync(sekiro, ClientFor(other));
        await PutAsync(hades);

        (await WithDbAsync(db => db.QueuedTitles
            .Where(queued => queued.UserId == UserId)
            .Select(queued => queued.Position)
            .SingleAsync(Ct))).ShouldBe(0);
    }

    [Fact]
    public async Task Taking_a_game_out_leaves_somebody_elses_queue_holding_it()
    {
        var other = await GivenUserAsync("Somebody Else");
        var theirs = ClientFor(other);
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await PutAsync(celeste);
        await PutAsync(celeste, theirs);
        await TakeOutAsync(celeste);

        (await QueueAsync()).ShouldBeEmpty();
        (await QueueAsync(theirs)).Select(game => game.Id).ShouldBe([celeste]);
    }

    [Fact]
    public async Task The_queue_needs_a_session()
    {
        (await AnonymousClient.GetAsync(QueueRoute, Ct)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await AnonymousClient.PutAsync($"{QueueRoute}/1", content: null, Ct)).StatusCode
            .ShouldBe(HttpStatusCode.Unauthorized);
        (await AnonymousClient.DeleteAsync($"{QueueRoute}/1", Ct)).StatusCode
            .ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Deleting_an_account_takes_its_queue_and_nobody_elses()
    {
        var other = await GivenUserAsync("Somebody Else");
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await PutAsync(celeste);
        await PutAsync(celeste, ClientFor(other));

        (await Client.DeleteAsync("/api/account", Ct)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        // The users row goes and the database takes the rest, as it takes every pass and hide.
        (await WithDbAsync(db => db.Database
            .SqlQuery<int>($"SELECT user_id AS \"Value\" FROM queued_titles")
            .ToListAsync(Ct))).ShouldBe([other]);
    }

    [Fact]
    public async Task The_deletion_warning_does_not_count_the_queue()
    {
        // The workshop's pick, as for the games hidden from Discover: the queue is titles on no
        // board yet, and the warning counts what is on each board.
        var celeste = await GivenGameAsync("Celeste", externalId: "26226");

        await PutAsync(celeste);

        var account = await ReadAsync<AccountDto>(await Client.GetAsync("/api/account", Ct));
        account.Boards.ShouldBeEmpty();
    }

    // ------------------------------------------------------------------------- arranging

    private async Task<List<GameDto>> QueueAsync(HttpClient? client = null)
    {
        var response = await (client ?? Client).GetAsync(QueueRoute, Ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await ReadAsync<List<GameDto>>(response);
    }

    private Task PutAsync(int mediaId, HttpClient? client = null) =>
        SendAsync((client ?? Client).PutAsync($"{QueueRoute}/{mediaId}", content: null, Ct));

    private Task TakeOutAsync(int mediaId, HttpClient? client = null) =>
        SendAsync((client ?? Client).DeleteAsync($"{QueueRoute}/{mediaId}", Ct));

    /// <summary>A put or a take-out, which answers 204 whether or not it changed anything.</summary>
    private static async Task SendAsync(Task<HttpResponseMessage> sending)
    {
        using var response = await sending;
        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
    }
}
