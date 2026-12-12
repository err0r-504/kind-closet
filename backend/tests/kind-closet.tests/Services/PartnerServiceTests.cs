using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Implementations;
using kind_closet.Tests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Tests.Services;

public class PartnerServiceTests
{
    [Fact]
    public async Task CreateAndValidateApiKey_HashesKeyAndValidatesActiveClient()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var partnerUser = new User { Name = "Партнёр", Email = "partner@test.ru", Role = UserRole.Partner };
        db.Users.Add(partnerUser);
        await db.SaveChangesAsync();

        var service = new PartnerService(db);

        var created = await service.CreatePartnerClientAsync(
            new CreatePartnerClientRequest("ЭкоСеть", partnerUser.Id, "api@ecoservice.ru"));

        Assert.StartsWith("kc_partner_", created.ApiKey);

        var stored = await db.PartnerClients.SingleAsync();
        Assert.NotEqual(created.ApiKey, stored.ApiKeyHash);
        Assert.Equal(PartnerService.ComputeSha256Hex(created.ApiKey), stored.ApiKeyHash);

        var identity = await service.ValidateApiKeyAsync(created.ApiKey);
        Assert.NotNull(identity);
        Assert.Equal(stored.Id, identity.PartnerClientId);
        Assert.Equal(partnerUser.Id, identity.OwnerUserId);
        Assert.NotNull((await db.PartnerClients.SingleAsync()).LastUsedAt);

