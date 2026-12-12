using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Entities;

public class PartnerClient
{
    public Guid Id { get; set; } = Guid.NewGuid();

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    // Храним только SHA-256 хэш API-ключа
    [Required, MaxLength(64)]
    public string ApiKeyHash { get; set; } = string.Empty;

    // Префикс ключа для отображения в админке (без раскрытия секрета)
    [Required, MaxLength(20)]
    public string ApiKeyPrefix { get; set; } = string.Empty;

    // Пользователь-владелец (используется как OrganizerId для импортируемых пунктов)
    public Guid OwnerUserId { get; set; }

    [MaxLength(200)]
    public string? ContactEmail { get; set; }

    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastUsedAt { get; set; }

    public User OwnerUser { get; set; } = null!;
    public ICollection<ExchangePoint> ExchangePoints { get; set; } = new List<ExchangePoint>();
}