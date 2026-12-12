using kind_closet.Models.Enums;

namespace kind_closet.Models.DTOs;

// Модерация

public record RequestChangesDto(string Comment);

public record ResolveComplaintRequest(
    string Decision, // "Resolved" или "Dismissed"
    string? ResolutionComment,
    bool CancelListing = false);

public record ComplaintItemDto(
    Guid Id,
    Guid? ListingId,
    string? ListingTitle,
    ListingStatus? ListingStatus,
    Guid ReporterId,
    string? ReporterName,
    string Reason,
    string Status,
    Guid? ModeratorId,
    string? ResolutionComment,
    DateTime CreatedAt,
    DateTime? ResolvedAt);

// Категории

public record AdminCategoryDto(
    int Id,
    string Name,
    string Slug,
    int? ParentId,
    decimal DefaultWeightKg,
    decimal Co2PerKgFactor);

public record UpsertCategoryRequest(
    string Name,
    string Slug,
    int? ParentId = null,
    decimal DefaultWeightKg = 0m,
    decimal Co2PerKgFactor = 0m);

// Статьи

public record AdminArticleDto(
    Guid Id,
    string Title,
    string Slug,
    string ContentMarkdown,
    string CategoryTag,
    bool IsPublished,
    DateTime PublishedAt);

public record UpsertArticleRequest(
    string Title,
    string Slug,
    string ContentMarkdown,
    string CategoryTag = "",
    bool IsPublished = false,
    DateTime? PublishedAt = null);

// Пользователи и роли

public record AdminUserItemDto(
    Guid Id,
    string Name,
    string? Email,
    string? Phone,
    string City,
    UserRole Role,
    bool IsEmailConfirmed,
    bool IsDeleted,
    int PointsBalance,
    decimal Rating,
    DateTime CreatedAt);

public record ChangeUserRoleRequest(UserRole Role);

// Журнал аудита

public record AuditLogDto(
    Guid Id,
    Guid? UserId,
    string Action,
    string EntityName,
    string EntityId,
    string ChangesJson,
    string? IpAddress,
    DateTime CreatedAt);

// Базовая аналитика

public record AnalyticsSummaryDto(
    int TotalUsers,
    int ActiveUsers,
    Dictionary<string, int> UsersByRole,
    int TotalListings,
    Dictionary<string, int> ListingsByStatus,
    int TotalTransfers,
    int CompletedTransfers,
    int PendingComplaints,
    int ActiveExchangePoints,
    int TotalInventoryOperations,
    decimal TotalReceivedWeightKg,
    int TotalReceivedItemsCount,
    int OpenVolunteerShifts,
    int TotalAwardedPoints,
    int NewUsersLastPeriod,
    int NewListingsLastPeriod,
    int CompletedTransfersLastPeriod,
    int PeriodDays);