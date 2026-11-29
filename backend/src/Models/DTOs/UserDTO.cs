using kind_closet.Models.Enums;

namespace kind_closet.Models.DTOs;

// Users
public record UserProfileDto(
    Guid Id, string Name, string? Email, string? Phone, string City, string? AvatarObjectKey,
    UserRole Role, int PointsBalance, decimal Rating, decimal SavedKgTotal, decimal SavedCo2Total);

public record UpdateProfileRequest(string? Name, string? City, string? AvatarObjectKey);

public record PublicUserDto(Guid Id, string Name, string City, string? AvatarObjectKey, decimal Rating);

public record PagedResult<T>(
    List<T> Items,
    int Page,
    int PageSize,
    int TotalCount);

public record UserListingItemDto(
    Guid Id,
    string Title,
    PostType PostType,
    ItemCondition Condition,
    ExchangeFormat ExchangeFormat,
    int PointsPrice,
    string City,
    ListingStatus Status,
    int ViewsCount,
    string? MainThumbnailKey,
    DateTime CreatedAt,
    DateTime ExpiresAt);

public record UserTransferItemDto(
    Guid Id,
    Guid ListingId,
    string ListingTitle,
    Guid GiverId,
    Guid ReceiverId,
    Guid? ExchangePointId,
    string RoleInTransfer, // "Giver" или "Receiver"
    TransferStatus Status,
    bool GiverConfirmed,
    bool ReceiverConfirmed,
    int AwardedPoints,
    DateTime CreatedAt,
    DateTime? CompletedAt);

public record PointTransactionDto(
    Guid Id,
    int Amount,
    PointTransactionType Type,
    string Description,
    Guid? TransferId,
    DateTime CreatedAt);