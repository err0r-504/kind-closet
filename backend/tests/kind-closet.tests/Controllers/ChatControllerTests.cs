using kind_closet.Controllers;
using kind_closet.Models.Entities;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Tests.Controllers;

public class ChatsControllerTests
{
    [Fact]
    public async Task GetThreads_ReturnsOnlyParticipantThreadsOrderedByLastMessage()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var userId = Guid.NewGuid();
        var otherId = Guid.NewGuid();
        var stranger1 = Guid.NewGuid();
        var stranger2 = Guid.NewGuid();

        var olderThread = new ChatThread { Id = Guid.NewGuid(), ListingId = Guid.NewGuid(), BuyerId = userId, SellerId = otherId, LastMessageAt = DateTime.UtcNow.AddHours(-2) };
        var newerThread = new ChatThread { Id = Guid.NewGuid(), ListingId = Guid.NewGuid(), BuyerId = otherId, SellerId = userId, LastMessageAt = DateTime.UtcNow };
        var foreignThread = new ChatThread { Id = Guid.NewGuid(), ListingId = Guid.NewGuid(), BuyerId = stranger1, SellerId = stranger2, LastMessageAt = DateTime.UtcNow };

        db.Set<ChatThread>().AddRange(olderThread, newerThread, foreignThread);
        await db.SaveChangesAsync();

        var controller = new ChatsController(db);
        TestHelper.AttachUser(controller, userId);

        var result = await controller.GetThreads(CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        var threads = Assert.IsAssignableFrom<IEnumerable<ChatThread>>(ok.Value).ToList();
        Assert.Equal(2, threads.Count);
        Assert.Equal(newerThread.Id, threads[0].Id);
        Assert.Equal(olderThread.Id, threads[1].Id);
    }

    [Fact]
    public async Task GetMessages_ByParticipant_ReturnsMessagesOrderedChronologically()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var buyerId = Guid.NewGuid();
        var sellerId = Guid.NewGuid();
        var thread = new ChatThread { Id = Guid.NewGuid(), ListingId = Guid.NewGuid(), BuyerId = buyerId, SellerId = sellerId };

        db.Set<ChatThread>().Add(thread);
        db.Set<ChatMessage>().AddRange(
            new ChatMessage { Id = Guid.NewGuid(), ThreadId = thread.Id, SenderId = sellerId, Text = "Второе", CreatedAt = DateTime.UtcNow },
            new ChatMessage { Id = Guid.NewGuid(), ThreadId = thread.Id, SenderId = buyerId, Text = "Первое", CreatedAt = DateTime.UtcNow.AddMinutes(-5) }
        );
        await db.SaveChangesAsync();

        var controller = new ChatsController(db);
        TestHelper.AttachUser(controller, buyerId);

        var result = await controller.GetMessages(thread.Id, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        var messages = Assert.IsAssignableFrom<IEnumerable<ChatMessage>>(ok.Value).ToList();
        Assert.Equal(2, messages.Count);
        Assert.Equal("Первое", messages[0].Text);
        Assert.Equal("Второе", messages[1].Text);
    }

    [Fact]
    public async Task GetMessages_ByNonParticipant_ReturnsForbid()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var thread = new ChatThread
        {
            Id = Guid.NewGuid(),
            ListingId = Guid.NewGuid(),
            BuyerId = Guid.NewGuid(),
            SellerId = Guid.NewGuid()
        };
        db.Set<ChatThread>().Add(thread);
        await db.SaveChangesAsync();

        var controller = new ChatsController(db);
        TestHelper.AttachUser(controller, Guid.NewGuid());

        var result = await controller.GetMessages(thread.Id, CancellationToken.None);

        Assert.IsType<ForbidResult>(result);
    }
}