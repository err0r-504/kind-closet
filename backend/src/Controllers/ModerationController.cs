using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Implementations;
using kind_closet.Services.Interfaces;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/moderation")]
[Authorize(Roles = "Moderator,Admin")]
public class ModerationController(AppDbContext db, IS3UrlHelper s3UrlHelper) : ControllerBase
{
    private static readonly ListingStatus[] ModerationQueueStatuses =
    [
        ListingStatus.OnModeration,
        ListingStatus.Rejected,
        ListingStatus.ChangesRequested
    ];

    [HttpGet("listings")]
    public async Task<ActionResult<List<ModerationListingDto>>> GetListingsForModeration(
        [FromQuery] ListingStatus? status = null,
        CancellationToken ct = default)
    {
        var query = db.Listings.AsNoTracking();

        query = status.HasValue
            ? query.Where(l => l.Status == status.Value)
            : query.Where(l => ModerationQueueStatuses.Contains(l.Status));

        var rawListings = await query
            .OrderBy(l => l.CreatedAt)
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
                l.CreatedAt,
                l.AuthorId,
                AuthorName = l.Author.Name,
                l.ModerationComment
            })
            .ToListAsync(ct);

        var result = rawListings
            .Select(l => new ModerationListingDto(
                l.Id,
                l.Title,
                l.PostType,
                l.Condition,
                l.ExchangeFormat,
                l.PointsPrice,
                l.City,
                l.Status,
                s3UrlHelper.BuildPublicUrl(l.ThumbnailKey),
                l.CreatedAt,
                l.AuthorId,
                l.AuthorName,
                l.ModerationComment))
            .ToList();

        return Ok(result);
    }

    [HttpPatch("listings/{id:guid}/approve")]
    public async Task<IActionResult> ApproveListing([FromRoute] Guid id, CancellationToken ct)
    {
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (listing is null) return NotFound();

        var fsm = new ListingStateMachine(listing.Status);
        if (!fsm.CanFire(ListingTrigger.Publish))
            return Conflict($"Нельзя одобрить объявление в статусе '{listing.Status}'.");

        listing.Status = fsm.Fire(ListingTrigger.Publish);
        listing.ModerationComment = null;
        await db.SaveChangesAsync(ct);
        return Ok();
    }

    [HttpPatch("listings/{id:guid}/reject")]
    public async Task<IActionResult> RejectListing(
        [FromRoute] Guid id,
        [FromBody] RejectListingRequest request,
        CancellationToken ct)
    {
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (listing is null) return NotFound();

        var fsm = new ListingStateMachine(listing.Status);
        if (!fsm.CanFire(ListingTrigger.Reject))
            return Conflict($"Нельзя отклонить объявление в статусе '{listing.Status}'.");

        listing.Status = fsm.Fire(ListingTrigger.Reject);
        listing.ModerationComment = request.Reason?.Trim();

        await db.SaveChangesAsync(ct);
        return Ok();
    }

    [HttpPost("listings/{id:guid}/request-changes")]
    public async Task<IActionResult> RequestChanges(
        [FromRoute] Guid id,
        [FromBody] RequestChangesDto request,
        CancellationToken ct)
    {
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (listing is null) return NotFound("Объявление не найдено.");

        var fsm = new ListingStateMachine(listing.Status);
        if (!fsm.CanFire(ListingTrigger.RequestChanges))
            return Conflict($"Нельзя запросить правки для объявления в статусе '{listing.Status}'.");

        listing.Status = fsm.Fire(ListingTrigger.RequestChanges);
        listing.ModerationComment = request.Comment.Trim();
        await db.SaveChangesAsync(ct);

        return Ok(new
        {
            listing.Id,
            listing.Status,
            listing.ModerationComment
        });
    }

    [HttpGet("complaints")]
    public async Task<ActionResult<PagedResult<ComplaintItemDto>>> GetComplaints(
        [FromQuery] string? status = "Pending",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Complaints.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(c => c.Status == status);

        var totalCount = await query.CountAsync(ct);

        var complaints = await query
            .OrderByDescending(c => c.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var listingIds = complaints
            .Where(c => c.ListingId.HasValue)
            .Select(c => c.ListingId!.Value)
            .Distinct()
            .ToList();

        var reporterIds = complaints
            .Select(c => c.ReporterId)
            .Distinct()
            .ToList();

        var listingsMap = await db.Listings.AsNoTracking()
            .Where(l => listingIds.Contains(l.Id))
            .ToDictionaryAsync(l => l.Id, ct);

        var usersMap = await db.Users.IgnoreQueryFilters().AsNoTracking()
            .Where(u => reporterIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, ct);

        var items = complaints.Select(c =>
        {
            Listing? listing = null;
            if (c.ListingId.HasValue)
                listingsMap.TryGetValue(c.ListingId.Value, out listing);

            usersMap.TryGetValue(c.ReporterId, out var reporter);

            return new ComplaintItemDto(
                c.Id,
                c.ListingId,
                listing?.Title,
                listing?.Status,
                c.ReporterId,
                reporter?.Name,
                c.Reason,
                c.Status,
                c.ModeratorId,
                c.ResolutionComment,
                c.CreatedAt,
                c.ResolvedAt);
        }).ToList();

        return Ok(new PagedResult<ComplaintItemDto>(items, page, pageSize, totalCount));
    }

    [HttpPost("complaints/{id:guid}/resolve")]
    public async Task<ActionResult<ComplaintItemDto>> ResolveComplaint(
        [FromRoute] Guid id,
        [FromBody] ResolveComplaintRequest request,
        CancellationToken ct)
    {
        var decision = request.Decision?.Trim();
        if (decision is not ("Resolved" or "Dismissed"))
            return BadRequest("Допустимые решения: Resolved или Dismissed.");

        var complaint = await db.Complaints.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (complaint is null) return NotFound("Жалоба не найдена.");

        if (complaint.Status != "Pending")
            return Conflict("Жалоба уже обработана.");

        var moderatorIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (Guid.TryParse(moderatorIdClaim, out var moderatorId))
            complaint.ModeratorId = moderatorId;

        complaint.Status = decision;
        complaint.ResolutionComment = string.IsNullOrWhiteSpace(request.ResolutionComment)
            ? null
            : request.ResolutionComment.Trim();
        complaint.ResolvedAt = DateTime.UtcNow;

        Listing? listing = complaint.ListingId.HasValue
            ? await db.Listings.FirstOrDefaultAsync(l => l.Id == complaint.ListingId.Value, ct)
            : null;

        if (decision == "Resolved" && request.CancelListing && listing is not null)
        {
            var fsm = new ListingStateMachine(listing.Status);
            if (fsm.CanFire(ListingTrigger.Cancel))
                listing.Status = fsm.Fire(ListingTrigger.Cancel);

            listing.ModerationComment = complaint.ResolutionComment ?? "Снято с публикации по жалобе.";
        }

        await db.SaveChangesAsync(ct);

        var reporter = await db.Users.IgnoreQueryFilters().AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == complaint.ReporterId, ct);

        return Ok(new ComplaintItemDto(
            complaint.Id,
            complaint.ListingId,
            listing?.Title,
            listing?.Status,
            complaint.ReporterId,
            reporter?.Name,
            complaint.Reason,
            complaint.Status,
            complaint.ModeratorId,
            complaint.ResolutionComment,
            complaint.CreatedAt,
            complaint.ResolvedAt));
    }
}

public record RejectListingRequest(string Reason);