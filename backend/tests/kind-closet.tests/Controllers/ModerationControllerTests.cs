using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Tests.Controllers;

public class ModerationControllerTests
{
    [Fact]
    public async Task GetListingsForModeration_ReturnsOnlyRequestedStatus()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var author = new User { Id = Guid.NewGuid(), Name = "Автор", City = "Москва" };
        db.Users.Add(author);
        db.Listings.AddRange(
            new Listing { Id = Guid.NewGuid(), AuthorId = author.Id, Title = "Черновик", Description = "Ок", City = "Москва", Status = ListingStatus.Draft },
            new Listing { Id = Guid.NewGuid(), AuthorId = author.Id, Title = "Опубликовано", Description = "Ок", City = "Москва", Status = ListingStatus.Published }
        );
        await db.SaveChangesAsync();

        var controller = new ModerationController(db);
        var result = await controller.GetListingsForModeration(ListingStatus.Draft, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        var listings = Assert.IsAssignableFrom<IEnumerable<Listing>>(ok.Value).ToList();
        Assert.Single(listings);
        Assert.Equal("Черновик", listings[0].Title);
    }

    [Fact]
    public async Task ApproveListing_DraftListing_SetsPublished()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = Guid.NewGuid(),
            Title = "На проверку",
            Description = "Ок",
            City = "Москва",
            Status = ListingStatus.Draft
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ModerationController(db);
        var result = await controller.ApproveListing(listing.Id, CancellationToken.None);

        Assert.IsType<OkResult>(result);
        Assert.Equal(ListingStatus.Published, (await db.Listings.FindAsync(listing.Id))!.Status);
    }

    [Fact]
    public async Task RejectListing_DraftListing_SetsCancelled()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = Guid.NewGuid(),
            Title = "Нарушение правил",
            Description = "Ок",
            City = "Москва",
            Status = ListingStatus.Draft
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ModerationController(db);
        var result = await controller.RejectListing(
            listing.Id,
            new RejectListingRequest("Нет фотографий вещи"),
            CancellationToken.None);

        Assert.IsType<OkResult>(result);
        Assert.Equal(ListingStatus.Cancelled, (await db.Listings.FindAsync(listing.Id))!.Status);
    }
    
    [Fact]
    public async Task RequestChanges_DraftListing_SetsChangesRequestedAndComment()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = Guid.NewGuid(),
            Title = "Пальто",
            Description = "Описание",
            City = "Москва",
            Status = ListingStatus.Draft
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var controller = new ModerationController(db);
        var result = await controller.RequestChanges(
            listing.Id,
            new RequestChangesDto("Добавьте фото этикетки и уточните размер"),
            CancellationToken.None);

        Assert.IsType<OkObjectResult>(result);
        var updated = await db.Listings.FindAsync(listing.Id);
        Assert.Equal(ListingStatus.ChangesRequested, updated!.Status);
        Assert.Equal("Добавьте фото этикетки и уточните размер", updated.ModerationComment);
    }

    [Fact]
    public async Task GetComplaints_FiltersPendingWithPagination()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var reporter = new User { Id = Guid.NewGuid(), Name = "Заявитель", City = "Москва" };
        var listing = new Listing { Id = Guid.NewGuid(), AuthorId = Guid.NewGuid(), Title = "Спам-товар", Description = "Ок", City = "Москва" };
        db.Users.Add(reporter);
        db.Listings.Add(listing);
        db.Set<Complaint>().AddRange(
            new Complaint { Id = Guid.NewGuid(), ListingId = listing.Id, ReporterId = reporter.Id, Reason = "Спам", Status = "Pending" },
            new Complaint { Id = Guid.NewGuid(), ListingId = listing.Id, ReporterId = reporter.Id, Reason = "Уже закрыта", Status = "Resolved" }
        );
        await db.SaveChangesAsync();

        var controller = new ModerationController(db);
        var result = await controller.GetComplaints("Pending", page: 1, pageSize: 10, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var paged = Assert.IsType<PagedResult<ComplaintItemDto>>(ok.Value);
        Assert.Equal(1, paged.TotalCount);
        Assert.Equal("Спам-товар", paged.Items[0].ListingTitle);
        Assert.Equal("Заявитель", paged.Items[0].ReporterName);
    }

    [Fact]
    public async Task ResolveComplaint_WithCancelListing_ResolvesAndCancelsListing()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var moderatorId = Guid.NewGuid();
        var listing = new Listing { Id = Guid.NewGuid(), AuthorId = Guid.NewGuid(), Title = "Нарушение", Description = "Ок", City = "Москва", Status = ListingStatus.Published };
        var complaint = new Complaint { Id = Guid.NewGuid(), ListingId = listing.Id, ReporterId = Guid.NewGuid(), Reason = "Запрещённый товар", Status = "Pending" };
        db.Listings.Add(listing);
        db.Set<Complaint>().Add(complaint);
        await db.SaveChangesAsync();

        var controller = new ModerationController(db);
        TestHelper.AttachUser(controller, moderatorId, "Moderator");

        var result = await controller.ResolveComplaint(
            complaint.Id,
            new ResolveComplaintRequest("Resolved", "Подтверждено, объявление снято", CancelListing: true),
            CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<ComplaintItemDto>(ok.Value);
        Assert.Equal("Resolved", dto.Status);
        Assert.Equal(moderatorId, dto.ModeratorId);
        Assert.NotNull(dto.ResolvedAt);
        Assert.Equal(ListingStatus.Cancelled, (await db.Listings.FindAsync(listing.Id))!.Status);
    }

    [Fact]
    public async Task ResolveComplaint_AlreadyProcessed_ReturnsConflict()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var complaint = new Complaint { Id = Guid.NewGuid(), ListingId = Guid.NewGuid(), ReporterId = Guid.NewGuid(), Reason = "Ок", Status = "Dismissed" };
        db.Set<Complaint>().Add(complaint);
        await db.SaveChangesAsync();

        var controller = new ModerationController(db);
        TestHelper.AttachUser(controller, Guid.NewGuid(), "Moderator");

        var result = await controller.ResolveComplaint(
            complaint.Id,
            new ResolveComplaintRequest("Resolved", "Повторно", false),
            CancellationToken.None);

        Assert.IsType<ConflictObjectResult>(result.Result);
    }
}