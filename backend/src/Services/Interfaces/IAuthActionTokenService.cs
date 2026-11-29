namespace kind_closet.Services.Interfaces;

public record EmailChangePayload(Guid UserId, string NewEmail);

public interface IAuthActionTokenService
{
    Task<string> CreateEmailConfirmationTokenAsync(Guid userId, CancellationToken ct = default);
    Task<Guid?> ConsumeEmailConfirmationTokenAsync(string token, CancellationToken ct = default);

    Task<string> CreatePasswordResetTokenAsync(Guid userId, CancellationToken ct = default);
    Task<Guid?> ConsumePasswordResetTokenAsync(string token, CancellationToken ct = default);

    Task<string> CreateEmailChangeTokenAsync(Guid userId, string newEmail, CancellationToken ct = default);
    Task<EmailChangePayload?> ConsumeEmailChangeTokenAsync(string token, CancellationToken ct = default);
}