using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using kind_closet.Data;
using kind_closet.Models.Entities;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace kind_closet.Hubs;

[Authorize]
public class ChatHub(AppDbContext db) : Hub
{
    // Метод отправки сообщения
    public async Task SendMessage(Guid threadId, string text, string? attachmentKey)
    {
        var senderId = Guid.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var thread = await db.Set<ChatThread>().FirstOrDefaultAsync(t => t.Id == threadId);
        
        if (thread == null || (thread.BuyerId != senderId && thread.SellerId != senderId))
            throw new HubException("Тред не найден или доступ запрещен.");

        var message = new ChatMessage
        {
            Id = Guid.NewGuid(),
            ThreadId = threadId,
            SenderId = senderId,
            Text = text,
            AttachmentKey = attachmentKey,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        db.Set<ChatMessage>().Add(message);
        thread.LastMessageAt = message.CreatedAt;
        await db.SaveChangesAsync();

        var receiverId = thread.BuyerId == senderId ? thread.SellerId : thread.BuyerId;
        
        // Отправка события ReceiveMessage получателю
        await Clients.User(receiverId.ToString()).SendAsync("ReceiveMessage", message);
    }

    // Метод отметки о прочтении
    public async Task MarkAsRead(Guid messageId)
    {
        var userId = Guid.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var message = await db.Set<ChatMessage>().Include(m => m.Thread).FirstOrDefaultAsync(m => m.Id == messageId);

        if (message != null && message.SenderId != userId)
        {
            message.IsRead = true;
            await db.SaveChangesAsync();
            // Уведомляем отправителя о статусе прочтения
            await Clients.User(message.SenderId.ToString()).SendAsync("MessageRead", messageId);
        }
    }
}