using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.Extensions.Configuration;

namespace kind_closet.Tests.Controllers;

public class FavoritesControllerTests
{
    private readonly IConfiguration _config = new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["S3Storage:ServiceURL"] = "http://localhost:8333",
            ["S3Storage:BucketName"] = "kind-closet-images"
        })
        .Build();

    [Fact]
    public async Task AddFavorite_NewItem_SavesOnceAndIgnoresDuplicate()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var listingId = Guid.NewGuid();

        var controller = new FavoritesController(db, _config);
        TestHelper.AttachUser(controller, userId);

        var request = new AddFavoriteRequest("Listing", listingId);

        var first = await controller.AddFavorite(request, CancellationToken.None);
        var second = await controller.AddFavorite(request, CancellationToken.None);

        Assert.Equal(200, Assert.IsAssignableFrom<IStatusCodeActionResult>(first).StatusCode);
        Assert.Equal(200, Assert.IsAssignableFrom<IStatusCodeActionResult>(second).StatusCode);
        Assert.Single(db.Set<Favorite>());
    }

    [Fact]
    public async Task GetMyFavorites_ReturnsOnlyCurrentUserListings()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();

        var myListing = new Listing { Id = Guid.NewGuid(), AuthorId = otherUserId, Title = "Избранная куртка", Description = "Ок", City = "Москва", Status = ListingStatus.Published };
        var otherListing = new Listing { Id = Guid.NewGuid(), AuthorId = userId, Title = "Чужое избранное", Description = "Ок", City = "Москва", Status = ListingStatus.Published };

        db.Listings.AddRange(myListing, otherListing);
        db.Set<Favorite>().AddRange(
            new Favorite { UserId = userId, EntityType = "Listing", EntityId = myListing.Id, CreatedAt = DateTime.UtcNow },
            new Favorite { UserId = otherUserId, EntityType = "Listing", EntityId = otherListing.Id, CreatedAt = DateTime.UtcNow }
        );
        await db.SaveChangesAsync();

        var controller = new FavoritesController(db, _config);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMyFavorites(CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        var items = Assert.IsAssignableFrom<IEnumerable<object>>(ok.Value).ToList();
        Assert.Single(items);
    }

    [Fact]
    public async Task RemoveFavorite_ExistingItem_DeletesFromDb()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var listingId = Guid.NewGuid();

        db.Set<Favorite>().Add(new Favorite { UserId = userId, EntityType = "Listing", EntityId = listingId });
        await db.SaveChangesAsync();

        var controller = new FavoritesController(db, _config);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.RemoveFavorite("Listing", listingId, CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        Assert.Empty(db.Set<Favorite>());
    }
}