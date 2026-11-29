using System.Security.Claims;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(
    AppDbContext db,
    IJwtTokenService jwtService,
    IRefreshTokenService refreshTokenService,
    IConfiguration config) : ControllerBase
{
    private int AccessTokenExpiryMinutes =>
        config.GetValue<int?>("JwtSettings:ExpiryMinutes")
        ?? config.GetValue<int?>("JwtSettings:AccessTokenExpirationMinutes")
        ?? 60;

    [HttpPost("register")]
    public async Task<ActionResult<AuthTokensResponse>> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        var input = request.EmailOrPhone.Trim().ToLower();
        var isEmail = input.Contains('@');

        string? email = isEmail ? input : null;
        string? phone = !isEmail ? new string(input.Where(c => char.IsDigit(c) || c == '+').ToArray()) : null;

        var userExists = await db.Users.AnyAsync(u =>
            (isEmail && u.Email == input) || (!isEmail && u.Phone == phone), ct);

        if (userExists) return Conflict("Пользователь уже существует.");

        var user = new User
        {
            Email = email,
            Phone = phone,
            Name = request.Name,
            City = request.City,
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(request.Password)
        };

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        return Ok(await IssueTokensAsync(user, ct));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthTokensResponse>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var input = request.EmailOrPhone.Trim().ToLower();
        var isEmail = input.Contains('@');

        User? user;

        if (isEmail)
        {
            user = await db.Users.FirstOrDefaultAsync(u => u.Email == input, ct);
        }
        else
        {
            var normalizedPhone = new string(input.Where(c => char.IsDigit(c) || c == '+').ToArray());
            user = await db.Users.FirstOrDefaultAsync(u => u.Phone == normalizedPhone, ct);
        }
        
        if (user is null || user.IsDeleted || user.PasswordHash is null || !BCrypt.Net.BCrypt.EnhancedVerify(request.Password, user.PasswordHash))
            return Unauthorized("Неверный логин или пароль.");

        return Ok(await IssueTokensAsync(user, ct));
    }

    [HttpPost("oauth/{provider}")]
    public ActionResult<AuthTokensResponse> OAuthLogin(
        [FromRoute] OAuthProvider provider,
        [FromBody] OAuthLoginRequest request)
    {
        if (provider is not (OAuthProvider.Vk or OAuthProvider.Yandex))
            return BadRequest("Поддерживаются только провайдеры VK и Яндекс.");

        // TODO: Обмен кода на токен провайдера, поиск/создание User, выдача JWT
        return StatusCode(StatusCodes.Status501NotImplemented, "OAuth-авторизация ещё не реализована.");
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<AuthTokensResponse>> Refresh([FromBody] RefreshTokenRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.RefreshToken))
            return BadRequest("Refresh-токен обязателен.");

        var userId = await refreshTokenService.ValidateAndConsumeTokenAsync(request.RefreshToken, ct);
        if (userId is null)
            return Unauthorized("Недействительный или истёкший refresh-токен.");

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value, ct);
        if (user is null || user.IsDeleted)
            return NotFound("Пользователь не найден.");

        return Ok(await IssueTokensAsync(user, ct));
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout([FromBody] RefreshTokenRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        if (!string.IsNullOrWhiteSpace(request.RefreshToken))
        {
            await refreshTokenService.RevokeTokenAsync(request.RefreshToken, userId, ct);
        }

        return NoContent();
    }

    private async Task<AuthTokensResponse> IssueTokensAsync(User user, CancellationToken ct)
    {
        var accessToken = jwtService.GenerateAccessToken(user);
        var refreshToken = jwtService.GenerateRefreshToken();

        await refreshTokenService.SaveTokenAsync(user.Id, refreshToken, ct);

        return new AuthTokensResponse(
            accessToken,
            refreshToken,
            DateTime.UtcNow.AddMinutes(AccessTokenExpiryMinutes));
    }
}