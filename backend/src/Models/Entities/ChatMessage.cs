using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Entities;

public class ChatMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ThreadId { get; set; }
    public Guid SenderId { get; set; }
    
    [Required, MaxLength(2000)]
    public string Text { get; set; } = string.Empty;
    
    [MaxLength(512)]
    public string? AttachmentKey { get; set; }
    
    public bool IsRead { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ChatThread Thread { get; set; } = null!;
    public User Sender { get; set; } = null!;
}