using System.ComponentModel.DataAnnotations;

namespace HobbyTracker.Api.Integrations.Igdb;

public class IgdbOptions
{
    public const string SectionName = "Igdb";

    /// <summary>
    /// Twitch application client id. IGDB is authenticated through Twitch, so credentials
    /// come from a Twitch dev app: https://dev.twitch.tv/console/apps.
    /// Supplied via user-secrets in development — never appsettings.json.
    /// </summary>
    [Required(AllowEmptyStrings = false)]
    public string ClientId { get; set; } = string.Empty;

    /// <summary>Twitch application client secret. See <see cref="ClientId"/>.</summary>
    [Required(AllowEmptyStrings = false)]
    public string ClientSecret { get; set; } = string.Empty;

    /// <summary>Must keep the trailing slash, or relative request paths resolve one level too high.</summary>
    [Required(AllowEmptyStrings = false)]
    public string BaseUrl { get; set; } = "https://api.igdb.com/v4/";

    [Required(AllowEmptyStrings = false)]
    public string TokenUrl { get; set; } = "https://id.twitch.tv/oauth2/token";

    /// <summary>Results requested from IGDB when the caller does not say. IGDB caps this at 500.</summary>
    [Range(1, 500)]
    public int DefaultSearchLimit { get; set; } = 20;

    [Range(1, 120)]
    public int RequestTimeoutSeconds { get; set; } = 15;

    /// <summary>
    /// How many titles a page of a Discover list shows — the first page, and each Load more after
    /// it. 48 fills every row of the wall at 2, 3, 4, 6, 8 and 12 across, and so does every multiple
    /// of it, so the wall's last row stays full however many pages are loaded.
    ///
    /// At most 250, because two of the lists ask IGDB for twice this and IGDB caps a response at 500.
    /// The end-to-end suite runs at 2, because the stub's lists are a handful of titles long.
    /// </summary>
    [Range(1, 250)]
    public int DiscoverListSize { get; set; } = 48;

    /// <summary>
    /// How long IGDB's answer to a Discover list is kept, in hours. PopScore is recalculated once
    /// a day and hype moves about as slowly, so asking on every view would spend the four requests
    /// a second on an answer already in hand. The day changing asks again regardless.
    /// </summary>
    [Range(1, 24)]
    public int DiscoverCacheHours { get; set; } = 6;

    /// <summary>
    /// The floor between one line pasted into the queue's box being asked about and the next, in
    /// milliseconds. A line is a search, and a search is two requests at once, so 700 keeps a
    /// paste under three a second, inside IGDB's four with room for somebody searching meanwhile:
    /// the pace #32's workshop asked the live API at, 28 lines with no 429. Nought stands aside,
    /// for the test suites.
    /// </summary>
    [Range(0, 10_000)]
    public int MinMillisecondsBetweenPasteLines { get; set; } = 700;
}
