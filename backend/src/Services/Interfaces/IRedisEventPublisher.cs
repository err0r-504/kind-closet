using kind_closet.Models.Enums;

namespace kind_closet.Services.Interfaces;

public record ListingStatusChangedEvent(
    Guid ListingId,
    Guid? TransferId,
    ListingStatus OldStatus,
    ListingStatus NewStatus,
    Guid GiverId,
    Guid? ReceiverId,
    DateTime OccurredAt);

public interface IRedisEventPublisher
{
    Task PublishStatusChangedAsync(ListingStatusChangedEvent evt);
}