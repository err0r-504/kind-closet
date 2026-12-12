using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace kind_closet.Migrations
{
    /// <inheritdoc />
    public partial class AddPointOperationsStaffShiftsAndCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "PointOperationId",
                table: "PointTransactions",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ExchangePointCategories",
                columns: table => new
                {
                    ExchangePointId = table.Column<Guid>(type: "uuid", nullable: false),
                    CategoryId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ExchangePointCategories", x => new { x.ExchangePointId, x.CategoryId });
                    table.ForeignKey(
                        name: "FK_ExchangePointCategories_Categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "Categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ExchangePointCategories_ExchangePoints_ExchangePointId",
                        column: x => x.ExchangePointId,
                        principalTable: "ExchangePoints",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PointInventoryOperations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ExchangePointId = table.Column<Guid>(type: "uuid", nullable: false),
                    OperatorId = table.Column<Guid>(type: "uuid", nullable: false),
                    ClientUserId = table.Column<Guid>(type: "uuid", nullable: true),
                    CategoryId = table.Column<int>(type: "integer", nullable: false),
                    OperationType = table.Column<int>(type: "integer", nullable: false),
                    WeightKg = table.Column<decimal>(type: "numeric(10,3)", precision: 10, scale: 3, nullable: false),
                    ItemsCount = table.Column<int>(type: "integer", nullable: false),
                    AwardedPoints = table.Column<int>(type: "integer", nullable: false),
                    Comment = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PointInventoryOperations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PointInventoryOperations_Categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "Categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PointInventoryOperations_ExchangePoints_ExchangePointId",
                        column: x => x.ExchangePointId,
                        principalTable: "ExchangePoints",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PointInventoryOperations_Users_ClientUserId",
                        column: x => x.ClientUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PointInventoryOperations_Users_OperatorId",
                        column: x => x.OperatorId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PointStaff",
                columns: table => new
                {
                    ExchangePointId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Role = table.Column<int>(type: "integer", nullable: false),
                    AssignedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PointStaff", x => new { x.ExchangePointId, x.UserId });
                    table.ForeignKey(
                        name: "FK_PointStaff_ExchangePoints_ExchangePointId",
                        column: x => x.ExchangePointId,
                        principalTable: "ExchangePoints",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PointStaff_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "VolunteerShifts",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ExchangePointId = table.Column<Guid>(type: "uuid", nullable: false),
                    VolunteerId = table.Column<Guid>(type: "uuid", nullable: true),
                    StartsAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EndsAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    Notes = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VolunteerShifts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_VolunteerShifts_ExchangePoints_ExchangePointId",
                        column: x => x.ExchangePointId,
                        principalTable: "ExchangePoints",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_VolunteerShifts_Users_VolunteerId",
                        column: x => x.VolunteerId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PointTransactions_PointOperationId",
                table: "PointTransactions",
                column: "PointOperationId");

            migrationBuilder.CreateIndex(
                name: "IX_ExchangePointCategories_CategoryId",
                table: "ExchangePointCategories",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_PointInventoryOperations_CategoryId",
                table: "PointInventoryOperations",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_PointInventoryOperations_ClientUserId",
                table: "PointInventoryOperations",
                column: "ClientUserId");

            migrationBuilder.CreateIndex(
                name: "IX_PointInventoryOperations_ExchangePointId_CreatedAt",
                table: "PointInventoryOperations",
                columns: new[] { "ExchangePointId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_PointInventoryOperations_OperatorId",
                table: "PointInventoryOperations",
                column: "OperatorId");

            migrationBuilder.CreateIndex(
                name: "IX_PointStaff_UserId",
                table: "PointStaff",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_VolunteerShifts_ExchangePointId_StartsAt",
                table: "VolunteerShifts",
                columns: new[] { "ExchangePointId", "StartsAt" });

            migrationBuilder.CreateIndex(
                name: "IX_VolunteerShifts_VolunteerId",
                table: "VolunteerShifts",
                column: "VolunteerId");

            migrationBuilder.AddForeignKey(
                name: "FK_PointTransactions_PointInventoryOperations_PointOperationId",
                table: "PointTransactions",
                column: "PointOperationId",
                principalTable: "PointInventoryOperations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PointTransactions_PointInventoryOperations_PointOperationId",
                table: "PointTransactions");

            migrationBuilder.DropTable(
                name: "ExchangePointCategories");

            migrationBuilder.DropTable(
                name: "PointInventoryOperations");

            migrationBuilder.DropTable(
                name: "PointStaff");

            migrationBuilder.DropTable(
                name: "VolunteerShifts");

            migrationBuilder.DropIndex(
                name: "IX_PointTransactions_PointOperationId",
                table: "PointTransactions");

            migrationBuilder.DropColumn(
                name: "PointOperationId",
                table: "PointTransactions");
        }
    }
}
