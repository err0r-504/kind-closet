using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/users")]
[Authorize]
public class UsersController(AppDbContext db) : ControllerBase
{
    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserProfileDto>> GetMe(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        
        if (user is null || user.IsDeleted) return NotFound("Пользователь не найден.");

        return Ok(new UserProfileDto(
            user.Id, user.Name, user.Email, user.Phone, user.City,
            user.AvatarObjectKey, user.Role, user.PointsBalance,
            user.Rating, user.SavedKgTotal, user.SavedCo2Total));
    }

    [HttpPatch("me")]
    [Authorize]
    public async Task<ActionResult<UserProfileDto>> UpdateMe([FromBody] UpdateProfileRequest request, CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        
        if (user is null || user.IsDeleted)
            return NotFound("Пользователь не найден.");

        // Обновляем только те поля, которые были переданы
        user.Name = request.Name ?? user.Name;
        user.City = request.City ?? user.City;
        user.AvatarObjectKey = request.AvatarObjectKey ?? user.AvatarObjectKey;

        await db.SaveChangesAsync(ct);

        return Ok(new UserProfileDto(
            user.Id, user.Name, user.Email, user.Phone, user.City,
            user.AvatarObjectKey, user.Role, user.PointsBalance,
            user.Rating, user.SavedKgTotal, user.SavedCo2Total));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<PublicUserDto>> GetPublicProfile([FromRoute] Guid id, CancellationToken ct)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null) return NotFound();

        return Ok(new PublicUserDto(user.Id, user.Name, user.City, user.AvatarObjectKey, user.Rating));
    }

    [HttpGet("me/favorites")]
    public async Task<IActionResult> GetFavorites(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var favorites = await db.Set<Favorite>().Where(f => f.UserId == userId).ToListAsync(ct);
        return Ok(favorites);
    }
    
    [HttpGet("me/listings")]
    public async Task<ActionResult<PagedResult<UserListingItemDto>>> GetMyListings(
        [FromQuery] ListingStatus? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var userId = GetCurrentUserId();

        var query = db.Listings
            .AsNoTracking()
            .Where(l => l.AuthorId == userId);

        if (status.HasValue)
            query = query.Where(l => l.Status == status.Value);

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(l => l.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(l => new UserListingItemDto(
                l.Id,
                l.Title,
                l.PostType,
                l.Condition,
                l.ExchangeFormat,
                l.PointsPrice,
                l.City,
                l.Status,
                l.ViewsCount,
                l.Images.OrderBy(i => i.SortOrder).Select(i => i.ThumbnailObjectKey).FirstOrDefault(),
                l.CreatedAt,
                l.ExpiresAt))
            .ToListAsync(ct);

        return Ok(new PagedResult<UserListingItemDto>(items, page, pageSize, totalCount));
    }

    [HttpGet("me/transfers")]
    public async Task<ActionResult<PagedResult<UserTransferItemDto>>> GetMyTransfers(
        [FromQuery] string? role, // "giver" | "receiver" | null (все)
        [FromQuery] TransferStatus? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var userId = GetCurrentUserId();

        var query = db.Transfers
            .AsNoTracking()
            .Where(t => role == "giver"
                ? t.GiverId == userId
                : role == "receiver"
                    ? t.ReceiverId == userId
                    : t.GiverId == userId || t.ReceiverId == userId);

        if (status.HasValue)
            query = query.Where(t => t.Status == status.Value);

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(t => t.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new UserTransferItemDto(
                t.Id,
                t.ListingId,
                t.Listing.Title,
                t.GiverId,
                t.ReceiverId,
                t.ExchangePointId,
                t.GiverId == userId ? "Giver" : "Receiver",
                t.Status,
                t.GiverConfirmed,
                t.ReceiverConfirmed,
                t.AwardedPoints,
                t.CreatedAt,
                t.CompletedAt))
            .ToListAsync(ct);

        return Ok(new PagedResult<UserTransferItemDto>(items, page, pageSize, totalCount));
    }

    [HttpGet("me/points-history")]
    public async Task<ActionResult<PagedResult<PointTransactionDto>>> GetMyPointsHistory(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var userId = GetCurrentUserId();

        var query = db.PointTransactions
            .AsNoTracking()
            .Where(pt => pt.UserId == userId);

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(pt => pt.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(pt => new PointTransactionDto(
                pt.Id,
                pt.Amount,
                pt.Type,
                pt.Description,
                pt.TransferId,
                pt.CreatedAt))
            .ToListAsync(ct);

        return Ok(new PagedResult<PointTransactionDto>(items, page, pageSize, totalCount));
    }

    [HttpDelete("me")]
    public async Task<IActionResult> DeleteMe(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct);
        if (user is null) return NotFound();

        var hasActiveTransfers = await db.Transfers.AnyAsync(
            t => (t.GiverId == userId || t.ReceiverId == userId)
                 && (t.Status == TransferStatus.Agreed || t.Status == TransferStatus.Transferred),
            ct);

        if (hasActiveTransfers)
            return Conflict("Невозможно удалить аккаунт, пока есть незавершённые передачи.");

        // Закрываем активные и черновые объявления пользователя
        var activeListings = await db.Listings
            .Where(l => l.AuthorId == userId
                        && (l.Status == ListingStatus.Draft || l.Status == ListingStatus.Published))
            .ToListAsync(ct);

        foreach (var listing in activeListings)
            listing.Status = ListingStatus.Cancelled;

        // Мягкое удаление и обезличивание персональных данных
        user.IsDeleted = true;
        user.DeletedAt = DateTime.UtcNow;
        user.Name = "Удалённый пользователь";
        user.Email = null;
        user.Phone = null;
        user.PasswordHash = null;
        user.OAuthProvider = OAuthProvider.None;
        user.OAuthId = null;
        user.AvatarObjectKey = null;
        user.IsEmailConfirmed = false;
        user.IsPhoneConfirmed = false;

        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private Guid GetCurrentUserId() =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? Guid.Empty.ToString());
    
}