using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Entities;

public class Favorite
{
    public Guid UserId { get; set; }
    
    [Required, MaxLength(50)]
    public string EntityType { get; set; } = string.Empty; // "Listing" или "ExchangePoint"
    
    public Guid EntityId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
}