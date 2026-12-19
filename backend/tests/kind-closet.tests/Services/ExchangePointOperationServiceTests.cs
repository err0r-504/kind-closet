using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Implementations;
using kind_closet.Tests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Tests.Services;

public class ExchangePointOperationsServiceTests
{
    private static async Task<(User organizer, User volunteer, User client, ExchangePoint point, Category category)> SeedBaseAsync(AppDbContext db)
    {
        var organizer = new User { Name = "Организатор", Email = "org@test.ru", Role = UserRole.Organizer };
        var volunteer = new User { Name = "Волонтёр", Email = "vol@test.ru", Role = UserRole.Volunteer };
        var client = new User { Name = "Клиент", Email = "client@test.ru", Role = UserRole.User, PointsBalance = 20 };
        var category = new Category { Id = 1 };

        var point = new ExchangePoint
        {
            OrganizerId = organizer.Id,
            Title = "Добрый шкаф — Центр",
            City = "Москва",
            Address = "ул. Тверская, 1",
            AcceptedCategoryIds = [1]
        };

        db.Users.AddRange(organizer, volunteer, client);
        db.Categories.Add(category);
        db.ExchangePoints.Add(point);
        db.ExchangePointCategories.Add(new ExchangePointCategory { ExchangePointId = point.Id, CategoryId = 1 });
        await db.SaveChangesAsync();

        return (organizer, volunteer, client, point, category);
    }