        // Деактивация блокирует ключ
        await service.UpdatePartnerStatusAsync(stored.Id, false);
        Assert.Null(await service.ValidateApiKeyAsync(created.ApiKey));
    }

    [Fact]
    public async Task RotateApiKey_InvalidatesOldKeyAndActivatesNewKey()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var partnerUser = new User { Name = "Партнёр", Role = UserRole.Partner };
        db.Users.Add(partnerUser);
        await db.SaveChangesAsync();

        var service = new PartnerService(db);
        var created = await service.CreatePartnerClientAsync(
            new CreatePartnerClientRequest("Сеть 1", partnerUser.Id));

        var rotated = await service.RotateApiKeyAsync(created.Partner.Id);

        Assert.NotEqual(created.ApiKey, rotated.ApiKey);
        Assert.Null(await service.ValidateApiKeyAsync(created.ApiKey));
        Assert.NotNull(await service.ValidateApiKeyAsync(rotated.ApiKey));
    }

    [Fact]
    public async Task BatchUpsertExchangePoints_CreatesAndUpdatesIdempotentlyWithCategories()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var partnerUser = new User { Name = "Партнёр", Role = UserRole.Partner };
        db.Users.Add(partnerUser);
        db.Categories.AddRange(
            new Category { Id = 1, Name = "Одежда", Slug = "clothes" },
            new Category { Id = 2, Name = "Обувь", Slug = "shoes" });
        await db.SaveChangesAsync();

        var service = new PartnerService(db);
        var partner = await service.CreatePartnerClientAsync(
            new CreatePartnerClientRequest("БлагоСеть", partnerUser.Id));

        // Первичная загрузка двух пунктов
        var firstBatch = await service.BatchUpsertExchangePointsAsync(
            partner.Partner.Id,
            new PartnerBatchImportPointsRequest([
                new PartnerExchangePointItem(
                    "ext-001", "Пункт Север", "Москва", "ул. Северная, 1", 55.8, 37.6,
                    "{\"mon\":\"09:00-18:00\"}", "{\"phone\":\"+70000000001\"}",
                    [ExchangeFormat.Free, ExchangeFormat.Charity], [1], PointStatus.Active),
                new PartnerExchangePointItem(
                    "ext-002", "Пункт Юг", "Москва", "ул. Южная, 2", 55.6, 37.6,
                    null, null,
                    [ExchangeFormat.Free], [1, 2], PointStatus.Active)
            ]));

        Assert.Equal(2, firstBatch.CreatedCount);
        Assert.Equal(0, firstBatch.UpdatedCount);
        Assert.Equal(2, await db.ExchangePoints.CountAsync());
        Assert.Equal(3, await db.ExchangePointCategories.CountAsync());

        // Повторный импорт: ext-001 обновляется, ext-003 создаётся
        var secondBatch = await service.BatchUpsertExchangePointsAsync(
            partner.Partner.Id,
            new PartnerBatchImportPointsRequest([
                new PartnerExchangePointItem(
                    "ext-001", "Пункт Север (Обновлён)", "Москва", "ул. Северная, 1А", 55.81, 37.61,
                    "{\"mon\":\"10:00-20:00\"}", null,
                    [ExchangeFormat.Points], [2], PointStatus.Paused),
                new PartnerExchangePointItem(
                    "ext-003", "Пункт Запад", "Санкт-Петербург", "Невский пр., 10", 59.93, 30.33,
                    null, null,
                    [ExchangeFormat.Charity], [1], PointStatus.Active)
            ]));

        Assert.Equal(1, secondBatch.CreatedCount);
        Assert.Equal(1, secondBatch.UpdatedCount);
        Assert.Equal(3, await db.ExchangePoints.CountAsync());

        var updatedPoint = await db.ExchangePoints
            .Include(p => p.PointCategories)
            .FirstAsync(p => p.ExternalId == "ext-001");

        Assert.Equal("Пункт Север (Обновлён)", updatedPoint.Title);
        Assert.Equal(PointStatus.Paused, updatedPoint.Status);
        Assert.True(updatedPoint.IsPartner);
        Assert.Equal([2], updatedPoint.AcceptedCategoryIds);
        Assert.Single(updatedPoint.PointCategories);
        Assert.Equal(2, updatedPoint.PointCategories.First().CategoryId);
    }

    [Fact]
    public async Task BatchUpsertExchangePoints_DuplicateExternalIdInBatch_ThrowsArgumentException()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var partnerUser = new User { Name = "Партнёр", Role = UserRole.Partner };
        db.Users.Add(partnerUser);
        await db.SaveChangesAsync();

        var service = new PartnerService(db);
        var partner = await service.CreatePartnerClientAsync(
            new CreatePartnerClientRequest("Сеть", partnerUser.Id));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.BatchUpsertExchangePointsAsync(
                partner.Partner.Id,
                new PartnerBatchImportPointsRequest([
                    new PartnerExchangePointItem("dup-1", "A", "Москва", "ул. 1", 55, 37, null, null, [ExchangeFormat.Free], []),
                    new PartnerExchangePointItem("dup-1", "B", "Москва", "ул. 2", 55, 37, null, null, [ExchangeFormat.Free], [])
                ])));
    }

    [Fact]
    public async Task BatchUpsertExchangePoints_IsolatesSameExternalIdBetweenDifferentPartners()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var u1 = new User { Name = "Партнёр 1", Role = UserRole.Partner };
        var u2 = new User { Name = "Партнёр 2", Role = UserRole.Partner };
        db.Users.AddRange(u1, u2);
        await db.SaveChangesAsync();

        var service = new PartnerService(db);
        var p1 = await service.CreatePartnerClientAsync(new CreatePartnerClientRequest("Сеть 1", u1.Id));
        var p2 = await service.CreatePartnerClientAsync(new CreatePartnerClientRequest("Сеть 2", u2.Id));

        await service.BatchUpsertExchangePointsAsync(
            p1.Partner.Id,
            new PartnerBatchImportPointsRequest([
                new PartnerExchangePointItem("shared-1", "Точка партнёра 1", "Москва", "ул. 1", 55, 37, null, null, [ExchangeFormat.Free], [])
            ]));

        await service.BatchUpsertExchangePointsAsync(
            p2.Partner.Id,
            new PartnerBatchImportPointsRequest([
                new PartnerExchangePointItem("shared-1", "Точка партнёра 2", "Казань", "ул. 2", 55.7, 49.1, null, null, [ExchangeFormat.Free], [])
            ]));

        Assert.Equal(2, await db.ExchangePoints.CountAsync());
        Assert.Single(await service.GetPartnerPointsAsync(p1.Partner.Id));
        Assert.Single(await service.GetPartnerPointsAsync(p2.Partner.Id));
    }
}