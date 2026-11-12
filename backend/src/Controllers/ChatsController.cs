using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.Entities;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/chats")]
[Authorize]
public class ChatsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetThreads(CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var threads = await db.Set<ChatThread>()
            .Where(t => t.BuyerId == userId || t.SellerId == userId)
            .OrderByDescending(t => t.LastMessageAt)
            .ToListAsync(ct);
        return Ok(threads);
    }

    [HttpGet("{id:guid}/messages")]
    public async Task<IActionResult> GetMessages([FromRoute] Guid id, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var thread = await db.Set<ChatThread>().FirstOrDefaultAsync(t => t.Id == id, ct);
        
        if (thread == null || (thread.BuyerId != userId && thread.SellerId != userId))
            return Forbid();

        var messages = await db.Set<ChatMessage>()
            .Where(m => m.ThreadId == id)
            .OrderBy(m => m.CreatedAt)
            .ToListAsync(ct);
        return Ok(messages);
    }
}