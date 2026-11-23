using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Tests.Controllers;

public class UsersControllerTests
{
    [Fact]
    public async Task GetMe_ExistingUser_ReturnsProfile()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User { Id = userId, Name = "Иван", Email = "ivan@test.ru", City = "Казань" });
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetMe(CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<UserProfileDto>(ok.Value);
        Assert.Equal("Иван", dto.Name);
        Assert.Equal("Казань", dto.City);
    }

    [Fact]
    public async Task UpdateMe_OnlyCityProvided_KeepsOriginalName()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        db.Users.Add(new User { Id = userId, Name = "Анна", City = "Москва" });
        await db.SaveChangesAsync();

        var controller = new UsersController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.UpdateMe(new UpdateProfileRequest(null, "Екатеринбург", null), CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<UserProfileDto>(ok.Value);
        Assert.Equal("Анна", dto.Name);
        Assert.Equal("Екатеринбург", dto.City);
    }
}