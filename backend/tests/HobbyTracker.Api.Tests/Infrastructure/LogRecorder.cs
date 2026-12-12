using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace HobbyTracker.Api.Tests.Infrastructure;

/// <summary>
/// What a host logs at warning or above, for asserting that a failure a browser is told nothing of
/// is still written down somewhere, and that an ordinary event is not written down as one.
/// </summary>
public sealed class LogRecorder : ILoggerProvider
{
    private readonly ConcurrentQueue<Entry> _entries = new();

    /// <summary>One line: which class wrote it, how bad it is, what it says, and why.</summary>
    public sealed record Entry(string Category, LogLevel Level, string Message, Exception? Exception);

    /// <summary>The lines so far, oldest first.</summary>
    public IReadOnlyList<Entry> Entries => [.. _entries];

    public ILogger CreateLogger(string categoryName) => new Logger(categoryName, _entries);

    public void Dispose()
    {
    }

    private sealed class Logger(string category, ConcurrentQueue<Entry> entries) : ILogger
    {
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => logLevel >= LogLevel.Warning;

        public void Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter)
        {
            if (IsEnabled(logLevel))
            {
                entries.Enqueue(new Entry(category, logLevel, formatter(state, exception), exception));
            }
        }
    }
}
