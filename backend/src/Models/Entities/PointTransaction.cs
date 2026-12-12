using System.ComponentModel.DataAnnotations;
using kind_closet.Models.Enums;

namespace kind_closet.Models.Entities;

public class PointTransaction
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid? TransferId { get; set; }

    // Положительное значение — начисление, отрицательное — списание
    public int Amount { get; set; }
    public PointTransactionType Type { get; set; }

    [Required, MaxLength(300)]
    public string Description { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
    public Transfer? Transfer { get; set; }
    
    public Guid? PointOperationId { get; set; }
    public PointInventoryOperation? PointOperation { get; set; }
}