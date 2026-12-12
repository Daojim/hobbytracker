using HobbyTracker.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HobbyTracker.Api.Data.Configurations;

public class SignUpOpeningConfiguration : IEntityTypeConfiguration<SignUpOpening>
{
    public void Configure(EntityTypeBuilder<SignUpOpening> builder)
    {
        // One row or none. The key is a constant and the table holds it to that, so two tabs
        // pressing Open at once are one opening, and one opening is one person.
        builder.ToTable("sign_up_openings", table =>
            table.HasCheckConstraint("ck_sign_up_openings_only_one", $"id = {SignUpOpening.OnlyId}"));

        builder.Property(opening => opening.Id).ValueGeneratedNever();
    }
}
