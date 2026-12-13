namespace HobbyTracker.Api.Tests.Infrastructure;

/// <summary>
/// The repository's own files, for a test that holds the app to one: the Caddyfile production
/// serves the page with, the changelog the app ships, or the API's own source.
/// </summary>
public static class Repository
{
    /// <summary>A file of the repository, by its path from the root.</summary>
    public static string Read(string path) => File.ReadAllText(Path.Combine(Root, path));

    /// <summary>
    /// Every file under a folder, each by its path from the root as <see cref="Read"/> takes it.
    /// Never a build's output: bin and obj hold generated code and copies.
    /// </summary>
    public static IEnumerable<string> FilesUnder(string folder, string pattern) =>
        Directory.EnumerateFiles(Path.Combine(Root, folder), pattern, SearchOption.AllDirectories)
            .Select(file => Path.GetRelativePath(Root, file).Replace('\\', '/'))
            .Where(file => !file.Contains("/bin/", StringComparison.Ordinal)
                           && !file.Contains("/obj/", StringComparison.Ordinal));

    /// <summary>The folder global.json is in, found by walking up from the build being run.</summary>
    private static string Root
    {
        get
        {
            for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
            {
                if (File.Exists(Path.Combine(folder.FullName, "global.json")))
                {
                    return folder.FullName;
                }
            }

            throw new InvalidOperationException($"No global.json above {AppContext.BaseDirectory}.");
        }
    }
}
