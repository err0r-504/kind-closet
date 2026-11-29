namespace kind_closet.Services.Interfaces;

public record VkUserInfo(
    string ProviderUserId,
    string Name,
    string? Email,
    string? AvatarUrl);

public interface IVkOAuthService
{
    Task<VkUserInfo> ExchangeCodeAsync(
        string code,
        string redirectUri,
        string? codeVerifier,
        string? deviceId,
        CancellationToken ct = default);
}