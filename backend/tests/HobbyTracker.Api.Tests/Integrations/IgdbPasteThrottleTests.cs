using System.Diagnostics;
using HobbyTracker.Api.Integrations.Igdb;
using Microsoft.Extensions.Options;

namespace HobbyTracker.Api.Tests.Integrations;

/// <summary>
/// The floor between one pasted line's question to IGDB and the next.
///
/// Real elapsed time rather than a stopped clock, as <c>HltbThrottleTests</c> has it: what is
/// being asserted is that a caller is actually made to wait.
/// </summary>
public sealed class IgdbPasteThrottleTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Makes_the_second_line_wait_for_the_first()
    {
        var throttle = Create(milliseconds: 600);
        var elapsed = Stopwatch.StartNew();

        await throttle.WaitAsync(Ct);
        await throttle.WaitAsync(Ct);

        elapsed.Elapsed.ShouldBeGreaterThan(TimeSpan.FromMilliseconds(550));
    }

    [Fact]
    public async Task Spaces_every_line_after_the_first()
    {
        // A list of forty is forty searches and eighty requests, twenty times IGDB's four a second
        // if sent at once.
        var throttle = Create(milliseconds: 300);
        var elapsed = Stopwatch.StartNew();

        for (var line = 0; line < 4; line++)
        {
            await throttle.WaitAsync(Ct);
        }

        elapsed.Elapsed.ShouldBeGreaterThan(TimeSpan.FromMilliseconds(850));
    }

    [Fact]
    public async Task Lets_the_first_line_go_straight_through()
    {
        var throttle = Create(milliseconds: 10_000);
        var elapsed = Stopwatch.StartNew();

        await throttle.WaitAsync(Ct);

        elapsed.Elapsed.ShouldBeLessThan(TimeSpan.FromMilliseconds(500));
    }

    [Fact]
    public async Task Stands_aside_entirely_when_the_floor_is_nought()
    {
        var throttle = Create(milliseconds: 0);
        var elapsed = Stopwatch.StartNew();

        await throttle.WaitAsync(Ct);
        await throttle.WaitAsync(Ct);
        await throttle.WaitAsync(Ct);

        elapsed.Elapsed.ShouldBeLessThan(TimeSpan.FromMilliseconds(500));
    }

    private static IgdbPasteThrottle Create(int milliseconds) => new(
        Options.Create(new IgdbOptions { MinMillisecondsBetweenPasteLines = milliseconds }),
        TimeProvider.System);
}
