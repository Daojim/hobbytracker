using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HobbyTracker.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddPlatformShortNames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<List<string>>(
                name: "platform_short_names",
                table: "games",
                type: "text[]",
                nullable: false,

                // Hand-added, as genres' was: EF scaffolds a NOT NULL text[] with no default, and
                // Postgres refuses that on a table with rows in it. A game kept before this has
                // none until it is next searched, seen on Discover or refreshed, and the queue
                // shows its full names until then.
                defaultValueSql: "'{}'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "platform_short_names",
                table: "games");
        }
    }
}
