using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Services.Implementations;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/favorites")]
[Authorize]
public class FavoritesController(AppDbContext db, IS3UrlHelper s3UrlHelper) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<FavoriteDto>>> GetMyFavorites(CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var items = await FavoriteHelper.GetUserFavoritesAsync(db, s3UrlHelper, userId, ct);
        return Ok(items);
    }

    [HttpPost]
    public async Task<IActionResult> AddFavorite([FromBody] AddFavoriteRequest request, CancellationToken ct)
    {
        var normalizedType = FavoriteHelper.NormalizeEntityType(request.EntityType);
        if (normalizedType is null)
            return BadRequest("Допустимые типы сущностей: listing, exchange_point.");

        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var existingForEntity = await db.Favorites
            .AsNoTracking()
            .Where(f => f.UserId == userId && f.EntityId == request.EntityId)
            .Select(f => f.EntityType)
            .ToListAsync(ct);

        if (existingForEntity.Any(t => FavoriteHelper.NormalizeEntityType(t) == normalizedType))
            return Ok(new { Message = "Уже в избранном" });

        var favorite = new Favorite
        {
            UserId = userId,
            EntityType = normalizedType,
            EntityId = request.EntityId,
            CreatedAt = DateTime.UtcNow
        };

        db.Favorites.Add(favorite);
        await db.SaveChangesAsync(ct);

        return Ok(new { Message = "Успешно добавлено в избранное" });
    }

    [HttpDelete("{entityType}/{entityId:guid}")]
    public async Task<IActionResult> RemoveFavorite(
        [FromRoute] string entityType,
        [FromRoute] Guid entityId,
        CancellationToken ct)
    {
        var normalizedType = FavoriteHelper.NormalizeEntityType(entityType);
        if (normalizedType is null)
            return BadRequest("Допустимые типы сущностей: listing, exchange_point.");

        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var candidates = await db.Favorites
            .Where(f => f.UserId == userId && f.EntityId == entityId)
            .ToListAsync(ct);

        var toRemove = candidates
            .Where(f => FavoriteHelper.NormalizeEntityType(f.EntityType) == normalizedType)
            .ToList();

        if (toRemove.Count > 0)
        {
            db.Favorites.RemoveRange(toRemove);
            await db.SaveChangesAsync(ct);
        }

        return NoContent();
    }
}