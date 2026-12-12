using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Entities;

public class Review
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TransferId { get; set; }
    public Guid AuthorId { get; set; }
    public Guid TargetUserId { get; set; }
    
    [Range(1, 5)]
    public int Rating { get; set; }
    
    [MaxLength(1000)]
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Transfer Transfer { get; set; } = null!;
    public User Author { get; set; } = null!;
    public User TargetUser { get; set; } = null!;
}

public class Complaint
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ReporterId { get; set; }
    public Guid? ListingId { get; set; }
    
    [Required, MaxLength(1000)]
    public string Reason { get; set; } = string.Empty;
    
    [Required, MaxLength(50)]
    public string Status { get; set; } = "Pending"; // Pending, Resolved, Rejected
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User Reporter { get; set; } = null!;
    public Listing? Listing { get; set; }
    
    public Guid? ModeratorId { get; set; }

    [MaxLength(1000)]
    public string? ResolutionComment { get; set; }

    public DateTime? ResolvedAt { get; set; }

    public User? Moderator { get; set; }
}