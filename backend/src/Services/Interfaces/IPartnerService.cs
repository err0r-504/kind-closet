using kind_closet.Models.DTOs;

namespace kind_closet.Services.Interfaces;

public interface IPartnerService
{
    // Админское управление партнёрскими клиентами
    Task<List<PartnerClientDto>> GetPartnerClientsAsync(CancellationToken ct = default);
    Task<PartnerClientWithKeyDto> CreatePartnerClientAsync(CreatePartnerClientRequest request, CancellationToken ct = default);
    Task<PartnerClientWithKeyDto> RotateApiKeyAsync(Guid partnerClientId, CancellationToken ct = default);
    Task<PartnerClientDto> UpdatePartnerStatusAsync(Guid partnerClientId, bool isActive, CancellationToken ct = default);

    // Проверка API-ключа для аутентификации
    Task<PartnerIdentity?> ValidateApiKeyAsync(string rawApiKey, CancellationToken ct = default);

    // Операции партнёра с пунктами приёма
    Task<List<ExchangePointMarkerDto>> GetPartnerPointsAsync(Guid partnerClientId, CancellationToken ct = default);
    Task<PartnerBatchImportResultDto> BatchUpsertExchangePointsAsync(
        Guid partnerClientId,
        PartnerBatchImportPointsRequest request,
        CancellationToken ct = default);
}