    [Fact]
    public async Task AcceptInventory_BoundVolunteer_AwardsPointsAndCreatesTransaction()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (_, volunteer, client, point, _) = await SeedBaseAsync(db);
        db.PointStaff.Add(new PointStaff { ExchangePointId = point.Id, UserId = volunteer.Id, Role = PointStaffRole.Volunteer });
        await db.SaveChangesAsync();

        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());

        var result = await service.RecordInventoryOperationAsync(
            point.Id,
            volunteer.Id,
            UserRole.Volunteer,
            InventoryOperationType.Received,
            new InventoryOperationRequest(1, 3.5m, 4, client.Id, "Зимние куртки"));

        Assert.Equal(InventoryOperationType.Received, result.OperationType);
        Assert.Equal(35, result.AwardedPoints);

        var updatedClient = await db.Users.FirstAsync(u => u.Id == client.Id);
        Assert.Equal(55, updatedClient.PointsBalance);
        Assert.Equal(3.5m, updatedClient.SavedKgTotal);

        var tx = await db.PointTransactions.SingleAsync();
        Assert.Equal(client.Id, tx.UserId);
        Assert.Equal(result.Id, tx.PointOperationId);
        Assert.Equal(35, tx.Amount);
        Assert.Equal(PointTransactionType.InventoryBonus, tx.Type);
    }

    [Fact]
    public async Task AcceptInventory_UnboundVolunteer_ThrowsUnauthorized()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (_, volunteer, client, point, _) = await SeedBaseAsync(db);
        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.RecordInventoryOperationAsync(
                point.Id,
                volunteer.Id,
                UserRole.Volunteer,
                InventoryOperationType.Received,
                new InventoryOperationRequest(1, 2m, 2, client.Id)));
    }

    [Fact]
    public async Task AcceptInventory_UnsupportedCategory_ThrowsInvalidOperation()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (organizer, _, client, point, _) = await SeedBaseAsync(db);
        db.Categories.Add(new Category { Id = 2 });
        await db.SaveChangesAsync();

        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.RecordInventoryOperationAsync(
                point.Id,
                organizer.Id,
                UserRole.Organizer,
                InventoryOperationType.Received,
                new InventoryOperationRequest(2, 1.5m, 1, client.Id)));
    }

    [Fact]
    public async Task SortAndIssueInventory_DoesNotAwardPoints()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (organizer, _, client, point, _) = await SeedBaseAsync(db);
        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());

        var sorted = await service.RecordInventoryOperationAsync(
            point.Id, organizer.Id, UserRole.Organizer, InventoryOperationType.Sorted,
            new InventoryOperationRequest(1, 4m, 5, null, "Разложено по размерам"));

        var issued = await service.RecordInventoryOperationAsync(
            point.Id, organizer.Id, UserRole.Organizer, InventoryOperationType.Issued,
            new InventoryOperationRequest(1, 1.2m, 2, client.Id));

        Assert.Equal(0, sorted.AwardedPoints);
        Assert.Equal(0, issued.AwardedPoints);
        Assert.Empty(await db.PointTransactions.ToListAsync());
    }

    [Fact]
    public async Task UpdatePoint_SyncsAcceptedCategoriesAndRelationalTable()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (organizer, _, _, point, _) = await SeedBaseAsync(db);
        db.Categories.AddRange(new Category { Id = 2 }, new Category { Id = 3 });
        await db.SaveChangesAsync();

        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());

        var updated = await service.UpdatePointAsync(
            point.Id, organizer.Id, UserRole.Organizer,
            new UpdatePointRequest("Новое название", null, [2, 3]));

        Assert.Equal("Новое название", updated.Title);
        Assert.Equal([2, 3], updated.AcceptedCategoryIds.OrderBy(x => x).ToArray());

        var relIds = await db.ExchangePointCategories
            .Where(pc => pc.ExchangePointId == point.Id)
            .Select(pc => pc.CategoryId)
            .OrderBy(x => x)
            .ToListAsync();
        Assert.Equal([2, 3], relIds);
    }

    [Fact]
    public async Task Shifts_CreateSignUpOverlapAndCancel_WorksCorrectly()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (organizer, volunteer, _, point, _) = await SeedBaseAsync(db);
        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());

        await service.AssignStaffAsync(
            point.Id, organizer.Id, UserRole.Organizer,
            new AssignStaffRequest(volunteer.Id, PointStaffRole.Volunteer));

        var start = DateTime.UtcNow.AddDays(1);
        var shift1 = await service.CreateShiftAsync(
            point.Id, organizer.Id, UserRole.Organizer,
            new CreateShiftRequest(start, start.AddHours(4), null, "Утренняя смена"));

        var shift2 = await service.CreateShiftAsync(
            point.Id, organizer.Id, UserRole.Organizer,
            new CreateShiftRequest(start.AddHours(2), start.AddHours(6), null, "Пересекающаяся смена"));

        Assert.Equal(ShiftStatus.Open, shift1.Status);

        var signedUp = await service.SignUpForShiftAsync(point.Id, shift1.Id, volunteer.Id, UserRole.Volunteer);
        Assert.Equal(ShiftStatus.Assigned, signedUp.Status);
        Assert.Equal(volunteer.Id, signedUp.VolunteerId);

        // Пересечение по времени должно отклоняться
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.SignUpForShiftAsync(point.Id, shift2.Id, volunteer.Id, UserRole.Volunteer));

        // После отмены записи смена возвращается в Open
        var cancelled = await service.CancelShiftSignUpAsync(point.Id, shift1.Id, volunteer.Id);
        Assert.Equal(ShiftStatus.Open, cancelled.Status);
        Assert.Null(cancelled.VolunteerId);
    }

    [Fact]
    public async Task SignUpForShift_UnboundVolunteer_ThrowsUnauthorized()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (organizer, volunteer, _, point, _) = await SeedBaseAsync(db);
        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());

        var start = DateTime.UtcNow.AddDays(1);
        var shift = await service.CreateShiftAsync(
            point.Id, organizer.Id, UserRole.Organizer,
            new CreateShiftRequest(start, start.AddHours(3)));

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.SignUpForShiftAsync(point.Id, shift.Id, volunteer.Id, UserRole.Volunteer));
    }

    [Fact]
    public async Task UpdateShiftStatus_CompleteAssignedShift_Succeeds()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var (organizer, volunteer, _, point, _) = await SeedBaseAsync(db);
        db.PointStaff.Add(new PointStaff { ExchangePointId = point.Id, UserId = volunteer.Id, Role = PointStaffRole.Volunteer });
        await db.SaveChangesAsync();

        var service = new ExchangePointOperationsService(db, TestHelper.CreateS3UrlHelper());
        var start = DateTime.UtcNow.AddDays(1);
        var shift = await service.CreateShiftAsync(
            point.Id, organizer.Id, UserRole.Organizer,
            new CreateShiftRequest(start, start.AddHours(4), volunteer.Id));

        var completed = await service.UpdateShiftStatusAsync(
            point.Id, shift.Id, organizer.Id, UserRole.Organizer, ShiftStatus.Completed);

        Assert.Equal(ShiftStatus.Completed, completed.Status);
    }
}