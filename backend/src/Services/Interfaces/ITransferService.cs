using kind_closet.Models.Entities;

namespace kind_closet.Services.Interfaces;

public interface ITransferService
{
    Task<Transfer> ReserveListingAsync(Guid listingId, Guid currentUserId, Guid? exchangePointId, CancellationToken ct);
    Task<Transfer> ConfirmTransferAsync(Guid transferId, Guid currentUserId, CancellationToken ct);
    Task<Transfer> CancelTransferAsync(Guid transferId, Guid currentUserId, CancellationToken ct);
}