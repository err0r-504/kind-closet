using System.ComponentModel.DataAnnotations;

namespace kind_closet.Models.Options;

public sealed class JwtOptions
{
    public const string SectionName = "JwtSettings";

    [Required, MinLength(32)]
    public string Secret { get; init; } = string.Empty;

    [Required]
    public string Issuer { get; init; } = string.Empty;

    [Required]
    public string Audience { get; init; } = string.Empty;

    [Range(1, 1440)]
    public int AccessTokenExpirationMinutes { get; init; } = 15;

    [Range(1, 365)]
    public int RefreshTokenExpirationDays { get; init; } = 7;
}