using System.Text.RegularExpressions;
using DotNet.Testcontainers.Builders;
using DotNet.Testcontainers.Configurations;
using DotNet.Testcontainers.Containers;

namespace HobbyTracker.Api.Tests.Deploy;

/// <summary>
/// deploy/Caddyfile, run by the Caddy the production image is built on, in front of a stand-in
/// for the built SPA: what each kind of address is answered with, and how long anybody may keep
/// the answer.
///
/// Production is the only other place this file runs, behind a Cloudflare edge that keeps a .js
/// or a .webp by its extension for as long as the answer allows. So an address under /assets/
/// that is no file must be answered with something nobody keeps. Until 4 December 2026 it was
/// answered with index.html, under the year /assets/ is given, and a picture asked for before the
/// deploy that built it went on being the page at the edge until the address was purged (#34,
/// docs/deploy.md).
/// </summary>
public sealed class CaddyfileTests(CaddyfileTests.Site site) : IClassFixture<CaddyfileTests.Site>
{
    private const string AYear = "public, max-age=31536000, immutable";

    [Theory]
    [InlineData("/assets/index-Built.js")]
    [InlineData("/assets/stats-640-Built.webp")]
    public async Task A_file_under_assets_is_kept_for_a_year(string address)
    {
        using var response = await site.GetAsync(address);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        CacheControlOf(response).ShouldBe(AYear);
        (await response.Content.ReadAsStringAsync(Ct)).ShouldBe(Site.Built[address]);
    }

    [Theory]
    [InlineData("/assets/stats-640-NotBuiltYet.webp")]
    [InlineData("/assets/index-NotBuiltYet.js")]
    [InlineData("/assets/")]
    public async Task An_address_under_assets_that_is_no_file_is_a_404_nobody_keeps(string address)
    {
        using var response = await site.GetAsync(address);

        response.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        CacheControlOf(response).ShouldBe("no-store");
        (await response.Content.ReadAsStringAsync(Ct)).ShouldNotContain(Site.Page);
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/board/games")]
    [InlineData("/signin")]
    [InlineData("/assets")]
    public async Task Every_other_address_is_the_page_and_never_kept(string address)
    {
        using var response = await site.GetAsync(address);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        response.Content.Headers.ContentType?.MediaType.ShouldBe("text/html");
        CacheControlOf(response).ShouldBe("no-cache");
        (await response.Content.ReadAsStringAsync(Ct)).ShouldContain(Site.Page);
    }

    [Fact]
    public async Task A_file_outside_assets_is_served_as_what_it_is_and_never_kept()
    {
        using var response = await site.GetAsync("/manifest.webmanifest");

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        response.Content.Headers.ContentType?.MediaType.ShouldBe("application/manifest+json");
        CacheControlOf(response).ShouldBe("no-cache");
    }

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    /// <summary>
    /// The header exactly as Caddy sent it, which is what Cloudflare reads, rather than as .NET
    /// parses and re-writes it; <c>(none)</c> when there is none, which says nothing of keeping.
    /// </summary>
    private static string CacheControlOf(HttpResponseMessage response) =>
        response.Headers.NonValidated.TryGetValues("Cache-Control", out var values)
            ? string.Join(", ", values)
            : "(none)";

    /// <summary>
    /// The Caddyfile in the Caddy image the Dockerfile's web target is built FROM, serving a
    /// stand-in for frontend/dist at /srv as that target copies it: an index.html, two
    /// fingerprinted files, and a file from public/.
    /// </summary>
    public sealed class Site : IAsyncLifetime
    {
        /// <summary>What index.html holds, so an answer can be told to be the page.</summary>
        public const string Page = "<title>HobbyTracker</title>";

        /// <summary>The fingerprinted files there are, by address, and what each holds.</summary>
        public static readonly IReadOnlyDictionary<string, string> Built = new Dictionary<string, string>
        {
            ["/assets/index-Built.js"] = "console.log('built');",
            ["/assets/stats-640-Built.webp"] = "RIFF a picture WEBP",
        };

        private const ushort Http = 80;

        private readonly IContainer _caddy;

        private HttpClient? _client;

        public Site()
        {
            var builder = new ContainerBuilder(CaddyImage())
                // LF, as the image's copy is: the clone it is built from is on Linux.
                .WithResourceMapping(
                    Encoding.UTF8.GetBytes(ReadFromRepository("deploy/Caddyfile").ReplaceLineEndings("\n")),
                    FilePath.Of("/etc/caddy/Caddyfile"))
                .WithResourceMapping(
                    Encoding.UTF8.GetBytes($"<!doctype html>{Page}"), FilePath.Of("/srv/index.html"))
                .WithResourceMapping(Encoding.UTF8.GetBytes("{}"), FilePath.Of("/srv/manifest.webmanifest"));

            foreach (var (address, content) in Built)
            {
                builder = builder.WithResourceMapping(
                    Encoding.UTF8.GetBytes(content), FilePath.Of($"/srv{address}"));
            }

            _caddy = builder
                .WithPortBinding(Http, true)
                .WithWaitStrategy(Wait.ForUnixContainer()
                    .UntilHttpRequestIsSucceeded(request => request.ForPort(Http).ForPath("/")))
                .Build();
        }

        public async ValueTask InitializeAsync()
        {
            await _caddy.StartAsync();

            _client = new HttpClient
            {
                BaseAddress = new UriBuilder("http", _caddy.Hostname, _caddy.GetMappedPublicPort(Http)).Uri,
            };
        }

        public Task<HttpResponseMessage> GetAsync(string address) =>
            _client!.GetAsync(address, TestContext.Current.CancellationToken);

        public async ValueTask DisposeAsync()
        {
            _client?.Dispose();
            await _caddy.DisposeAsync();
        }

        /// <summary>
        /// The image the Dockerfile's web target is built FROM, read rather than written here, so
        /// this runs the Caddy production runs and follows it when the Dockerfile moves.
        /// </summary>
        private static string CaddyImage()
        {
            var from = Regex.Match(
                ReadFromRepository("Dockerfile"), @"^FROM\s+(caddy:\S+)\s+AS\s+web\b", RegexOptions.Multiline);

            return from.Success
                ? from.Groups[1].Value
                : throw new InvalidOperationException("The Dockerfile's web target is not built FROM a caddy image.");
        }

        /// <summary>A file of the repository, by its path from the root, the folder global.json is in.</summary>
        private static string ReadFromRepository(string path)
        {
            for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
            {
                if (File.Exists(Path.Combine(folder.FullName, "global.json")))
                {
                    return File.ReadAllText(Path.Combine(folder.FullName, path));
                }
            }

            throw new InvalidOperationException($"No global.json above {AppContext.BaseDirectory} to find {path} from.");
        }
    }
}
