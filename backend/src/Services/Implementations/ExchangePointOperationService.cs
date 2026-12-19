using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Services.Implementations;

public class ExchangePointOperationsService(AppDbContext db, IS3UrlHelper s3UrlHelper) : IExchangePointOperationsService
{
    private const int PointsPerKg = 10;
    private const int MinAcceptPoints = 5;

    public async Task<ExchangePointDetailsDto> UpdatePointAsync(
        Guid pointId, Guid userId, UserRole userRole, UpdatePointRequest request, CancellationToken ct = default)
    {
        var point = await db.ExchangePoints
            .Include(p => p.PointCategories)
            .Include(p => p.Listings.Where(l => l.Status == ListingStatus.Published))
                .ThenInclude(l => l.Images)
            .FirstOrDefaultAsync(p => p.Id == pointId, ct)
            ?? throw new KeyNotFoundException("Пункт приёма не найден.");

        await EnsureManagerAccessAsync(point, userId, userRole, ct);

        if (!string.IsNullOrWhiteSpace(request.Title))
            point.Title = request.Title.Trim();

        if (!string.IsNullOrWhiteSpace(request.WorkingHoursJson))
            point.WorkingHoursJson = request.WorkingHoursJson;

        if (request.AcceptedCategoryIds is not null)
        {
            var distinctIds = request.AcceptedCategoryIds.Distinct().ToArray();

            if (distinctIds.Length > 0)
            {
                var existingCount = await db.Categories.CountAsync(c => distinctIds.Contains(c.Id), ct);
                if (existingCount != distinctIds.Length)
                    throw new ArgumentException("Одна или несколько указанных категорий не существуют.");
            }

            point.AcceptedCategoryIds = distinctIds;

            var toRemove = point.PointCategories
                .Where(pc => !distinctIds.Contains(pc.CategoryId))
                .ToList();
            db.ExchangePointCategories.RemoveRange(toRemove);

            var existingIds = point.PointCategories.Select(pc => pc.CategoryId).ToHashSet();
            foreach (var catId in distinctIds.Where(id => !existingIds.Contains(id)))
            {
                db.ExchangePointCategories.Add(new ExchangePointCategory
                {
                    ExchangePointId = point.Id,
                    CategoryId = catId
                });
            }
        }

        await db.SaveChangesAsync(ct);

        var activeListings = point.Listings
            .OrderByDescending(l => l.CreatedAt)
            .Select(l => new ListingCardDto(
                l.Id,
                l.Title,
                l.PostType,
                l.Condition,
                l.ExchangeFormat,
                l.PointsPrice,
                l.City,
                l.Status,
                s3UrlHelper.BuildPublicUrl(
                    l.Images.OrderBy(i => i.SortOrder).Select(i => i.ThumbnailObjectKey).FirstOrDefault()),
                l.CreatedAt))
            .ToList();

        return new ExchangePointDetailsDto(
            point.Id, point.OrganizerId, point.Title, point.City, point.Address,
            point.Latitude, point.Longitude, point.WorkingHoursJson, point.ContactsJson,
            point.SupportedFormats, point.AcceptedCategoryIds, point.Status,
            point.IsPartner, activeListings);
    }

    public async Task<List<PointStaffDto>> GetStaffAsync(
        Guid pointId, Guid userId, UserRole userRole, CancellationToken ct = default)
    {
        var point = await GetPointOrThrowAsync(pointId, ct);
        await EnsurePointMemberAccessAsync(point, userId, userRole, ct);

        return await db.PointStaff
            .AsNoTracking()
            .Where(ps => ps.ExchangePointId == pointId)
            .Include(ps => ps.User)
            .OrderBy(ps => ps.Role)
            .ThenBy(ps => ps.AssignedAt)
            .Select(ps => new PointStaffDto(
                ps.ExchangePointId,
                ps.UserId,
                ps.User.Name,
                ps.User.Email,
                ps.Role,
                ps.AssignedAt))
            .ToListAsync(ct);
    }

