using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace kind_closet.Migrations
{
    /// <inheritdoc />
    public partial class Wave2StatusesConcurrencyAndFavorites : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "Users",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "Transfers",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);

            migrationBuilder.AddColumn<uint>(
                name: "xmin",
                table: "Listings",
                type: "xid",
                rowVersion: true,
                nullable: false,
                defaultValue: 0u);
            
            // 1. Сдвигаем старые ChangesRequested (7 -> 9), затем переводим старую очередь модерации (Draft 1 -> OnModeration 7)
            migrationBuilder.Sql("""
                                 UPDATE "Listings" SET "Status" = 9 WHERE "Status" = 7;
                                 UPDATE "Listings" SET "Status" = 7 WHERE "Status" = 1;
                                 """);

            // 2. Нормализуем EntityType в Favorites ('Listing' -> 'listing', 'ExchangePoint' -> 'exchange_point') без конфликтов PK
            migrationBuilder.Sql("""
                                 DELETE FROM "Favorites" f
                                 WHERE f."EntityType" NOT IN ('listing', 'exchange_point')
                                   AND EXISTS (
                                       SELECT 1 FROM "Favorites" f2
                                       WHERE f2."UserId" = f."UserId"
                                         AND f2."EntityId" = f."EntityId"
                                         AND LOWER(REPLACE(f2."EntityType", '_', '')) = LOWER(REPLACE(f."EntityType", '_', ''))
                                         AND f2."EntityType" IN ('listing', 'exchange_point')
                                   );

                                 UPDATE "Favorites"
                                 SET "EntityType" = CASE
                                     WHEN LOWER("EntityType") = 'listing' THEN 'listing'
                                     WHEN LOWER(REPLACE("EntityType", '_', '')) = 'exchangepoint' THEN 'exchange_point'
                                     ELSE LOWER("EntityType")
                                 END
                                 WHERE "EntityType" NOT IN ('listing', 'exchange_point');
                                 """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "xmin",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "Transfers");

            migrationBuilder.DropColumn(
                name: "xmin",
                table: "Listings");
        }
    }
}
