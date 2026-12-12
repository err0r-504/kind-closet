using kind_closet.Models.Enums;

namespace kind_closet.Models.DTOs;

public record UpdatePointRequest(
    string? Title,
    string? WorkingHoursJson,
    int[]? AcceptedCategoryIds = null);

public record InventoryOperationRequest(
    int CategoryId,
    decimal WeightKg,
    int ItemsCount,
    Guid? ClientUserId,
    string? Comment = null);

public record InventoryOperationDto(
    Guid Id,
    Guid ExchangePointId,
    Guid OperatorId,
    Guid? ClientUserId,
    int CategoryId,
    InventoryOperationType OperationType,
    decimal WeightKg,
    int ItemsCount,
    int AwardedPoints,
    string? Comment,
    DateTime CreatedAt);

public record AssignStaffRequest(
    Guid UserId,
    PointStaffRole Role = PointStaffRole.Volunteer);

public record PointStaffDto(
    Guid ExchangePointId,
    Guid UserId,
    string UserName,
    string? UserEmail,
    PointStaffRole Role,
    DateTime AssignedAt);

public record CreateShiftRequest(
    DateTime StartsAt,
    DateTime EndsAt,
    Guid? VolunteerId = null,
    string? Notes = null);

public record UpdateShiftStatusRequest(ShiftStatus Status);

public record VolunteerShiftDto(
    Guid Id,
    Guid ExchangePointId,
    string ExchangePointTitle,
    Guid? VolunteerId,
    string? VolunteerName,
    DateTime StartsAt,
    DateTime EndsAt,
    ShiftStatus Status,
    string? Notes,
    DateTime CreatedAt);