    public async Task<PointStaffDto> AssignStaffAsync(
        Guid pointId, Guid userId, UserRole userRole, AssignStaffRequest request, CancellationToken ct = default)
    {
        var point = await GetPointOrThrowAsync(pointId, ct);
        await EnsureManagerAccessAsync(point, userId, userRole, ct);

        var targetUser = await db.Users
            .FirstOrDefaultAsync(u => u.Id == request.UserId && !u.IsDeleted, ct)
            ?? throw new KeyNotFoundException("Пользователь не найден.");

        if (targetUser.Role is not (UserRole.Volunteer or UserRole.Organizer or UserRole.Admin))
            throw new ArgumentException("Назначить сотрудником пункта можно только пользователя с ролью Volunteer, Organizer или Admin.");

        var alreadyAssigned = await db.PointStaff
            .AnyAsync(ps => ps.ExchangePointId == pointId && ps.UserId == request.UserId, ct);

        if (alreadyAssigned)
            throw new InvalidOperationException("Пользователь уже привязан к этому пункту приёма.");

        var staff = new PointStaff
        {
            ExchangePointId = pointId,
            UserId = request.UserId,
            Role = request.Role,
            AssignedAt = DateTime.UtcNow
        };

        db.PointStaff.Add(staff);
        await db.SaveChangesAsync(ct);

        return new PointStaffDto(
            staff.ExchangePointId,
            staff.UserId,
            targetUser.Name,
            targetUser.Email,
            staff.Role,
            staff.AssignedAt);
    }

    public async Task RemoveStaffAsync(
        Guid pointId, Guid targetUserId, Guid userId, UserRole userRole, CancellationToken ct = default)
    {
        var point = await GetPointOrThrowAsync(pointId, ct);
        await EnsureManagerAccessAsync(point, userId, userRole, ct);

        var staff = await db.PointStaff
            .FirstOrDefaultAsync(ps => ps.ExchangePointId == pointId && ps.UserId == targetUserId, ct)
            ?? throw new KeyNotFoundException("Сотрудник не найден в списке персонала пункта.");

        db.PointStaff.Remove(staff);
        await db.SaveChangesAsync(ct);
    }

