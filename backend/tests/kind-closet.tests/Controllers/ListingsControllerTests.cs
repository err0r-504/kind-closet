using System.Text.Json;
using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace kind_closet.Tests.Controllers;

public class ListingsControllerTests
{
    [Fact]
    public async Task CreateListing_ValidRequest_SavesAsOnModerationAndReturnsDetailsDto()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User { Id = userId, Name = "Анна", City = "Москва" });
        db.Categories.Add(new Category { Id = 1, Name = "Свитеры", Slug = "sweaters" });
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, userId);

        var request = new CreateListingRequest(
            CategoryId: 1,
            ExchangePointId: null,
            Title: "Тёплый свитер",
            Description: "Шерстяной свитер в отличном состоянии",
            PostType: PostType.Give,
            Condition: ItemCondition.Excellent,
            Dimensions: "M",
            ExchangeFormat: ExchangeFormat.Free,
            PointsPrice: 0,
            City: "Москва",
            Address: "ул. Тверская, 1",
            Latitude: 55.75,
            Longitude: 37.61,
            ExpireDays: 14);

        var result = await controller.CreateListing(request, CancellationToken.None);

        var created = Assert.IsType<CreatedAtActionResult>(result.Result);
        var dto = Assert.IsType<ListingDetailsDto>(created.Value);

        var saved = Assert.Single(db.Listings);
        Assert.Equal(saved.Id, dto.Id);
        Assert.Equal(userId, saved.AuthorId);
        Assert.Equal(ListingStatus.OnModeration, saved.Status);
        Assert.Equal(ListingStatus.OnModeration, dto.Status);
        Assert.Equal("Тёплый свитер", dto.Title);
        Assert.Equal("Свитеры", dto.CategoryName);
        Assert.Equal("Анна", dto.AuthorName);
        Assert.Empty(dto.Images);
    }

    [Fact]
    public async Task GetListings_FiltersPublishedByCityAndCategory()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var authorId = Guid.NewGuid();
        db.Listings.AddRange(
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Куртка Москва", Description = "Ок", City = "Москва", Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "На модерации Москва", Description = "Ок", City = "Москва", Status = ListingStatus.OnModeration, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 2, Title = "Обувь Москва", Description = "Ок", City = "Москва", Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Куртка Казань", Description = "Ок", City = "Казань", Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) }
        );
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        var filter = new ListingFilterQuery(City: "Москва", CategoryId: 1, Page: 1, PageSize: 20);

        var result = await controller.GetListings(filter, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var json = JsonSerializer.SerializeToElement(ok.Value);
        Assert.Equal(1, json.GetProperty("TotalCount").GetInt32());
        var items = json.GetProperty("Items");
        Assert.Equal(1, items.GetArrayLength());
        Assert.Equal("Куртка Москва", items[0].GetProperty("Title").GetString());
    }
    
    [Fact]
    public async Task GetListings_FiltersByMultiplePostTypesExchangeFormatsAndConditions()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var authorId = Guid.NewGuid();
        db.Listings.AddRange(
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Подходит 1", Description = "Ок", City = "Москва", PostType = PostType.Give, Condition = ItemCondition.New, ExchangeFormat = ExchangeFormat.Free, Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Подходит 2", Description = "Ок", City = "Москва", PostType = PostType.Lend, Condition = ItemCondition.Excellent, ExchangeFormat = ExchangeFormat.Points, Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Не то состояние", Description = "Ок", City = "Москва", PostType = PostType.Give, Condition = ItemCondition.Good, ExchangeFormat = ExchangeFormat.Free, Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Не тот формат", Description = "Ок", City = "Москва", PostType = PostType.Give, Condition = ItemCondition.New, ExchangeFormat = ExchangeFormat.Charity, Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) }
        );
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        var filter = new ListingFilterQuery(
            PostType: [PostType.Give, PostType.Lend],
            ExchangeFormat: [ExchangeFormat.Free, ExchangeFormat.Points],
            Condition: [ItemCondition.New, ItemCondition.Excellent]);

        var result = await controller.GetListings(filter, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var json = JsonSerializer.SerializeToElement(ok.Value);
        Assert.Equal(2, json.GetProperty("TotalCount").GetInt32());
    }

    [Fact]
    public async Task GetListingById_ExistingListing_IncrementsViewsCount()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var author = new User { Id = Guid.NewGuid(), Name = "Анна", City = "Москва" };
        var category = new Category { Id = 1, Name = "Куртки", Slug = "jackets" };
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = author.Id,
            CategoryId = category.Id,
            Title = "Пальто",
            Description = "Классическое пальто",
            City = "Москва",
            Status = ListingStatus.Published,
            ViewsCount = 5
        };
        db.Users.Add(author);
        db.Categories.Add(category);
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        var result = await controller.GetListingById(listing.Id, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<ListingDetailsDto>(ok.Value);
        Assert.Equal(6, dto.ViewsCount);
        Assert.Equal(6, (await db.Listings.FindAsync(listing.Id))!.ViewsCount);
    }

    [Fact]
    public async Task GetListingById_UnpublishedListing_HiddenFromStrangerButVisibleToAuthor()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var author = new User { Id = Guid.NewGuid(), Name = "Анна", City = "Москва" };
        var category = new Category { Id = 1, Name = "Куртки", Slug = "jackets" };
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = author.Id,
            CategoryId = category.Id,
            Title = "На модерации",
            Description = "Описание",
            City = "Москва",
            Status = ListingStatus.OnModeration,
            ViewsCount = 0
        };
        db.Users.Add(author);
        db.Categories.Add(category);
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, Guid.NewGuid(), "User");
        var strangerResult = await controller.GetListingById(listing.Id, CancellationToken.None);
        Assert.IsType<NotFoundResult>(strangerResult.Result);

        TestHelper.AttachUser(controller, author.Id, "User");
        var authorResult = await controller.GetListingById(listing.Id, CancellationToken.None);
        var ok = Assert.IsType<OkObjectResult>(authorResult.Result);
        var dto = Assert.IsType<ListingDetailsDto>(ok.Value);
        Assert.Equal(0, dto.ViewsCount);
    }

    [Fact]
    public async Task UpdateListing_ByNonAuthor_ReturnsForbid()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var authorId = Guid.NewGuid();
        var strangerId = Guid.NewGuid();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = authorId,
            Title = "Старое название",
            Description = "Описание",
            City = "Москва"
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, strangerId);

        var result = await controller.UpdateListing(
            listing.Id,
            new UpdateListingRequest("Взлом", null, null, null, null, null, null, null, null),
            CancellationToken.None);

        Assert.IsType<ForbidResult>(result);
        Assert.Equal("Старое название", (await db.Listings.FindAsync(listing.Id))!.Title);
    }

    [Fact]
    public async Task DeleteListing_ByAuthor_SoftDeletesAsCancelled()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var authorId = Guid.NewGuid();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = authorId,
            Title = "Джинсы",
            Description = "Описание",
            City = "Москва",
            Status = ListingStatus.Published
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, authorId);

        var result = await controller.DeleteListing(listing.Id, CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        Assert.Equal(ListingStatus.Cancelled, (await db.Listings.FindAsync(listing.Id))!.Status);
    }

    [Fact]
    public async Task Republish_ByAuthor_SetsPublishedAndExtendsExpiration()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var authorId = Guid.NewGuid();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = authorId,
            Title = "Шарф",
            Description = "Описание",
            City = "Москва",
            Status = ListingStatus.Cancelled,
            ExpiresAt = DateTime.UtcNow.AddDays(-5)
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, authorId);

        var result = await controller.Republish(listing.Id, durationDays: 14, CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        var updated = await db.Listings.FindAsync(listing.Id);
        Assert.Equal(ListingStatus.Published, updated!.Status);
        Assert.True(updated.ExpiresAt > DateTime.UtcNow.AddDays(13));
    }

    [Fact]
    public async Task Resubmit_ChangesRequestedListing_MovesBackToOnModeration()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var authorId = Guid.NewGuid();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = authorId,
            Title = "Куртка",
            Description = "Описание",
            City = "Москва",
            Status = ListingStatus.ChangesRequested,
            ModerationComment = "Добавьте фото"
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, authorId);

        var result = await controller.Resubmit(listing.Id, CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        var updated = await db.Listings.FindAsync(listing.Id);
        Assert.Equal(ListingStatus.OnModeration, updated!.Status);
        Assert.Null(updated.ModerationComment);
    }

    [Fact]
    public async Task ReportListing_ExistingListing_CreatesPendingComplaint()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var reporterId = Guid.NewGuid();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = Guid.NewGuid(),
            Title = "Спам",
            Description = "Описание",
            City = "Москва"
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, reporterId);

        var result = await controller.ReportListing(
            listing.Id,
            new ReportRequest("Некорректное содержание объявления"),
            CancellationToken.None);

        var statusResult = Assert.IsAssignableFrom<IStatusCodeActionResult>(result);
        Assert.Equal(200, statusResult.StatusCode);

        var complaint = Assert.Single(db.Set<Complaint>());
        Assert.Equal(reporterId, complaint.ReporterId);
        Assert.Equal(listing.Id, complaint.ListingId);
        Assert.Equal("Pending", complaint.Status);
    }
}