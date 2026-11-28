namespace HobbyTracker.Api.Domain;

/// <summary>
/// A title waiting in somebody's queue to go on their board (#32): put there from a search or a
/// Discover tile, or found from a line of a pasted list, and added from the queue's page with
/// others in one go. Kept until it is added or taken out.
///
/// <para>
/// <b>Yours, on a title that is everybody's</b>, as a hide from Discover is: the title is the shared
/// catalogue's row, which gives the queue its covers and names, and the queue is a person's, keyed
/// on the two together, so a title is in one person's queue once. <b>Kept per account rather than
/// per browser</b>, the workshop's pick on 27 November 2026, because a history entered over several
/// sittings, on a phone and then a desktop, should be one list. A board's queue is its titles of
/// that hobby.
/// </para>
/// </summary>
public class QueuedTitle
{
    /// <summary>Whose queue. Cascades from <c>users</c>, so deleting an account takes it.</summary>
    public int UserId { get; set; }
    public User? User { get; set; }

    /// <summary>The title waiting.</summary>
    public int MediaId { get; set; }
    public Media? Media { get; set; }

    /// <summary>
    /// Its place in the queue, the lowest first: one past the last when it went in, so a pasted
    /// list reads as it was written and a title from a tile goes to the bottom. Counted over the
    /// person's whole queue, every board's, as a column's place is over every hobby's; only the
    /// order inside one board's queue is ever read.
    /// </summary>
    public int Position { get; set; }
}
