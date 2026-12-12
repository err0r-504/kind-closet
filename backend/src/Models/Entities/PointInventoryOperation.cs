using System.ComponentModel.DataAnnotations;
using kind_closet.Models.Enums;

namespace kind_closet.Models.Entities;

public class PointInventoryOperation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ExchangePointId { get; set; }
    public Guid OperatorId { get; set; }
    public Guid? ClientUserId { get; set; }
    public int CategoryId { get; set; }

    public InventoryOperationType OperationType { get; set; }
    public decimal WeightKg { get; set; }
    public int ItemsCount { get; set; }
    public int AwardedPoints { get; set; }

    [MaxLength(500)]
    public string? Comment { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ExchangePoint ExchangePoint { get; set; } = null!;
    public User Operator { get; set; } = null!;
    public User? ClientUser { get; set; }
    public Category Category { get; set; } = null!;
}