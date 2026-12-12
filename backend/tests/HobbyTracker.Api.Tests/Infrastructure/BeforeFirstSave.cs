using HobbyTracker.Api.Data;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;

namespace HobbyTracker.Api.Tests.Infrastructure;

/// <summary>
/// Does something once, at the moment a host is about to save for the first time: after
/// everything that save rests on has been read, and before any of it is written.
///
/// It is how a test puts two requests in the order a race would. Starting both and hoping they
/// meet leaves the meeting to the scheduler, and a test that passes because they missed each other
/// has held nothing.
/// </summary>
public sealed class BeforeFirstSave(Func<Task> act) : SaveChangesInterceptor
{
    private int _saves;

    /// <summary>
    /// A host that does <paramref name="act"/> before its first save, beside the interceptors
    /// production already has, as <see cref="SqlRecorder"/> adds its own.
    /// </summary>
    public static WebApplicationFactory<Program> Doing(
        WebApplicationFactory<Program> factory, Func<Task> act) =>
        factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            var interceptor = new BeforeFirstSave(act);
            services.ConfigureDbContext<HobbyTrackerDbContext>(options =>
                options.AddInterceptors(interceptor));
        }));

    public override async ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        if (Interlocked.Increment(ref _saves) == 1)
        {
            await act();
        }

        return result;
    }
}
