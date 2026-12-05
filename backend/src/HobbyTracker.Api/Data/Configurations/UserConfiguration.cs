using HobbyTracker.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HobbyTracker.Api.Data.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users");

        builder.Property(u => u.DisplayName).HasMaxLength(100);
        builder.Property(u => u.Role).HasMaxLength(50).HasDefaultValue(User.UserRole);

        // Defaulted in the database so a row inserted by hand (psql, a fixture, a later
        // seeding script) still gets a timestamp.
        builder.Property(u => u.CreatedAt).HasDefaultValueSql("now()");

        // A changelog slug, its day and a name. No default: null is a new account, which the app
        // reads as one that has been shown nothing yet. Every account there when the column came
        // was set by its migration, AddSeenChange, to the entry before #36's.
        // 100, as SeenChangeRequest refuses anything longer with a 400 before it can be a 500.
        builder.Property(u => u.SeenChange).HasMaxLength(100);
    }
}
