namespace kind_closet.Services.Interfaces;

public interface IRefreshTokenService
{
    Task SaveTokenAsync(Guid userId, string refreshToken, CancellationToken ct = default);
    Task<Guid?> ValidateAndConsumeTokenAsync(string refreshToken, CancellationToken ct = default);
    Task RevokeTokenAsync(string refreshToken, Guid userId, CancellationToken ct = default);
}