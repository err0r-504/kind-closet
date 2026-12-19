using kind_closet.Data;
using kind_closet.Models.Entities;
using kind_closet.Tests.Helpers;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace kind_closet.Tests.Data;

public class DbSeederTests
{
    private static IConfiguration BuildConfig(Dictionary<string, string?>? values = null) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(values ?? new Dictionary<string, string?>())
            .Build();

    [Fact]
    public async Task SeedAsync_Development_PopulatesAllRequiredDataAndIsIdempotent()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var config = BuildConfig();

        await DbSeeder.SeedAsync(db, config, isDevelopment: true);
        // Повторный запуск не должен создавать дубликаты
        await DbSeeder.SeedAsync(db, config, isDevelopment: true);

        Assert.True(await db.Categories.CountAsync() >= 10);
        Assert.Contains(await db.Categories.ToListAsync(), c => c.ParentId.HasValue);
        Assert.Equal(6, await db.Users.CountAsync());
        Assert.Equal(10, await db.ExchangePoints.CountAsync());
        Assert.Equal(10, await db.Set<Article>().CountAsync());
        Assert.True(await db.ExchangePointCategories.AnyAsync());
    }

    [Fact]
    public async Task SeedAsync_ProductionWithoutFlag_SeedsOnlyReferenceData()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var config = BuildConfig();

        await DbSeeder.SeedAsync(db, config, isDevelopment: false);

        Assert.True(await db.Categories.CountAsync() >= 10);
        Assert.Equal(10, await db.Set<Article>().CountAsync());
        Assert.Empty(await db.Users.ToListAsync());
        Assert.Empty(await db.ExchangePoints.ToListAsync());
        Assert.Empty(await db.ExchangePointCategories.ToListAsync());
    }

    [Fact]
    public async Task SeedAsync_ProductionWithFlagButNoPassword_SkipsDemoUsers()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var config = BuildConfig(new Dictionary<string, string?>
        {
            ["Seeding:EnableDemoData"] = "true"
        });

        await DbSeeder.SeedAsync(db, config, isDevelopment: false);

        Assert.True(await db.Categories.CountAsync() >= 10);
        Assert.Equal(10, await db.Set<Article>().CountAsync());
        Assert.Empty(await db.Users.ToListAsync());
        Assert.Empty(await db.ExchangePoints.ToListAsync());
    }

    [Fact]
    public async Task SeedAsync_ProductionWithFlagAndPassword_UsesConfiguredPassword()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var config = BuildConfig(new Dictionary<string, string?>
        {
            ["Seeding:EnableDemoData"] = "true",
            ["Seeding:DefaultPassword"] = "CustomProdPass987!"
        });

        await DbSeeder.SeedAsync(db, config, isDevelopment: false);

        Assert.Equal(6, await db.Users.CountAsync());
        Assert.Equal(10, await db.ExchangePoints.CountAsync());

        var admin = await db.Users.SingleAsync(u => u.Email == "admin@kindcloset.ru");
        Assert.True(BCrypt.Net.BCrypt.EnhancedVerify("CustomProdPass987!", admin.PasswordHash));
        Assert.False(BCrypt.Net.BCrypt.EnhancedVerify("KindCloset123!", admin.PasswordHash));
    }
}