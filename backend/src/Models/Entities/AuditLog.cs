using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Entities;

public class AuditLog
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? UserId { get; set; }

    [Required, MaxLength(50)]
    public string Action { get; set; } = string.Empty; // Create, Update, Delete

    [Required, MaxLength(100)]
    public string EntityName { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string EntityId { get; set; } = string.Empty;

    public string ChangesJson { get; set; } = "{}";

    [MaxLength(64)]
    public string? IpAddress { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}