    public async Task<InventoryOperationDto> RecordInventoryOperationAsync(
        Guid pointId,
        Guid operatorId,
        UserRole operatorRole,
        InventoryOperationType operationType,
        InventoryOperationRequest request,
        CancellationToken ct = default)
    {
        if (request.WeightKg <= 0)
            throw new ArgumentException("Вес партии должен быть больше 0.");

        if (request.ItemsCount <= 0)
            throw new ArgumentException("Количество вещей должно быть больше 0.");

        var point = await db.ExchangePoints
            .Include(p => p.PointCategories)
            .FirstOrDefaultAsync(p => p.Id == pointId, ct)
            ?? throw new KeyNotFoundException("Пункт приёма не найден.");

        await EnsurePointMemberAccessAsync(point, operatorId, operatorRole, ct);

        var categoryExists = await db.Categories.AnyAsync(c => c.Id == request.CategoryId, ct);
        if (!categoryExists)
            throw new KeyNotFoundException("Указанная категория не найдена.");

        // При приёме проверяем, что пункт принимает данную категорию (если ограничения заданы)
        if (operationType == InventoryOperationType.Received)
        {
            var hasRelationalCategories = point.PointCategories.Count > 0;
            var isAccepted = hasRelationalCategories
                ? point.PointCategories.Any(pc => pc.CategoryId == request.CategoryId)
                : point.AcceptedCategoryIds.Length == 0 || point.AcceptedCategoryIds.Contains(request.CategoryId);

            if (!isAccepted)
                throw new InvalidOperationException("Данный пункт приёма не принимает вещи указанной категории.");
        }

        User? clientUser = null;
        if (request.ClientUserId.HasValue)
        {
            clientUser = await db.Users
                .FirstOrDefaultAsync(u => u.Id == request.ClientUserId.Value && !u.IsDeleted, ct)
                ?? throw new KeyNotFoundException("Пользователь-клиент не найден.");
        }

        var awardedPoints = 0;
        if (operationType == InventoryOperationType.Received && clientUser is not null)
        {
            var calculated = (int)Math.Round(request.WeightKg * PointsPerKg, MidpointRounding.AwayFromZero);
            awardedPoints = Math.Max(MinAcceptPoints, calculated);
        }

        var operation = new PointInventoryOperation
        {
            ExchangePointId = point.Id,
            OperatorId = operatorId,
            ClientUserId = clientUser?.Id,
            CategoryId = request.CategoryId,
            OperationType = operationType,
            WeightKg = request.WeightKg,
            ItemsCount = request.ItemsCount,
            AwardedPoints = awardedPoints,
            Comment = string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        db.PointInventoryOperations.Add(operation);

        if (awardedPoints > 0 && clientUser is not null)
        {
            clientUser.PointsBalance += awardedPoints;
            clientUser.SavedKgTotal += request.WeightKg;

            db.PointTransactions.Add(new PointTransaction
            {
                UserId = clientUser.Id,
                PointOperationId = operation.Id,
                Amount = awardedPoints,
                Type = PointTransactionType.InventoryBonus,
                Description = $"Сдача вещей на пункте «{point.Title}» ({request.ItemsCount} шт., {request.WeightKg:0.##} кг)",
                CreatedAt = operation.CreatedAt
            });
        }

        await db.SaveChangesAsync(ct);

        return MapOperation(operation);
    }

    public async Task<List<InventoryOperationDto>> GetInventoryOperationsAsync(
        Guid pointId, Guid userId, UserRole userRole, InventoryOperationType? operationType, CancellationToken ct = default)
    {
        var point = await GetPointOrThrowAsync(pointId, ct);
        await EnsurePointMemberAccessAsync(point, userId, userRole, ct);

        var query = db.PointInventoryOperations
            .AsNoTracking()
            .Where(op => op.ExchangePointId == pointId);

        if (operationType.HasValue)
            query = query.Where(op => op.OperationType == operationType.Value);

        return await query
            .OrderByDescending(op => op.CreatedAt)
            .Select(op => new InventoryOperationDto(
                op.Id,
                op.ExchangePointId,
                op.OperatorId,
                op.ClientUserId,
                op.CategoryId,
                op.OperationType,
                op.WeightKg,
                op.ItemsCount,
                op.AwardedPoints,
                op.Comment,
                op.CreatedAt))
            .ToListAsync(ct);
    }

    public async Task<List<VolunteerShiftDto>> GetPointShiftsAsync(
        Guid pointId, DateTime? from, DateTime? to, ShiftStatus? status, CancellationToken ct = default)
    {
        var pointExists = await db.ExchangePoints.AnyAsync(p => p.Id == pointId, ct);
        if (!pointExists)
            throw new KeyNotFoundException("Пункт приёма не найден.");

        var query = db.VolunteerShifts
            .AsNoTracking()
            .Include(s => s.ExchangePoint)
            .Include(s => s.Volunteer)
            .Where(s => s.ExchangePointId == pointId);

        if (from.HasValue)
            query = query.Where(s => s.EndsAt >= from.Value);

        if (to.HasValue)
            query = query.Where(s => s.StartsAt <= to.Value);

        if (status.HasValue)
            query = query.Where(s => s.Status == status.Value);

        return await query
            .OrderBy(s => s.StartsAt)
            .Select(s => MapShift(s))
            .ToListAsync(ct);
    }

    public async Task<List<VolunteerShiftDto>> GetMyShiftsAsync(Guid volunteerId, CancellationToken ct = default)
    {
        return await db.VolunteerShifts
            .AsNoTracking()
            .Include(s => s.ExchangePoint)
            .Include(s => s.Volunteer)
            .Where(s => s.VolunteerId == volunteerId)
            .OrderBy(s => s.StartsAt)
            .Select(s => MapShift(s))
            .ToListAsync(ct);
    }

    public async Task<VolunteerShiftDto> CreateShiftAsync(
        Guid pointId, Guid userId, UserRole userRole, CreateShiftRequest request, CancellationToken ct = default)
    {
        if (request.EndsAt <= request.StartsAt)
            throw new ArgumentException("Время окончания смены должно быть позже времени начала.");

        if (request.EndsAt <= DateTime.UtcNow)
            throw new ArgumentException("Нельзя создать смену в прошлом.");

        var point = await GetPointOrThrowAsync(pointId, ct);
        await EnsureManagerAccessAsync(point, userId, userRole, ct);

        User? volunteer = null;
        var initialStatus = ShiftStatus.Open;

        if (request.VolunteerId.HasValue)
        {
            var isBound = await IsUserBoundToPointAsync(point, request.VolunteerId.Value, ct);
            if (!isBound)
                throw new InvalidOperationException("Назначаемый волонтёр должен быть привязан к этому пункту приёма.");

            volunteer = await db.Users
                .FirstOrDefaultAsync(u => u.Id == request.VolunteerId.Value && !u.IsDeleted, ct)
                ?? throw new KeyNotFoundException("Волонтёр не найден.");

            await EnsureNoOverlappingShiftAsync(volunteer.Id, request.StartsAt, request.EndsAt, null, ct);
            initialStatus = ShiftStatus.Assigned;
        }

        var shift = new VolunteerShift
        {
            ExchangePointId = point.Id,
            VolunteerId = volunteer?.Id,
            StartsAt = request.StartsAt,
            EndsAt = request.EndsAt,
            Status = initialStatus,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        db.VolunteerShifts.Add(shift);
        await db.SaveChangesAsync(ct);

        return new VolunteerShiftDto(
            shift.Id,
            point.Id,
            point.Title,
            shift.VolunteerId,
            volunteer?.Name,
            shift.StartsAt,
            shift.EndsAt,
            shift.Status,
            shift.Notes,
            shift.CreatedAt);
    }

    public async Task<VolunteerShiftDto> SignUpForShiftAsync(
        Guid pointId, Guid shiftId, Guid volunteerId, UserRole volunteerRole, CancellationToken ct = default)
    {
        var point = await GetPointOrThrowAsync(pointId, ct);
        await EnsurePointMemberAccessAsync(point, volunteerId, volunteerRole, ct);

        var shift = await db.VolunteerShifts
            .Include(s => s.ExchangePoint)
            .FirstOrDefaultAsync(s => s.Id == shiftId && s.ExchangePointId == pointId, ct)
            ?? throw new KeyNotFoundException("Смена не найдена.");

        if (shift.Status != ShiftStatus.Open || shift.VolunteerId.HasValue)
            throw new InvalidOperationException("На эту смену уже записан волонтёр или она закрыта.");

        if (shift.EndsAt <= DateTime.UtcNow)
            throw new InvalidOperationException("Нельзя записаться на уже завершившуюся смену.");

        await EnsureNoOverlappingShiftAsync(volunteerId, shift.StartsAt, shift.EndsAt, shift.Id, ct);

        var volunteer = await db.Users
            .FirstOrDefaultAsync(u => u.Id == volunteerId && !u.IsDeleted, ct)
            ?? throw new KeyNotFoundException("Пользователь не найден.");

        shift.VolunteerId = volunteerId;
        shift.Status = ShiftStatus.Assigned;
        await db.SaveChangesAsync(ct);

        return new VolunteerShiftDto(
            shift.Id,
            shift.ExchangePointId,
            shift.ExchangePoint.Title,
            shift.VolunteerId,
            volunteer.Name,
            shift.StartsAt,
            shift.EndsAt,
            shift.Status,
            shift.Notes,
            shift.CreatedAt);
    }

    public async Task<VolunteerShiftDto> CancelShiftSignUpAsync(
        Guid pointId, Guid shiftId, Guid volunteerId, CancellationToken ct = default)
    {
        var shift = await db.VolunteerShifts
            .Include(s => s.ExchangePoint)
            .FirstOrDefaultAsync(s => s.Id == shiftId && s.ExchangePointId == pointId, ct)
            ?? throw new KeyNotFoundException("Смена не найдена.");

        if (shift.VolunteerId != volunteerId)
            throw new UnauthorizedAccessException("Вы не записаны на эту смену.");

        if (shift.Status != ShiftStatus.Assigned)
            throw new InvalidOperationException("Отменить запись можно только для назначенной смены.");

        shift.VolunteerId = null;
        shift.Status = ShiftStatus.Open;
        await db.SaveChangesAsync(ct);

        return new VolunteerShiftDto(
            shift.Id,
            shift.ExchangePointId,
            shift.ExchangePoint.Title,
            null,
            null,
            shift.StartsAt,
            shift.EndsAt,
            shift.Status,
            shift.Notes,
            shift.CreatedAt);
    }

    public async Task<VolunteerShiftDto> UpdateShiftStatusAsync(
        Guid pointId, Guid shiftId, Guid userId, UserRole userRole, ShiftStatus newStatus, CancellationToken ct = default)
    {
        if (newStatus is not (ShiftStatus.Completed or ShiftStatus.Cancelled))
            throw new ArgumentException("Через смену статуса можно установить только Completed или Cancelled.");

        var point = await GetPointOrThrowAsync(pointId, ct);
        await EnsureManagerAccessAsync(point, userId, userRole, ct);

        var shift = await db.VolunteerShifts
            .Include(s => s.ExchangePoint)
            .Include(s => s.Volunteer)
            .FirstOrDefaultAsync(s => s.Id == shiftId && s.ExchangePointId == pointId, ct)
            ?? throw new KeyNotFoundException("Смена не найдена.");

        if (shift.Status is ShiftStatus.Completed or ShiftStatus.Cancelled)
            throw new InvalidOperationException("Смена уже закрыта и не может быть изменена.");

        if (newStatus == ShiftStatus.Completed && !shift.VolunteerId.HasValue)
            throw new InvalidOperationException("Нельзя завершить смену без назначенного волонтёра.");

        shift.Status = newStatus;
        await db.SaveChangesAsync(ct);

        return MapShift(shift);
    }

    private async Task<ExchangePoint> GetPointOrThrowAsync(Guid pointId, CancellationToken ct)
    {
        return await db.ExchangePoints.FirstOrDefaultAsync(p => p.Id == pointId, ct)
               ?? throw new KeyNotFoundException("Пункт приёма не найден.");
    }

    private async Task EnsureManagerAccessAsync(
        ExchangePoint point, Guid userId, UserRole userRole, CancellationToken ct)
    {
        if (userRole == UserRole.Admin || point.OrganizerId == userId)
            return;

        var isManager = await db.PointStaff.AnyAsync(
            ps => ps.ExchangePointId == point.Id
                  && ps.UserId == userId
                  && ps.Role == PointStaffRole.Manager, ct);

        if (!isManager)
            throw new UnauthorizedAccessException("Недостаточно прав для управления этим пунктом приёма.");
    }

    private async Task EnsurePointMemberAccessAsync(
        ExchangePoint point, Guid userId, UserRole userRole, CancellationToken ct)
    {
        if (userRole == UserRole.Admin || point.OrganizerId == userId)
            return;

        var isBound = await db.PointStaff.AnyAsync(
            ps => ps.ExchangePointId == point.Id && ps.UserId == userId, ct);

        if (!isBound)
            throw new UnauthorizedAccessException("Вы не привязаны к этому пункту приёма.");
    }

    private async Task<bool> IsUserBoundToPointAsync(ExchangePoint point, Guid userId, CancellationToken ct)
    {
        if (point.OrganizerId == userId)
            return true;

        return await db.PointStaff.AnyAsync(
            ps => ps.ExchangePointId == point.Id && ps.UserId == userId, ct);
    }

    private async Task EnsureNoOverlappingShiftAsync(
        Guid volunteerId, DateTime startsAt, DateTime endsAt, Guid? excludeShiftId, CancellationToken ct)
    {
        var hasOverlap = await db.VolunteerShifts.AnyAsync(
            s => s.VolunteerId == volunteerId
                 && s.Status == ShiftStatus.Assigned
                 && (!excludeShiftId.HasValue || s.Id != excludeShiftId.Value)
                 && s.StartsAt < endsAt
                 && s.EndsAt > startsAt, ct);

        if (hasOverlap)
            throw new InvalidOperationException("У волонтёра уже есть пересекающаяся смена в это время.");
    }

    private static InventoryOperationDto MapOperation(PointInventoryOperation op) => new(
        op.Id,
        op.ExchangePointId,
        op.OperatorId,
        op.ClientUserId,
        op.CategoryId,
        op.OperationType,
        op.WeightKg,
        op.ItemsCount,
        op.AwardedPoints,
        op.Comment,
        op.CreatedAt);

    private static VolunteerShiftDto MapShift(VolunteerShift s) => new(
        s.Id,
        s.ExchangePointId,
        s.ExchangePoint.Title,
        s.VolunteerId,
        s.Volunteer?.Name,
        s.StartsAt,
        s.EndsAt,
        s.Status,
        s.Notes,
        s.CreatedAt);
}