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
    IEmailService emailService,
    IAuthActionTokenService actionTokenService,
    IVkOAuthService vkOAuthService,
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
            Name = string.IsNullOrWhiteSpace(request.Name) ? "Участник" : request.Name.Trim(),
            City = string.IsNullOrWhiteSpace(request.City) ? "Не указан" : request.City.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(request.Password)
        };

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        if (user.Email is not null)
        {
            var confirmToken = await actionTokenService.CreateEmailConfirmationTokenAsync(user.Id, ct);
            await SendConfirmationEmailAsync(user.Email, confirmToken, ct);
        }
        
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
    public async Task<ActionResult<AuthTokensResponse>> OAuthLogin(
        [FromRoute] OAuthProvider provider,
        [FromBody] OAuthLoginRequest request,
        CancellationToken ct)
    {
        if (provider == OAuthProvider.Yandex)
            return StatusCode(StatusCodes.Status501NotImplemented, "Яндекс OAuth пока не подключён.");

        if (provider != OAuthProvider.Vk)
            return BadRequest("Поддерживаются только провайдеры VK и Яндекс.");

        VkUserInfo vkUser;
        try
        {
            vkUser = await vkOAuthService.ExchangeCodeAsync(
                request.Code, request.RedirectUri, request.CodeVerifier, request.DeviceId, ct);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, ex.Message);
        }

        // Ищем по связке OAuthProvider + OAuthId
        var user = await db.Users.FirstOrDefaultAsync(
            u => !u.IsDeleted && u.OAuthProvider == OAuthProvider.Vk && u.OAuthId == vkUser.ProviderUserId, ct);

        // Если не нашли, пробуем привязать существующий аккаунт по подтверждённому Email от VK
        if (user is null && vkUser.Email is not null)
        {
            user = await db.Users.FirstOrDefaultAsync(u => !u.IsDeleted && u.Email == vkUser.Email, ct);
            if (user is not null)
            {
                user.OAuthProvider = OAuthProvider.Vk;
                user.OAuthId = vkUser.ProviderUserId;
                user.IsEmailConfirmed = true;
                await db.SaveChangesAsync(ct);
            }
        }

        // Создаём нового пользователя
        if (user is null)
        {
            user = new User
            {
                Email = vkUser.Email,
                IsEmailConfirmed = vkUser.Email is not null,
                OAuthProvider = OAuthProvider.Vk,
                OAuthId = vkUser.ProviderUserId,
                Name = vkUser.Name,
                City = "Не указан"
            };
            db.Users.Add(user);
            await db.SaveChangesAsync(ct);
        }

        return Ok(await IssueTokensAsync(user, ct));
    }

    [HttpPost("confirm-email")]
    public async Task<IActionResult> ConfirmEmail([FromBody] ConfirmEmailRequest request, CancellationToken ct)
    {
        var userId = await actionTokenService.ConsumeEmailConfirmationTokenAsync(request.Token, ct);
        if (userId is null)
            return BadRequest("Недействительный или истёкший токен подтверждения.");

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value && !u.IsDeleted, ct);
        if (user is null)
            return NotFound("Пользователь не найден.");

        user.IsEmailConfirmed = true;
        await db.SaveChangesAsync(ct);
        return Ok(new { Message = "Email успешно подтверждён." });
    }

    [Authorize]
    [HttpPost("resend-confirmation")]
    public async Task<IActionResult> ResendConfirmationEmail(CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct);

        if (user is null) return NotFound();
        if (string.IsNullOrWhiteSpace(user.Email)) return BadRequest("К аккаунту не привязан Email.");
        if (user.IsEmailConfirmed) return Ok(new { Message = "Email уже подтверждён." });

        var token = await actionTokenService.CreateEmailConfirmationTokenAsync(user.Id, ct);
        await SendConfirmationEmailAsync(user.Email, token, ct);
        return Ok(new { Message = "Письмо с подтверждением отправлено." });
    }

    [HttpPost("password-reset/request")]
    public async Task<IActionResult> RequestPasswordReset([FromBody] RequestPasswordResetRequest request, CancellationToken ct)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail && !u.IsDeleted, ct);

        // Всегда возвращаем 200 OK, чтобы нельзя было перебирать зарегистрированные Email
        if (user is not null)
        {
            var token = await actionTokenService.CreatePasswordResetTokenAsync(user.Id, ct);
            var frontendUrl = config["Email:FrontendBaseUrl"] ?? "http://localhost:5173";
            var link = $"{frontendUrl}/reset-password?token={Uri.EscapeDataString(token)}";

            await emailService.SendAsync(
                normalizedEmail,
                "Сброс пароля — Добрый шкаф",
                $"<p>Для сброса пароля перейдите по ссылке (действительна 30 минут): <a href=\"{link}\">{link}</a></p><p>Токен: <code>{token}</code></p>",
                ct);
        }

        return Ok(new { Message = "Если аккаунт с таким Email существует, инструкции отправлены на почту." });
    }

    [HttpPost("password-reset/confirm")]
    public async Task<IActionResult> ConfirmPasswordReset([FromBody] ConfirmPasswordResetRequest request, CancellationToken ct)
    {
        var userId = await actionTokenService.ConsumePasswordResetTokenAsync(request.Token, ct);
        if (userId is null)
            return BadRequest("Недействительный или истёкший токен сброса пароля.");

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value && !u.IsDeleted, ct);
        if (user is null)
            return NotFound("Пользователь не найден.");

        user.PasswordHash = BCrypt.Net.BCrypt.EnhancedHashPassword(request.NewPassword);
        await db.SaveChangesAsync(ct);
        return Ok(new { Message = "Пароль успешно изменён." });
    }

    [Authorize]
    [HttpPost("change-email/request")]
    public async Task<IActionResult> RequestEmailChange([FromBody] RequestEmailChangeRequest request, CancellationToken ct)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, ct);
        if (user is null) return NotFound();

        // Для обычных аккаунтов с паролем требуем подтвердить текущий пароль
        if (user.PasswordHash is not null &&
            (string.IsNullOrWhiteSpace(request.CurrentPassword) ||
             !BCrypt.Net.BCrypt.EnhancedVerify(request.CurrentPassword, user.PasswordHash)))
        {
            return Unauthorized("Неверный текущий пароль.");
        }

        var newEmail = request.NewEmail.Trim().ToLowerInvariant();
        if (string.Equals(user.Email, newEmail, StringComparison.OrdinalIgnoreCase))
            return BadRequest("Новый Email совпадает с текущим.");

        var emailTaken = await db.Users.AnyAsync(u => u.Email == newEmail && !u.IsDeleted, ct);
        if (emailTaken)
            return Conflict("Этот Email уже используется другим аккаунтом.");

        var token = await actionTokenService.CreateEmailChangeTokenAsync(user.Id, newEmail, ct);
        var frontendUrl = config["Email:FrontendBaseUrl"] ?? "http://localhost:5173";
        var link = $"{frontendUrl}/confirm-email-change?token={Uri.EscapeDataString(token)}";

        await emailService.SendAsync(
            newEmail,
            "Подтверждение смены Email — Добрый шкаф",
            $"<p>Подтвердите привязку нового адреса (ссылка действует 30 минут): <a href=\"{link}\">{link}</a></p><p>Токен: <code>{token}</code></p>",
            ct);

        return Ok(new { Message = "Ссылка для подтверждения отправлена на новый Email." });
    }

    [HttpPost("change-email/confirm")]
    public async Task<IActionResult> ConfirmEmailChange([FromBody] ConfirmEmailChangeRequest request, CancellationToken ct)
    {
        var payload = await actionTokenService.ConsumeEmailChangeTokenAsync(request.Token, ct);
        if (payload is null)
            return BadRequest("Недействительный или истёкший токен смены Email.");

        var emailTaken = await db.Users.AnyAsync(
            u => u.Email == payload.NewEmail && u.Id != payload.UserId && !u.IsDeleted, ct);
        if (emailTaken)
            return Conflict("Этот Email уже занят.");

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == payload.UserId && !u.IsDeleted, ct);
        if (user is null)
            return NotFound("Пользователь не найден.");

        user.Email = payload.NewEmail;
        user.IsEmailConfirmed = true;
        await db.SaveChangesAsync(ct);

        return Ok(new { Message = "Email успешно обновлён и подтверждён." });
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
    
    private async Task SendConfirmationEmailAsync(string email, string token, CancellationToken ct)
    {
        var frontendUrl = config["Email:FrontendBaseUrl"] ?? "http://localhost:5173";
        var link = $"{frontendUrl}/confirm-email?token={Uri.EscapeDataString(token)}";

        await emailService.SendAsync(
            email,
            "Подтвердите Email — Добрый шкаф",
            $"<p>Добро пожаловать! Подтвердите почту по ссылке: <a href=\"{link}\">{link}</a></p><p>Токен: <code>{token}</code></p>",
            ct);
    }
}