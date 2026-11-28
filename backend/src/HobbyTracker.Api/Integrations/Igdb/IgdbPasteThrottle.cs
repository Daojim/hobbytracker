using Microsoft.Extensions.Options;

namespace HobbyTracker.Api.Integrations.Igdb;

/// <summary>
/// A floor between one line pasted into the queue's box being asked about and the next.
///
/// <para>
/// <b>IGDB allows four requests a second, and a pasted line is a search, which is two.</b> The
/// client calls a 429 an exception and the API a 502, never a back-off, because a person searching
/// will not get near the limit. A pasted list of forty names would: eighty requests, twenty times
/// the limit if sent at once. The box asks about its lines one after another, and this holds the
/// pace on the server whatever any one page does.
/// </para>
///
/// <para>
/// A singleton holding the clock, as <see cref="Hltb.HltbThrottle"/> is, and for every caller at
/// once: the limit is the app's, not a person's. The gate is let go before the question is asked,
/// so it spaces lines rather than queueing them behind IGDB's answers.
/// </para>
/// </summary>
public sealed class IgdbPasteThrottle(IOptions<IgdbOptions> options, TimeProvider timeProvider)
{
    private readonly SemaphoreSlim _gate = new(1, 1);
    private DateTimeOffset _lastAsked = DateTimeOffset.MinValue;

    public async Task WaitAsync(CancellationToken cancellationToken)
    {
        var interval = TimeSpan.FromMilliseconds(options.Value.MinMillisecondsBetweenPasteLines);
        if (interval <= TimeSpan.Zero)
        {
            return;
        }

        await _gate.WaitAsync(cancellationToken);
        try
        {
            var due = _lastAsked + interval;
            var now = timeProvider.GetUtcNow();

            if (now < due)
            {
                await Task.Delay(due - now, cancellationToken);
            }

            _lastAsked = timeProvider.GetUtcNow();
        }
        finally
        {
            _gate.Release();
        }
    }
}
