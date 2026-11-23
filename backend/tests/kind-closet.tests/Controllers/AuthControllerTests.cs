using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Services.Interfaces;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace kind_closet.Tests.Controllers;

public class AuthControllerTests
{
    private readonly Mock<IJwtTokenService> _jwtMock = new();

    public AuthControllerTests()
    {
        _jwtMock.Setup(s => s.GenerateAccessToken(It.IsAny<User>())).Returns("fake-access-token");
        _jwtMock.Setup(s => s.GenerateRefreshToken()).Returns("fake-refresh-token");
    }

    [Fact]
    public async Task Register_NewEmail_ReturnsOkWithTokensAndSavesUser()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var controller = new AuthController(db, _jwtMock.Object);

        var request = new RegisterRequest("Test@Example.com", "StrongPass123!", "Родион", "Москва");
        var result = await controller.Register(request, CancellationToken.None);

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var response = Assert.IsType<AuthTokensResponse>(okResult.Value);
        Assert.Equal("fake-access-token", response.AccessToken);
        Assert.Single(db.Users);
        Assert.Equal("test@example.com", db.Users.First().Email);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsConflict()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        db.Users.Add(new User { Id = Guid.NewGuid(), Email = "dup@test.ru", Name = "User", City = "СПб" });
        await db.SaveChangesAsync();

        var controller = new AuthController(db, _jwtMock.Object);
        var result = await controller.Register(new RegisterRequest("dup@test.ru", "Pass123!", "User2", "СПб"), CancellationToken.None);

        Assert.IsType<ConflictObjectResult>(result.Result);
    }

    [Fact]
    public async Task Login_InvalidPassword_ReturnsUnauthorized()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        db.Users.Add(new User
        {
            Id = Guid.NewGuid(),
            Email = "user@test.ru",
            Name = "User",
            City = "Москва",
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword("CorrectPass!")
        });
        await db.SaveChangesAsync();

        var controller = new AuthController(db, _jwtMock.Object);
        var result = await controller.Login(new LoginRequest("user@test.ru", "WrongPass!"), CancellationToken.None);

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
    }
}