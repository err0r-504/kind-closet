using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Entities;

public class Article
{
    public Guid Id { get; set; } = Guid.NewGuid();
    
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;
    
    [Required, MaxLength(200)]
    public string Slug { get; set; } = string.Empty;
    
    public string ContentMarkdown { get; set; } = string.Empty;
    
    [MaxLength(100)]
    public string CategoryTag { get; set; } = string.Empty;
    
    public bool IsPublished { get; set; } = false;
    public DateTime PublishedAt { get; set; } = DateTime.UtcNow;
}