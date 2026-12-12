using System.ComponentModel.DataAnnotations;
using kind_closet.Models.Enums;

namespace kind_closet.Models.Entities;

public class VolunteerShift
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ExchangePointId { get; set; }
    public Guid? VolunteerId { get; set; }

    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public ShiftStatus Status { get; set; } = ShiftStatus.Open;

    [MaxLength(500)]
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ExchangePoint ExchangePoint { get; set; } = null!;
    public User? Volunteer { get; set; }
}