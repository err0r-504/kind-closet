using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/favorites")]
[Authorize]
public class FavoritesController(AppDbContext db, IConfiguration config) : ControllerBase
{
    private readonly string _s3Endpoint = config["S3Storage:ServiceURL"]!;
    private readonly string _bucketName = config["S3Storage:BucketName"]!;

    [HttpGet]
    public async Task<IActionResult> GetMyFavorites(CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        // Получаем избранные объявления и формируем из них карточки (ListingCardDto)
        var favoriteListings = await db.Favorites
            .AsNoTracking()
            .Where(f => f.UserId == userId && f.EntityType == "Listing")
            .Join(
                db.Listings.Include(l => l.Images), 
                f => f.EntityId, 
                l => l.Id, 
                (f, l) => new { Favorite = f, Listing = l }
            )
            .OrderByDescending(x => x.Favorite.CreatedAt)
            .Select(x => new FavoriteItemDto(
                x.Favorite.EntityId,
                x.Favorite.EntityType,
                x.Favorite.CreatedAt,
                new ListingCardDto(
                    x.Listing.Id, x.Listing.Title, x.Listing.PostType, x.Listing.Condition, 
                    x.Listing.ExchangeFormat, x.Listing.PointsPrice, x.Listing.City, x.Listing.Status,
                    x.Listing.Images.OrderBy(i => i.SortOrder)
                        .Select(i => $"{_s3Endpoint}/{_bucketName}/{i.ThumbnailObjectKey}").FirstOrDefault(),
                    x.Listing.CreatedAt)
            ))
            .ToListAsync(ct);

        return Ok(favoriteListings);
    }

    [HttpPost]
    public async Task<IActionResult> AddFavorite([FromBody] AddFavoriteRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        // Проверяем, не добавлено ли уже
        var exists = await db.Favorites.AnyAsync(f => 
            f.UserId == userId && 
            f.EntityType == request.EntityType && 
            f.EntityId == request.EntityId, ct);
            
        if (exists) return Ok(new { Message = "Уже в избранном" });

        var favorite = new Favorite 
        { 
            UserId = userId, 
            EntityType = request.EntityType, 
            EntityId = request.EntityId,
            CreatedAt = DateTime.UtcNow
        };
        
        db.Favorites.Add(favorite);
        await db.SaveChangesAsync(ct);
        
        return Ok(new { Message = "Успешно добавлено в избранное" });
    }

    [HttpDelete("{entityType}/{entityId:guid}")]
    public async Task<IActionResult> RemoveFavorite([FromRoute] string entityType, [FromRoute] Guid entityId, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        
        var favorite = await db.Favorites.FirstOrDefaultAsync(f => 
            f.UserId == userId && 
            f.EntityType == entityType && 
            f.EntityId == entityId, ct);
            
        if (favorite != null)
        {
            db.Favorites.Remove(favorite);
            await db.SaveChangesAsync(ct);
        }
        
        return NoContent();
    }
}