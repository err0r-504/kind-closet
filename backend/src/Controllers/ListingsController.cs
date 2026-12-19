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
[Route("api/v1/listings")]
public class ListingsController(AppDbContext db, IS3UrlHelper s3UrlHelper) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<object>> GetListings([FromQuery] ListingFilterQuery filter, CancellationToken ct)
    {
        var query = db.Listings.AsNoTracking()
            .Where(l => l.Status == ListingStatus.Published);

        if (!string.IsNullOrWhiteSpace(filter.City)) query = query.Where(l => l.City == filter.City);
        if (filter.CategoryId.HasValue) query = query.Where(l => l.CategoryId == filter.CategoryId.Value);
        if (filter.PostType is { Length: > 0 })
            query = query.Where(l => filter.PostType.Contains(l.PostType));
        if (filter.ExchangeFormat is { Length: > 0 })
            query = query.Where(l => filter.ExchangeFormat.Contains(l.ExchangeFormat));
        if (filter.Condition is { Length: > 0 })
            query = query.Where(l => filter.Condition.Contains(l.Condition));

        if (filter.MinPrice.HasValue) query = query.Where(l => l.PointsPrice >= filter.MinPrice.Value);
        if (filter.MaxPrice.HasValue) query = query.Where(l => l.PointsPrice <= filter.MaxPrice.Value);

        if (!string.IsNullOrWhiteSpace(filter.SearchQuery))
        {
            var search = $"%{filter.SearchQuery}%";
            query = query.Where(l => EF.Functions.ILike(l.Title, search) || EF.Functions.ILike(l.Description, search));
        }

        var totalCount = await query.CountAsync(ct);

        var rawListings = await query
            .OrderByDescending(l => l.CreatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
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
                ThumbnailKey = l.Images
                    .OrderBy(i => i.SortOrder)
                    .Select(i => i.ThumbnailObjectKey)
                    .FirstOrDefault(),
                l.CreatedAt
            })
            .ToListAsync(ct);

        var listings = rawListings
            .Select(l => new ListingCardDto(
                l.Id,
                l.Title,
                l.PostType,
                l.Condition,
                l.ExchangeFormat,
                l.PointsPrice,
                l.City,
                l.Status,
                s3UrlHelper.BuildPublicUrl(l.ThumbnailKey),
                l.CreatedAt))
            .ToList();

        return Ok(new
        {
            TotalCount = totalCount,
            Page = filter.Page,
            PageSize = filter.PageSize,
            TotalPages = (int)Math.Ceiling(totalCount / (double)filter.PageSize),
            Items = listings
        });
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ListingDetailsDto>> GetListingById([FromRoute] Guid id, CancellationToken ct)
    {
        var listing = await db.Listings
            .Include(l => l.Category)
            .Include(l => l.Author)
            .Include(l => l.Images)
            .FirstOrDefaultAsync(l => l.Id == id, ct);

        if (listing is null) return NotFound();

        if (listing.Status != ListingStatus.Published)
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var isAuthor = Guid.TryParse(userIdClaim, out var currentUserId)
                           && listing.AuthorId == currentUserId;
            var isStaff = User.IsInRole(nameof(UserRole.Moderator))
                          || User.IsInRole(nameof(UserRole.Admin));

            if (!isAuthor && !isStaff)
                return NotFound();
        }
        else
        {
            listing.ViewsCount++;
            await db.SaveChangesAsync(ct);
        }

        return Ok(MapToDetailsDto(listing, listing.Category, listing.Author));
    }

    [HttpPost]
    [Authorize]
    public async Task<ActionResult<ListingDetailsDto>> CreateListing(
        [FromBody] CreateListingRequest request,
        CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var listing = new Listing
        {
            AuthorId = userId,
            CategoryId = request.CategoryId,
            ExchangePointId = request.ExchangePointId,
            Title = request.Title,
            Description = request.Description,
            PostType = request.PostType,
            Condition = request.Condition,
            Dimensions = request.Dimensions,
            ExchangeFormat = request.ExchangeFormat,
            PointsPrice = request.PointsPrice,
            City = request.City,
            Address = request.Address,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            Status = ListingStatus.OnModeration,
            ExpiresAt = DateTime.UtcNow.AddDays(request.ExpireDays)
        };

        db.Listings.Add(listing);
        await db.SaveChangesAsync(ct);

        var category = await db.Categories.AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == listing.CategoryId, ct);
        var author = await db.Users.AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        var dto = MapToDetailsDto(listing, category, author);
        return CreatedAtAction(nameof(GetListingById), new { id = listing.Id }, dto);
    }

    [HttpPatch("{id:guid}")]
    [Authorize]
    public async Task<IActionResult> UpdateListing([FromRoute] Guid id, [FromBody] UpdateListingRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);

        if (listing is null) return NotFound();
        if (listing.AuthorId != userId) return Forbid();

        listing.Title = request.Title ?? listing.Title;
        listing.Description = request.Description ?? listing.Description;
        listing.Condition = request.Condition ?? listing.Condition;
        listing.Dimensions = request.Dimensions ?? listing.Dimensions;
        listing.PointsPrice = request.PointsPrice ?? listing.PointsPrice;
        listing.City = request.City ?? listing.City;
        listing.Address = request.Address ?? listing.Address;
        listing.Latitude = request.Latitude ?? listing.Latitude;
        listing.Longitude = request.Longitude ?? listing.Longitude;

        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [Authorize]
    public async Task<IActionResult> DeleteListing([FromRoute] Guid id, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);

        if (listing is null) return NotFound();
        if (listing.AuthorId != userId) return Forbid();

        if (listing.Status == ListingStatus.Cancelled)
            return NoContent();

        var fsm = new ListingStateMachine(listing.Status);
        if (!fsm.CanFire(ListingTrigger.Cancel))
            return Conflict($"Нельзя отменить объявление в статусе '{listing.Status}'.");

        listing.Status = fsm.Fire(ListingTrigger.Cancel);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }

    [HttpPost("{id:guid}/republish")]
    [Authorize]
    public async Task<IActionResult> Republish([FromRoute] Guid id, [FromQuery] int durationDays = 14, CancellationToken ct = default)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id && l.AuthorId == userId, ct);
        if (listing is null) return NotFound("Объявление не найдено или доступ запрещен.");

        var fsm = new ListingStateMachine(listing.Status);
        if (!fsm.CanFire(ListingTrigger.Republish))
            return Conflict($"Нельзя повторно опубликовать объявление в статусе '{listing.Status}'.");

        listing.Status = fsm.Fire(ListingTrigger.Republish);
        listing.ExpiresAt = DateTime.UtcNow.AddDays(durationDays);

        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/resubmit")]
    [Authorize]
    public async Task<IActionResult> Resubmit([FromRoute] Guid id, CancellationToken ct = default)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id && l.AuthorId == userId, ct);
        if (listing is null) return NotFound("Объявление не найдено или доступ запрещен.");

        var fsm = new ListingStateMachine(listing.Status);
        if (!fsm.CanFire(ListingTrigger.Resubmit))
            return Conflict($"Нельзя отправить на повторную модерацию объявление в статусе '{listing.Status}'.");

        listing.Status = fsm.Fire(ListingTrigger.Resubmit);
        listing.ModerationComment = null;

        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/report")]
    [Authorize]
    public async Task<IActionResult> ReportListing([FromRoute] Guid id, [FromBody] ReportRequest request, CancellationToken ct)
    {
        var reporterId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var listingExists = await db.Listings.AnyAsync(l => l.Id == id, ct);
        if (!listingExists) return NotFound("Объявление не найдено.");

        var complaint = new Complaint
        {
            Id = Guid.NewGuid(),
            ReporterId = reporterId,
            ListingId = id,
            Reason = request.Reason,
            Status = "Pending",
            CreatedAt = DateTime.UtcNow
        };

        db.Complaints.Add(complaint);
        await db.SaveChangesAsync(ct);

        return Ok(new { Message = "Жалоба успешно отправлена на модерацию." });
    }

    private ListingDetailsDto MapToDetailsDto(Listing listing, Category? category, User? author) => new(
        listing.Id,
        listing.Title,
        listing.Description,
        listing.CategoryId,
        category?.Name ?? string.Empty,
        listing.PostType,
        listing.Condition,
        listing.Dimensions,
        listing.ExchangeFormat,
        listing.PointsPrice,
        listing.City,
        listing.Address,
        listing.Latitude,
        listing.Longitude,
        listing.ExchangePointId,
        listing.Status,
        listing.ViewsCount,
        listing.ModerationComment,
        listing.AuthorId,
        author?.Name ?? string.Empty,
        author?.Rating ?? 0m,
        s3UrlHelper.BuildPublicUrl(author?.AvatarObjectKey),
        listing.Images?
            .OrderBy(i => i.SortOrder)
            .Select(i => new ListingImageDto(
                i.Id,
                s3UrlHelper.BuildPublicUrl(i.OriginalObjectKey)!,
                s3UrlHelper.BuildPublicUrl(i.ThumbnailObjectKey)!,
                i.SortOrder))
            .ToList() ?? [],
        listing.CreatedAt,
        listing.ExpiresAt
    );
}