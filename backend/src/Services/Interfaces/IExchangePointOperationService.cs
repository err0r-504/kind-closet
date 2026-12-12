using kind_closet.Models.DTOs;
using kind_closet.Models.Enums;

namespace kind_closet.Services.Interfaces;

public interface IExchangePointOperationsService
{
    Task<ExchangePointDetailsDto> UpdatePointAsync(
        Guid pointId, Guid userId, UserRole userRole, UpdatePointRequest request, CancellationToken ct = default);

    // Персонал пункта
    Task<List<PointStaffDto>> GetStaffAsync(
        Guid pointId, Guid userId, UserRole userRole, CancellationToken ct = default);

    Task<PointStaffDto> AssignStaffAsync(
        Guid pointId, Guid userId, UserRole userRole, AssignStaffRequest request, CancellationToken ct = default);

    Task RemoveStaffAsync(
        Guid pointId, Guid targetUserId, Guid userId, UserRole userRole, CancellationToken ct = default);

    // Инвентарь (приём / сортировка / выдача)
    Task<InventoryOperationDto> RecordInventoryOperationAsync(
        Guid pointId, Guid operatorId, UserRole operatorRole, InventoryOperationType operationType,
        InventoryOperationRequest request, CancellationToken ct = default);

    Task<List<InventoryOperationDto>> GetInventoryOperationsAsync(
        Guid pointId, Guid userId, UserRole userRole, InventoryOperationType? operationType, CancellationToken ct = default);

    // Смены волонтёров
    Task<List<VolunteerShiftDto>> GetPointShiftsAsync(
        Guid pointId, DateTime? from, DateTime? to, ShiftStatus? status, CancellationToken ct = default);

    Task<List<VolunteerShiftDto>> GetMyShiftsAsync(
        Guid volunteerId, CancellationToken ct = default);

    Task<VolunteerShiftDto> CreateShiftAsync(
        Guid pointId, Guid userId, UserRole userRole, CreateShiftRequest request, CancellationToken ct = default);

    Task<VolunteerShiftDto> SignUpForShiftAsync(
        Guid pointId, Guid shiftId, Guid volunteerId, UserRole volunteerRole, CancellationToken ct = default);

    Task<VolunteerShiftDto> CancelShiftSignUpAsync(
        Guid pointId, Guid shiftId, Guid volunteerId, CancellationToken ct = default);

    Task<VolunteerShiftDto> UpdateShiftStatusAsync(
        Guid pointId, Guid shiftId, Guid userId, UserRole userRole, ShiftStatus newStatus, CancellationToken ct = default);
}