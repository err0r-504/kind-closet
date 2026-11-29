using kind_closet.Data;
using kind_closet.Models.Entities;
using kind_closet.Tests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Tests.Data;

public class DbSeederTests
{
    [Fact]
    public async Task SeedAsync_PopulatesAllRequiredDataAndIsIdempotent()
    {
        await using var db = TestHelper.CreateInMemoryDb();

        await DbSeeder.SeedAsync(db);
        // Повторный запуск не должен создавать дубликаты
        await DbSeeder.SeedAsync(db);

        Assert.True(await db.Categories.CountAsync() >= 10);
        Assert.Contains(await db.Categories.ToListAsync(), c => c.ParentId.HasValue);
        Assert.Equal(6, await db.Users.CountAsync());
        Assert.Equal(10, await db.ExchangePoints.CountAsync());
        Assert.Equal(10, await db.Set<Article>().CountAsync());
    }
}