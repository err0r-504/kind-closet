using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace kind_closet.Tests.Controllers;

public class FavoritesControllerTests
{
    [Fact]
    public async Task AddFavorite_DifferentCasesForSameEntity_NormalizesAndIgnoresDuplicate()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var listingId = Guid.NewGuid();

        var controller = new FavoritesController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, userId);

        var first = await controller.AddFavorite(new AddFavoriteRequest("listing", listingId), CancellationToken.None);
        var second = await controller.AddFavorite(new AddFavoriteRequest("Listing", listingId), CancellationToken.None);

        Assert.Equal(200, Assert.IsAssignableFrom<IStatusCodeActionResult>(first).StatusCode);
        Assert.Equal(200, Assert.IsAssignableFrom<IStatusCodeActionResult>(second).StatusCode);

        var saved = Assert.Single(db.Set<Favorite>());
        Assert.Equal("listing", saved.EntityType);
    }

    [Fact]
    public async Task GetMyFavorites_ReturnsListingsAndExchangePointsCaseInsensitively()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();

        var myListing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = otherUserId,
            Title = "Избранная куртка",
            Description = "Ок",
            City = "Москва",
            Status = ListingStatus.Published,
            Images = [new ListingImage { Id = Guid.NewGuid(), OriginalObjectKey = "o.webp", ThumbnailObjectKey = "thumbs/jacket.webp", SortOrder = 0 }]
        };
        var otherListing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = userId,
            Title = "Чужое избранное",
            Description = "Ок",
            City = "Москва",
            Status = ListingStatus.Published
        };
        var point = new ExchangePoint
        {
            Id = Guid.NewGuid(),
            OrganizerId = otherUserId,
            Title = "Добрый Шкаф — Центр",
            City = "Москва",
            Address = "ул. Тверская, 12"
        };

        db.Listings.AddRange(myListing, otherListing);
        db.ExchangePoints.Add(point);
        db.Set<Favorite>().AddRange(
            new Favorite { UserId = userId, EntityType = "listing", EntityId = myListing.Id, CreatedAt = DateTime.UtcNow },
            new Favorite { UserId = userId, EntityType = "exchange_point", EntityId = point.Id, CreatedAt = DateTime.UtcNow.AddMinutes(-1) },
            new Favorite { UserId = otherUserId, EntityType = "Listing", EntityId = otherListing.Id, CreatedAt = DateTime.UtcNow }
        );
        await db.SaveChangesAsync();

        var controller = new FavoritesController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMyFavorites(CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var items = Assert.IsType<List<FavoriteDto>>(ok.Value);
        Assert.Equal(2, items.Count);

        var favListing = Assert.Single(items, x => x.EntityType == "listing");
        Assert.Equal("Избранная куртка", favListing.Title);
        Assert.Equal("http://localhost:8333/kind-closet-images/thumbs/jacket.webp", favListing.ThumbnailUrl);

        var favPoint = Assert.Single(items, x => x.EntityType == "exchange_point");
        Assert.Equal("Добрый Шкаф — Центр", favPoint.Title);
        Assert.Null(favPoint.ThumbnailUrl);
    }

    [Fact]
    public async Task RemoveFavorite_CaseInsensitiveMatch_DeletesFromDb()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var listingId = Guid.NewGuid();

        db.Set<Favorite>().Add(new Favorite { UserId = userId, EntityType = "Listing", EntityId = listingId });
        await db.SaveChangesAsync();

        var controller = new FavoritesController(db, TestHelper.CreateS3UrlHelper());
        TestHelper.AttachUser(controller, userId);

        var result = await controller.RemoveFavorite("listing", listingId, CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        Assert.Empty(db.Set<Favorite>());
    }
}