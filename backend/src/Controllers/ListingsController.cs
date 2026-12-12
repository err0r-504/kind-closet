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
[Route("api/v1/listings")]
public class ListingsController(AppDbContext db, IConfiguration config) : ControllerBase
{
    private readonly string _s3PublicUrl = (config["S3Storage:PublicUrl"] ?? config["S3Storage:ServiceURL"])!.TrimEnd('/');
    private readonly string _bucketName = config["S3Storage:BucketName"]!;

    [HttpGet]
    public async Task<ActionResult<object>> GetListings([FromQuery] ListingFilterQuery filter, CancellationToken ct)
    {
        var query = db.Listings.AsNoTracking()
            .Include(l => l.Images)
            .Where(l => l.Status == ListingStatus.Published);

        // Фильтрация по базовым параметрам
        if (!string.IsNullOrWhiteSpace(filter.City)) query = query.Where(l => l.City == filter.City);
        if (filter.CategoryId.HasValue) query = query.Where(l => l.CategoryId == filter.CategoryId.Value);
        if (filter.PostType.HasValue) query = query.Where(l => l.PostType == filter.PostType.Value);
        if (filter.ExchangeFormat.HasValue) query = query.Where(l => l.ExchangeFormat == filter.ExchangeFormat.Value);

        // Фильтрация по цене (баллам)
        if (filter.MinPrice.HasValue) query = query.Where(l => l.PointsPrice >= filter.MinPrice.Value);
        if (filter.MaxPrice.HasValue) query = query.Where(l => l.PointsPrice <= filter.MaxPrice.Value);

        // Полнотекстовый поиск по названию и описанию (pg_trgm ILike)
        if (!string.IsNullOrWhiteSpace(filter.SearchQuery))
        {
            var search = $"%{filter.SearchQuery}%";
            query = query.Where(l => EF.Functions.ILike(l.Title, search) || EF.Functions.ILike(l.Description, search));
        }

        var totalCount = await query.CountAsync(ct);
        
        var listings = await query
            .OrderByDescending(l => l.CreatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .Select(l => new ListingCardDto(
                l.Id, l.Title, l.PostType, l.Condition, l.ExchangeFormat, l.PointsPrice, l.City, l.Status,
                l.Images.OrderBy(i => i.SortOrder).Select(i => $"{_s3PublicUrl}/{_bucketName}/{i.ThumbnailObjectKey}").FirstOrDefault(),
                l.CreatedAt))
            .ToListAsync(ct);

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

        listing.ViewsCount++;
        await db.SaveChangesAsync(ct);

        var dto = new ListingDetailsDto(
            listing.Id, 
            listing.Title, 
            listing.Description, 
            listing.CategoryId, 
            listing.Category.Name, 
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
            listing.ModerationComment, // Добавлено новое поле из модели
            listing.AuthorId, 
            listing.Author.Name, 
            listing.Author.Rating,
            listing.Author.AvatarObjectKey != null ? $"{_s3PublicUrl}/{_bucketName}/{listing.Author.AvatarObjectKey}" : null, // Учтен S3 endpoint
            listing.Images.OrderBy(i => i.SortOrder).Select(i => new ListingImageDto(
                i.Id, 
                $"{_s3PublicUrl}/{_bucketName}/{i.OriginalObjectKey}", 
                $"{_s3PublicUrl}/{_bucketName}/{i.ThumbnailObjectKey}",
                i.SortOrder)).ToList(), // Добавлен SortOrder
            listing.CreatedAt, 
            listing.ExpiresAt
        );

        return Ok(dto);
    }

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateListing([FromBody] CreateListingRequest request, CancellationToken ct)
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
            Status = ListingStatus.Draft, // Отправляем на модерацию
            ExpiresAt = DateTime.UtcNow.AddDays(request.ExpireDays)
        };

        db.Listings.Add(listing);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetListingById), new { id = listing.Id }, listing.Id);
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

        // Soft delete: переводим в статус Отменено, чтобы не ломать логику истории и чатов
        listing.Status = ListingStatus.Cancelled;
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

        // Возвращаем в активный статус и обновляем срок действия
        listing.Status = ListingStatus.Published;
        listing.ExpiresAt = DateTime.UtcNow.AddDays(durationDays);
        
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/report")]
    [Authorize]
    public async Task<IActionResult> ReportListing([FromRoute] Guid id, [FromBody] ReportRequest request, CancellationToken ct)
    {
        var reporterId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        
        // Проверяем существование объявления перед созданием жалобы
        var listingExists = await db.Listings.AnyAsync(l => l.Id == id, ct);
        if (!listingExists) return NotFound("Объявление не найдено.");

        var complaint = new Complaint 
        { 
            Id = Guid.NewGuid(), 
            ReporterId = reporterId, 
            ListingId = id, 
            Reason = request.Reason, 
            Status = "Pending", // Статус модерации по умолчанию
            CreatedAt = DateTime.UtcNow 
        };
        
        db.Complaints.Add(complaint);
        await db.SaveChangesAsync(ct);
        
        return Ok(new { Message = "Жалоба успешно отправлена на модерацию." });
    }
}