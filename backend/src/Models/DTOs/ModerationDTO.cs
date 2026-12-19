using kind_closet.Models.Enums;

namespace kind_closet.Models.DTOs;

public record ModerationListingDto(
    Guid Id,
    string Title,
    PostType PostType,
    ItemCondition Condition,
    ExchangeFormat ExchangeFormat,
    int PointsPrice,
    string City,
    ListingStatus Status,
    string? ThumbnailUrl,
    DateTime CreatedAt,
    Guid AuthorId,
    string AuthorName,
    string? ModerationComment
);