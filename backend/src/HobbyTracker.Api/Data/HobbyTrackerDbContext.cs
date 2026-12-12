using HobbyTracker.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace HobbyTracker.Api.Data;

public class HobbyTrackerDbContext(DbContextOptions<HobbyTrackerDbContext> options)
    : DbContext(options)
{
    public DbSet<Hobby> Hobbies => Set<Hobby>();
    public DbSet<Source> Sources => Set<Source>();

    /// <summary>
    /// Every title, of every hobby. Querying this under TPT touches neither detail table.
    /// </summary>
    public DbSet<Media> Media => Set<Media>();

    /// <summary>Games only. Querying this emits an INNER JOIN of `media` and `games`.</summary>
    public DbSet<Game> Games => Set<Game>();

    /// <summary>
    /// Films only, and an INNER JOIN of `media` and `movies` for the same reason. Querying the
    /// derived set is what makes "a game is not found here" true without a hobby predicate.
    /// </summary>
    public DbSet<Movie> Movies => Set<Movie>();

    /// <summary>
    /// Shows only, and an INNER JOIN of `media` and `tv_shows` for the same reason. The third
    /// derived set, and the reason there is no `Shows` alongside it: one name per table.
    /// </summary>
    public DbSet<TvShow> TvShows => Set<TvShow>();

    /// <summary>
    /// Anime only, and an INNER JOIN of `media` and `anime` for the same reason. Singular
    /// because the word is: one anime, many anime, and `Animes` is not English.
    /// </summary>
    public DbSet<Anime> Anime => Set<Anime>();

    public DbSet<LogEntry> LogEntries => Set<LogEntry>();

    /// <summary>What was written during a pass. Child of log_entries, cascade deleted.</summary>
    public DbSet<Note> Notes => Set<Note>();

    /// <summary>
    /// The pictures in each note, without their bytes. Child of notes, cascade deleted.
    /// </summary>
    public DbSet<NotePicture> NotePictures => Set<NotePicture>();

    /// <summary>
    /// Each picture's bytes and its thumbnail's. Child of note_pictures, cascade deleted, and
    /// read by the picture routes and nothing else.
    /// </summary>
    public DbSet<NotePictureBytes> NotePictureBytes => Set<NotePictureBytes>();

    /// <summary>
    /// When each pass arrived in each column. Child of log_entries, cascade deleted, and written
    /// by StatusHistoryRecorder during a save rather than by any service.
    /// </summary>
    public DbSet<StatusChange> StatusChanges => Set<StatusChange>();

    public DbSet<User> Users => Set<User>();
    public DbSet<AuthIdentity> AuthIdentities => Set<AuthIdentity>();

    /// <summary>
    /// Read-only links to somebody's board, one per board. Child of users, cascade deleted.
    /// </summary>
    public DbSet<BoardShare> BoardShares => Set<BoardShare>();

    /// <summary>
    /// The games each person has hidden from Discover. Child of users and of media, cascade
    /// deleted from both, and keyed on the two together.
    /// </summary>
    public DbSet<DiscoverHide> DiscoverHides => Set<DiscoverHide>();

    /// <summary>
    /// The titles each person has queued to go on their board. Child of users and of media,
    /// cascade deleted from both, and keyed on the two together.
    /// </summary>
    public DbSet<QueuedTitle> QueuedTitles => Set<QueuedTitle>();

    /// <summary>
    /// Sign-up, open for one person: one row, or none, which is closed. Nobody's child, so nothing
    /// cascades to it. See SignUpService.
    /// </summary>
    public DbSet<SignUpOpening> SignUpOpenings => Set<SignUpOpening>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Mapping lives in one IEntityTypeConfiguration<T> per entity under
        // Data/Configurations, so this method stays a table of contents rather than a wall.
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(HobbyTrackerDbContext).Assembly);

        SeedData.Apply(modelBuilder);
    }
}
