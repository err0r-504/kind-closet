using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Tests.Controllers;

public class UsersControllerTests
{
    [Fact]
    public async Task GetMe_ExistingUser_ReturnsProfile()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User { Id = userId, Name = "Иван", Email = "ivan@test.ru", City = "Казань" });
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMe(CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<UserProfileDto>(ok.Value);
        Assert.Equal("Иван", dto.Name);
        Assert.Equal("Казань", dto.City);
    }

    [Fact]
    public async Task UpdateMe_OnlyCityProvided_KeepsOriginalName()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User { Id = userId, Name = "Анна", City = "Москва" });
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.UpdateMe(new UpdateProfileRequest(null, "Екатеринбург", null), CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<UserProfileDto>(ok.Value);
        Assert.Equal("Анна", dto.Name);
        Assert.Equal("Екатеринбург", dto.City);
    }
    
    [Fact]
    public async Task GetMe_DeletedUser_ReturnsNotFound()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User { Id = userId, Name = "Удалённый пользователь", City = "Москва", IsDeleted = true });
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMe(CancellationToken.None);

        Assert.IsType<NotFoundObjectResult>(result.Result);
    }

    [Fact]
    public async Task GetMyListings_FiltersByStatusAndReturnsPagedResult()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();

        db.Listings.AddRange(
            new Listing { Id = Guid.NewGuid(), AuthorId = userId, Title = "Куртка", Description = "Ок", City = "Москва", Status = ListingStatus.Published, CreatedAt = DateTime.UtcNow.AddMinutes(-1) },
            new Listing { Id = Guid.NewGuid(), AuthorId = userId, Title = "Шапка", Description = "Ок", City = "Москва", Status = ListingStatus.Draft, CreatedAt = DateTime.UtcNow },
            new Listing { Id = Guid.NewGuid(), AuthorId = otherUserId, Title = "Чужая", Description = "Ок", City = "Москва", Status = ListingStatus.Published }
        );
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMyListings(ListingStatus.Published, page: 1, pageSize: 10, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var paged = Assert.IsType<PagedResult<UserListingItemDto>>(ok.Value);
        Assert.Equal(1, paged.TotalCount);
        Assert.Single(paged.Items);
        Assert.Equal("Куртка", paged.Items[0].Title);
    }

    [Fact]
    public async Task GetMyTransfers_FiltersByRoleAndSetsRoleInTransfer()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var otherId = Guid.NewGuid();
        var listing1 = new Listing { Id = Guid.NewGuid(), AuthorId = userId, Title = "Пальто", Description = "Ок", City = "Москва" };
        var listing2 = new Listing { Id = Guid.NewGuid(), AuthorId = otherId, Title = "Книга", Description = "Ок", City = "Москва" };

        db.Listings.AddRange(listing1, listing2);
        db.Transfers.AddRange(
            new Transfer { Id = Guid.NewGuid(), ListingId = listing1.Id, Listing = listing1, GiverId = userId, ReceiverId = otherId, Status = TransferStatus.Completed },
            new Transfer { Id = Guid.NewGuid(), ListingId = listing2.Id, Listing = listing2, GiverId = otherId, ReceiverId = userId, Status = TransferStatus.Agreed }
        );
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMyTransfers(role: "giver", status: null, page: 1, pageSize: 10, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var paged = Assert.IsType<PagedResult<UserTransferItemDto>>(ok.Value);
        Assert.Single(paged.Items);
        Assert.Equal("Giver", paged.Items[0].RoleInTransfer);
        Assert.Equal("Пальто", paged.Items[0].ListingTitle);
    }

    [Fact]
    public async Task GetMyPointsHistory_ReturnsUserTransactionsOrderedNewestFirst()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();

        db.PointTransactions.AddRange(
            new PointTransaction { UserId = userId, Amount = 10, Type = PointTransactionType.TransferReward, Description = "Старое", CreatedAt = DateTime.UtcNow.AddHours(-2) },
            new PointTransaction { UserId = userId, Amount = -5, Type = PointTransactionType.TransferPayment, Description = "Новое", CreatedAt = DateTime.UtcNow },
            new PointTransaction { UserId = Guid.NewGuid(), Amount = 100, Type = PointTransactionType.TransferReward, Description = "Чужое" }
        );
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMyPointsHistory(page: 1, pageSize: 10, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var paged = Assert.IsType<PagedResult<PointTransactionDto>>(ok.Value);
        Assert.Equal(2, paged.TotalCount);
        Assert.Equal("Новое", paged.Items[0].Description);
        Assert.Equal(-5, paged.Items[0].Amount);
    }

    [Fact]
    public async Task DeleteMe_NoActiveTransfers_AnonymizesUserAndCancelsListings()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User
        {
            Id = userId,
            Name = "Родион",
            Email = "rodion@test.ru",
            Phone = "+79990000000",
            PasswordHash = "hash",
            City = "Москва"
        });
        db.Listings.Add(new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = userId,
            Title = "Джинсы",
            Description = "Ок",
            City = "Москва",
            Status = ListingStatus.Published
        });
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.DeleteMe(CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        var updatedUser = await db.Users.FindAsync(userId);
        Assert.True(updatedUser!.IsDeleted);
        Assert.NotNull(updatedUser.DeletedAt);
        Assert.Null(updatedUser.Email);
        Assert.Null(updatedUser.Phone);
        Assert.Null(updatedUser.PasswordHash);
        Assert.Equal("Удалённый пользователь", updatedUser.Name);
        Assert.Equal(ListingStatus.Cancelled, db.Listings.First().Status);
    }

    [Fact]
    public async Task DeleteMe_WithActiveTransfer_ReturnsConflict()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User { Id = userId, Name = "Иван", Email = "ivan@test.ru", City = "Москва" });
        db.Transfers.Add(new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = Guid.NewGuid(),
            GiverId = userId,
            ReceiverId = Guid.NewGuid(),
            Status = TransferStatus.Agreed
        });
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.DeleteMe(CancellationToken.None);

        Assert.IsType<ConflictObjectResult>(result);
        Assert.False((await db.Users.FindAsync(userId))!.IsDeleted);
    }
}