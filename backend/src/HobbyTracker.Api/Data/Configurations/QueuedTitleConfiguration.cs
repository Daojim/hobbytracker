using HobbyTracker.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HobbyTracker.Api.Data.Configurations;

public class QueuedTitleConfiguration : IEntityTypeConfiguration<QueuedTitle>
{
    public void Configure(EntityTypeBuilder<QueuedTitle> builder)
    {
        builder.ToTable("queued_titles");

        // A title is in one person's queue once, so putting it in again — a line whose match is
        // queued already, or two tabs — can be nothing more than the first. Leading with the user,
        // because every question asked of this table is one person's, as discover_hides' is.
        builder.HasKey(q => new { q.UserId, q.MediaId });

        // Cascade, so deleting an account takes its queue, as it takes every pass and every hide.
        // The deletion warning does not count it, the workshop's pick: the queue is titles on no
        // board yet.
        builder.HasOne(q => q.User)
            .WithMany()
            .HasForeignKey(q => q.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Cascade, as log_entries and discover_hides do: nothing in the app deletes a title, and
        // the end-to-end suite's truncation of media takes the queue with it.
        builder.HasOne(q => q.Media)
            .WithMany()
            .HasForeignKey(q => q.MediaId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
