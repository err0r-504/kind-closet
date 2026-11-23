using System.Security.Cryptography;
using System.Text;
using kind_closet.Services.Interfaces;
using StackExchange.Redis;

namespace kind_closet.Services.Implementations;

public class RefreshTokenService(IConnectionMultiplexer redis, IConfiguration config) : IRefreshTokenService
{
    private const string KeyPrefix = "kind-closet:refresh:";

    private TimeSpan TokenTtl => TimeSpan.FromDays(
        config.GetValue<int?>("JwtSettings:RefreshExpiryDays")
        ?? config.GetValue<int?>("JwtSettings:RefreshTokenExpirationDays")
        ?? 30);

    public async Task SaveTokenAsync(Guid userId, string refreshToken, CancellationToken ct = default)
    {
        var db = redis.GetDatabase();
        var key = BuildKey(refreshToken);

        await db.StringSetAsync(key, userId.ToString(), TokenTtl);
    }

    public async Task<Guid?> ValidateAndConsumeTokenAsync(string refreshToken, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            return null;

        var db = redis.GetDatabase();
        var key = BuildKey(refreshToken);

        // Атомарно читаем и удаляем токен для одноразовой ротации
        var value = await db.StringGetDeleteAsync(key);
        if (value.IsNullOrEmpty || !Guid.TryParse(value.ToString(), out var userId))
            return null;

        return userId;
    }

    public async Task RevokeTokenAsync(string refreshToken, Guid userId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            return;

        var db = redis.GetDatabase();
        var key = BuildKey(refreshToken);

        var storedUserId = await db.StringGetAsync(key);
        if (!storedUserId.IsNullOrEmpty && storedUserId.ToString() == userId.ToString())
        {
            await db.KeyDeleteAsync(key);
        }
    }

    private static string BuildKey(string refreshToken)
    {
        var hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(refreshToken));
        return KeyPrefix + Convert.ToHexString(hashBytes).ToLowerInvariant();
    }
}