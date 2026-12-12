namespace HobbyTracker.Api.Domain;

/// <summary>
/// One pass through a title. Several entries per media item are expected, not an edge case —
/// that is what makes replays and rereads first-class instead of an overwrite.
/// </summary>
public class LogEntry
{
    public int Id { get; set; }

    /// <summary>
    /// Whose pass this is. Never null: a journal entry belonging to nobody is not something the
    /// app can show, scope or delete sensibly, and the column was only ever nullable so the
    /// board could be built before sign-in existed.
    /// </summary>
    public int UserId { get; set; }
    public User? User { get; set; }

    public int MediaId { get; set; }
    public Media? Media { get; set; }

    /// <summary>
    /// The board column this pass is in. Only ever the current one: when it changed is kept in
    /// <see cref="StatusChange"/>, written by <c>StatusHistoryRecorder</c> during whichever save
    /// changes this — so a write that goes around SaveChanges leaves no history behind.
    /// </summary>
    public LogStatus Status { get; set; } = LogStatus.Backlog;

    /// <summary>
    /// Manual rank within its board column. Lower sorts first, ties break on id descending.
    /// New entries take <c>min(position) - 1</c> for their column, so a freshly added title
    /// appears at the top without renumbering anything already there.
    /// </summary>
    public int Position { get; set; }

    /// <summary>1.0–10.0 to one decimal place (numeric(3,1)). Null until rated.</summary>
    public decimal? Rating { get; set; }

    /// <summary>
    /// Everything written down during this pass, newest first once it reaches a DTO.
    ///
    /// This was a single nullable column, and that is the bug it exists to fix: a journal you
    /// can only overwrite is not a journal. See <see cref="Note"/>.
    /// </summary>
    public ICollection<Note> Notes { get; set; } = [];

    /// <summary>
    /// What this pass was played on. Chosen in the UI from the platforms IGDB lists for the
    /// game, but deliberately not checked against them: that list changes, and refusing a value
    /// that was true when it was written would be worse than keeping one IGDB has forgotten.
    ///
    /// Per pass rather than per title, and not the same thing as <see cref="Game.Platforms"/>:
    /// that is what a game came out on, this is where you actually played it, and a replay
    /// years later is often somewhere else.
    /// </summary>
    public string? Platform { get; set; }

    /// <summary>
    /// Which season this pass has reached. Null on a hobby with no such idea, and on a show you
    /// have not said a position for.
    ///
    /// **On the pass and not on the show**, for <see cref="Platform"/>'s reason exactly: a
    /// rewatch begins again, so where you are belongs to *this* watch of it. The transition out
    /// of Completed inserts a new pass and this arrives null on it, which is what makes a
    /// rewatch start at the beginning without any code saying so.
    ///
    /// **0 is Specials, not "unset"** — TMDB numbers them that way and `tv_seasons` stores them
    /// as a real season, so `ck_log_entries_season_range` allows nought. Null is how unset is
    /// said.
    ///
    /// Deliberately not checked against the show's actual seasons. The journal offers the
    /// seasons that exist today, and the column keeps what was true when it was written — the
    /// same argument <see cref="Platform"/> makes about IGDB's list, and it matters more here,
    /// because a show can be re-cut upstream and a season count can change under a record.
    ///
    /// Television's alone today: an anime's cour is its own title, so its pass has an episode and
    /// no season.
    /// </summary>
    public int? SeasonNumber { get; set; }

    /// <summary>
    /// Which episode this pass has reached: of <see cref="SeasonNumber"/> on a show, and of the
    /// title itself on an anime.
    ///
    /// **Nothing in the database pairs it with a season**, because that rule is television's alone
    /// and a check cannot ask which hobby a row is. The show's form holds it: there "episode 7"
    /// alone says nothing, seven of which season? The other way round is fine and means something
    /// real — a season with no episode is knowing where you are to the season and no further.
    ///
    /// There is no episode zero, so unlike a season this one starts at 1.
    /// </summary>
    public int? EpisodeNumber { get; set; }

    /// <summary>
    /// When this pass began. An instant rather than a date — this was a DateOnly, and the
    /// argument for that was "started on the 3rd" having no meaningful time of day. True of a
    /// start you half-remember; false of the moment you finally beat something at 11:47pm, which
    /// is the part of a journal worth reading back. A bare date also cannot say which day 11pm
    /// belongs to without someone, somewhere, assuming a timezone.
    ///
    /// Null until started. Stored as timestamptz: an absolute moment, rendered in whatever zone
    /// is being asked.
    /// </summary>

    /// <summary>
    /// How long this pass took, in hours. Null until recorded.
    ///
    /// Per pass rather than per title, for the same reason as <see cref="Platform"/>: a replay
    /// is not the same length as the first run, and the number worth putting beside
    /// HowLongToBeat's estimate is how long <em>this</em> playthrough took. numeric(5,2),
    /// matching hltb_main_story_hours, because comparing the two is the whole point.
    /// </summary>
    public decimal? HoursPlayed { get; set; }

    public DateTimeOffset? StartedAt { get; set; }

    /// <summary>When this pass finished. Null until it does. See <see cref="StartedAt"/>.</summary>
    public DateTimeOffset? CompletedAt { get; set; }

    /// <summary>
    /// The year this pass began, when that is all anybody remembers of it — and then
    /// <see cref="StartedAt"/> is null. Never both: a start is a day or a year.
    ///
    /// <b>A year, kept as a year</b> (#24, 14 November 2026). Not an instant at the edge of the
    /// year with a precision beside it, which is what a release window does: every display that
    /// forgot the precision would print <i>Jan 1, 2019</i>, a day nobody named, and nothing would
    /// fail. Kept as a year, a reader that forgets it shows the pass under All years alone — less
    /// than the truth rather than something untrue.
    ///
    /// It belongs to no zone. A year a person remembers was never an instant, so it is compared
    /// with the year asked for by number, and only meets the zone where it has to be put beside a
    /// day: through <c>IJournalClock.SpanOf</c>, which is already where a year meets an instant.
    /// </summary>
    public int? StartedYear { get; set; }

    /// <summary>
    /// The year this pass finished, when that is all anybody remembers — and then
    /// <see cref="CompletedAt"/> is null. Never both. See <see cref="StartedYear"/>.
    /// </summary>
    public int? CompletedYear { get; set; }

    /// <summary>
    /// When this entry was written down. Server-stamped and deliberately not settable by a
    /// caller: it records what happened rather than what someone says happened, which is the
    /// same reasoning that keeps MediaId off the update contract.
    ///
    /// The one timestamp every entry has — a dropped entry carries neither of the other two.
    /// </summary>
    public DateTimeOffset LoggedAt { get; set; }
}
