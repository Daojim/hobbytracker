using System.Net.Http.Json;
using HobbyTracker.Api.Contracts;
using HobbyTracker.Api.Data;
using HobbyTracker.Api.Domain;
using HobbyTracker.Api.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace HobbyTracker.Api.Tests.Endpoints;

/// <summary>
/// The library is what you have logged, not what happens to be cached.
///
/// That distinction is the whole reason this endpoint exists separately from search: every
/// IGDB query writes its results into `media` as a side effect, so the catalog fills up with
/// everything ever typed into a search box. Confusing the two would make the home screen a
/// list of things the user never asked to keep.
/// </summary>
[Collection(DatabaseCollection.Name)]
public sealed class LibraryEndpointTests(PostgresFixture postgres) : DatabaseTestBase(postgres)
{
    [Fact]
    public async Task Is_empty_when_nothing_has_been_logged_however_full_the_catalog_is()
    {
        // Fill the catalog the way a few searches would.
        Igdb.DefaultResults =
        [
            .. Enumerable.Range(1, 15).Select(i => FakeIgdbClient.Game(i, $"Game {i}")),
        ];
        await Client.GetAsync("/api/games?search=anything", Ct);

        var page = await GetPageAsync("/api/library");

        // Fifteen rows in media, nothing logged, so the library is empty.
        page.Total.ShouldBe(0);
        page.Items.ShouldBeEmpty();
    }

    [Fact]
    public async Task Includes_a_title_once_something_is_logged_against_it()
    {
        var logged = await GivenGameAsync("Hollow Knight", externalId: "1", coverUrl: "https://cover");
        await GivenGameAsync("Never Played", externalId: "2");

        await GivenLogEntryAsync(logged, LogStatus.Completed, rating: 9.5m,
            completedAt: Eastern(2026, 5, 1));

        var page = await GetPageAsync("/api/library");

        var item = page.Items.ShouldHaveSingleItem();
        item.MediaId.ShouldBe(logged);
        item.Title.ShouldBe("Hollow Knight");
        item.CoverUrl.ShouldBe("https://cover");
        item.Hobby.ShouldBe("games");
        item.CurrentStatus.ShouldBe(LogStatus.Completed);
        item.EntryCount.ShouldBe(1);
        item.LatestRating.ShouldBe(9.5m);
        item.LastActivity.ShouldBe(Eastern(2026, 5, 1));
    }

    [Fact]
    public async Task Current_status_comes_from_the_most_recent_entry()
    {
        var mediaId = await GivenGameAsync();

        await GivenLogEntryAsync(mediaId, LogStatus.Completed, rating: 8m,
            startedAt: Eastern(2024, 1, 1), completedAt: Eastern(2024, 3, 1));
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress,
            startedAt: Eastern(2026, 8, 1));

        var item = (await GetPageAsync("/api/library")).Items.ShouldHaveSingleItem();

