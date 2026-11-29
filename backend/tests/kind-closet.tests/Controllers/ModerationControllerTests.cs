using kind_closet.Controllers;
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
}