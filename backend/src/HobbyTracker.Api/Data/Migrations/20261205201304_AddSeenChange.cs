using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HobbyTracker.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddSeenChange : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "seen_change",
                table: "users",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            // Hand-added. Every account already here has seen everything before #36: its marker is
            // the changelog's entry before #36's own, #34's, so its next visit shows #36's alone,
            // once, the workshop's pick. Left null, each would read as a new account, whose first
            // visit keeps the newest entry as seen and shows nothing, and nobody already using the
            // app would be told. An account made after this starts null, a new account. Written
            // out rather than read from the app, which a migration never does: the changelog keeps
            // its slugs for good, and SeenChangeMigrationTests holds this one to it.
            migrationBuilder.Sql("update users set seen_change = '2026-12-04-sign-in-page';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "seen_change",
                table: "users");
        }
    }
}
