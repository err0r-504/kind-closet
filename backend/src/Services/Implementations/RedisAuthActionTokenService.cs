using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using kind_closet.Services.Interfaces;
using StackExchange.Redis;

namespace kind_closet.Services.Implementations;

public class RedisAuthActionTokenService(IConnectionMultiplexer redis) : IAuthActionTokenService
{
    private const string EmailConfirmPrefix = "kind-closet:email-confirm:";
    private const string PasswordResetPrefix = "kind-closet:pwd-reset:";
    private const string EmailChangePrefix = "kind-closet:email-change:";

    private static readonly TimeSpan EmailConfirmTtl = TimeSpan.FromHours(24);
    private static readonly TimeSpan PasswordResetTtl = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan EmailChangeTtl = TimeSpan.FromMinutes(30);

    public async Task<string> CreateEmailConfirmationTokenAsync(Guid userId, CancellationToken ct = default)
    {
        var token = GenerateUrlSafeToken();
        await redis.GetDatabase().StringSetAsync(BuildKey(EmailConfirmPrefix, token), userId.ToString(), EmailConfirmTtl);
        return token;
    }

    public async Task<Guid?> ConsumeEmailConfirmationTokenAsync(string token, CancellationToken ct = default)
        => await ConsumeGuidAsync(EmailConfirmPrefix, token);

    public async Task<string> CreatePasswordResetTokenAsync(Guid userId, CancellationToken ct = default)
    {
        var token = GenerateUrlSafeToken();
        await redis.GetDatabase().StringSetAsync(BuildKey(PasswordResetPrefix, token), userId.ToString(), PasswordResetTtl);
        return token;
    }

    public async Task<Guid?> ConsumePasswordResetTokenAsync(string token, CancellationToken ct = default)
        => await ConsumeGuidAsync(PasswordResetPrefix, token);

    public async Task<string> CreateEmailChangeTokenAsync(Guid userId, string newEmail, CancellationToken ct = default)
    {
        var token = GenerateUrlSafeToken();
        var payload = JsonSerializer.Serialize(new EmailChangePayload(userId, newEmail.Trim().ToLowerInvariant()));
        await redis.GetDatabase().StringSetAsync(BuildKey(EmailChangePrefix, token), payload, EmailChangeTtl);
        return token;
    }

    public async Task<EmailChangePayload?> ConsumeEmailChangeTokenAsync(string token, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;

        var value = await redis.GetDatabase().StringGetDeleteAsync(BuildKey(EmailChangePrefix, token));
        if (value.IsNullOrEmpty) return null;

        return JsonSerializer.Deserialize<EmailChangePayload>(value!);
    }

    private async Task<Guid?> ConsumeGuidAsync(string prefix, string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;

        var value = await redis.GetDatabase().StringGetDeleteAsync(BuildKey(prefix, token));
        if (value.IsNullOrEmpty || !Guid.TryParse(value.ToString(), out var userId))
            return null;

        return userId;
    }

    private static string GenerateUrlSafeToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(32);
        return Convert.ToBase64String(bytes).Replace('+', '-').Replace('/', '_').TrimEnd('=');
    }

    private static string BuildKey(string prefix, string rawToken)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return prefix + Convert.ToHexString(hash).ToLowerInvariant();
    }
}