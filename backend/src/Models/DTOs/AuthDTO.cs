using kind_closet.Models.Enums;

namespace kind_closet.Models.DTOs;

public record RegisterRequest(
    string EmailOrPhone,
    string Password,
    string? Name = null,
    string? City = null);
public record LoginRequest(string EmailOrPhone, string Password);
public record RefreshTokenRequest(string RefreshToken);
public record AuthTokensResponse(string AccessToken, string RefreshToken, DateTime ExpiresAt);
public record OAuthLoginRequest(
    string Code,
    string RedirectUri,
    string? CodeVerifier = null,
    string? DeviceId = null);
public record ConfirmEmailRequest(string Token);
public record RequestPasswordResetRequest(string Email);
public record ConfirmPasswordResetRequest(string Token, string NewPassword);
public record RequestEmailChangeRequest(string NewEmail, string? CurrentPassword);
public record ConfirmEmailChangeRequest(string Token);