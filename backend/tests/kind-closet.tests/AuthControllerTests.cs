using kind_closet.Controllers;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;

namespace kind_closet.tests;

public class AuthControllerTests
{
    private readonly DbContextOptions<AppDbContext> _dbContextOptions;

    public AuthControllerTests()
    {
        // Создаем новую БД в оперативной памяти для каждого прогона тестов, 
        // чтобы данные не пересекались между тестами
        _dbContextOptions = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task Login_WithValidEmailAndCorrectPassword_ReturnsOkWithTokens()
    {
        // 1. ARRANGE (Подготовка данных)
        var password = "SecurePassword123";
        using var db = new AppDbContext(_dbContextOptions);
        
        // Сидируем фейкового пользователя в InMemory БД
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "test@example.com",
            Name = "Тестовый Пользователь",
            City = "Москва",
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(password)
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        // Мокаем генерацию токенов
        var mockJwtService = new Mock<IJwtTokenService>();
        mockJwtService
            .Setup(s => s.GenerateAccessToken(It.IsAny<User>()))
            .Returns("mocked-access-token");
        mockJwtService
            .Setup(s => s.GenerateRefreshToken())
            .Returns("mocked-refresh-token");

        var controller = new AuthController(db, mockJwtService.Object);
        var request = new LoginRequest("test@example.com", password);

        // 2. ACT (Выполнение действия)
        var result = await controller.Login(request, CancellationToken.None);

        // 3. ASSERT (Проверка результата)
        var okResult = Assert.IsType<OkObjectResult>(result.Result); // Ожидаем статус 200 OK
        var response = Assert.IsType<AuthTokensResponse>(okResult.Value);
        
        Assert.Equal("mocked-access-token", response.AccessToken);
        Assert.Equal("mocked-refresh-token", response.RefreshToken);
    }

    [Fact]
    public async Task Login_WithWrongPassword_ReturnsUnauthorized()
    {
        // 1. ARRANGE
        using var db = new AppDbContext(_dbContextOptions);
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "test@example.com",
            Name = "Тестовый Пользователь",
            City = "Москва",
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword("CorrectPassword123")
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var mockJwtService = new Mock<IJwtTokenService>(); // Настройка не нужна, до генерации токена код не дойдет
        var controller = new AuthController(db, mockJwtService.Object);
        
        var request = new LoginRequest("test@example.com", "WrongPassword456");

        // 2. ACT
        var result = await controller.Login(request, CancellationToken.None);

        // 3. ASSERT
        var unauthorizedResult = Assert.IsType<UnauthorizedObjectResult>(result.Result); // Ожидаем 401
        Assert.Equal("Неверный логин или пароль.", unauthorizedResult.Value);
    }
}