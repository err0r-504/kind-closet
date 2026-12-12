using kind_closet.Models.Enums;

namespace kind_closet.Models.DTOs;

// Управление партнёрами (админка)

public record CreatePartnerClientRequest(
    string Name,
    Guid OwnerUserId,
    string? ContactEmail = null);

public record UpdatePartnerStatusRequest(bool IsActive);

public record PartnerClientDto(
    Guid Id,
    string Name,
    string ApiKeyPrefix,
    Guid OwnerUserId,
    string? ContactEmail,
    bool IsActive,
    DateTime CreatedAt,
    DateTime? LastUsedAt);

public record PartnerClientWithKeyDto(
    PartnerClientDto Partner,
    string ApiKey);

public record PartnerIdentity(
    Guid PartnerClientId,
    Guid OwnerUserId,
    string Name);

// Пакетный импорт пунктов приёма (партнёрский API)

public record PartnerExchangePointItem(
    string ExternalId,
    string Title,
    string City,
    string Address,
    double Latitude,
    double Longitude,
    string? WorkingHoursJson,
    string? ContactsJson,
    ExchangeFormat[] SupportedFormats,
    int[] AcceptedCategoryIds,
    PointStatus Status = PointStatus.Active);

public record PartnerBatchImportPointsRequest(
    List<PartnerExchangePointItem> Points);

public record PartnerImportedPointDto(
    Guid Id,
    string ExternalId,
    string Title,
    string City,
    string Address,
    PointStatus Status,
    string Action); // Created или Updated

public record PartnerBatchImportResultDto(
    int TotalProcessed,
    int CreatedCount,
    int UpdatedCount,
    List<PartnerImportedPointDto> Points);