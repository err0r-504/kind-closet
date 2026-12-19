using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Hubs;

[Authorize]
public class ChatHub(AppDbContext db) : Hub
{
    public async Task SendMessage(Guid threadId, string text, string? attachmentKey)
    {
        var trimmedText = text?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(trimmedText) && string.IsNullOrWhiteSpace(attachmentKey))
            throw new HubException("Сообщение не может быть пустым.");

        var senderId = Guid.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var thread = await db.Set<ChatThread>().FirstOrDefaultAsync(t => t.Id == threadId);

        if (thread is null || (thread.BuyerId != senderId && thread.SellerId != senderId))
            throw new HubException("Тред не найден или доступ запрещён.");

        var message = new ChatMessage
        {
            Id = Guid.NewGuid(),
            ThreadId = threadId,
            SenderId = senderId,
            Text = trimmedText,
            AttachmentKey = attachmentKey,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        db.Set<ChatMessage>().Add(message);
        thread.LastMessageAt = message.CreatedAt;
        await db.SaveChangesAsync();

        var receiverId = thread.BuyerId == senderId ? thread.SellerId : thread.BuyerId;

        await Clients.User(receiverId.ToString()).SendAsync("ReceiveMessage", new
        {
            message.Id,
            message.ThreadId,
            message.SenderId,
            message.Text,
            message.AttachmentKey,
            message.IsRead,
            message.CreatedAt
        });
    }

    public async Task MarkAsRead(Guid messageId)
    {
        var userId = Guid.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var message = await db.Set<ChatMessage>()
            .Include(m => m.Thread)
            .FirstOrDefaultAsync(m => m.Id == messageId);

        if (message?.Thread is null ||
            (message.Thread.BuyerId != userId && message.Thread.SellerId != userId))
        {
            throw new HubException("Сообщение не найдено или доступ запрещён.");
        }

        if (message.SenderId == userId || message.IsRead)
            return;

        message.IsRead = true;
        await db.SaveChangesAsync();

        await Clients.User(message.SenderId.ToString()).SendAsync("MessageRead", messageId);
    }
}