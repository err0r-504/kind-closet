using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Services.Interfaces;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Moq;

namespace kind_closet.Tests.Controllers;

public class AuthControllerTests
{
    private readonly Mock<IJwtTokenService> _jwtMock = new();
    private readonly Mock<IRefreshTokenService> _refreshMock = new();
    private readonly IConfiguration _config;

    public AuthControllerTests()
    {
        _jwtMock.Setup(s => s.GenerateAccessToken(It.IsAny<User>())).Returns("fake-access-token");
        _jwtMock.Setup(s => s.GenerateRefreshToken()).Returns("fake-refresh-token");

        _config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:ExpiryMinutes"] = "60",
                ["JwtSettings:RefreshExpiryDays"] = "30"
            })
            .Build();
    }

    [Fact]
    public async Task Register_NewEmail_SavesUserAndRefreshToken()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var controller = new AuthController(db, _jwtMock.Object, _refreshMock.Object, _config);

        var request = new RegisterRequest("Test@Example.com", "StrongPass123!", "Родион", "Москва");
        var result = await controller.Register(request, CancellationToken.None);

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var response = Assert.IsType<AuthTokensResponse>(okResult.Value);
        Assert.Equal("fake-access-token", response.AccessToken);
        Assert.Equal("fake-refresh-token", response.RefreshToken);

        var savedUser = Assert.Single(db.Users);
        Assert.Equal("test@example.com", savedUser.Email);

        _refreshMock.Verify(
            r => r.SaveTokenAsync(savedUser.Id, "fake-refresh-token", It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsConflict()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        db.Users.Add(new User { Id = Guid.NewGuid(), Email = "dup@test.ru", Name = "User", City = "СПб" });
        await db.SaveChangesAsync();

        var controller = new AuthController(db, _jwtMock.Object, _refreshMock.Object, _config);
        var result = await controller.Register(
            new RegisterRequest("dup@test.ru", "Pass123!", "User2", "СПб"),
            CancellationToken.None);

        Assert.IsType<ConflictObjectResult>(result.Result);
        _refreshMock.Verify(
            r => r.SaveTokenAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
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

        var controller = new AuthController(db, _jwtMock.Object, _refreshMock.Object, _config);
        var result = await controller.Login(new LoginRequest("user@test.ru", "WrongPass!"), CancellationToken.None);

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
    }

    [Fact]
    public async Task Refresh_ValidToken_RotatesAndReturnsNewTokens()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var user = new User { Id = Guid.NewGuid(), Email = "user@test.ru", Name = "Иван", City = "Москва" };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        _refreshMock
            .Setup(r => r.ValidateAndConsumeTokenAsync("old-refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(user.Id);
        _jwtMock.Setup(s => s.GenerateAccessToken(user)).Returns("new-access-token");
        _jwtMock.Setup(s => s.GenerateRefreshToken()).Returns("new-refresh-token");

        var controller = new AuthController(db, _jwtMock.Object, _refreshMock.Object, _config);
        var result = await controller.Refresh(new RefreshTokenRequest("old-refresh-token"), CancellationToken.None);

        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var response = Assert.IsType<AuthTokensResponse>(okResult.Value);
        Assert.Equal("new-access-token", response.AccessToken);
        Assert.Equal("new-refresh-token", response.RefreshToken);

        _refreshMock.Verify(
            r => r.SaveTokenAsync(user.Id, "new-refresh-token", It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Refresh_InvalidOrExpiredToken_ReturnsUnauthorized()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        _refreshMock
            .Setup(r => r.ValidateAndConsumeTokenAsync("expired-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync((Guid?)null);

        var controller = new AuthController(db, _jwtMock.Object, _refreshMock.Object, _config);
        var result = await controller.Refresh(new RefreshTokenRequest("expired-token"), CancellationToken.None);

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
        _refreshMock.Verify(
            r => r.SaveTokenAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task Logout_AuthorizedUser_RevokesTokenAndReturnsNoContent()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();

        var controller = new AuthController(db, _jwtMock.Object, _refreshMock.Object, _config);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.Logout(new RefreshTokenRequest("active-refresh-token"), CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        _refreshMock.Verify(
            r => r.RevokeTokenAsync("active-refresh-token", userId, It.IsAny<CancellationToken>()),
            Times.Once);
    }
}