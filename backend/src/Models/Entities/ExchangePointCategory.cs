namespace kind_closet.Models.Entities;

public class ExchangePointCategory
{
    public Guid ExchangePointId { get; set; }
    public int CategoryId { get; set; }

    public ExchangePoint ExchangePoint { get; set; } = null!;
    public Category Category { get; set; } = null!;
}