using kind_closet.Models.Enums;

namespace kind_closet.Models.DTOs;

// Запросы
public record CreateListingRequest(
    int CategoryId, Guid? ExchangePointId, string Title, string Description,
    PostType PostType, ItemCondition Condition, string? Dimensions,
    ExchangeFormat ExchangeFormat, int PointsPrice, string City,
    string? Address, double? Latitude, double? Longitude, int ExpireDays = 14);

public record UpdateListingRequest(
    string? Title, string? Description, ItemCondition? Condition,
    string? Dimensions, int? PointsPrice, string? City, string? Address,
    double? Latitude, double? Longitude);

// Ответы
public record ListingCardDto(
    Guid Id, string Title, PostType PostType, ItemCondition Condition,
    ExchangeFormat ExchangeFormat, int PointsPrice, string City,
    ListingStatus Status, string? ThumbnailUrl, DateTime CreatedAt);

public record ListingDetailsDto(
    Guid Id, string Title, string Description, int CategoryId, string CategoryName,
    PostType PostType, ItemCondition Condition, string? Dimensions,
    ExchangeFormat ExchangeFormat, int PointsPrice, string City, string? Address,
    double? Latitude, double? Longitude, Guid? ExchangePointId,
    ListingStatus Status, int ViewsCount,
    string? ModerationComment,
    Guid AuthorId, string AuthorName, decimal AuthorRating, string? AuthorAvatarUrl,
    List<ListingImageDto> Images, DateTime CreatedAt, DateTime ExpiresAt);

public record ListingImageDto(Guid Id, string OriginalUrl, string ThumbnailUrl, int SortOrder);

public record ReportRequest(string Reason);

public record ListingFilterQuery(
    string? SearchQuery = null,
    string? City = null,
    int? CategoryId = null,
    PostType[]? PostType = null,
    ExchangeFormat[]? ExchangeFormat = null,
    ItemCondition[]? Condition = null,
    int? MinPrice = null,
    int? MaxPrice = null,
    int Page = 1,
    int PageSize = 20);

// Избранное
public record AddFavoriteRequest(string EntityType, Guid EntityId);

public record FavoriteDto(
    string EntityType,
    Guid EntityId,
    string Title,
    string? ThumbnailUrl,
    DateTime CreatedAt);