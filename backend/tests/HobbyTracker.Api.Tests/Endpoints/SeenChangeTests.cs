using System.Net;
using System.Net.Http.Json;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Tests.Infrastructure;

namespace HobbyTracker.Api.Tests.Endpoints;

/// <summary>
/// The newest entry of the app's changelog an account has seen (#36): answered with the session
/// by <c>GET /api/auth/me</c>, which every load asks already, and written by
/// <c>PUT /api/account/seen-change</c> for the account asking and nobody else.
///
/// <para>
/// Per account rather than per browser, the workshop's pick: an entry read on the desktop is not
/// news again on the phone. The server keeps a slug and knows nothing of the changelog, which the
/// app ships; what is new, and what a marker naming no entry means, is the app's to work out.
/// </para>
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class SeenChangeTests(PostgresFixture postgres) : DatabaseTestBase(postgres)
{
    private const string Route = "/api/account/seen-change";

    [Fact]
    public async Task A_new_account_has_seen_nothing()
    {
        // Null, which the app reads as an account that has never been shown anything: its first
        // visit keeps the newest entry as seen and shows nothing.
        var me = await MeAsync(Client);

        me.SeenChange.ShouldBeNull();
    }

    [Fact]
    public async Task Answers_the_newest_entry_seen_once_it_is_written()
    {
        var response = await SeeAsync(Client, "2026-12-05-whats-new");

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await MeAsync(Client)).SeenChange.ShouldBe("2026-12-05-whats-new");
    }

    [Fact]
    public async Task Keeps_the_last_one_written()
    {
        await SeeAsync(Client, "2026-12-04-sign-in-page");
        await SeeAsync(Client, "2026-12-05-whats-new");

        (await MeAsync(Client)).SeenChange.ShouldBe("2026-12-05-whats-new");
    }

    [Fact]
    public async Task Two_peoples_markers_never_meet()
    {
        // Each written by its own account and read back by both, so a write keyed on anything but
        // the account asking, or a read that is, shows here as the other person's slug.
        var other = await GivenUserAsync("Somebody Else");

        await SeeAsync(ClientFor(other), "2026-12-04-sign-in-page");
        await SeeAsync(Client, "2026-12-05-whats-new");

        (await MeAsync(Client)).SeenChange.ShouldBe("2026-12-05-whats-new");
        (await MeAsync(ClientFor(other))).SeenChange.ShouldBe("2026-12-04-sign-in-page");
    }

    [Fact]
    public async Task Nobody_signed_in_can_write_one()
    {
        var response = await SeeAsync(AnonymousClient, "2026-12-05-whats-new");

        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Theory]
    [InlineData("")]
    [InlineData("whats-new")]
    [InlineData("2026-12-05")]
    [InlineData("2026-12-05-")]
    [InlineData("2026-12-05-Whats-New")]
    [InlineData("2026-12-05-whats new")]
    [InlineData("2026-12-05-whats--new")]
    [InlineData("26-12-05-whats-new")]
    public async Task Refuses_anything_that_is_not_a_slug(string slug)
    {
        await SeeAsync(Client, "2026-12-04-sign-in-page");

        var response = await SeeAsync(Client, slug);

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await MeAsync(Client)).SeenChange.ShouldBe("2026-12-04-sign-in-page");
    }

    [Fact]
    public async Task Refuses_a_slug_longer_than_the_column()
    {
        var response = await SeeAsync(Client, $"2026-12-05-{new string('a', 90)}");

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Refuses_a_write_that_names_no_slug()
    {
        var response = await Client.PutAsJsonAsync(Route, new { }, Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    private static Task<HttpResponseMessage> SeeAsync(HttpClient client, string slug) =>
        client.PutAsJsonAsync(Route, new { slug }, Ct);

    private static async Task<MeDto> MeAsync(HttpClient client) =>
        await ReadAsync<MeDto>(await client.GetAsync("/api/auth/me", Ct));
}