        // A replay under way beats an old completion. Taking the first entry, or any entry,
        // would report this game as finished while the user is mid-playthrough.
        item.CurrentStatus.ShouldBe(LogStatus.InProgress);
        item.EntryCount.ShouldBe(2);
        item.LatestRating.ShouldBeNull();
    }

    [Fact]
    public async Task Breaks_a_tie_on_insertion_order_when_two_passes_share_an_instant()
    {
        var mediaId = await GivenGameAsync();

        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);
        await GivenLogEntryAsync(mediaId, LogStatus.Dropped);

        var item = (await GetPageAsync("/api/library")).Items.ShouldHaveSingleItem();

        // Both entries are stamped from the stopped clock, so logged_at cannot separate them
        // and the id has to. That is not a contrived case: it is what every fixture in this
        // suite looks like, so the tie-break carries the whole ordering here.
        item.CurrentStatus.ShouldBe(LogStatus.Dropped);
    }

    [Fact]
    public async Task An_undated_pass_still_wins_when_it_was_recorded_later()
    {
        var mediaId = await GivenGameAsync();

        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: Eastern(2026, 8, 1));
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library")).Items.ShouldHaveSingleItem();

        // Ordering is logged_at DESC, id DESC. This once read the other way -- a dated entry
        // was taken as better evidence than a later undated one -- and it was wrong: putting a
        // game you had started back into the backlog writes an entry with no dates by rule, so
        // the board went on insisting you were still playing it.
        item.CurrentStatus.ShouldBe(LogStatus.Backlog);
    }

    [Fact]
    public async Task The_board_and_the_game_detail_agree_about_which_pass_is_current()
    {
        // The card shows a title's first pass and the drawer offers to edit it, and each read
        // finds that pass for itself. The detail once ordered by id alone, so the drawer could
        // offer one pass while the card reported another.
        //
        // Logged out of order, the newest pass the older row, because that is what tells the two
        // orders apart: passes sharing an instant come out the same by id alone.
        var mediaId = await GivenGameAsync();

        Clock.UtcNow = Eastern(2026, 9, 15);
        var current = await GivenLogEntryAsync(mediaId, LogStatus.InProgress,
            startedAt: Eastern(2026, 9, 15));

        Clock.UtcNow = Eastern(2024, 3, 2);
        var finished = await GivenLogEntryAsync(mediaId, LogStatus.Completed,
            startedAt: Eastern(2024, 1, 10), completedAt: Eastern(2024, 3, 2));

        var item = (await GetPageAsync("/api/library")).Items.ShouldHaveSingleItem();
        var detail = await ReadAsync<GameDetailDto>(
            await Client.GetAsync($"/api/games/{mediaId}", Ct));

        // Each held to the pass itself and not only to the other: they share one sort, so a
        // fault in it would leave them agreeing about the wrong pass.
        item.CurrentStatus.ShouldBe(LogStatus.InProgress);
        detail.LogEntries.Select(pass => pass.Id).ShouldBe([current, finished]);
    }

    [Fact]
    public async Task Filters_on_current_status_not_any_status()
    {
        var replayed = await GivenGameAsync("Replayed", externalId: "1");
        await GivenLogEntryAsync(replayed, LogStatus.Completed, startedAt: Eastern(2024, 1, 1));
        await GivenLogEntryAsync(replayed, LogStatus.InProgress, startedAt: Eastern(2026, 8, 1));

        var finished = await GivenGameAsync("Finished", externalId: "2");
        await GivenLogEntryAsync(finished, LogStatus.Completed, startedAt: Eastern(2025, 1, 1));

        var completed = await GetPageAsync("/api/library?status=Completed");

        // The replayed game has a Completed entry in its history but is not currently
        // completed, so it must not show up under that filter.
        completed.Items.ShouldHaveSingleItem().Title.ShouldBe("Finished");

        var inProgress = await GetPageAsync("/api/library?status=InProgress");
        inProgress.Items.ShouldHaveSingleItem().Title.ShouldBe("Replayed");
    }

    [Fact]
    public async Task Filters_by_hobby()
    {
        var game = await GivenGameAsync("A Game");
        await GivenLogEntryAsync(game, LogStatus.Completed);

        var film = await GivenMovieAsync("A Film", externalId: "1");
        await GivenLogEntryAsync(film, LogStatus.Completed);

        (await GetPageAsync("/api/library")).Total.ShouldBe(2);

        var games = await GetPageAsync("/api/library?hobby=games");
        games.Items.ShouldHaveSingleItem().Title.ShouldBe("A Game");

        var movies = await GetPageAsync("/api/library?hobby=movies");
        movies.Items.ShouldHaveSingleItem().Title.ShouldBe("A Film");
    }

    [Fact]
    public async Task Rejects_an_unknown_hobby()
    {
        (await Client.GetAsync("/api/library?hobby=underwater-basket-weaving", Ct))
            .StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Pages_through_the_collection()
    {
        foreach (var index in Enumerable.Range(1, 5))
        {
            var mediaId = await GivenGameAsync($"Game {index}", externalId: index.ToString());
            await GivenLogEntryAsync(mediaId, LogStatus.Completed);
        }

        var page = await GetPageAsync("/api/library?page=2&pageSize=2");

        page.Total.ShouldBe(5);
        page.Page.ShouldBe(2);
        page.PageSize.ShouldBe(2);
        page.Items.Count.ShouldBe(2);
    }

    [Fact]
    public async Task Counts_each_title_once_however_many_replays_it_has()
    {
        var mediaId = await GivenGameAsync();
        await GivenLogEntryAsync(mediaId, LogStatus.Completed);
        await GivenLogEntryAsync(mediaId, LogStatus.Completed);
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress);

        var page = await GetPageAsync("/api/library");

        // A naive join would return the same game three times.
        page.Total.ShouldBe(1);
        page.Items.ShouldHaveSingleItem().EntryCount.ShouldBe(3);
    }

    [Fact]
    public async Task A_board_row_carries_the_games_genres_and_the_chosen_one()
    {
        var mediaId = await GivenGameAsync("Hollow Knight");
        await WithDbAsync(async db =>
        {
            var game = await db.Games.SingleAsync(g => g.Id == mediaId, Ct);
            game.Genres = ["Adventure", "Indie", "Platform"];
            game.PrimaryGenre = "Platform";
            await db.SaveChangesAsync(Ct);
        });
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.Genres.ShouldBe(["Adventure", "Indie", "Platform"]);
        item.PrimaryGenre.ShouldBe("Platform");
    }

    [Fact]
    public async Task A_board_row_carries_the_headline_estimate_and_not_the_tiers()
    {
        // Only the headline number reaches a card, which has room for a number rather than a
        // table. It is also deliberately *not* main story: the four tiers are a drawer reading,
        // where each can be named, and the card prints what HowLongToBeat prints.
        var mediaId = await GivenGameAsync("Hollow Knight");
        await WithDbAsync(async db =>
        {
            var game = await db.Games.SingleAsync(g => g.Id == mediaId, Ct);
            game.HltbAllStylesHours = 41.82m;
            game.HltbMainStoryHours = 27m;
            game.HltbMainExtraHours = 41.59m;
            await db.SaveChangesAsync(Ct);
        });
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.LengthHours.ShouldBe(41.82m);
    }

    [Fact]
    public async Task A_board_row_says_when_it_is_still_waiting_on_HowLongToBeat()
    {
        // Nothing a person does waits on HowLongToBeat, so a title is added, replied about, and
        // looked up afterwards by a worker. The board has no way of knowing the answer landed
        // unless the row says it is still coming — and without that the card sat blank until
        // something unrelated refetched it.
        var mediaId = await GivenGameAsync("Hollow Knight");
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.HltbPending.ShouldBeTrue();
    }

    [Fact]
    public async Task A_board_row_stops_waiting_once_it_has_been_asked_about_even_on_a_miss()
    {
        // The half that makes this safe. hltb_checked_at is stamped on a refusal exactly as it
        // is on a match — that is the entire reason the column exists — so a title HowLongToBeat
        // has never heard of stops being pending with no hours to show for it. Reading this off
        // the hours instead would leave the board waiting for ever on every unmatchable title.
        var mediaId = await GivenGameAsync("Pokemon Scarlet");
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);
        await WithDbAsync(async db =>
        {
            var game = await db.Games.SingleAsync(g => g.Id == mediaId, Ct);
            game.HltbCheckedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(Ct);
        });

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.HltbPending.ShouldBeFalse();
        item.LengthHours.ShouldBeNull();
    }

    [Fact]
    public async Task A_board_row_for_a_hobby_with_no_detail_table_is_never_waiting()
    {
        // The TPT downcast's null answer means "no detail row", which is not the same claim as
        // "a game nobody has looked up yet" — and conflating them would have every board of a
        // hobby HowLongToBeat knows nothing about asking again for ever.
        var mediaId = await GivenNonGameMediaAsync(SeedData.Hobbies.Books, "Some Book");
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library?hobby=books")).Items.ShouldHaveSingleItem();

        item.HltbPending.ShouldBeFalse();
    }

    [Fact]
    public async Task A_moved_card_carries_the_same_waiting_flag_the_column_does()
    {
        // A transition answers with the row it just wrote, and the board puts that straight into
        // the cache. If this projection disagreed with the column's, a drag would tell the board
        // to stop waiting for a title still being looked up.
        var mediaId = await GivenGameAsync("Hollow Knight");
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var moved = await ReadAsync<LibraryItemDto>(await Client.PostAsJsonAsync(
            $"/api/library/{mediaId}/status", new StatusTransitionRequest(LogStatus.InProgress),
            Json, Ct));

        moved.HltbPending.ShouldBeTrue();
    }

    [Fact]
    public async Task A_card_carries_its_finish_apart_from_its_last_activity()
    {
        // A card's date is the finish, or the start when there is none, and a finished pass can
        // have its finish cleared by hand. Asking "did you finish it on…" needs the finish
        // itself, so the row carries it too, and null when the pass has none.
        var finished = await GivenGameAsync("Hollow Knight", externalId: "1");
        await GivenLogEntryAsync(finished, LogStatus.Completed,
            startedAt: Eastern(2026, 4, 1), completedAt: Eastern(2026, 5, 1));
        var cleared = await GivenGameAsync("Celeste", externalId: "2");
        await GivenLogEntryAsync(cleared, LogStatus.Completed, startedAt: Eastern(2026, 4, 1));

        var cards = (await GetPageAsync("/api/library?hobby=games&status=Completed")).Items
            .ToDictionary(item => item.Title);

        cards["Hollow Knight"].CompletedAt.ShouldBe(Eastern(2026, 5, 1));
        cards["Celeste"].CompletedAt.ShouldBeNull();
        cards["Celeste"].LastActivity.ShouldBe(Eastern(2026, 4, 1));
    }

    [Fact]
    public async Task A_moved_card_carries_its_finish_as_the_column_does()
    {
        // The second projection, which a move answers with and the board caches. A field filled
        // in one and null in the other is a card that changes its mind on a drag.
        var mediaId = await GivenGameAsync("Hollow Knight");
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, startedAt: Eastern(2026, 4, 1));

        var moved = await ReadAsync<LibraryItemDto>(await Client.PostAsJsonAsync(
            $"/api/library/{mediaId}/status", new StatusTransitionRequest(LogStatus.Completed),
            Json, Ct));

        moved.CompletedAt.ShouldBe(Clock.UtcNow);
    }

    [Fact]
    public async Task A_card_says_a_date_kept_as_a_year_as_a_year_and_never_a_day()
    {
        // #24's promise on a card: a pass remembered by the year carries the year, beside no
        // instant at all, so nothing downstream can print a day nobody named. The finish wins over
        // the start, of whichever kind each is, as a finish day wins over a start day.
        var keptFinish = await GivenGameAsync("Hollow Knight", externalId: "1");
        await GivenLogEntryAsync(keptFinish, LogStatus.Completed, startedYear: 2018, completedYear: 2019);
        var dayThenYear = await GivenGameAsync("Celeste", externalId: "2");
        await GivenLogEntryAsync(
            dayThenYear, LogStatus.Completed, startedAt: Eastern(2019, 3, 3), completedYear: 2019);
        var yearThenDay = await GivenGameAsync("Hades", externalId: "3");
        await GivenLogEntryAsync(
            yearThenDay, LogStatus.Completed, startedYear: 2019, completedAt: Eastern(2020, 1, 5));

        var cards = (await GetPageAsync("/api/library?hobby=games&status=Completed")).Items
            .ToDictionary(item => item.Title);

        cards["Hollow Knight"].LastActivity.ShouldBeNull();
        cards["Hollow Knight"].LastActivityYear.ShouldBe(2019);
        cards["Hollow Knight"].CompletedAt.ShouldBeNull();
        cards["Hollow Knight"].CompletedYear.ShouldBe(2019);

        cards["Celeste"].LastActivity.ShouldBeNull();
        cards["Celeste"].LastActivityYear.ShouldBe(2019);

        cards["Hades"].LastActivity.ShouldBe(Eastern(2020, 1, 5));
        cards["Hades"].LastActivityYear.ShouldBeNull();
        cards["Hades"].CompletedYear.ShouldBeNull();
    }

    [Fact]
    public async Task A_card_with_no_finish_says_the_year_it_was_begun_in()
    {
        // On Hold since 2020, as round three staged Stardew Valley: the card's date is the start
        // year where there is no finish, as it is the start day.
        var mediaId = await GivenGameAsync("Stardew Valley");
        await GivenLogEntryAsync(mediaId, LogStatus.OnHold, startedYear: 2020);

        var card = (await GetPageAsync("/api/library?hobby=games&status=OnHold")).Items
            .ShouldHaveSingleItem();

        card.LastActivity.ShouldBeNull();
        card.LastActivityYear.ShouldBe(2020);
        card.CompletedYear.ShouldBeNull();
    }

    [Fact]
    public async Task A_moved_card_says_its_years_as_the_column_does()
    {
        // The second projection again, which a move answers with and the board caches. A Playing
        // pass the journal gave a finish year, dropped: its answer and the column it lands in have
        // to agree about both years, or the card changes its mind on a drag.
        var mediaId = await GivenGameAsync("Hollow Knight");
        await GivenLogEntryAsync(mediaId, LogStatus.InProgress, completedYear: 2019);

        var moved = await ReadAsync<LibraryItemDto>(await Client.PostAsJsonAsync(
            $"/api/library/{mediaId}/status", new StatusTransitionRequest(LogStatus.Dropped),
            Json, Ct));
        var listed = (await GetPageAsync("/api/library?hobby=games&status=Dropped")).Items
            .ShouldHaveSingleItem();

        moved.LastActivity.ShouldBeNull();
        moved.LastActivityYear.ShouldBe(2019);
        moved.CompletedYear.ShouldBe(2019);
        listed.LastActivity.ShouldBe(moved.LastActivity);
        listed.LastActivityYear.ShouldBe(moved.LastActivityYear);
        listed.CompletedYear.ShouldBe(moved.CompletedYear);
    }

    [Fact]
    public async Task An_added_card_says_the_year_it_was_finished_in()
    {
        var mediaId = await GivenGameAsync("Hollow Knight");

        var added = await ReadAsync<LibraryItemDto>(await Client.PostAsJsonAsync(
            $"/api/library/{mediaId}", new AddToBoardRequest(LogStatus.Completed, CompletedYear: 2019),
            Json, Ct));

        added.LastActivity.ShouldBeNull();
        added.LastActivityYear.ShouldBe(2019);
        added.CompletedYear.ShouldBe(2019);
    }

    [Fact]
    public async Task A_board_row_for_a_hobby_with_no_detail_table_has_no_estimate()
    {
        // Same TPT downcast as the genres, and the same reason to pin it: the LEFT JOIN behind
        // it answers null for a media row with no detail table, which is the ordinary case for
        // the four hobbies whose phases have not come.
        var mediaId = await GivenNonGameMediaAsync(SeedData.Hobbies.Books, "Some Book");
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library?hobby=books")).Items.ShouldHaveSingleItem();

        item.LengthHours.ShouldBeNull();
    }

    [Fact]
    public async Task A_board_row_for_a_hobby_with_no_detail_table_has_no_genres()
    {
        // Genres live in a detail table, so the projection reaches them through a TPT downcast
        // — a LEFT JOIN that answers null for a media row with nothing on the other side. Games
        // and films both have one now; books do not, and the board still has to answer.
        var mediaId = await GivenNonGameMediaAsync(SeedData.Hobbies.Books, "Some Book");
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library?hobby=books")).Items.ShouldHaveSingleItem();

        item.Genres.ShouldBeNull();
        item.PrimaryGenre.ShouldBeNull();
    }

    [Fact]
    public async Task A_board_row_carries_the_last_thing_you_wrote_about_it()
    {
        // The journal is the point of the app, and until this it was entirely behind a click:
        // the board could tell you what you scored a game and not one word of what you said.
        var mediaId = await GivenGameAsync("Hollow Knight");
        var entryId = await GivenLogEntryAsync(mediaId, LogStatus.InProgress);
        await GivenNoteAsync(entryId, "Finally beat Hornet after forty tries.");

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.LatestNotePreview.ShouldBe("Finally beat Hornet after forty tries.");
    }

    [Fact]
    public async Task A_board_row_with_nothing_written_against_it_carries_no_note()
    {
        var mediaId = await GivenGameAsync("Celeste");
        await GivenLogEntryAsync(mediaId, LogStatus.Backlog);

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.LatestNotePreview.ShouldBeNull();
        item.LatestNotePicture.ShouldBeNull();
        item.LatestNotePictures.ShouldBe(0);
    }

    [Fact]
    public async Task The_newest_note_wins_across_every_pass_not_just_the_current_one()
    {
        // Deliberately unlike every other field on the row, all of which come from the current
        // pass. A replay started this morning has nothing written on it yet, and what you said
        // the first time round is still the last thing you said about this game.
        //
        // Seeded so insertion order is the opposite of written order: if this passed on the id
        // tie-break rather than on written_at, it would be reading the wrong one and saying so.
        var mediaId = await GivenGameAsync("Celeste");

        var finished = await GivenLogEntryAsync(mediaId, LogStatus.Completed);
        await GivenNoteAsync(finished, "That B-side nearly broke me.", Eastern(2024, 6, 1, 21, 30));

        var replay = await GivenLogEntryAsync(mediaId, LogStatus.InProgress);
        await GivenNoteAsync(replay, "Older than it looks.", Eastern(2023, 1, 1, 9, 0));

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.LatestNotePreview.ShouldBe("That B-side nearly broke me.");
    }

    [Fact]
    public async Task A_long_note_reaches_the_board_cut_to_a_preview()
    {
        // A note may be 4000 characters and a board is four columns of a hundred rows. What a
        // reader sees cut is the client's two-line clamp; this cap is only what stops the board
        // response scaling with how much somebody writes.
        var mediaId = await GivenGameAsync("Outer Wilds");
        var entryId = await GivenLogEntryAsync(mediaId, LogStatus.Completed);
        await GivenNoteAsync(entryId, new string('x', 500));

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.LatestNotePreview.ShouldBe(new string('x', 200));
    }

    [Fact]
    public async Task A_card_carries_its_newest_notes_first_picture_and_how_many_it_has()
    {
        // The card draws the first as a thumbnail beside the words, and says how many there are
        // to a screen reader. The second place is written first, so a card that took the
        // pictures in the order their rows went in would draw the wrong one.
        var mediaId = await GivenGameAsync("Castlevania: Harmony of Dissonance");
        var entryId = await GivenLogEntryAsync(mediaId, LogStatus.InProgress);
        var noteId = await GivenNoteAsync(entryId, "The clock tower, at last.");
        await GivenPictureAsync(noteId, position: 1, width: 2, height: 3);
        var first = await GivenPictureAsync(noteId, position: 0, width: 1920, height: 1080);

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.LatestNotePreview.ShouldBe("The clock tower, at last.");
        item.LatestNotePicture.ShouldBe(new NotePictureDto(first, 1920, 1080));
        item.LatestNotePictures.ShouldBe(2);
    }

    [Fact]
    public async Task A_card_whose_newest_note_is_a_picture_alone_still_has_a_note()
    {
        // Empty words rather than none, because none is how a card knows there is no note at all,
        // and it is what tells Remove from board to warn that the notes go too. A title whose
        // notes were only pictures would otherwise leave the board with no warning.
        var mediaId = await GivenGameAsync("Castlevania: Symphony of the Night");
        var entryId = await GivenLogEntryAsync(mediaId, LogStatus.Completed);
        var picture = await GivenPictureAsync(await GivenNoteAsync(entryId, ""));

        var item = (await GetPageAsync("/api/library?hobby=games&status=Completed")).Items
            .ShouldHaveSingleItem();

        item.LatestNotePreview.ShouldBe("");
        item.LatestNotePicture.ShouldNotBeNull().Id.ShouldBe(picture);
        item.LatestNotePictures.ShouldBe(1);
    }

    [Fact]
    public async Task The_newest_note_decides_whether_a_card_has_a_picture()
    {
        // The words and the picture come from one note, the newest, so a card never draws an
        // older note's picture beside a newer note's words.
        var mediaId = await GivenGameAsync("Celeste");
        var entryId = await GivenLogEntryAsync(mediaId, LogStatus.InProgress);
        await GivenPictureAsync(await GivenNoteAsync(entryId, "The summit.", Eastern(2026, 1, 1)));
        await GivenNoteAsync(entryId, "Words alone, since.", Eastern(2026, 2, 1));

        var item = (await GetPageAsync("/api/library?hobby=games")).Items.ShouldHaveSingleItem();

        item.LatestNotePreview.ShouldBe("Words alone, since.");
        item.LatestNotePicture.ShouldBeNull();
        item.LatestNotePictures.ShouldBe(0);
    }

    [Fact]
    public async Task A_moved_card_carries_the_same_picture_the_column_does()
    {
        // A move answers with the row it just wrote, and the board caches it. ItemAsync keeps its
        // own copy of the card, and a picture in one copy and not the other would flash on and
        // off the card with every drag.
        var mediaId = await GivenGameAsync("Hollow Knight");
        var entryId = await GivenLogEntryAsync(mediaId, LogStatus.Backlog);
        var noteId = await GivenNoteAsync(entryId, "");
        await GivenPictureAsync(noteId, position: 0);
        await GivenPictureAsync(noteId, position: 1);

        var moved = await ReadAsync<LibraryItemDto>(await Client.PostAsJsonAsync(
            $"/api/library/{mediaId}/status", new StatusTransitionRequest(LogStatus.InProgress),
            Json, Ct));
        var listed = (await GetPageAsync("/api/library?hobby=games&status=InProgress")).Items
            .ShouldHaveSingleItem();

        listed.LatestNotePicture.ShouldNotBeNull();
        listed.LatestNotePictures.ShouldBe(2);
        moved.LatestNotePreview.ShouldBe(listed.LatestNotePreview);
        moved.LatestNotePicture.ShouldBe(listed.LatestNotePicture);
        moved.LatestNotePictures.ShouldBe(listed.LatestNotePictures);
    }

    private async Task<PagedResult<LibraryItemDto>> GetPageAsync(string url) =>
        await ReadAsync<PagedResult<LibraryItemDto>>(await Client.GetAsync(url, Ct));
}
