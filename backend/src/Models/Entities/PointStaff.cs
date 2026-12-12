using kind_closet.Models.Enums;

namespace kind_closet.Models.Entities;

public class PointStaff
{
    public Guid ExchangePointId { get; set; }
    public Guid UserId { get; set; }
    public PointStaffRole Role { get; set; } = PointStaffRole.Volunteer;
    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

    public ExchangePoint ExchangePoint { get; set; } = null!;
    public User User { get; set; } = null!;
}