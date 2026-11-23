using System.Text.Json;
using kind_closet.Services.Interfaces;
using StackExchange.Redis;

namespace kind_closet.Services.Implementations;

public class RedisEventPublisher(IConnectionMultiplexer redis) : IRedisEventPublisher
{
    public const string ChannelName = "kind-closet:listing-status";

    public async Task PublishStatusChangedAsync(ListingStatusChangedEvent evt)
    {
        var subscriber = redis.GetSubscriber();
        var payload = JsonSerializer.Serialize(evt);
        await subscriber.PublishAsync(RedisChannel.Literal(ChannelName), payload);
    }
}