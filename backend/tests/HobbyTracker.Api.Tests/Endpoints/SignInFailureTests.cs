using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Infrastructure;
using HobbyTracker.Api.Tests.Infrastructure;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace HobbyTracker.Api.Tests.Endpoints;

/// <summary>
/// Where a browser is left when a sign-in does not end in a session: refused because sign-up is
/// closed, cancelled at the provider, or failed.
///
/// <para>
/// <b>The framework's own OAuth handler runs here</b>, with the provider answering from memory. The
/// callback is the handler's address rather than an action of ours, so nothing but the handler can
/// say what comes back from it, and what came back used to be a 500 of raw JSON, handed to a person
/// in the middle of signing in.
/// </para>
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class SignInFailureTests(PostgresFixture postgres) : DatabaseTestBase(postgres)
{
    private readonly LogRecorder _log = new();

    public override async ValueTask InitializeAsync()
    {
        await base.InitializeAsync();

        // The one class whose host keeps real time. The cookie pairing a callback with its sign-in
        // lasts a quarter of an hour by the host's clock, and the client keeping cookies here reads
        // that against the real one: stopped in September, every cookie arrives already expired,
        // and every case below ends in "Correlation failed" whatever it was about.
        Clock.UtcNow = DateTimeOffset.UtcNow;
    }

    [Theory]
    [InlineData("google")]
    [InlineData("discord")]
    public async Task Somebody_refused_lands_on_the_sign_in_page_signed_in_to_nothing(string provider)
    {
        // Sign-up is closed, as production is, and nobody here has an account. The address says
        // which provider, because "that Google sign-in" is how somebody with an account at the
        // other one learns what they pressed.
        await using var host = Host(Provider());
        using var browser = Browser(host);

        var response = await ComeBackAsync(browser, provider);

        Lands(response, $"/signin?refused={provider}");
        await IsSignedOutAsync(browser, response);

        // Refusing somebody is the app working, so it is nobody's fault in the log.
        _log.Entries.ShouldBeEmpty();
    }

    [Fact]
    public async Task Somebody_with_an_account_lands_where_they_were_going()
    {
        // The same flow with an account behind it, which is what makes the refusals above mean
        // anything: the handler, the stand-in provider and the cookies all work.
        await WithDbAsync(async db =>
        {
            db.AuthIdentities.Add(new AuthIdentity
            {
                UserId = UserId,
                Provider = AuthProviders.Google,
                ProviderUserId = "subject-1",
            });
            await db.SaveChangesAsync(Ct);
        });

        await using var host = Host(Provider());
        using var browser = Browser(host);

        Lands(await ComeBackAsync(browser), "/board/movies");

        (await (await browser.GetAsync("/api/auth/me", Ct)).Content.ReadAsStringAsync(Ct))
            .ShouldContain($"\"id\":{UserId}");
    }

    [Theory]
    [InlineData("google")]
    [InlineData("discord")]
    public async Task Cancelling_at_the_provider_comes_back_to_the_sign_in_page(string provider)
    {
        await using var host = Host(Provider());
        using var browser = Browser(host);

        var response = await ComeBackAsync(browser, provider, answer: "error=access_denied");

        Lands(response, "/signin?unfinished");
        await IsSignedOutAsync(browser, response);

        // Somebody changing their mind is not a fault either.
        _log.Entries.ShouldBeEmpty();
    }

    [Fact]
    public async Task A_callback_with_no_sign_in_behind_it_comes_back_to_the_sign_in_page()
    {
        // A Back press after signing in, or a tab left open over a deploy: the state is one the
        // app never made, or the cookie that paired with it is gone. Logged, because every
        // misconfigured sign-in arrives here too, and the page cannot say which it is.
        await using var host = Host(Provider());
        using var browser = Browser(host);

        var response = await browser.GetAsync("/api/auth/google/callback?code=a-code&state=nonsense", Ct);

        Lands(response, "/signin?unfinished");
        LoggedOnce();
    }

    [Theory]
    [InlineData("/token")]
    [InlineData("/userinfo")]
    public async Task A_provider_that_fails_comes_back_to_the_sign_in_page_and_is_logged(string broken)
    {
        // The client secret revoked, or the provider down. The page says to try again, which is
        // all it can say, so the reason has to be somewhere: the exception is in the log.
        await using var host = Host(Provider(broken));
        using var browser = Browser(host);

        var response = await ComeBackAsync(browser);

        Lands(response, "/signin?unfinished");
        LoggedOnce().Exception.ShouldNotBeNull();
    }

    // ------------------------------------------------------------------- helpers

    /// <summary>
    /// The host reading real session cookies, as production does, with both providers' answers
    /// coming from <paramref name="provider"/> instead of the network.
    /// </summary>
    private WebApplicationFactory<Program> Host(StubHttpMessageHandler provider) =>
        Factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.Configure<AuthenticationOptions>(options =>
                options.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme);

            foreach (var scheme in new[] { AuthProviders.Google, AuthProviders.Discord })
            {
                services.Configure<OAuthOptions>(
                    scheme, options => options.BackchannelHttpHandler = provider);
            }

            services.AddSingleton<ILoggerProvider>(_log);
        }));

    /// <summary>
    /// Keeps its cookies and stops at a redirect. Over https, because the cookie that pairs a
    /// callback with its sign-in is marked <c>Secure</c>, and a client on http drops it.
    /// </summary>
    private static HttpClient Browser(WebApplicationFactory<Program> host) =>
        host.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            BaseAddress = new Uri("https://localhost"),
        });

    /// <summary>
    /// A provider that says who subject-1 is: Google as <c>sub</c> and Discord as <c>id</c>.
    /// Asked at the path ending in <paramref name="broken"/>, it answers a 500.
    /// </summary>
    private static StubHttpMessageHandler Provider(string? broken = null) =>
        new((request, _) =>
        {
            var path = request.Uri!.AbsolutePath;

            return broken is not null && path.EndsWith(broken, StringComparison.Ordinal)
                ? StubHttpMessageHandler.Respond(HttpStatusCode.InternalServerError, "{}")
                : path.EndsWith("/token", StringComparison.Ordinal)
                    ? StubHttpMessageHandler.Respond(
                        HttpStatusCode.OK, """{"access_token":"a-token","token_type":"Bearer"}""")
                    : StubHttpMessageHandler.Respond(
                        HttpStatusCode.OK,
                        """{"sub":"subject-1","id":"subject-1","email":"dana@example.com","name":"Dana"}""");
        });

    /// <summary>
    /// A whole sign-in: off to the provider for the films board, and back with its answer, a code
    /// unless a test says otherwise. The state is the one the app made, with its cookie.
    /// </summary>
    private static async Task<HttpResponseMessage> ComeBackAsync(
        HttpClient browser, string provider = "google", string answer = "code=a-code")
    {
        var start = await browser.GetAsync($"/api/auth/{provider}/start?returnUrl=/board/movies", Ct);
        start.StatusCode.ShouldBe(HttpStatusCode.Found);

        var state = QueryHelpers.ParseQuery(start.Headers.Location.ShouldNotBeNull().Query)["state"];

        return await browser.GetAsync(
            $"/api/auth/{provider}/callback?{answer}&state={Uri.EscapeDataString(state.ToString())}", Ct);
    }

    private static void Lands(HttpResponseMessage response, string address)
    {
        response.StatusCode.ShouldBe(HttpStatusCode.Found);
        response.Headers.Location.ShouldNotBeNull().OriginalString.ShouldBe(address);
    }

    private static async Task IsSignedOutAsync(HttpClient browser, HttpResponseMessage response)
    {
        var cookies = response.Headers.TryGetValues("Set-Cookie", out var values) ? values : [];
        cookies.ShouldNotContain(cookie =>
            cookie.StartsWith("hobbytracker.session=", StringComparison.Ordinal));

        (await (await browser.GetAsync("/api/auth/me", Ct)).Content.ReadAsStringAsync(Ct))
            .ShouldBe("null");
    }

    private LogRecorder.Entry LoggedOnce() => _log.Entries.ShouldHaveSingleItem();
}
