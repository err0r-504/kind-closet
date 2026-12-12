using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Data.Interceptors;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Implementations;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Tests.Services;

public class AdminServiceTests
{
    [Fact]
    public async Task CategoriesCrud_CreateUpdateDeleteAndProtectUsed_Works()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var service = new AdminService(db);

        var parent = await service.CreateCategoryAsync(new UpsertCategoryRequest("Одежда", "clothes"));
        var child = await service.CreateCategoryAsync(new UpsertCategoryRequest("Куртки", "jackets", parent.Id));

        // Дубликат slug запрещён
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.CreateCategoryAsync(new UpsertCategoryRequest("Другие куртки", "jackets")));

        // Удалить родителя с дочерней категорией нельзя
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.DeleteCategoryAsync(parent.Id));

        var updated = await service.UpdateCategoryAsync(child.Id, new UpsertCategoryRequest("Зимние куртки", "winter-jackets", parent.Id));
        Assert.Equal("Зимние куртки", updated.Name);

        await service.DeleteCategoryAsync(child.Id);
        await service.DeleteCategoryAsync(parent.Id);
        Assert.Empty(await db.Categories.ToListAsync());
    }

    [Fact]
    public async Task ArticlesCrud_CreateUpdateAndDelete_Works()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var service = new AdminService(db);

        var created = await service.CreateArticleAsync(
            new UpsertArticleRequest(
                "Как подготовить вещи",
                "prepare-clothes",
                "## Шаг 1\nПостирайте и сложите вещи.",
                "Советы",
                true));

        Assert.Equal("prepare-clothes", created.Slug);
        Assert.Equal("Советы", created.CategoryTag);

        var updated = await service.UpdateArticleAsync(
            created.Id,
            new UpsertArticleRequest(
                "Обновлённый заголовок",
                "prepare-clothes",
                "Новый markdown-текст",
                "Экология",
                false));

        Assert.False(updated.IsPublished);
        Assert.Equal("Обновлённый заголовок", updated.Title);
        Assert.Equal("Экология", updated.CategoryTag);

        await service.DeleteArticleAsync(created.Id);
        Assert.Empty(await db.Articles.ToListAsync());
    }

    [Fact]
    public async Task ChangeUserRole_UpdatesRoleAndPreventsSelfDemotion()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var admin = new User { Id = Guid.NewGuid(), Name = "Админ", Email = "admin@test.ru", Role = UserRole.Admin };
        var user = new User { Id = Guid.NewGuid(), Name = "Юзер", Email = "user@test.ru", Role = UserRole.User };
        db.Users.AddRange(admin, user);
        await db.SaveChangesAsync();

        var service = new AdminService(db);

        var updated = await service.ChangeUserRoleAsync(user.Id, UserRole.Moderator, admin.Id);
        Assert.Equal(UserRole.Moderator, updated.Role);

        // Админ не может понизить сам себя
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.ChangeUserRoleAsync(admin.Id, UserRole.User, admin.Id));
    }

    [Fact]
    public async Task GetAnalyticsSummary_AggregatesPlatformMetrics()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var admin = new User { Name = "Админ", Role = UserRole.Admin };
        var user = new User { Name = "Юзер", Role = UserRole.User };
        var point = new ExchangePoint { OrganizerId = admin.Id, Title = "Точка 1", City = "Москва", Address = "ул. 1", Status = PointStatus.Active };
        var listing = new Listing { AuthorId = user.Id, Title = "Куртка", Description = "Ок", City = "Москва", Status = ListingStatus.Published };
        var transfer = new Transfer { ListingId = listing.Id, GiverId = user.Id, ReceiverId = admin.Id, Status = TransferStatus.Completed, CompletedAt = DateTime.UtcNow };
        var complaint = new Complaint { ListingId = listing.Id, ReporterId = admin.Id, Reason = "Тест", Status = "Pending" };

        db.Users.AddRange(admin, user);
        db.ExchangePoints.Add(point);
        db.Listings.Add(listing);
        db.Transfers.Add(transfer);
        db.Set<Complaint>().Add(complaint);
        db.PointInventoryOperations.Add(new PointInventoryOperation
        {
            ExchangePointId = point.Id,
            OperatorId = admin.Id,
            CategoryId = 1,
            OperationType = InventoryOperationType.Received,
            WeightKg = 5.5m,
            ItemsCount = 7,
            AwardedPoints = 55
        });
        db.PointTransactions.Add(new PointTransaction
        {
            UserId = user.Id,
            Amount = 55,
            Type = PointTransactionType.InventoryBonus,
            Description = "Бонус"
        });
        await db.SaveChangesAsync();

        var service = new AdminService(db);
        var summary = await service.GetAnalyticsSummaryAsync(30);

        Assert.Equal(2, summary.ActiveUsers);
        Assert.Equal(1, summary.TotalListings);
        Assert.Equal(1, summary.CompletedTransfers);
        Assert.Equal(1, summary.PendingComplaints);
        Assert.Equal(1, summary.ActiveExchangePoints);
        Assert.Equal(5.5m, summary.TotalReceivedWeightKg);
        Assert.Equal(7, summary.TotalReceivedItemsCount);
        Assert.Equal(55, summary.TotalAwardedPoints);
    }

    [Fact]
    public async Task AuditLogInterceptor_LogsCreateAndUpdateAndMasksPasswordHash()
    {
        var adminId = Guid.NewGuid();
        var httpContext = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, adminId.ToString())], "Test"))
        };
        var accessor = new HttpContextAccessor { HttpContext = httpContext };

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .AddInterceptors(new AuditLogInterceptor(accessor))
            .Options;

        await using var db = new AppDbContext(options);

        var user = new User
        {
            Name = "Иван",
            Email = "ivan@test.ru",
            PasswordHash = "secret-hash-1",
            Role = UserRole.User
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        user.Role = UserRole.Moderator;
        user.PasswordHash = "secret-hash-2";
        await db.SaveChangesAsync();

        var logs = await db.AuditLogs.OrderBy(a => a.CreatedAt).ToListAsync();
        Assert.Equal(2, logs.Count);
        Assert.All(logs, l => Assert.Equal(adminId, l.UserId));
        Assert.Equal("Create", logs[0].Action);
        Assert.Equal("Update", logs[1].Action);
        Assert.DoesNotContain("secret-hash-1", logs[0].ChangesJson);
        Assert.DoesNotContain("secret-hash-2", logs[1].ChangesJson);
        Assert.Contains("***", logs[1].ChangesJson);
    }
}