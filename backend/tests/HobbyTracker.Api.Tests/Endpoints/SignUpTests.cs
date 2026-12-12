using System.Globalization;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Services;
using HobbyTracker.Api.Tests.Infrastructure;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace HobbyTracker.Api.Tests.Endpoints;

/// <summary>
/// Who may make an account: nobody new unless sign-up is open, and the switch that opens it for
/// one person.
///
/// <para>
/// <b>The host is closed, as production is</b>, and <see cref="DatabaseTestBase.UserId"/> is the
/// admin, whose switch it is. Signing in is asked of the service rather than of a provider: what
/// the browser is told of a refusal is <c>SignInFailureTests</c>'.
/// </para>
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class SignUpTests(PostgresFixture postgres) : DatabaseTestBase(postgres)
{
    public override async ValueTask InitializeAsync()
    {
        await base.InitializeAsync();

        await WithDbAsync(db => db.Users
            .Where(user => user.Id == UserId)
            .ExecuteUpdateAsync(set => set.SetProperty(user => user.Role, User.AdminRole), Ct));
    }

    // -------------------------------------------------------------- closed, as it is

    [Fact]
    public async Task Somebody_new_is_refused_while_it_is_closed()
    {
        var refused = await SignInAsync(Somebody("stranger"));

        refused.ShouldBeNull();

        // Nothing of them is left behind: the user and the identity are one save, and neither
        // was made. The one account is the admin's.
        (await IdentitiesAsync()).ShouldBe(0);
        (await WithDbAsync(db => db.Users.CountAsync(Ct))).ShouldBe(1);
    }

    [Fact]
    public async Task Somebody_with_an_account_signs_in_while_it_is_closed()
    {
        // Closing sign-up is about who is new. Everybody already here goes on as they were.
        await GivenIdentityAsync(UserId, "google", "jimmy");

        var user = await SignInAsync(Somebody("jimmy"));

        user.ShouldNotBeNull().Id.ShouldBe(UserId);
    }

    [Fact]
    public async Task Somebody_with_an_account_at_the_other_provider_is_refused_too()
    {
        // The same person at two providers is two accounts until they are linked, and this used
        // to hand them a second, empty board with nothing said.
        await GivenIdentityAsync(UserId, "google", "jimmy");

        (await SignInAsync(Somebody("jimmy") with { Provider = "discord" })).ShouldBeNull();
    }

    // ----------------------------------------------------------- open, for one person

    [Fact]
    public async Task Opened_it_lets_the_next_new_account_in_and_closes_behind_them()
    {
        await OpenAsync();

        var friend = await SignInAsync(Somebody("friend"));
        var nextAlong = await SignInAsync(Somebody("stranger"));

        friend.ShouldNotBeNull();
        nextAlong.ShouldBeNull();
        (await IdentitiesAsync()).ShouldBe(1);
        (await StateAsync()).Open.ShouldBeFalse();
    }

    [Fact]
    public async Task A_returning_account_leaves_it_open()
    {
        // It closes for the next new account, not for the next person to sign in: the admin
        // signing in on a phone would otherwise shut their friend out. With an address that
        // changed at the provider, so that the sign-in saves something, as one that closed it would.
        await GivenIdentityAsync(UserId, "google", "jimmy");
        await OpenAsync();

        await SignInAsync(Somebody("jimmy") with { Email = "moved@example.com" });

        (await StateAsync()).Open.ShouldBeTrue();
        (await SignInAsync(Somebody("friend"))).ShouldNotBeNull();
    }

    [Fact]
    public async Task An_opening_past_its_day_lets_nobody_in()
    {
        await OpenAsync();

        Clock.UtcNow = Clock.UtcNow.AddHours(24);

        (await SignInAsync(Somebody("stranger"))).ShouldBeNull();
        (await StateAsync()).Open.ShouldBeFalse();
    }

    [Fact]
    public async Task An_opening_lets_somebody_in_until_its_day_is_up()
    {
        await OpenAsync();

        Clock.UtcNow = Clock.UtcNow.AddHours(24).AddSeconds(-1);

        (await SignInAsync(Somebody("friend"))).ShouldNotBeNull();
    }

    [Fact]
    public async Task Two_strangers_at_one_opening_make_one_account()
    {
        // Each has read that sign-up is open by the time either saves. The quicker one's account
        // and the closing of the door are one save, so the slower one's finds no door to close.
        await OpenAsync();

        User? quicker = null;
        await using var host = BeforeFirstSave.Doing(
            Factory, async () => quicker = await SignInAsync(Somebody("quicker")));

        var slower = await SignInAsync(Somebody("slower"), host);

        quicker.ShouldNotBeNull();
        slower.ShouldBeNull();
        (await IdentitiesAsync()).ShouldBe(1);
    }

    [Fact]
    public async Task One_person_in_two_tabs_at_one_opening_is_not_refused_in_either()
    {
        // The same race, run by one person. The door closed behind their other tab, so the second
        // has to look for itself before it says there is no account.
        await OpenAsync();

        User? firstTab = null;
        await using var host = BeforeFirstSave.Doing(
            Factory, async () => firstTab = await SignInAsync(Somebody("friend")));

        var secondTab = await SignInAsync(Somebody("friend"), host);

        secondTab.ShouldNotBeNull().Id.ShouldBe(firstTab.ShouldNotBeNull().Id);
        (await IdentitiesAsync()).ShouldBe(1);
    }

    // ------------------------------------------------------- the two ways round it

    [Fact]
    public async Task With_no_account_at_all_the_first_is_let_in()
    {
        // A fresh install, where closed would lock out the person who installed it: there is no
        // admin to open anything. Nobody's app is the first person's.
        await WithDbAsync(db => db.Users.ExecuteDeleteAsync(Ct));

        (await SignInAsync(Somebody("owner"))).ShouldNotBeNull();
        (await SignInAsync(Somebody("stranger"))).ShouldBeNull();
    }

    [Fact]
    public async Task The_setting_leaves_it_open_to_everybody()
    {
        await using var open = new ApiFactory(
            Postgres, Igdb, Tmdb, Mal, Hltb, HltbQueue, Clock, allowNewAccounts: true);

        (await SignInAsync(Somebody("one"), open)).ShouldNotBeNull();
        (await SignInAsync(Somebody("two"), open)).ShouldNotBeNull();

        // Open, with no time it closes at, even asked to open: nothing in the app closes what the
        // server's own setting holds open, and Settings says so rather than offering a switch that
        // does nothing.
        using var admin = open.CreateClient();
        admin.DefaultRequestHeaders.Add(
            TestAuthHandler.UserHeader, UserId.ToString(CultureInfo.InvariantCulture));

        var state = await ReadAsync<SignUpDto>(
            await admin.PutAsync("/api/sign-up", content: null, Ct));
        state.Open.ShouldBeTrue();
        state.ClosesAt.ShouldBeNull();
    }

    // ------------------------------------------------------------ what anybody is told

    [Fact]
    public async Task Anybody_is_told_whether_it_is_open_and_nothing_more()
    {
        // The sign-in page and a share ask this with nobody signed in. Who signed up last, and
        // when it closes, are the admin's.
        (await AskedByNobodyAsync()).ShouldBe("""{"open":false}""");

        await OpenAsync();
        (await AskedByNobodyAsync()).ShouldBe("""{"open":true}""");

        await SignInAsync(Somebody("friend"));
        (await AskedByNobodyAsync()).ShouldBe("""{"open":false}""");
    }

    [Fact]
    public async Task Nobody_is_told_it_is_closed_before_there_is_an_account()
    {
        await WithDbAsync(db => db.Users.ExecuteDeleteAsync(Ct));

        (await AskedByNobodyAsync()).ShouldBe("""{"open":true}""");
    }

    // ------------------------------------------------------------------- the switch

    [Fact]
    public async Task Opening_lasts_a_day_and_opening_again_starts_the_day_again()
    {
        var first = await OpenAsync();
        first.Open.ShouldBeTrue();
        first.ClosesAt.ShouldBe(Clock.UtcNow.AddHours(24));

        Clock.UtcNow = Clock.UtcNow.AddHours(3);

        var again = await OpenAsync();
        again.ClosesAt.ShouldBe(Clock.UtcNow.AddHours(24));
        (await StateAsync()).ClosesAt.ShouldBe(again.ClosesAt);

        // And it is still one opening, for one person.
        (await SignInAsync(Somebody("friend"))).ShouldNotBeNull();
        (await SignInAsync(Somebody("stranger"))).ShouldBeNull();
    }

    [Fact]
    public async Task Two_tabs_pressing_open_at_once_are_one_opening()
    {
        // Both found nothing open, so both write a new one. The key is a constant, so the second
        // is refused by the database, and what the first opened is what both asked for.
        await using var host = BeforeFirstSave.Doing(Factory, OpenAsync);
        using var otherTab = host.CreateClient();
        otherTab.DefaultRequestHeaders.Add(
            TestAuthHandler.UserHeader, UserId.ToString(CultureInfo.InvariantCulture));

        var response = await otherTab.PutAsync("/api/sign-up", content: null, Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        (await ReadAsync<SignUpDto>(response)).ClosesAt.ShouldBe(Clock.UtcNow.AddHours(24));
        (await SignInAsync(Somebody("friend"))).ShouldNotBeNull();
        (await SignInAsync(Somebody("stranger"))).ShouldBeNull();
    }

    [Fact]
    public async Task An_opening_that_ran_out_is_opened_again()
    {
        await OpenAsync();
        Clock.UtcNow = Clock.UtcNow.AddDays(3);

        (await OpenAsync()).Open.ShouldBeTrue();
        (await SignInAsync(Somebody("friend"))).ShouldNotBeNull();
    }

    [Fact]
    public async Task Closing_it_shuts_the_door_and_twice_is_the_same_as_once()
    {
        await OpenAsync();

        var closed = await ReadAsync<SignUpDto>(await Client.DeleteAsync("/api/sign-up", Ct));
        var again = await ReadAsync<SignUpDto>(await Client.DeleteAsync("/api/sign-up", Ct));

        closed.Open.ShouldBeFalse();
        closed.ClosesAt.ShouldBeNull();
        again.ShouldBe(closed);
        (await SignInAsync(Somebody("stranger"))).ShouldBeNull();
    }

    [Fact]
    public async Task Names_the_newest_account_that_is_not_yours()
    {
        // Alone, there is nobody to name. Your own account is not news to you.
        (await StateAsync()).Newest.ShouldBeNull();

        Clock.UtcNow = Clock.UtcNow.AddDays(1);
        await GivenUserAsync("An old friend");

        Clock.UtcNow = Clock.UtcNow.AddDays(1);
        await OpenAsync();
        await SignInAsync(Somebody("dana", "Dana Reyes"));

        (await StateAsync()).Newest.ShouldBe(new NewestAccountDto("Dana Reyes", Clock.UtcNow));
    }

    [Fact]
    public async Task Only_the_admin_can_see_it_open_it_or_close_it()
    {
        // 401 with nobody signed in and 403 for everybody but the admin: somebody else's account
        // opening sign-up is what closing it was for.
        var somebodyElse = ClientFor(await GivenUserAsync("Somebody else"));

        foreach (var method in new[] { HttpMethod.Get, HttpMethod.Put, HttpMethod.Delete })
        {
            (await AnonymousClient.SendAsync(new(method, "/api/sign-up"), Ct)).StatusCode
                .ShouldBe(HttpStatusCode.Unauthorized, method.ToString());
            (await somebodyElse.SendAsync(new(method, "/api/sign-up"), Ct)).StatusCode
                .ShouldBe(HttpStatusCode.Forbidden, method.ToString());
        }

        (await StateAsync()).Open.ShouldBeFalse();
    }

    [Fact]
    public async Task Says_who_the_admin_is_to_them_alone()
    {
        // What Settings draws the switch by, so nobody else's asks a route that refuses it.
        var somebodyElse = await GivenUserAsync("Somebody else");

        (await ReadAsync<MeDto>(await Client.GetAsync("/api/auth/me", Ct))).IsAdmin.ShouldBeTrue();
        (await ReadAsync<MeDto>(await ClientFor(somebodyElse).GetAsync("/api/auth/me", Ct)))
            .IsAdmin.ShouldBeFalse();
    }

    // ------------------------------------------------------------------- helpers

    private static ExternalIdentity Somebody(string subject, string? name = null) =>
        new("google", subject, $"{subject}@example.com", name ?? subject);

    private Task<User?> SignInAsync(
        ExternalIdentity identity, WebApplicationFactory<Program>? host = null) =>
        WithScopeAsync(host ?? Factory, services =>
            services.GetRequiredService<IAuthService>().SignInAsync(identity, Ct));

    private static async Task<T> WithScopeAsync<T>(
        WebApplicationFactory<Program> host, Func<IServiceProvider, Task<T>> work)
    {
        using var scope = host.Services.CreateScope();
        return await work(scope.ServiceProvider);
    }

    private async Task<SignUpDto> OpenAsync()
    {
        var response = await Client.PutAsync("/api/sign-up", content: null, Ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await ReadAsync<SignUpDto>(response);
    }

    private async Task<SignUpDto> StateAsync() =>
        await ReadAsync<SignUpDto>(await Client.GetAsync("/api/sign-up", Ct));

    private async Task<string> AskedByNobodyAsync()
    {
        var response = await AnonymousClient.GetAsync("/api/auth/sign-up", Ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        return await response.Content.ReadAsStringAsync(Ct);
    }

    /// <summary>The sign-ins there are. The harness's own accounts have none.</summary>
    private Task<int> IdentitiesAsync() => WithDbAsync(db => db.AuthIdentities.CountAsync(Ct));

    private Task GivenIdentityAsync(int userId, string provider, string subject) =>
        WithDbAsync(async db =>
        {
            db.AuthIdentities.Add(new AuthIdentity
            {
                UserId = userId,
                Provider = provider,
                ProviderUserId = subject,
                Email = $"{subject}@example.com",
            });
            await db.SaveChangesAsync(Ct);
        });
}
