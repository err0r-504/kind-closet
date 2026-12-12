using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace kind_closet.Migrations
{
    /// <inheritdoc />
    public partial class AddPartnerClientsAndExternalPointId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ExternalId",
                table: "ExchangePoints",
                type: "character varying(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "PartnerClientId",
                table: "ExchangePoints",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PartnerClients",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ApiKeyHash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    ApiKeyPrefix = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    OwnerUserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ContactEmail = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastUsedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PartnerClients", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PartnerClients_Users_OwnerUserId",
                        column: x => x.OwnerUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ExchangePoints_PartnerClientId_ExternalId",
                table: "ExchangePoints",
                columns: new[] { "PartnerClientId", "ExternalId" },
                unique: true,
                filter: "\"PartnerClientId\" IS NOT NULL AND \"ExternalId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_PartnerClients_ApiKeyHash",
                table: "PartnerClients",
                column: "ApiKeyHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PartnerClients_OwnerUserId",
                table: "PartnerClients",
                column: "OwnerUserId");

            migrationBuilder.AddForeignKey(
                name: "FK_ExchangePoints_PartnerClients_PartnerClientId",
                table: "ExchangePoints",
                column: "PartnerClientId",
                principalTable: "PartnerClients",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ExchangePoints_PartnerClients_PartnerClientId",
                table: "ExchangePoints");

            migrationBuilder.DropTable(
                name: "PartnerClients");

            migrationBuilder.DropIndex(
                name: "IX_ExchangePoints_PartnerClientId_ExternalId",
                table: "ExchangePoints");

            migrationBuilder.DropColumn(
                name: "ExternalId",
                table: "ExchangePoints");

            migrationBuilder.DropColumn(
                name: "PartnerClientId",
                table: "ExchangePoints");
        }
    }
}
