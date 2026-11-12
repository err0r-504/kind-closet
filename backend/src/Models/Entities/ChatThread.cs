using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Entities;

public class ChatThread
{
    public Guid Id { get; set; } = Guid.NewGuid();
    
    // Привязка к объявлению, по которому начат диалог
    public Guid ListingId { get; set; }
    
    public Guid BuyerId { get; set; }
    public Guid SellerId { get; set; }
    
    public DateTime LastMessageAt { get; set; } = DateTime.UtcNow;

    public Listing Listing { get; set; } = null!;
    public User Buyer { get; set; } = null!;
    public User Seller { get; set; } = null!;
    public ICollection<ChatMessage> Messages { get; set; } = new List<ChatMessage>();
}