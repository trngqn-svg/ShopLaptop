using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace ShopLaptop.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddChatRecording : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ChatAnswers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ChatAnswers", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ChatSearches",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AnswerId = table.Column<Guid>(type: "uuid", nullable: false),
                    Brands = table.Column<string[]>(type: "text[]", nullable: false),
                    Categories = table.Column<string[]>(type: "text[]", nullable: false),
                    Cpu = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    Gpus = table.Column<string[]>(type: "text[]", nullable: false),
                    RamGb = table.Column<int[]>(type: "integer[]", nullable: false),
                    StorageGb = table.Column<int[]>(type: "integer[]", nullable: false),
                    MinPrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    MaxPrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                    OnSale = table.Column<bool>(type: "boolean", nullable: false),
                    HasText = table.Column<bool>(type: "boolean", nullable: false),
                    ResultCount = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ChatSearches", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ChatSearches_ChatAnswers_AnswerId",
                        column: x => x.AnswerId,
                        principalTable: "ChatAnswers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ChatSuggestions",
                columns: table => new
                {
                    AnswerId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProductId = table.Column<int>(type: "integer", nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    ClickedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ChatSuggestions", x => new { x.AnswerId, x.ProductId });
                    table.ForeignKey(
                        name: "FK_ChatSuggestions_ChatAnswers_AnswerId",
                        column: x => x.AnswerId,
                        principalTable: "ChatAnswers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ChatSuggestions_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ChatSearches_AnswerId",
                table: "ChatSearches",
                column: "AnswerId");

            migrationBuilder.CreateIndex(
                name: "IX_ChatSuggestions_ProductId",
                table: "ChatSuggestions",
                column: "ProductId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ChatSearches");

            migrationBuilder.DropTable(
                name: "ChatSuggestions");

            migrationBuilder.DropTable(
                name: "ChatAnswers");
        }
    }
}
