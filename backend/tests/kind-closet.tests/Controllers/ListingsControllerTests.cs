using System.Text.Json;
using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.Extensions.Configuration;

namespace kind_closet.Tests.Controllers;

public class ListingsControllerTests
{
    private readonly IConfiguration _config = new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["S3Storage:ServiceURL"] = "http://localhost:8333",
            ["S3Storage:BucketName"] = "kind-closet-images"
        })
        .Build();

    [Fact]
    public async Task CreateListing_ValidRequest_SavesAsDraft()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var controller = new ListingsController(db, _config);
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

        Assert.IsType<CreatedAtActionResult>(result);
        var saved = Assert.Single(db.Listings);
        Assert.Equal(userId, saved.AuthorId);
        Assert.Equal(ListingStatus.Draft, saved.Status);
        Assert.Equal("Тёплый свитер", saved.Title);
    }

    [Fact]
    public async Task GetListings_FiltersPublishedByCityAndCategory()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var authorId = Guid.NewGuid();
        db.Listings.AddRange(
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Куртка Москва", Description = "Ок", City = "Москва", Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Черновик Москва", Description = "Ок", City = "Москва", Status = ListingStatus.Draft, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 2, Title = "Обувь Москва", Description = "Ок", City = "Москва", Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Listing { Id = Guid.NewGuid(), AuthorId = authorId, CategoryId = 1, Title = "Куртка Казань", Description = "Ок", City = "Казань", Status = ListingStatus.Published, ExpiresAt = DateTime.UtcNow.AddDays(10) }
        );
        await db.SaveChangesAsync();

        var controller = new ListingsController(db, _config);
        var filter = new ListingFilterQuery(null, "Москва", 1, null, null, null, null, Page: 1, PageSize: 20);

        var result = await controller.GetListings(filter, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var json = JsonSerializer.SerializeToElement(ok.Value);
        Assert.Equal(1, json.GetProperty("TotalCount").GetInt32());
        var items = json.GetProperty("Items");
        Assert.Equal(1, items.GetArrayLength());
        Assert.Equal("Куртка Москва", items[0].GetProperty("Title").GetString());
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

        var controller = new ListingsController(db, _config);
        var result = await controller.GetListingById(listing.Id, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<ListingDetailsDto>(ok.Value);
        Assert.Equal(6, dto.ViewsCount);
        Assert.Equal(6, (await db.Listings.FindAsync(listing.Id))!.ViewsCount);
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

        var controller = new ListingsController(db, _config);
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

        var controller = new ListingsController(db, _config);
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

        var controller = new ListingsController(db, _config);
        TestHelper.AttachUser(controller, authorId);

        var result = await controller.Republish(listing.Id, durationDays: 14, CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        var updated = await db.Listings.FindAsync(listing.Id);
        Assert.Equal(ListingStatus.Published, updated!.Status);
        Assert.True(updated.ExpiresAt > DateTime.UtcNow.AddDays(13));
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

        var controller = new ListingsController(db, _config);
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