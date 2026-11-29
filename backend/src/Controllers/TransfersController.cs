using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Authorize]
public class TransfersController(AppDbContext db, ITransferService transferService) : ControllerBase
{
    [HttpPost("api/v1/listings/{listingId:guid}/respond")]
    public async Task<ActionResult<TransferDto>> RespondToListing(
        [FromRoute] Guid listingId,
        [FromBody] RespondToListingRequest request,
        CancellationToken ct)
    {
        var currentUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var transfer = await transferService.ReserveListingAsync(
                listingId, currentUserId, request.ExchangePointId, ct);
            return Ok(MapToDto(transfer));
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
        catch (ArgumentException ex) { return BadRequest(ex.Message); }
        catch (InvalidOperationException ex) { return Conflict(ex.Message); }
    }

    [HttpPost("api/v1/transfers/{id:guid}/confirm")]
    public async Task<ActionResult<TransferDto>> ConfirmTransfer([FromRoute] Guid id, CancellationToken ct)
    {
        var currentUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var transfer = await transferService.ConfirmTransferAsync(id, currentUserId, ct);
            return Ok(MapToDto(transfer));
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException ex) { return BadRequest(ex.Message); }
    }

    [HttpPost("api/v1/transfers/{id:guid}/cancel")]
    public async Task<ActionResult<TransferDto>> CancelTransfer([FromRoute] Guid id, CancellationToken ct)
    {
        var currentUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        try
        {
            var transfer = await transferService.CancelTransferAsync(id, currentUserId, ct);
            return Ok(MapToDto(transfer));
        }
        catch (KeyNotFoundException) { return NotFound(); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (InvalidOperationException ex) { return BadRequest(ex.Message); }
    }

    [HttpGet("api/v1/transfers/{id:guid}")]
    public async Task<IActionResult> GetTransfer([FromRoute] Guid id, CancellationToken ct)
    {
        var currentUserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var transfer = await db.Transfers.FirstOrDefaultAsync(t => t.Id == id, ct);

        if (transfer is null)
            return NotFound();

        if (transfer.GiverId != currentUserId && transfer.ReceiverId != currentUserId)
            return Forbid();

        return Ok(MapToDto(transfer));
    }

    [HttpPost("api/v1/transfers/{id:guid}/reviews")]
    public async Task<IActionResult> LeaveReview(
        [FromRoute] Guid id,
        [FromBody] ReviewRequest request,
        CancellationToken ct)
    {
        var authorId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var transfer = await db.Transfers.FirstOrDefaultAsync(t => t.Id == id, ct);

        if (transfer is null || transfer.Status != TransferStatus.Completed)
            return BadRequest("Невозможно оставить отзыв.");

        if (transfer.GiverId != authorId && transfer.ReceiverId != authorId)
            return Forbid();

        // Проверка на повторный отзыв от того же пользователя по этой передаче
        var alreadyReviewed = await db.Set<Review>()
            .AnyAsync(r => r.TransferId == id && r.AuthorId == authorId, ct);
        if (alreadyReviewed)
            return Conflict("Вы уже оставили отзыв по этой передаче.");
        
        if (request.Rating is < 1 or > 5)
            return BadRequest("Оценка должна быть от 1 до 5.");

        var targetUserId = transfer.GiverId == authorId ? transfer.ReceiverId : transfer.GiverId;
        var review = new Review
        {
            Id = Guid.NewGuid(),
            TransferId = id,
            AuthorId = authorId,
            TargetUserId = targetUserId,
            Rating = request.Rating,
            Comment = request.Comment,
            CreatedAt = DateTime.UtcNow
        };

        db.Set<Review>().Add(review);
        
        await db.SaveChangesAsync(ct);

        var targetUser = await db.Users.FirstOrDefaultAsync(u => u.Id == targetUserId, ct);
        if (targetUser is not null)
        {
            var averageRating = await db.Set<Review>()
                .Where(r => r.TargetUserId == targetUserId)
                .AverageAsync(r => (decimal)r.Rating, ct);

            targetUser.Rating = Math.Round(averageRating, 2);
            await db.SaveChangesAsync(ct);
        }

        return Ok();
    }

    public record ReviewRequest(int Rating, string Comment);

    private static TransferDto MapToDto(Transfer t) => new(
        t.Id, t.ListingId, t.GiverId, t.ReceiverId, t.ExchangePointId, t.Status,
        t.GiverConfirmed, t.ReceiverConfirmed, t.AwardedPoints,
        t.CalculatedWeightKg, t.CalculatedCo2Kg, t.CreatedAt, t.CompletedAt);
}