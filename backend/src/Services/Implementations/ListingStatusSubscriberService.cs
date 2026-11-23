using System.Text.Json;
using kind_closet.Hubs;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.SignalR;
using StackExchange.Redis;

namespace kind_closet.Services.Implementations;

public class ListingStatusSubscriberService(
    IConnectionMultiplexer redis,
    IHubContext<ChatHub> hubContext,
    ILogger<ListingStatusSubscriberService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var subscriber = redis.GetSubscriber();

        await subscriber.SubscribeAsync(RedisChannel.Literal(RedisEventPublisher.ChannelName), async (_, value) =>
        {
            try
            {
                if (value.IsNullOrEmpty) return;

                var evt = JsonSerializer.Deserialize<ListingStatusChangedEvent>(value!);
                if (evt is null) return;

                logger.LogInformation(
                    "Смена статуса объявления {ListingId}: {Old} -> {New}",
                    evt.ListingId, evt.OldStatus, evt.NewStatus);

                var targetUsers = new List<string> { evt.GiverId.ToString() };
                if (evt.ReceiverId.HasValue)
                    targetUsers.Add(evt.ReceiverId.Value.ToString());

                await hubContext.Clients.Users(targetUsers)
                    .SendAsync("TransferStatusChanged", evt, stoppingToken);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Ошибка обработки события смены статуса объявления из Redis");
            }
        });

        await Task.Delay(Timeout.Infinite, stoppingToken);
    }
}