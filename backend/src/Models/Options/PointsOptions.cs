using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Options;

public sealed class PointsOptions
{
    public const string SectionName = "Points";

    [Range(0, 1000)]
    public int FreeTransferBonus { get; init; } = 10;
}