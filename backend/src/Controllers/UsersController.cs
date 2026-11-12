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
        
        if (user is null) return NotFound("Пользователь не найден.");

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
        
        if (user is null) return NotFound();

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
    
    [HttpGet("me/transfers")]
    public async Task<IActionResult> GetMyTransfers([FromQuery] TransferStatus? status, CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var query = db.Transfers.Include(t => t.Listing).Where(t => t.GiverId == userId || t.ReceiverId == userId);
        
        if (status.HasValue) query = query.Where(t => t.Status == status.Value);
        
        var transfers = await query.ToListAsync(ct);
        return Ok(transfers);
    }

    [HttpGet("me/favorites")]
    public async Task<IActionResult> GetFavorites(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var favorites = await db.Set<Favorite>().Where(f => f.UserId == userId).ToListAsync(ct);
        return Ok(favorites);
    }

    [HttpDelete("me")]
    public async Task<IActionResult> DeleteAccount(CancellationToken ct)
    {
        var userId = GetCurrentUserId();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null) return NotFound();

        // Реализация Soft Delete (анонимизация), чтобы не ломать FK в таблицах Transfers/Listings
        user.Name = "Удаленный пользователь";
        user.Email = $"deleted_{Guid.NewGuid()}@example.com";
        user.Phone = null;
        user.PasswordHash = null;
        user.AvatarObjectKey = null;
        
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private Guid GetCurrentUserId() =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? Guid.Empty.ToString());
    
}