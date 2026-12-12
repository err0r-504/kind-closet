using kind_closet.Data;
using kind_closet.Models.Entities;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/listings/{listingId:guid}/images")]
public class ListingImagesController(AppDbContext db, IImageService imageService, IConfiguration config) : ControllerBase
{
    private readonly string _s3PublicUrl = (config["S3Storage:PublicUrl"] ?? config["S3Storage:ServiceURL"])!.TrimEnd('/');
    private readonly string _bucketName = config["S3Storage:BucketName"]!;

    [HttpGet]
    public async Task<IActionResult> GetImages([FromRoute] Guid listingId, CancellationToken ct)
    {
        var images = await db.ListingImages
            .AsNoTracking()
            .Where(img => img.ListingId == listingId)
            .OrderBy(img => img.SortOrder)
            .Select(img => new
            {
                img.Id,
                img.SortOrder,
                // Формируем прямые ссылки, так как бакет public-read
                OriginalUrl = $"{_s3PublicUrl}/{_bucketName}/{img.OriginalObjectKey}",
                ThumbnailUrl = $"{_s3PublicUrl}/{_bucketName}/{img.ThumbnailObjectKey}"
            })
            .ToListAsync(ct);

        return Ok(images);
    }

    [HttpPost]
    [Authorize]
    [RequestSizeLimit(50_000_000)] // Лимит 50 МБ на запрос
    public async Task<IActionResult> UploadImages([FromRoute] Guid listingId, [FromForm] List<IFormFile> files, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var listing = await db.Listings.Include(l => l.Images).FirstOrDefaultAsync(l => l.Id == listingId, ct);

        if (listing == null) return NotFound("Объявление не найдено.");
        if (listing.AuthorId != userId) return Forbid();
        if (files.Count == 0 || files.Count > 10) return BadRequest("Необходимо загрузить от 1 до 10 файлов.");
        if (listing.Images.Count + files.Count > 10) return BadRequest("Превышен лимит изображений (максимум 10).");

        var currentMaxSortOrder = listing.Images.Any() ? listing.Images.Max(i => i.SortOrder) : 0;
        var uploadedImages = new List<ListingImage>();

        foreach (var file in files)
        {
            currentMaxSortOrder++;
            var (originalKey, thumbKey, size, hash) = await imageService.ProcessAndUploadAsync(file, ct);

            var listingImage = new ListingImage
            {
                Id = Guid.NewGuid(),
                ListingId = listingId,
                OriginalObjectKey = originalKey,
                ThumbnailObjectKey = thumbKey,
                FileSize = size,
                FileHash = hash,
                SortOrder = currentMaxSortOrder
            };

            db.ListingImages.Add(listingImage);
            uploadedImages.Add(listingImage);
        }

        await db.SaveChangesAsync(ct);

        var result = uploadedImages.Select(img => new
        {
            img.Id,
            img.SortOrder,
            OriginalUrl = $"{_s3PublicUrl}/{_bucketName}/{img.OriginalObjectKey}",
            ThumbnailUrl = $"{_s3PublicUrl}/{_bucketName}/{img.ThumbnailObjectKey}"
        });

        return Ok(result);
    }

    [HttpDelete("{imageId:guid}")]
    [Authorize]
    public async Task<IActionResult> DeleteImage([FromRoute] Guid listingId, [FromRoute] Guid imageId, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == listingId, ct);

        if (listing == null) return NotFound();
        if (listing.AuthorId != userId) return Forbid();

        var image = await db.ListingImages.FirstOrDefaultAsync(img => img.Id == imageId && img.ListingId == listingId, ct);
        if (image == null) return NotFound();

        // Удаляем из S3
        await imageService.DeleteImageAsync(image.OriginalObjectKey, image.ThumbnailObjectKey, ct);
        
        // Удаляем из БД
        db.ListingImages.Remove(image);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }
}