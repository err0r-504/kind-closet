using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using kind_closet.Data;
using kind_closet.Models.Enums;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/moderation")]
[Authorize(Roles = "Moderator,Admin")] // Доступ только для модераторов
public class ModerationController(AppDbContext db) : ControllerBase
{
    [HttpGet("listings")]
    public async Task<IActionResult> GetListingsForModeration([FromQuery] ListingStatus status = ListingStatus.Draft, CancellationToken ct = default)
    {
        var listings = await db.Listings
            .Include(l => l.Author)
            .Where(l => l.Status == status)
            .OrderBy(l => l.CreatedAt)
            .ToListAsync(ct);
        return Ok(listings);
    }

    [HttpPatch("listings/{id:guid}/approve")]
    public async Task<IActionResult> ApproveListing([FromRoute] Guid id, CancellationToken ct)
    {
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (listing == null) return NotFound();

        listing.Status = ListingStatus.Published; // Перевод в общий каталог
        await db.SaveChangesAsync(ct);
        return Ok();
    }

    [HttpPatch("listings/{id:guid}/reject")]
    public async Task<IActionResult> RejectListing([FromRoute] Guid id, [FromBody] RejectListingRequest request, CancellationToken ct)
    {
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (listing == null) return NotFound();

        listing.Status = ListingStatus.Cancelled;
        listing.ModerationComment = request.Reason;
        
        await db.SaveChangesAsync(ct);
        return Ok();
    }
}

public record RejectListingRequest(string Reason);