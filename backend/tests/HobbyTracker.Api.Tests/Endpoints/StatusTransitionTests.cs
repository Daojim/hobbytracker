using System.Net.Http.Json;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace HobbyTracker.Api.Tests.Endpoints;

/// <summary>
/// Moving a title between board columns.
///
/// The board names a target column and nothing else; every rule about which entry gets touched
/// and which dates get filled in lives here, on the server, where it can be tested.
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class StatusTransitionTests(PostgresFixture postgres) : DatabaseTestBase(postgres)
{
    /// <summary>
    /// The day the stopped clock sits on. A literal rather than a recomputation of whatever the
    /// server just did: reproducing the conversion here would let both sides be wrong together,
    /// and reading the wall clock at assert time — which this used to do — made every date
    /// assertion below quietly dependent on the run not straddling a midnight.
    /// </summary>
    /// <summary>
    /// The moment the stopped clock sits at. A literal rather than a recomputation of whatever
    /// the server just did: reproducing the arithmetic here would let both sides be wrong
    /// together, and reading the wall clock at assert time — which this used to do — made every
    /// assertion below quietly dependent on the run not straddling a midnight.
    /// </summary>
    private static readonly DateTimeOffset Now = new(2026, 9, 15, 16, 0, 0, TimeSpan.Zero);

    // ------------------------------------------------- editing the current entry

    [Fact]
    public async Task Starting_a_game_stamps_todays_date()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var response = await MoveAsync(mediaId, LogStatus.InProgress);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.InProgress);
        entry.StartedAt.ShouldBe(Now);
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task Moving_back_to_the_backlog_clears_both_dates()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: Eastern(2026, 8, 1));

        await MoveAsync(mediaId, LogStatus.Backlog);

        // Putting something back in the backlog means you have not started it. Leaving a start
        // date behind would make the year view claim you played it.
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.Backlog);
        entry.StartedAt.ShouldBeNull();
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task Finishing_a_game_stamps_the_completion_date_and_keeps_the_start()
    {
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 7, 2);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);

        await MoveAsync(mediaId, LogStatus.Completed);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.Completed);
        entry.StartedAt.ShouldBe(started);
        entry.CompletedAt.ShouldBe(Now);
    }

    [Fact]
    public async Task Finishing_straight_from_the_backlog_leaves_the_start_date_empty()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        await MoveAsync(mediaId, LogStatus.Completed);

        // Inventing a start date would be a lie, and the check constraint is satisfied either
        // way since started_at is null.
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedAt.ShouldBeNull();
        entry.CompletedAt.ShouldBe(Now);
    }

    [Fact]
    public async Task Dropping_a_game_you_started_keeps_the_day_you_started_it()
    {
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 5, 5);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);

        await MoveAsync(mediaId, LogStatus.Dropped);

        // You did start it, and on that day. Abandoning it undoes neither.
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.Dropped);
        entry.StartedAt.ShouldBe(started);
    }

    [Fact]
    public async Task Dropping_something_you_never_started_stamps_today()
    {
        // Dropped is where a game you picked up and gave up on goes, so a title arriving from
        // the queue is stamped with the day it arrived. The alternative is not "no date": it is
        // an entry carrying neither timestamp, which belongs to no year — and the board reads
        // one year at a time, so the card would leave the board altogether. See
        // LibraryOrderingTests.A_title_dropped_out_of_the_backlog_is_on_this_years_board.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        await MoveAsync(mediaId, LogStatus.Dropped);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.Dropped);
        entry.StartedAt.ShouldBe(Now);
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task Dropping_a_pass_carrying_only_a_completion_keeps_the_two_in_order()
    {
        // Reachable through the drawer rather than exotic: the form sends every field, so a
        // pass being played can be given a completion date and left without a start. Stamping
        // "now" on that would put the start after the finish, which
        // ck_log_entries_timestamp_order refuses — and a constraint refusing is a 500 on a
        // request with nothing wrong with it. The same guard the Completed arm carries, facing
        // the other way.
        var mediaId = await GivenGameAsync();
        var finished = Eastern(2020, 4, 1);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, completedAt: finished);

        var response = await MoveAsync(mediaId, LogStatus.Dropped);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedAt.ShouldBe(finished);
        entry.CompletedAt.ShouldBe(finished);
    }

    [Fact]
    public async Task Un_dropping_keeps_the_day_you_actually_started()
    {
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 5, 5);
        await GivenLogEntryAsync(mediaId, LogStatus.Dropped, startedAt: started);

        await MoveAsync(mediaId, LogStatus.InProgress);

        // started_at is set only when it is null. Overwriting it here would quietly rewrite
        // history every time you picked a game back up.
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.InProgress);
        entry.StartedAt.ShouldBe(started);
    }

    [Fact]
    public async Task Moving_to_the_column_it_is_already_in_changes_nothing()
    {
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 5, 5);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);

        var response = await MoveAsync(mediaId, LogStatus.InProgress);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedAt.ShouldBe(started);
    }

    // ------------------------------------------------------------------ on hold

    // On hold is Playing with the controller put down: started, not finished, and coming back.
    // So it takes Playing's rule for the dates exactly, and the one thing worth saying about it
    // is that the rule has to be *there* — ApplyTransitionTimestamps is a switch statement with
    // no default, so a status with no arm of its own compiles and silently stamps nothing.

    [Fact]
    public async Task Putting_a_game_on_hold_keeps_the_day_you_started_it()
    {
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 5, 5);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);

        var response = await MoveAsync(mediaId, LogStatus.OnHold);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.OnHold);
        entry.StartedAt.ShouldBe(started);
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task Putting_something_on_hold_straight_from_the_backlog_stamps_today()
    {
        // You cannot pause a thing you never began, so a title arriving from the queue has
        // begun by the time it lands here — the day it arrived is the only honest start it has.
        // It also keeps the years picker truthful: a start is what offers a year.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        await MoveAsync(mediaId, LogStatus.OnHold);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.OnHold);
        entry.StartedAt.ShouldBe(Now);
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task Putting_a_pass_carrying_only_a_completion_on_hold_clears_it_rather_than_500ing()
    {
        // The drawer's form sends every field, so a pass being played can carry a completion and
        // no start — the case Dropping_a_pass_carrying_only_a_completion_keeps_the_two_in_order
        // exists for. On hold is not finished, so the completion goes, as it does on the way
        // into Playing; and because it goes, the start stamped beside it cannot land after it
        // and ck_log_entries_timestamp_order has nothing to refuse.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, completedAt: Eastern(2020, 4, 1));

        var response = await MoveAsync(mediaId, LogStatus.OnHold);
        response.StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedAt.ShouldBe(Now);
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task Resuming_from_hold_keeps_the_day_you_actually_started()
    {
        // The move this column exists for, and Un_dropping_keeps_the_day_you_actually_started's
        // rule: started_at is set only when it is null, so a game paused in May and picked back
        // up in September was still started in May.
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 5, 5);
        await GivenLogEntryAsync(mediaId, LogStatus.OnHold, startedAt: started);

        await MoveAsync(mediaId, LogStatus.InProgress);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.InProgress);
        entry.StartedAt.ShouldBe(started);
    }

    [Fact]
    public async Task Pausing_a_show_keeps_the_episode_you_stopped_at()
    {
        // Where you got to is most of what a paused show is worth remembering. Only the Backlog
        // arm clears the pair — a card back in the queue reading S2 E5 is a lie, and a card on
        // hold reading it is the point. Built by hand because GivenLogEntryAsync has no progress.
        var mediaId = await GivenShowAsync("Severance", numberOfSeasons: 2);
        await WithDbAsync(async db =>
        {
            db.LogEntries.Add(new LogEntry
            {
                MediaId = mediaId,
                UserId = UserId,
                Status = LogStatus.InProgress,
                LoggedAt = Clock.UtcNow,
                StartedAt = Eastern(2026, 5, 5),
                SeasonNumber = 2,
                EpisodeNumber = 5,
            });
            await db.SaveChangesAsync(Ct);
        });

        await MoveAsync(mediaId, LogStatus.OnHold);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.OnHold);
        entry.SeasonNumber.ShouldBe(2);
        entry.EpisodeNumber.ShouldBe(5);
    }

    // --------------------------------------------------- the day it is here

    // The server used to ask UTC what day it was. Eastern runs four to five hours behind, so
    // every evening there is a window in which UTC has already rolled over and the journal
    // recorded tomorrow — and evening is when someone actually finishes a game.

    [Fact]
    public async Task Finishing_in_the_evening_records_tonight_not_tomorrow()
    {
        // 01:30 UTC on the 21st is 21:30 on the 20th in New York. An ordinary Thursday evening.
        Clock.UtcNow = new DateTimeOffset(2026, 8, 21, 1, 30, 0, TimeSpan.Zero);

        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: Eastern(2026, 8, 1));

        await MoveAsync(mediaId, LogStatus.Completed);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        // The instant is simply the instant; the question a plain date could not answer is
        // which day it belongs to, and here that is still the 20th.
        Journal.DayOf(entry.CompletedAt!.Value).ShouldBe(new DateOnly(2026, 8, 20));
    }

    [Fact]
    public async Task Starting_in_the_evening_records_tonight_not_tomorrow()
    {
        Clock.UtcNow = new DateTimeOffset(2026, 8, 21, 1, 30, 0, TimeSpan.Zero);

        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        await MoveAsync(mediaId, LogStatus.InProgress);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        Journal.DayOf(entry.StartedAt!.Value).ShouldBe(new DateOnly(2026, 8, 20));
    }

    [Fact]
    public async Task The_offset_widens_in_winter_when_daylight_saving_ends()
    {
        // Same wall-clock evening in January, but Eastern is UTC-5 rather than UTC-4, so the
        // window opens an hour earlier. 04:30 UTC is 23:30 on the 14th.
        Clock.UtcNow = new DateTimeOffset(2026, 1, 15, 4, 30, 0, TimeSpan.Zero);

        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        await MoveAsync(mediaId, LogStatus.Completed);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        Journal.DayOf(entry.CompletedAt!.Value).ShouldBe(new DateOnly(2026, 1, 14));
    }

    // ------------------------------------------------------- leaving Completed

    [Fact]
    public async Task Replaying_a_finished_game_starts_a_new_entry_and_keeps_the_old_one()
    {
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed, rating: 9.6m,
            startedAt: Eastern(2024, 1, 10), completedAt: Eastern(2024, 3, 2));

        await MoveAsync(mediaId, LogStatus.InProgress);

        var entries = await EntriesAsync(mediaId);
        entries.Count.ShouldBe(2);

        // The 2024 playthrough is untouched -- dates, rating and all. This is the single most
        // important behaviour on the board: editing in place here would silently destroy the
        // only record that the game was ever finished.
        var original = entries[0];
        original.Status.ShouldBe(LogStatus.Completed);
        original.StartedAt.ShouldBe(Eastern(2024, 1, 10));
        original.CompletedAt.ShouldBe(Eastern(2024, 3, 2));
        original.Rating.ShouldBe(9.6m);

        var replay = entries[1];
        replay.Status.ShouldBe(LogStatus.InProgress);
        replay.StartedAt.ShouldBe(Now);
        replay.CompletedAt.ShouldBeNull();
        replay.Rating.ShouldBeNull();
    }

    [Fact]
    public async Task Sending_a_finished_game_back_to_the_backlog_also_starts_a_new_entry()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed, completedAt: Eastern(2024, 3, 2));

        await MoveAsync(mediaId, LogStatus.Backlog);

        var entries = await EntriesAsync(mediaId);
        entries.Count.ShouldBe(2);
        entries[0].Status.ShouldBe(LogStatus.Completed);
        entries[1].Status.ShouldBe(LogStatus.Backlog);
        entries[1].StartedAt.ShouldBeNull();
        entries[1].CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task The_board_shows_the_replay_not_the_old_completion()
    {
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed, startedAt: Eastern(2024, 1, 10),
            completedAt: Eastern(2024, 3, 2));

        var response = await MoveAsync(mediaId, LogStatus.InProgress);

        var item = await ReadAsync<LibraryItemDto>(response);
        item.MediaId.ShouldBe(mediaId);
        item.CurrentStatus.ShouldBe(LogStatus.InProgress);
        item.EntryCount.ShouldBe(2);
    }

    [Fact]
    public async Task A_replay_lands_at_the_top_of_its_new_column()
    {
        // Two games already sitting in the backlog, put there the way a tile puts them — each on
        // top of the last, so they hold real positions below zero.
        //
        // This used to *move* them there, and a move answers 404 for a title that has never been
        // logged: the column held the replay alone, and the assertion passed whatever position
        // the replay was given. GivenLogEntryAsync would not rescue it either — every position
        // there is 0, and the id tie-break puts the newest pass on top regardless. Checked by
        // giving the replay a position of 0, which this passed before and fails now.
        foreach (var index in new[] { 1, 2 })
        {
            var existing = await GivenGameAsync($"Game {index}", externalId: index.ToString());
            (await AddAsync(existing, LogStatus.Backlog)).StatusCode.ShouldBe(HttpStatusCode.Created);
        }

        var replayed = await GivenGameAsync("Replayed", externalId: "3");
        await GivenLogEntryAsync(replayed, LogStatus.Completed, completedAt: Eastern(2024, 1, 1));

        await MoveAsync(replayed, LogStatus.Backlog);

        // The whole column, so a setup that quietly failed to put the other two there fails
        // here rather than passing on a column of one.
        var backlog = await GetColumnAsync(LogStatus.Backlog);
        backlog.Items.Select(item => item.Title).ShouldBe(["Replayed", "Game 2", "Game 1"]);
    }

    [Fact]
    public async Task A_replay_starts_with_none_of_the_last_run_s_hours()
    {
        // What a finished pass took is a fact about that pass, like the platform it was played
        // on. Carrying either forward onto a fresh entry would be inventing a record.
        var mediaId = await GivenGameAsync("Celeste");
        await WithDbAsync(async db =>
        {
            var finished = new LogEntry
            {
                MediaId = mediaId,

                // Built by hand rather than through GivenLogEntryAsync, so ownership has to be
                // said out loud. An unowned pass belongs to nobody, and the board will not find
                // it — which reads as a transition that silently did nothing.
                UserId = UserId,

                Status = LogStatus.Completed,
                LoggedAt = Clock.UtcNow,
                CompletedAt = Eastern(2024, 3, 2),
                HoursPlayed = 31.5m,
                Platform = "Switch",
            };

            db.LogEntries.Add(finished);
            await db.SaveChangesAsync(Ct);
        });

        await MoveAsync(mediaId, LogStatus.InProgress);

        var replay = (await EntriesAsync(mediaId)).Last();
        replay.Status.ShouldBe(LogStatus.InProgress);
        replay.HoursPlayed.ShouldBeNull();
        replay.Platform.ShouldBeNull();
    }

    [Fact]
    public async Task Dropping_a_finished_game_starts_the_new_pass_today()
    {
        // Leaving Completed inserts rather than edits, so what takes the date here is a pass
        // that did not exist a moment ago — and it needs one for the backlog case's reason: an
        // entry carrying neither timestamp is on no year's board.
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2024, 1, 10), completedAt: Eastern(2024, 3, 2));

        await MoveAsync(mediaId, LogStatus.Dropped);

        var entries = await EntriesAsync(mediaId);
        entries.Count.ShouldBe(2);

        // The 2024 playthrough is untouched, as it is however you leave that column.
        entries[0].StartedAt.ShouldBe(Eastern(2024, 1, 10));
        entries[0].CompletedAt.ShouldBe(Eastern(2024, 3, 2));

        entries[1].Status.ShouldBe(LogStatus.Dropped);
        entries[1].StartedAt.ShouldBe(Now);
        entries[1].CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task Putting_a_finished_game_on_hold_starts_a_new_pass_today()
    {
        // A replay begun and then paused. Leaving Completed inserts whatever the target — the
        // rule this file exists to protect — so the finished pass is untouched and what takes the
        // date is a pass that did not exist a moment ago.
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2024, 1, 10), completedAt: Eastern(2024, 3, 2));

        await MoveAsync(mediaId, LogStatus.OnHold);

        var entries = await EntriesAsync(mediaId);
        entries.Count.ShouldBe(2);

        entries[0].Status.ShouldBe(LogStatus.Completed);
        entries[0].CompletedAt.ShouldBe(Eastern(2024, 3, 2));

        entries[1].Status.ShouldBe(LogStatus.OnHold);
        entries[1].StartedAt.ShouldBe(Now);
        entries[1].CompletedAt.ShouldBeNull();
    }

    // ------------------------------------------------- putting a finish back

    // Leaving Completed starts a new pass so a replay cannot overwrite a finished one. A finish
    // that never happened is the other case, and the caller says so: the pass itself moves, and
    // its finish date goes. Found on 8 October 2026, when a mistaken finish, and the tidy-up after
    // it, cost a pass its notes.

    [Fact]
    public async Task Putting_a_finish_back_moves_that_pass_and_keeps_everything_on_it()
    {
        var mediaId = await GivenGameAsync("Hollow Knight: Silksong");
        var entryId = await GivenLogEntryAsync(
            mediaId, LogStatus.Completed, rating: 8.5m, platform: "Switch 2",
            startedAt: Eastern(2026, 9, 17, 19), completedAt: Eastern(2026, 10, 8, 3, 14));
        await WithDbAsync(async db =>
        {
            var pass = await db.LogEntries.SingleAsync(entry => entry.Id == entryId, Ct);
            pass.HoursPlayed = 31.5m;
            await db.SaveChangesAsync(Ct);
        });
        await GivenNoteAsync(entryId, "Act 2 at last. The citadel is enormous.");

        (await PutBackAsync(mediaId, LogStatus.InProgress)).StatusCode.ShouldBe(HttpStatusCode.OK);

        // One pass, the same one, in Playing again: everything it carried is still on it, and
        // the finish is gone.
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Id.ShouldBe(entryId);
        entry.Status.ShouldBe(LogStatus.InProgress);
        entry.StartedAt.ShouldBe(Eastern(2026, 9, 17, 19));
        entry.CompletedAt.ShouldBeNull();
        entry.Rating.ShouldBe(8.5m);
        entry.Platform.ShouldBe("Switch 2");
        entry.HoursPlayed.ShouldBe(31.5m);

        var notes = await WithDbAsync(db => db.Notes
            .Where(note => note.LogEntryId == entryId)
            .Select(note => note.Body)
            .ToListAsync(Ct));
        notes.ShouldBe(["Act 2 at last. The citadel is enormous."]);
    }

    [Fact]
    public async Task A_finish_put_back_in_the_backlog_loses_its_start_as_well()
    {
        // The column's own rule, as for any move into Backlog: a title back in the queue has not
        // been started, so a leftover start would put it in a year it was never played in.
        var mediaId = await GivenGameAsync();
        var entryId = await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2026, 9, 17), completedAt: Eastern(2026, 10, 8, 3, 14));

        await PutBackAsync(mediaId, LogStatus.Backlog);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Id.ShouldBe(entryId);
        entry.Status.ShouldBe(LogStatus.Backlog);
        entry.StartedAt.ShouldBeNull();
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task A_finish_put_back_as_dropped_loses_the_finish_dropping_would_keep()
    {
        // Dropping leaves a completion alone, because a dropped pass can carry one. Putting a
        // finish back says it never happened, so here it goes regardless, and the start stays.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2026, 9, 17), completedAt: Eastern(2026, 10, 8, 3, 14));

        await PutBackAsync(mediaId, LogStatus.Dropped);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.Dropped);
        entry.StartedAt.ShouldBe(Eastern(2026, 9, 17));
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task A_finish_with_no_start_put_back_as_dropped_starts_today()
    {
        // Dropping stamps a start on a pass with none, falling back to its finish. The finish is
        // the thing being taken back, so there is nothing to fall back to: today, as for anything
        // dropped straight out of the queue.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Completed, completedAt: Eastern(2026, 9, 1));

        await PutBackAsync(mediaId, LogStatus.Dropped);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedAt.ShouldBe(Now);
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task The_board_shows_the_pass_put_back_and_no_replay()
    {
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2026, 9, 17), completedAt: Eastern(2026, 10, 8, 3, 14));

        var item = await ReadAsync<LibraryItemDto>(await PutBackAsync(mediaId, LogStatus.InProgress));

        item.CurrentStatus.ShouldBe(LogStatus.InProgress);
        item.EntryCount.ShouldBe(1);
        (await GetColumnAsync(LogStatus.Completed)).Items.ShouldBeEmpty();
    }

    // ------------------------------------------------------------------ errors

    [Fact]
    public async Task Moving_a_title_that_has_never_been_logged_is_a_404()
    {
        var mediaId = await GivenGameAsync();

        // It is in the catalog but not on the board, so there is no entry to move.
        (await MoveAsync(mediaId, LogStatus.InProgress)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Moving_an_unknown_title_is_a_404()
    {
        (await MoveAsync(999_999, LogStatus.InProgress)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_finished_game_sent_back_to_the_backlog_stays_there()
    {
        // The ordinary route to Completed is Backlog -> Playing -> Completed, so a completion
        // almost always carries a start date. The Backlog entry that supersedes it has neither
        // date by rule, and an ordering that preferred a dated entry would keep answering
        // "Completed" -- leaving the card where it was and adding another orphan entry on
        // every retry.
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2024, 1, 10), completedAt: Eastern(2024, 3, 2));

        var item = await ReadAsync<LibraryItemDto>(await MoveAsync(mediaId, LogStatus.Backlog));

        item.CurrentStatus.ShouldBe(LogStatus.Backlog);
        (await GetColumnAsync(LogStatus.Backlog)).Items.ShouldHaveSingleItem()
            .MediaId.ShouldBe(mediaId);
        (await GetColumnAsync(LogStatus.Completed)).Items.ShouldBeEmpty();
    }

    [Fact]
    public async Task A_finished_game_that_is_dropped_stays_dropped()
    {
        // Dropping a finished game inserts a pass too, and the ordering has to pick it for
        // the same reason: it was logged most recently. Its start is stamped where the Backlog
        // entry above carries no dates at all, which makes that one the sharper half of the
        // pair — this says the other ending behaves no differently.
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2024, 1, 10), completedAt: Eastern(2024, 3, 2));

        var item = await ReadAsync<LibraryItemDto>(await MoveAsync(mediaId, LogStatus.Dropped));

        item.CurrentStatus.ShouldBe(LogStatus.Dropped);
        (await GetColumnAsync(LogStatus.Dropped)).Items.ShouldHaveSingleItem()
            .MediaId.ShouldBe(mediaId);
        (await GetColumnAsync(LogStatus.Completed)).Items.ShouldBeEmpty();
    }

    [Fact]
    public async Task Dropping_a_finished_game_twice_does_not_pile_up_entries()
    {
        // The consequence of the bug above rather than a restatement of it: while the board
        // still reads "Completed", every further drag looks like leaving Completed again and
        // inserts one more entry.
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(
            mediaId, LogStatus.Completed,
            startedAt: Eastern(2024, 1, 10), completedAt: Eastern(2024, 3, 2));

        await MoveAsync(mediaId, LogStatus.Backlog);
        await MoveAsync(mediaId, LogStatus.Backlog);

        // The second move is a no-op: the game is already in the column it names.
        (await EntriesAsync(mediaId)).Count.ShouldBe(2);
    }

    // --------------------------------------------------------- a second hobby

    [Fact]
    public async Task A_film_moves_through_the_columns_by_exactly_the_same_rules()
    {
        // The cheapest proof that none of the transition rules carries a game concept. Every
        // other case in this file seeds a game, so a rule that had quietly grown one — a
        // downcast, a hobby check, a join through `games` — would pass all of them and fail
        // here, which is the whole reason this one exists.
        var mediaId = await GivenMovieAsync("Arrival", runtimeMinutes: 116);
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        await MoveAsync(mediaId, LogStatus.InProgress);

        var started = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        started.Status.ShouldBe(LogStatus.InProgress);
        started.StartedAt.ShouldBe(Now);
        started.CompletedAt.ShouldBeNull();

        await MoveAsync(mediaId, LogStatus.Completed);

        // Still one entry: a move edits the current pass rather than adding one, and the start
        // it was given on the way in survives.
        var watched = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        watched.Status.ShouldBe(LogStatus.Completed);
        watched.StartedAt.ShouldBe(Now);
        watched.CompletedAt.ShouldBe(Now);

        // And leaving Completed opens a new pass rather than rewriting the finished one, which
        // is the rule this file exists to protect.
        await MoveAsync(mediaId, LogStatus.InProgress);
        (await EntriesAsync(mediaId)).Count.ShouldBe(2);
    }

    [Fact]
    public async Task A_film_lands_in_the_films_board_and_not_the_games_one()
    {
        // `?hobby=` has been a real filter since before there was anything to filter out. This
        // is the first time there is.
        var film = await GivenMovieAsync("Parasite", externalId: "496243");
        var game = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(film, LogStatus.Completed, completedAt: Eastern(2026, 8, 1));
        await GivenLogEntryAsync(game, LogStatus.Completed, completedAt: Eastern(2026, 8, 1));

        var films = await ColumnAsync("movies", LogStatus.Completed);
        var games = await ColumnAsync("games", LogStatus.Completed);

        films.Items.Select(item => item.Title).ShouldBe(["Parasite"]);
        games.Items.Select(item => item.Title).ShouldBe(["Celeste"]);
    }

    [Fact]
    public async Task An_anime_moves_by_the_same_rules_and_forgets_an_episode_with_no_season()
    {
        // The fourth hobby through the same rules, and the one that exercises a shape none of
        // the others can reach: a cour is its own MAL entry, so where you are inside it is an
        // episode and no season — which `ck_log_entries_episode_needs_season` used to refuse.
        //
        // `ApplyTransitionTimestamps` clears both halves of the pair on the way back to Backlog,
        // and it does so without asking which hobby it is looking at. That is what this checks:
        // a rule that had quietly grown a season-shaped assumption would leave `episode_number`
        // standing on a card that claims to be unstarted.
        var mediaId = await GivenAnimeAsync("Sousou no Frieren", episodeCount: 28);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress);

        await Client.PutAsJsonAsync(
            $"/api/log-entries/{(await EntriesAsync(mediaId))[0].Id}",
            new UpdateLogEntryRequest(
                LogStatus.InProgress, null, null, null, null, null, EpisodeNumber: 12),
            Json,
            Ct);

        (await EntriesAsync(mediaId)).ShouldHaveSingleItem().EpisodeNumber.ShouldBe(12);

        await MoveAsync(mediaId, LogStatus.Backlog);

        var back = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        back.SeasonNumber.ShouldBeNull();
        back.EpisodeNumber.ShouldBeNull();
        back.StartedAt.ShouldBeNull();
    }

    // ------------------------------------------------- a date kept as a year (#24)

    [Fact]
    public async Task Moving_back_to_the_backlog_clears_a_kept_year_as_it_clears_a_day()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Dropped, startedYear: 2018, completedYear: 2019);

        await MoveAsync(mediaId, LogStatus.Backlog);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedYear.ShouldBeNull();
        entry.CompletedYear.ShouldBeNull();
        entry.StartedAt.ShouldBeNull();
        entry.CompletedAt.ShouldBeNull();
    }

    [Theory]
    [InlineData(LogStatus.InProgress)]
    [InlineData(LogStatus.OnHold)]
    public async Task Picking_up_a_pass_begun_in_a_year_keeps_the_year_and_stamps_no_day(LogStatus target)
    {
        // Playing's rule, a start only when there is none, read across both kinds: a game begun in
        // 2019 and picked up again was still begun in 2019. A day stamped beside the year would be
        // two starts, which the schema refuses as a 500.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Dropped, startedYear: 2019);

        (await MoveAsync(mediaId, target)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedYear.ShouldBe(2019);
        entry.StartedAt.ShouldBeNull();
    }

    [Theory]
    [InlineData(LogStatus.InProgress)]
    [InlineData(LogStatus.OnHold)]
    public async Task Picking_up_a_pass_clears_a_finish_kept_as_a_year(LogStatus target)
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Dropped, startedYear: 2018, completedYear: 2019);

        (await MoveAsync(mediaId, target)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.CompletedYear.ShouldBeNull();
        entry.CompletedAt.ShouldBeNull();
        entry.StartedYear.ShouldBe(2018);
    }

    [Fact]
    public async Task Finishing_a_pass_stamps_today_over_a_finish_kept_as_a_year()
    {
        // A finish year the journal gave a pass still being played gives way to finishing it today,
        // the one finish anybody has just said, by the drag's rule.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedYear: 2018, completedYear: 2019);

        (await MoveAsync(mediaId, LogStatus.Completed)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.CompletedAt.ShouldBe(Now);
        entry.CompletedYear.ShouldBeNull();
        entry.StartedYear.ShouldBe(2018);
    }

    [Fact]
    public async Task Dropping_a_pass_with_only_a_finish_year_starts_it_in_that_year()
    {
        // The Dropped arm copies a finish into a missing start, and has to copy a year as a year.
        // Stamped today instead, a 2026 start sits after a 2019 finish: out of order, and on a drag
        // with nothing wrong with it. The database cannot see that pairing, so nothing would refuse
        // it either — the pass would simply be wrong.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, completedYear: 2019);

        (await MoveAsync(mediaId, LogStatus.Dropped)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedYear.ShouldBe(2019);
        entry.StartedAt.ShouldBeNull();
        entry.CompletedYear.ShouldBe(2019);
    }

    [Fact]
    public async Task Dropping_a_pass_begun_in_a_year_keeps_the_year()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.OnHold, startedYear: 2019);

        (await MoveAsync(mediaId, LogStatus.Dropped)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedYear.ShouldBe(2019);
        entry.StartedAt.ShouldBeNull();
    }

    [Fact]
    public async Task A_finish_kept_as_a_year_put_back_goes_as_a_day_would()
    {
        // #14's No: the finish never happened, so it goes whichever kind it is. Left behind, it
        // would be a finish on a pass in Playing, which no column shows.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Completed, startedYear: 2018, completedYear: 2019);

        (await PutBackAsync(mediaId, LogStatus.InProgress)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.InProgress);
        entry.CompletedYear.ShouldBeNull();
        entry.CompletedAt.ShouldBeNull();
        entry.StartedYear.ShouldBe(2018);
        entry.StartedAt.ShouldBeNull();
    }

    [Fact]
    public async Task A_finish_kept_as_a_year_put_back_as_dropped_is_not_copied_into_the_start()
    {
        // The finish goes before Dropped's rule runs, as a day's does, or the year being taken
        // back would become the start.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Completed, completedYear: 2019);

        (await PutBackAsync(mediaId, LogStatus.Dropped)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.CompletedYear.ShouldBeNull();
        entry.StartedYear.ShouldBeNull();
        entry.StartedAt.ShouldBe(Now);
    }

    [Fact]
    public async Task Replaying_a_game_finished_in_a_year_leaves_the_year_on_the_finished_pass()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Completed, startedYear: 2018, completedYear: 2019);

        (await MoveAsync(mediaId, LogStatus.InProgress)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var entries = await EntriesAsync(mediaId);
        entries.Count.ShouldBe(2);
        entries[0].StartedYear.ShouldBe(2018);
        entries[0].CompletedYear.ShouldBe(2019);
        entries[1].StartedAt.ShouldBe(Now);
        entries[1].StartedYear.ShouldBeNull();
        entries[1].CompletedYear.ShouldBeNull();
    }

    // ------------------------------------------------- a move that names its finish (#37)

    [Theory]
    [InlineData(LogStatus.Backlog)]
    [InlineData(LogStatus.InProgress)]
    [InlineData(LogStatus.OnHold)]
    [InlineData(LogStatus.Dropped)]
    public async Task A_move_into_completed_in_a_year_keeps_the_year_and_makes_up_no_day(LogStatus from)
    {
        // The board's bar asking #24's question once for a selection, as the queue's does for an
        // add: a game finished in 2019 and moved into Completed today is filed under 2019 and shown
        // as 2019, never as a day nobody named and never as today.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, from, startedYear: from == LogStatus.Backlog ? null : 2018);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: 2019));

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.Completed);
        entry.CompletedYear.ShouldBe(2019);
        entry.CompletedAt.ShouldBeNull();
        entry.StartedAt.ShouldBeNull();
        entry.StartedYear.ShouldBe(from == LogStatus.Backlog ? null : 2018);
    }

    [Fact]
    public async Task A_move_into_completed_in_a_year_keeps_a_start_day_from_that_year()
    {
        // A day and a year in the same year are in order: neither says which came first within it.
        var mediaId = await GivenGameAsync();
        var started = Eastern(2019, 5, 5);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: 2019));

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.StartedAt.ShouldBe(started);
        entry.CompletedYear.ShouldBe(2019);
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task A_move_into_completed_with_no_date_leaves_the_finish_empty()
    {
        // I don't remember: the state a finish cleared by hand already has, filed under All years.
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 7, 2);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, Undated: true));

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.Completed);
        entry.CompletedAt.ShouldBeNull();
        entry.CompletedYear.ShouldBeNull();
        entry.StartedAt.ShouldBe(started);
    }

    [Fact]
    public async Task A_move_into_completed_that_names_no_finish_is_today_as_a_drag_is()
    {
        // Saying neither is Today in the bar, and every drag and menu move, which send nothing: the
        // request a move always sent still means what it meant.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.OnHold, startedYear: 2018);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed));

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.CompletedAt.ShouldBe(Now);
        entry.CompletedYear.ShouldBeNull();
    }

    [Fact]
    public async Task The_board_files_a_move_into_completed_in_a_year_under_that_year()
    {
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedYear: 2018);

        await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: 2019));

        var card = (await ReadAsync<PagedResult<LibraryItemDto>>(
            await Client.GetAsync("/api/library?hobby=games&status=Completed&year=2019", Ct))).Items.ShouldHaveSingleItem();
        card.MediaId.ShouldBe(mediaId);
        card.CompletedYear.ShouldBe(2019);
        card.CompletedAt.ShouldBeNull();
    }

    [Theory]
    [InlineData(LogStatus.Backlog)]
    [InlineData(LogStatus.InProgress)]
    [InlineData(LogStatus.OnHold)]
    [InlineData(LogStatus.Dropped)]
    public async Task Only_a_move_into_completed_names_a_finish(LogStatus to)
    {
        // Nothing else has a finish to name, and a pass in Playing carrying one would be a finish
        // no column shows. A drag and a menu move send neither, so nothing they do is refused.
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 7, 2);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);
        var target = to == LogStatus.InProgress ? LogStatus.OnHold : to;

        var withYear = await MoveAsync(mediaId, new StatusTransitionRequest(target, CompletedYear: 2019));
        await ShouldRefuseAsync(withYear, "CompletedYear", "Only a move to Completed names a finish.");

        var undated = await MoveAsync(mediaId, new StatusTransitionRequest(target, Undated: true));
        await ShouldRefuseAsync(undated, "Undated", "Only a move to Completed names a finish.");

        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.InProgress);
        entry.StartedAt.ShouldBe(started);
    }

    [Fact]
    public async Task A_finish_a_move_names_is_a_year_or_none_and_not_both()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(
            LogStatus.Completed, CompletedYear: 2019, Undated: true));

        await ShouldRefuseAsync(response, "Undated", "A finish is a year or none, never both.");
        (await EntriesAsync(mediaId)).ShouldHaveSingleItem().Status.ShouldBe(LogStatus.Backlog);
    }

    [Theory]
    [InlineData(1899)]
    [InlineData(2027)]
    public async Task A_move_takes_a_year_by_the_journals_rule(int year)
    {
        // The rule the year boxes say, in their words: 1900 to this year here, which the stopped
        // clock says is 2026.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: year));

        await ShouldRefuseAsync(response, "CompletedYear", "A year from 1900 to 2026.");
        (await EntriesAsync(mediaId)).ShouldHaveSingleItem().Status.ShouldBe(LogStatus.Backlog);
    }

    [Fact]
    public async Task A_finish_year_before_a_start_day_is_refused_in_the_journals_words()
    {
        // The one refusal a move has that an add cannot: an add makes a pass with no start, and a
        // move finishes one that may have begun. A pass started in May 2026 cannot be finished in
        // 2025, which the journal says as Cannot be earlier than Started. Nothing is written, so a
        // run of moves stops there with the server's words.
        var mediaId = await GivenGameAsync();
        var started = Eastern(2026, 5, 1);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: started);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: 2025));

        await ShouldRefuseAsync(response, "CompletedYear", "Cannot be earlier than Started.");
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.Status.ShouldBe(LogStatus.InProgress);
        entry.StartedAt.ShouldBe(started);
        entry.CompletedYear.ShouldBeNull();
        entry.CompletedAt.ShouldBeNull();
    }

    [Fact]
    public async Task A_finish_year_before_a_start_year_is_refused_in_the_journals_words()
    {
        // ck_log_entries_year_order would refuse it too, as a 500.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.OnHold, startedYear: 2020);

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: 2019));

        await ShouldRefuseAsync(response, "CompletedYear", "Cannot be earlier than Started.");
        (await EntriesAsync(mediaId)).ShouldHaveSingleItem().Status.ShouldBe(LogStatus.OnHold);
    }

    [Fact]
    public async Task A_start_day_is_in_the_year_it_is_here_when_set_against_the_finish_year()
    {
        // 8pm on New Year's Eve 2019 here is 2020 in UTC. A start then, finished in 2019, is in
        // order; read in UTC it would be refused.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: Eastern(2019, 12, 31, hour: 20));

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: 2019));

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        (await EntriesAsync(mediaId)).ShouldHaveSingleItem().CompletedYear.ShouldBe(2019);
    }

    [Fact]
    public async Task Naming_a_finish_for_a_title_already_finished_changes_nothing()
    {
        // A move to the column a title is in is a no-op, a finish named with it or not: a finish is
        // named on arriving in Completed, and rewriting one is the journal's.
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Completed, completedAt: Eastern(2024, 3, 2));

        var response = await MoveAsync(mediaId, new StatusTransitionRequest(LogStatus.Completed, CompletedYear: 2019));

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var entry = (await EntriesAsync(mediaId)).ShouldHaveSingleItem();
        entry.CompletedAt.ShouldBe(Eastern(2024, 3, 2));
        entry.CompletedYear.ShouldBeNull();
    }

    private Task<HttpResponseMessage> MoveAsync(int mediaId, LogStatus status) =>
        Client.PostAsJsonAsync(
            $"/api/library/{mediaId}/status", new StatusTransitionRequest(status), Json, Ct);

    private Task<HttpResponseMessage> MoveAsync(int mediaId, StatusTransitionRequest move) =>
        Client.PostAsJsonAsync($"/api/library/{mediaId}/status", move, Json, Ct);

    /// <summary>A 400 naming one field, and saying exactly one thing about it.</summary>
    private static async Task ShouldRefuseAsync(HttpResponseMessage response, string field, string message)
    {
        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);

        using var problem = System.Text.Json.JsonDocument.Parse(
            await response.Content.ReadAsStringAsync(Ct));
        var errors = problem.RootElement.GetProperty("errors");
        errors.TryGetProperty(field, out var said).ShouldBeTrue($"expected an error for {field} in {errors}");
        said.EnumerateArray().Select(one => one.GetString()).ShouldBe([message]);
    }

    /// <summary>A move out of Completed that says the finish never happened.</summary>
    private Task<HttpResponseMessage> PutBackAsync(int mediaId, LogStatus status) =>
        Client.PostAsJsonAsync(
            $"/api/library/{mediaId}/status",
            new StatusTransitionRequest(status, NotFinished: true),
            Json,
            Ct);

    /// <summary>A title put on the board the way a tile puts it there. See AddingToBoardTests.</summary>
    private Task<HttpResponseMessage> AddAsync(int mediaId, LogStatus status) =>
        Client.PostAsJsonAsync($"/api/library/{mediaId}", new AddToBoardRequest(status), Json, Ct);

    private Task<List<LogEntry>> EntriesAsync(int mediaId) => WithDbAsync(db => db.LogEntries
        .Where(entry => entry.MediaId == mediaId)
        .OrderBy(entry => entry.Id)
        .ToListAsync(Ct));

    private async Task<PagedResult<LibraryItemDto>> GetColumnAsync(LogStatus status) =>
        await ColumnAsync("games", status);

    private async Task<PagedResult<LibraryItemDto>> ColumnAsync(string hobby, LogStatus status) =>
        await ReadAsync<PagedResult<LibraryItemDto>>(
            await Client.GetAsync($"/api/library?hobby={hobby}&status={status}", Ct));
}
