namespace HobbyTracker.Api.Tests.Infrastructure;

/// <summary>
/// The repository's own files, for a test that holds the app to one: the Caddyfile production
/// serves the page with, or the changelog the app ships.
/// </summary>
public static class Repository
{
    /// <summary>A file of the repository, by its path from the root, the folder global.json is in.</summary>
    public static string Read(string path)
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
