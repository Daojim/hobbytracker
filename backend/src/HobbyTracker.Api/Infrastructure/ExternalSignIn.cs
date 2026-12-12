using System.Globalization;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text.Json;
using HobbyTracker.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.OAuth;

namespace HobbyTracker.Api.Infrastructure;

/// <summary>
/// What the generic OAuth handler leaves to the application: spending the access token on the
/// provider's user-info endpoint and turning the answer into a session, and saying where a browser
/// goes when there is no session to be had.
///
/// It lives here rather than as a lambda in <c>Program.cs</c> because that file is the
/// composition root and nothing else.
/// </summary>
public static class ExternalSignIn
{
    /// <summary>
    /// Where a sign-in that came to nothing leaves the browser: the app's own sign-in page, which
    /// reads what happened off the address. The handler's callback is not a page, so whatever
    /// answers there is all there is to look at, and unhandled it was a 500 of raw JSON.
    /// </summary>
    private const string Unfinished = "/signin?unfinished";

    /// <summary>
    /// Property names to read the subject, address and name from. Google says <c>sub</c> and
    /// <c>name</c>; Discord says <c>id</c> and <c>global_name</c>, falling back to
    /// <c>username</c>. A short list of aliases rather than a per-provider reader, because that
    /// is the entire difference between the two and a class per provider would be ceremony.
    /// </summary>
    private static readonly string[] SubjectNames = ["sub", "id"];
    private static readonly string[] EmailNames = ["email"];
    private static readonly string[] DisplayNames = ["name", "global_name", "username"];

    public static async Task CompleteAsync(OAuthCreatingTicketContext context)
    {
        var payload = await FetchUserAsync(context);

        var subject = Read(payload, SubjectNames)
            ?? throw new InvalidOperationException(
                $"{context.Scheme.Name} returned no subject to identify the account by.");

        var identity = new ExternalIdentity(
            context.Scheme.Name,
            subject,
            Read(payload, EmailNames),
            Read(payload, DisplayNames));

        var users = context.HttpContext.RequestServices.GetRequiredService<IAuthService>();

        // Thrown, because nothing else stops the handler: it never looks at context.Fail(), and
        // would go on to write a session naming nobody. FailedAsync is where this comes out.
        var user = await users.SignInAsync(identity, context.HttpContext.RequestAborted)
            ?? throw new SignUpClosedException();

        // The ticket carries the app's identity, never the provider's. Nothing downstream has to
        // know which provider you used, which is what lets Discord land on the same account
        // later without a second code path reading a second kind of subject.
        context.Identity?.AddClaim(new Claim(
            ClaimTypes.NameIdentifier, user.Id.ToString(CultureInfo.InvariantCulture)));
        context.Identity?.AddClaim(new Claim(ClaimTypes.Name, user.DisplayName));
    }

    /// <summary>
    /// Somebody pressed Cancel at the provider. Not a failure, so it is not logged as one: the
    /// handler's own word for it is an access that was denied, and it was theirs to deny.
    /// </summary>
    public static Task CancelledAsync(AccessDeniedContext context)
    {
        context.Response.Redirect(Unfinished);
        context.HandleResponse();
        return Task.CompletedTask;
    }

    /// <summary>
    /// A sign-in that ended any other way than in a session. Refused, because sign-up is closed and
    /// there is no account for it, the address says which provider, so the page can say it too: the
    /// person may have an account at the other one.
    ///
    /// <para>
    /// <b>Anything else is logged here, and that is not optional.</b> The page can only say to try
    /// again, and the handler's own line is below the level this app logs the framework at, so a
    /// revoked client secret would otherwise turn everybody away with nothing written down.
    /// </para>
    /// </summary>
    public static Task FailedAsync(RemoteFailureContext context)
    {
        if (context.Failure is SignUpClosedException)
        {
            context.Response.Redirect($"/signin?refused={Uri.EscapeDataString(context.Scheme.Name)}");
        }
        else
        {
            context.HttpContext.RequestServices
                .GetRequiredService<ILoggerFactory>()
                .CreateLogger(typeof(ExternalSignIn))
                .LogWarning(context.Failure, "A {Provider} sign-in did not finish.", context.Scheme.Name);

            context.Response.Redirect(Unfinished);
        }

        context.HandleResponse();
        return Task.CompletedTask;
    }

    /// <summary>Nobody here has this sign-in, and nobody new may. See <see cref="CompleteAsync"/>.</summary>
    private sealed class SignUpClosedException() : Exception("Sign-up is closed.");

    private static async Task<JsonElement> FetchUserAsync(OAuthCreatingTicketContext context)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, context.Options.UserInformationEndpoint);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", context.AccessToken);

        using var response = await context.Backchannel.SendAsync(
            request, HttpCompletionOption.ResponseHeadersRead, context.HttpContext.RequestAborted);

        response.EnsureSuccessStatusCode();

        var body = await response.Content.ReadAsStringAsync(context.HttpContext.RequestAborted);

        // Cloned because the document is disposed with this method and the element outlives it.
        using var document = JsonDocument.Parse(body);
        return document.RootElement.Clone();
    }

    private static string? Read(JsonElement payload, string[] names)
    {
        foreach (var name in names)
        {
            if (payload.TryGetProperty(name, out var value)
                && value.ValueKind is JsonValueKind.String or JsonValueKind.Number)
            {
                var text = value.ValueKind == JsonValueKind.String
                    ? value.GetString()
                    : value.GetRawText();

                if (!string.IsNullOrWhiteSpace(text))
                {
                    return text;
                }
            }
        }

        return null;
    }
}
