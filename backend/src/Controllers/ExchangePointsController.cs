using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/exchange-points")]
public class ExchangePointsController(
    AppDbContext db,
    IExchangePointOperationsService pointOperationsService,
    IS3UrlHelper s3UrlHelper) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ExchangePointMarkerDto>>> GetPoints(
        [FromQuery] ExchangePointFilterQuery filter,
        CancellationToken ct)
    {
        var query = db.ExchangePoints.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(filter.City))
            query = query.Where(p => p.City == filter.City);

        if (filter.Status.HasValue)
            query = query.Where(p => p.Status == filter.Status.Value);

        if (filter.CategoryId.HasValue)
            query = query.Where(p => p.AcceptedCategoryIds.Contains(filter.CategoryId.Value));

        if (filter.ExchangeFormat.HasValue)
            query = query.Where(p => p.SupportedFormats.Contains(filter.ExchangeFormat.Value));

        var points = await query
            .Select(p => new ExchangePointMarkerDto(
                p.Id, p.Title, p.City, p.Address, p.Latitude, p.Longitude,
                p.Status, p.IsPartner, p.SupportedFormats, p.AcceptedCategoryIds))
            .ToListAsync(ct);

        return Ok(points);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ExchangePointDetailsDto>> GetPointById([FromRoute] Guid id, CancellationToken ct)
    {
        var point = await db.ExchangePoints
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (point is null) return NotFound();

        var rawActiveListings = await db.Listings
            .AsNoTracking()
            .Where(l => l.ExchangePointId == point.Id && l.Status == ListingStatus.Published)
            .OrderByDescending(l => l.CreatedAt)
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

        var activeListings = rawActiveListings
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

        return Ok(new ExchangePointDetailsDto(
            point.Id, point.OrganizerId, point.Title, point.City, point.Address,
            point.Latitude, point.Longitude, point.WorkingHoursJson, point.ContactsJson,
            point.SupportedFormats, point.AcceptedCategoryIds, point.Status,
            point.IsPartner, activeListings));
    }

    [HttpPatch("{id:guid}")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<ExchangePointDetailsDto>> UpdatePoint(
        [FromRoute] Guid id,
        [FromBody] UpdatePointRequest request,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.UpdatePointAsync(id, GetCurrentUserId(), GetCurrentUserRole(), request, ct));
    }

    // Персонал пункта

    [HttpGet("{id:guid}/staff")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<List<PointStaffDto>>> GetStaff([FromRoute] Guid id, CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.GetStaffAsync(id, GetCurrentUserId(), GetCurrentUserRole(), ct));
    }

    [HttpPost("{id:guid}/staff")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<PointStaffDto>> AssignStaff(
        [FromRoute] Guid id,
        [FromBody] AssignStaffRequest request,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.AssignStaffAsync(id, GetCurrentUserId(), GetCurrentUserRole(), request, ct));
    }

    [HttpDelete("{id:guid}/staff/{userId:guid}")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<IActionResult> RemoveStaff(
        [FromRoute] Guid id,
        [FromRoute] Guid userId,
        CancellationToken ct)
    {
        try
        {
            await pointOperationsService.RemoveStaffAsync(id, userId, GetCurrentUserId(), GetCurrentUserRole(), ct);
            return NoContent();
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
        catch (UnauthorizedAccessException) { return Forbid(); }
    }

    // Инвентарь (приём / сортировка / выдача)

    [HttpPost("{id:guid}/inventory/accept")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<InventoryOperationDto>> AcceptInventory(
        [FromRoute] Guid id,
        [FromBody] InventoryOperationRequest request,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.RecordInventoryOperationAsync(
                id, GetCurrentUserId(), GetCurrentUserRole(), InventoryOperationType.Received, request, ct));
    }

    [HttpPost("{id:guid}/inventory/sort")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<InventoryOperationDto>> SortInventory(
        [FromRoute] Guid id,
        [FromBody] InventoryOperationRequest request,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.RecordInventoryOperationAsync(
                id, GetCurrentUserId(), GetCurrentUserRole(), InventoryOperationType.Sorted, request, ct));
    }

    [HttpPost("{id:guid}/inventory/issue")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<InventoryOperationDto>> IssueInventory(
        [FromRoute] Guid id,
        [FromBody] InventoryOperationRequest request,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.RecordInventoryOperationAsync(
                id, GetCurrentUserId(), GetCurrentUserRole(), InventoryOperationType.Issued, request, ct));
    }

    [HttpGet("{id:guid}/inventory/operations")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<List<InventoryOperationDto>>> GetInventoryOperations(
        [FromRoute] Guid id,
        [FromQuery] InventoryOperationType? operationType,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.GetInventoryOperationsAsync(
                id, GetCurrentUserId(), GetCurrentUserRole(), operationType, ct));
    }

    // Смены волонтёров

    [HttpGet("{id:guid}/shifts")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<List<VolunteerShiftDto>>> GetPointShifts(
        [FromRoute] Guid id,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] ShiftStatus? status,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.GetPointShiftsAsync(id, from, to, status, ct));
    }

    [HttpGet("my-shifts")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<List<VolunteerShiftDto>>> GetMyShifts(CancellationToken ct)
    {
        var shifts = await pointOperationsService.GetMyShiftsAsync(GetCurrentUserId(), ct);
        return Ok(shifts);
    }

    [HttpPost("{id:guid}/shifts")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<VolunteerShiftDto>> CreateShift(
        [FromRoute] Guid id,
        [FromBody] CreateShiftRequest request,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.CreateShiftAsync(id, GetCurrentUserId(), GetCurrentUserRole(), request, ct));
    }

    [HttpPost("{id:guid}/shifts/{shiftId:guid}/signup")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<VolunteerShiftDto>> SignUpForShift(
        [FromRoute] Guid id,
        [FromRoute] Guid shiftId,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.SignUpForShiftAsync(id, shiftId, GetCurrentUserId(), GetCurrentUserRole(), ct));
    }

    [HttpPost("{id:guid}/shifts/{shiftId:guid}/cancel-signup")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<VolunteerShiftDto>> CancelShiftSignUp(
        [FromRoute] Guid id,
        [FromRoute] Guid shiftId,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.CancelShiftSignUpAsync(id, shiftId, GetCurrentUserId(), ct));
    }

    [HttpPatch("{id:guid}/shifts/{shiftId:guid}/status")]
    [Authorize(Roles = "Organizer,Volunteer,Admin")]
    public async Task<ActionResult<VolunteerShiftDto>> UpdateShiftStatus(
        [FromRoute] Guid id,
        [FromRoute] Guid shiftId,
        [FromBody] UpdateShiftStatusRequest request,
        CancellationToken ct)
    {
        return await ExecuteAsync(() =>
            pointOperationsService.UpdateShiftStatusAsync(
                id, shiftId, GetCurrentUserId(), GetCurrentUserRole(), request.Status, ct));
    }

    private Guid GetCurrentUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private UserRole GetCurrentUserRole()
    {
        var roleClaim = User.FindFirstValue(ClaimTypes.Role);
        return Enum.TryParse<UserRole>(roleClaim, ignoreCase: true, out var role)
            ? role
            : UserRole.User;
    }

    private async Task<ActionResult<T>> ExecuteAsync<T>(Func<Task<T>> action)
    {
        try
        {
            var result = await action();
            return Ok(result);
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (ArgumentException ex) { return BadRequest(ex.Message); }
        catch (InvalidOperationException ex) { return Conflict(ex.Message); }
    }
}