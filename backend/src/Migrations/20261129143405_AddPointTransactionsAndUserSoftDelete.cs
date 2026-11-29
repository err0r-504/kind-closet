using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace kind_closet.Migrations
{
    /// <inheritdoc />
    public partial class AddPointTransactionsAndUserSoftDelete : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ChatMessage_ChatThread_ThreadId",
                table: "ChatMessage");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatMessage_Users_SenderId",
                table: "ChatMessage");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatThread_Listings_ListingId",
                table: "ChatThread");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatThread_Users_BuyerId",
                table: "ChatThread");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatThread_Users_SellerId",
                table: "ChatThread");

            migrationBuilder.DropForeignKey(
                name: "FK_Complaint_Listings_ListingId",
                table: "Complaint");

            migrationBuilder.DropForeignKey(
                name: "FK_Complaint_Users_ReporterId",
                table: "Complaint");

            migrationBuilder.DropForeignKey(
                name: "FK_Favorite_Users_UserId",
                table: "Favorite");

            migrationBuilder.DropForeignKey(
                name: "FK_Review_Transfers_TransferId",
                table: "Review");

            migrationBuilder.DropForeignKey(
                name: "FK_Review_Users_AuthorId",
                table: "Review");

            migrationBuilder.DropForeignKey(
                name: "FK_Review_Users_TargetUserId",
                table: "Review");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Review",
                table: "Review");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Favorite",
                table: "Favorite");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Complaint",
                table: "Complaint");

            migrationBuilder.DropPrimaryKey(
                name: "PK_ChatThread",
                table: "ChatThread");

            migrationBuilder.DropPrimaryKey(
                name: "PK_ChatMessage",
                table: "ChatMessage");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Article",
                table: "Article");

            migrationBuilder.RenameTable(
                name: "Review",
                newName: "Reviews");

            migrationBuilder.RenameTable(
                name: "Favorite",
                newName: "Favorites");

            migrationBuilder.RenameTable(
                name: "Complaint",
                newName: "Complaints");

            migrationBuilder.RenameTable(
                name: "ChatThread",
                newName: "ChatThreads");

            migrationBuilder.RenameTable(
                name: "ChatMessage",
                newName: "ChatMessages");

            migrationBuilder.RenameTable(
                name: "Article",
                newName: "Articles");

            migrationBuilder.RenameIndex(
                name: "IX_Review_TransferId",
                table: "Reviews",
                newName: "IX_Reviews_TransferId");

            migrationBuilder.RenameIndex(
                name: "IX_Review_TargetUserId",
                table: "Reviews",
                newName: "IX_Reviews_TargetUserId");

            migrationBuilder.RenameIndex(
                name: "IX_Review_AuthorId",
                table: "Reviews",
                newName: "IX_Reviews_AuthorId");

            migrationBuilder.RenameIndex(
                name: "IX_Complaint_ReporterId",
                table: "Complaints",
                newName: "IX_Complaints_ReporterId");

            migrationBuilder.RenameIndex(
                name: "IX_Complaint_ListingId",
                table: "Complaints",
                newName: "IX_Complaints_ListingId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatThread_SellerId",
                table: "ChatThreads",
                newName: "IX_ChatThreads_SellerId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatThread_ListingId",
                table: "ChatThreads",
                newName: "IX_ChatThreads_ListingId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatThread_BuyerId",
                table: "ChatThreads",
                newName: "IX_ChatThreads_BuyerId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatMessage_ThreadId",
                table: "ChatMessages",
                newName: "IX_ChatMessages_ThreadId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatMessage_SenderId",
                table: "ChatMessages",
                newName: "IX_ChatMessages_SenderId");

            migrationBuilder.RenameIndex(
                name: "IX_Article_Slug",
                table: "Articles",
                newName: "IX_Articles_Slug");

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddPrimaryKey(
                name: "PK_Reviews",
                table: "Reviews",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_Favorites",
                table: "Favorites",
                columns: new[] { "UserId", "EntityType", "EntityId" });

            migrationBuilder.AddPrimaryKey(
                name: "PK_Complaints",
                table: "Complaints",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_ChatThreads",
                table: "ChatThreads",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_ChatMessages",
                table: "ChatMessages",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_Articles",
                table: "Articles",
                column: "Id");

            migrationBuilder.CreateTable(
                name: "PointTransactions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    TransferId = table.Column<Guid>(type: "uuid", nullable: true),
                    Amount = table.Column<int>(type: "integer", nullable: false),
                    Type = table.Column<int>(type: "integer", nullable: false),
                    Description = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PointTransactions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PointTransactions_Transfers_TransferId",
                        column: x => x.TransferId,
                        principalTable: "Transfers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_PointTransactions_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PointTransactions_TransferId",
                table: "PointTransactions",
                column: "TransferId");

            migrationBuilder.CreateIndex(
                name: "IX_PointTransactions_UserId_CreatedAt",
                table: "PointTransactions",
                columns: new[] { "UserId", "CreatedAt" });

            migrationBuilder.AddForeignKey(
                name: "FK_ChatMessages_ChatThreads_ThreadId",
                table: "ChatMessages",
                column: "ThreadId",
                principalTable: "ChatThreads",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatMessages_Users_SenderId",
                table: "ChatMessages",
                column: "SenderId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatThreads_Listings_ListingId",
                table: "ChatThreads",
                column: "ListingId",
                principalTable: "Listings",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatThreads_Users_BuyerId",
                table: "ChatThreads",
                column: "BuyerId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatThreads_Users_SellerId",
                table: "ChatThreads",
                column: "SellerId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Complaints_Listings_ListingId",
                table: "Complaints",
                column: "ListingId",
                principalTable: "Listings",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Complaints_Users_ReporterId",
                table: "Complaints",
                column: "ReporterId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Favorites_Users_UserId",
                table: "Favorites",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Reviews_Transfers_TransferId",
                table: "Reviews",
                column: "TransferId",
                principalTable: "Transfers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Reviews_Users_AuthorId",
                table: "Reviews",
                column: "AuthorId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Reviews_Users_TargetUserId",
                table: "Reviews",
                column: "TargetUserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ChatMessages_ChatThreads_ThreadId",
                table: "ChatMessages");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatMessages_Users_SenderId",
                table: "ChatMessages");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatThreads_Listings_ListingId",
                table: "ChatThreads");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatThreads_Users_BuyerId",
                table: "ChatThreads");

            migrationBuilder.DropForeignKey(
                name: "FK_ChatThreads_Users_SellerId",
                table: "ChatThreads");

            migrationBuilder.DropForeignKey(
                name: "FK_Complaints_Listings_ListingId",
                table: "Complaints");

            migrationBuilder.DropForeignKey(
                name: "FK_Complaints_Users_ReporterId",
                table: "Complaints");

            migrationBuilder.DropForeignKey(
                name: "FK_Favorites_Users_UserId",
                table: "Favorites");

            migrationBuilder.DropForeignKey(
                name: "FK_Reviews_Transfers_TransferId",
                table: "Reviews");

            migrationBuilder.DropForeignKey(
                name: "FK_Reviews_Users_AuthorId",
                table: "Reviews");

            migrationBuilder.DropForeignKey(
                name: "FK_Reviews_Users_TargetUserId",
                table: "Reviews");

            migrationBuilder.DropTable(
                name: "PointTransactions");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Reviews",
                table: "Reviews");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Favorites",
                table: "Favorites");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Complaints",
                table: "Complaints");

            migrationBuilder.DropPrimaryKey(
                name: "PK_ChatThreads",
                table: "ChatThreads");

            migrationBuilder.DropPrimaryKey(
                name: "PK_ChatMessages",
                table: "ChatMessages");

            migrationBuilder.DropPrimaryKey(
                name: "PK_Articles",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Users");

            migrationBuilder.RenameTable(
                name: "Reviews",
                newName: "Review");

            migrationBuilder.RenameTable(
                name: "Favorites",
                newName: "Favorite");

            migrationBuilder.RenameTable(
                name: "Complaints",
                newName: "Complaint");

            migrationBuilder.RenameTable(
                name: "ChatThreads",
                newName: "ChatThread");

            migrationBuilder.RenameTable(
                name: "ChatMessages",
                newName: "ChatMessage");

            migrationBuilder.RenameTable(
                name: "Articles",
                newName: "Article");

            migrationBuilder.RenameIndex(
                name: "IX_Reviews_TransferId",
                table: "Review",
                newName: "IX_Review_TransferId");

            migrationBuilder.RenameIndex(
                name: "IX_Reviews_TargetUserId",
                table: "Review",
                newName: "IX_Review_TargetUserId");

            migrationBuilder.RenameIndex(
                name: "IX_Reviews_AuthorId",
                table: "Review",
                newName: "IX_Review_AuthorId");

            migrationBuilder.RenameIndex(
                name: "IX_Complaints_ReporterId",
                table: "Complaint",
                newName: "IX_Complaint_ReporterId");

            migrationBuilder.RenameIndex(
                name: "IX_Complaints_ListingId",
                table: "Complaint",
                newName: "IX_Complaint_ListingId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatThreads_SellerId",
                table: "ChatThread",
                newName: "IX_ChatThread_SellerId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatThreads_ListingId",
                table: "ChatThread",
                newName: "IX_ChatThread_ListingId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatThreads_BuyerId",
                table: "ChatThread",
                newName: "IX_ChatThread_BuyerId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatMessages_ThreadId",
                table: "ChatMessage",
                newName: "IX_ChatMessage_ThreadId");

            migrationBuilder.RenameIndex(
                name: "IX_ChatMessages_SenderId",
                table: "ChatMessage",
                newName: "IX_ChatMessage_SenderId");

            migrationBuilder.RenameIndex(
                name: "IX_Articles_Slug",
                table: "Article",
                newName: "IX_Article_Slug");

            migrationBuilder.AddPrimaryKey(
                name: "PK_Review",
                table: "Review",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_Favorite",
                table: "Favorite",
                columns: new[] { "UserId", "EntityType", "EntityId" });

            migrationBuilder.AddPrimaryKey(
                name: "PK_Complaint",
                table: "Complaint",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_ChatThread",
                table: "ChatThread",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_ChatMessage",
                table: "ChatMessage",
                column: "Id");

            migrationBuilder.AddPrimaryKey(
                name: "PK_Article",
                table: "Article",
                column: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ChatMessage_ChatThread_ThreadId",
                table: "ChatMessage",
                column: "ThreadId",
                principalTable: "ChatThread",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatMessage_Users_SenderId",
                table: "ChatMessage",
                column: "SenderId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatThread_Listings_ListingId",
                table: "ChatThread",
                column: "ListingId",
                principalTable: "Listings",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatThread_Users_BuyerId",
                table: "ChatThread",
                column: "BuyerId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_ChatThread_Users_SellerId",
                table: "ChatThread",
                column: "SellerId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Complaint_Listings_ListingId",
                table: "Complaint",
                column: "ListingId",
                principalTable: "Listings",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Complaint_Users_ReporterId",
                table: "Complaint",
                column: "ReporterId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Favorite_Users_UserId",
                table: "Favorite",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Review_Transfers_TransferId",
                table: "Review",
                column: "TransferId",
                principalTable: "Transfers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Review_Users_AuthorId",
                table: "Review",
                column: "AuthorId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Review_Users_TargetUserId",
                table: "Review",
                column: "TargetUserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
