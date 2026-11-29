using kind_closet.Controllers;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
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
    private readonly Mock<IEmailService> _emailMock = new();
    private readonly Mock<IAuthActionTokenService> _actionTokenMock = new();
    private readonly Mock<IVkOAuthService> _vkOAuthMock = new();
    
    private AuthController CreateController(AppDbContext db) =>
        new(db, _jwtMock.Object, _refreshMock.Object, _emailMock.Object, _actionTokenMock.Object, _vkOAuthMock.Object, _config);

    public AuthControllerTests()
    {
        _jwtMock.Setup(s => s.GenerateAccessToken(It.IsAny<User>())).Returns("fake-access-token");
        _jwtMock.Setup(s => s.GenerateRefreshToken()).Returns("fake-refresh-token");
        _actionTokenMock
            .Setup(s => s.CreateEmailConfirmationTokenAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync("fake-email-confirm-token");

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
        var controller = CreateController(db);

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
        
        _actionTokenMock.Verify(
            a => a.CreateEmailConfirmationTokenAsync(savedUser.Id, It.IsAny<CancellationToken>()),
            Times.Once);

        _emailMock.Verify(
            e => e.SendAsync(
                "test@example.com",
                It.IsAny<string>(),
                It.Is<string>(body => body.Contains("fake-email-confirm-token")),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsConflict()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        db.Users.Add(new User { Id = Guid.NewGuid(), Email = "dup@test.ru", Name = "User", City = "СПб" });
        await db.SaveChangesAsync();

        var controller = CreateController(db);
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

        var controller = CreateController(db);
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

        var controller = CreateController(db);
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

        var controller = CreateController(db);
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

        var controller = CreateController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.Logout(new RefreshTokenRequest("active-refresh-token"), CancellationToken.None);

        Assert.IsType<NoContentResult>(result);
        _refreshMock.Verify(
            r => r.RevokeTokenAsync("active-refresh-token", userId, It.IsAny<CancellationToken>()),
            Times.Once);
    }
    
    [Fact]
    public async Task ConfirmEmail_ValidToken_SetsIsEmailConfirmedTrue()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var user = new User { Id = Guid.NewGuid(), Email = "a@test.ru", Name = "Анна", City = "Москва", IsEmailConfirmed = false };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        _actionTokenMock.Setup(s => s.ConsumeEmailConfirmationTokenAsync("valid-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(user.Id);

        var controller = CreateController(db);
        var result = await controller.ConfirmEmail(new ConfirmEmailRequest("valid-token"), CancellationToken.None);

        Assert.IsType<OkObjectResult>(result);
        Assert.True((await db.Users.FindAsync(user.Id))!.IsEmailConfirmed);
    }

    [Fact]
    public async Task PasswordReset_RequestAndConfirm_UpdatesPasswordHash()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "reset@test.ru",
            Name = "Иван",
            City = "Москва",
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword("OldPassword1!")
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        _actionTokenMock.Setup(s => s.CreatePasswordResetTokenAsync(user.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync("reset-token");
        _actionTokenMock.Setup(s => s.ConsumePasswordResetTokenAsync("reset-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(user.Id);

        var controller = CreateController(db);

        var reqResult = await controller.RequestPasswordReset(new RequestPasswordResetRequest("reset@test.ru"), CancellationToken.None);
        Assert.IsType<OkObjectResult>(reqResult);
        _emailMock.Verify(e => e.SendAsync("reset@test.ru", It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Once);

        var confirmResult = await controller.ConfirmPasswordReset(
            new ConfirmPasswordResetRequest("reset-token", "NewStrongPass2!"), CancellationToken.None);

        Assert.IsType<OkObjectResult>(confirmResult);
        var updated = await db.Users.FindAsync(user.Id);
        Assert.True(BCrypt.Net.BCrypt.EnhancedVerify("NewStrongPass2!", updated!.PasswordHash));
    }

    [Fact]
    public async Task ChangeEmail_ConfirmValidToken_UpdatesAndConfirmsEmail()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var user = new User { Id = Guid.NewGuid(), Email = "old@test.ru", Name = "Олег", City = "Казань", IsEmailConfirmed = true };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        _actionTokenMock.Setup(s => s.ConsumeEmailChangeTokenAsync("change-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new EmailChangePayload(user.Id, "new@test.ru"));

        var controller = CreateController(db);
        var result = await controller.ConfirmEmailChange(new ConfirmEmailChangeRequest("change-token"), CancellationToken.None);

        Assert.IsType<OkObjectResult>(result);
        var updated = await db.Users.FindAsync(user.Id);
        Assert.Equal("new@test.ru", updated!.Email);
        Assert.True(updated.IsEmailConfirmed);
    }

    [Fact]
    public async Task OAuthLogin_VkNewUser_CreatesUserAndIssuesTokens()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        _vkOAuthMock.Setup(s => s.ExchangeCodeAsync("vk-code", "http://localhost:5173/cb", "verifier", "dev1", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new VkUserInfo("987654", "Иван Иванов", "vkuser@test.ru", null));

        var controller = CreateController(db);
        var result = await controller.OAuthLogin(
            OAuthProvider.Vk,
            new OAuthLoginRequest("vk-code", "http://localhost:5173/cb", "verifier", "dev1"),
            CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.IsType<AuthTokensResponse>(ok.Value);

        var created = Assert.Single(db.Users);
        Assert.Equal(OAuthProvider.Vk, created.OAuthProvider);
        Assert.Equal("987654", created.OAuthId);
        Assert.Equal("vkuser@test.ru", created.Email);
        Assert.True(created.IsEmailConfirmed);
    }

    [Fact]
    public async Task OAuthLogin_VkExistingUser_ReusesAccountWithoutDuplicates()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        db.Users.Add(new User
        {
            Id = Guid.NewGuid(),
            Name = "Иван Иванов",
            City = "Москва",
            OAuthProvider = OAuthProvider.Vk,
            OAuthId = "987654"
        });
        await db.SaveChangesAsync();

        _vkOAuthMock.Setup(s => s.ExchangeCodeAsync("vk-code", "http://localhost:5173/cb", null, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new VkUserInfo("987654", "Иван Иванов", null, null));

        var controller = CreateController(db);
        var result = await controller.OAuthLogin(
            OAuthProvider.Vk,
            new OAuthLoginRequest("vk-code", "http://localhost:5173/cb"),
            CancellationToken.None);

        Assert.IsType<OkObjectResult>(result.Result);
        Assert.Single(db.Users);
    }
}