namespace HobbyTracker.Api.Domain;

/// <summary>
/// Sign-up, open for one person until a day is up. <b>No row is closed</b>, which is how it stands
/// unless the admin has just opened it.
///
/// <para>
/// A row rather than a flag, because what has to be settled is two people arriving at one
/// opening. The save that makes a new account deletes the row with it, so Postgres lets the first
/// have it and the second finds nothing to delete. A flag set back to off by both would have let
/// both in. Closing it by hand deletes the row too.
/// </para>
///
/// <para>
/// <b>It belongs to nobody</b>, where a share and a queue are somebody's: it is the app that is
/// open. So it does not go with the account that opened it, and an admin who means to delete theirs
/// and start again can open it first.
/// </para>
/// </summary>
public class SignUpOpening
{
    /// <summary>The only key there is, so there is only ever one opening: the table checks it.</summary>
    public const int OnlyId = 1;

    public int Id { get; set; } = OnlyId;

    /// <summary>
    /// When it closes by itself. Nothing comes round to delete a row whose time is up: one past it
    /// is closed to everything that reads it, and opening again writes a new time on it.
    /// </summary>
    public DateTimeOffset ClosesAt { get; set; }
}
