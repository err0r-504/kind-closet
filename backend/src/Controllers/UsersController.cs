using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Implementations;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/users")]
[Authorize]
public class UsersController(AppDbContext db, IS3UrlHelper s3UrlHelper) : ControllerBase
{
    private UserProfileDto MapToProfileDto(User user) => new(
        user.Id,
        user.Name,
        user.Email,
        user.Phone,
        user.City,
        s3UrlHelper.BuildPublicUrl(user.AvatarObjectKey),
        user.Role,
        user.PointsBalance,
        user.Rating,
        user.SavedKgTotal,
        user.SavedCo2Total);

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserProfileDto>> GetMe(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null || user.IsDeleted) return NotFound("Пользователь не найден.");

        return Ok(MapToProfileDto(user));
    }

    [HttpPatch("me")]
    [Authorize]
    public async Task<ActionResult<UserProfileDto>> UpdateMe([FromBody] UpdateProfileRequest request, CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null || user.IsDeleted)
            return NotFound("Пользователь не найден.");

        if (request.Name is not null)
            user.Name = request.Name.Trim();

        if (request.City is not null)
            user.City = request.City.Trim();

        if (request.AvatarObjectKey is not null)
            user.AvatarObjectKey = s3UrlHelper.ExtractObjectKey(request.AvatarObjectKey);

        await db.SaveChangesAsync(ct);
        return Ok(MapToProfileDto(user));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<PublicUserDto>> GetPublicProfile([FromRoute] Guid id, CancellationToken ct)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user is null) return NotFound();

        return Ok(new PublicUserDto(
            user.Id,
            user.Name,
            user.City,
            s3UrlHelper.BuildPublicUrl(user.AvatarObjectKey),
            user.Rating));
    }

    [HttpGet("me/favorites")]
    public async Task<ActionResult<List<FavoriteDto>>> GetFavorites(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var favorites = await FavoriteHelper.GetUserFavoritesAsync(db, s3UrlHelper, userId, ct);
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

        var rawItems = await query
            .OrderByDescending(l => l.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(l => new
            {
                l.Id,
                l.Title,
                l.PostType,
                l.Condition,
                l.ExchangeFormat,
                l.PointsPrice,
                l.City,
                l.Status,
                l.ViewsCount,
                ThumbnailKey = l.Images
                    .OrderBy(i => i.SortOrder)
                    .Select(i => i.ThumbnailObjectKey)
                    .FirstOrDefault(),
                l.CreatedAt,
                l.ExpiresAt
            })
            .ToListAsync(ct);

        var items = rawItems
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
                s3UrlHelper.BuildPublicUrl(l.ThumbnailKey),
                l.CreatedAt,
                l.ExpiresAt))
            .ToList();

        return Ok(new PagedResult<UserListingItemDto>(items, page, pageSize, totalCount));
    }

    [HttpGet("me/transfers")]
    public async Task<ActionResult<List<TransferDto>>> GetMyTransfers(
        [FromQuery] string? role = null,
        [FromQuery] TransferStatus? status = null,
        CancellationToken ct = default)
    {
        var userId = GetCurrentUserId();
        var normalizedRole = role?.Trim().ToLowerInvariant();

        var query = db.Transfers
            .AsNoTracking()
            .Where(t => normalizedRole == "giver"
                ? t.GiverId == userId
                : normalizedRole == "receiver"
                    ? t.ReceiverId == userId
                    : t.GiverId == userId || t.ReceiverId == userId);

        if (status.HasValue)
            query = query.Where(t => t.Status == status.Value);

        var items = await query
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new TransferDto(
                t.Id,
                t.ListingId,
                t.GiverId,
                t.ReceiverId,
                t.ExchangePointId,
                t.Status,
                t.GiverConfirmed,
                t.ReceiverConfirmed,
                t.AwardedPoints,
                t.CalculatedWeightKg,
                t.CalculatedCo2Kg,
                t.CreatedAt,
                t.CompletedAt))
            .ToListAsync(ct);

        return Ok(items);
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

        var cancellableStatuses = new[]
        {
            ListingStatus.Draft,
            ListingStatus.OnModeration,
            ListingStatus.Published,
            ListingStatus.ChangesRequested,
            ListingStatus.Rejected
        };

        var activeListings = await db.Listings
            .Where(l => l.AuthorId == userId && cancellableStatuses.Contains(l.Status))
            .ToListAsync(ct);

        foreach (var listing in activeListings)
        {
            var fsm = new ListingStateMachine(listing.Status);
            if (fsm.CanFire(ListingTrigger.Cancel))
                listing.Status = fsm.Fire(ListingTrigger.Cancel);
        }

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