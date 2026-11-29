using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Implementations;
using kind_closet.Services.Interfaces;
using kind_closet.Tests.Helpers;
using Moq;

namespace kind_closet.Tests.Services;

public class TransferServiceTests
{
    private readonly Mock<IRedisEventPublisher> _pubMock = new();

    [Fact]
    public async Task FullTransferFlow_TwoSidedConfirmation_CompletesAndPublishesEvents()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        
        var giver = new User { Id = Guid.NewGuid(), Name = "Отдающий", City = "Москва", PointsBalance = 0 };
        var receiver = new User { Id = Guid.NewGuid(), Name = "Получатель", City = "Москва", PointsBalance = 50 };
        db.Users.AddRange(giver, receiver);

        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = giver.Id,
            Title = "Зимняя куртка",
            Description = "Отличное состояние",
            City = "Москва",
            PostType = PostType.Give,
            ExchangeFormat = ExchangeFormat.Free,
            Status = ListingStatus.Published
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var service = new TransferService(db, _pubMock.Object);

        // 1. Бронирование (Published -> Reserved)
        var transfer = await service.ReserveListingAsync(listing.Id, receiver.Id, null, CancellationToken.None);
        Assert.Equal(ListingStatus.Reserved, listing.Status);
        Assert.Equal(TransferStatus.Agreed, transfer.Status);
        Assert.Equal(giver.Id, transfer.GiverId);
        Assert.Equal(receiver.Id, transfer.ReceiverId);

        // 2. Первое подтверждение (Reserved -> Transferred)
        await service.ConfirmTransferAsync(transfer.Id, giver.Id, CancellationToken.None);
        Assert.Equal(ListingStatus.Transferred, listing.Status);
        Assert.Equal(TransferStatus.Transferred, transfer.Status);
        Assert.True(transfer.GiverConfirmed);
        Assert.False(transfer.ReceiverConfirmed);

        // 3. Второе подтверждение (Transferred -> Completed)
        await service.ConfirmTransferAsync(transfer.Id, receiver.Id, CancellationToken.None);
        Assert.Equal(ListingStatus.Completed, listing.Status);
        Assert.Equal(TransferStatus.Completed, transfer.Status);
        Assert.NotNull(transfer.CompletedAt);
        
        // Проверка транзакций
        var tx = Assert.Single(db.PointTransactions);
        Assert.Equal(giver.Id, tx.UserId);
        Assert.Equal(10, tx.Amount);
        Assert.Equal(PointTransactionType.TransferReward, tx.Type);

        _pubMock.Verify(
            p => p.PublishStatusChangedAsync(It.IsAny<ListingStatusChangedEvent>()),
            Times.Exactly(3));
    }

    [Fact]
    public async Task ReserveListing_SeekPostType_SwapsGiverAndReceiver()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var seekerId = Guid.NewGuid();
        var responderId = Guid.NewGuid();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = seekerId,
            Title = "Ищу детский рюкзак",
            Description = "В школу",
            City = "Москва",
            PostType = PostType.Seek,
            Status = ListingStatus.Published
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var service = new TransferService(db, _pubMock.Object);
        var transfer = await service.ReserveListingAsync(listing.Id, responderId, null, CancellationToken.None);

        Assert.Equal(responderId, transfer.GiverId);
        Assert.Equal(seekerId, transfer.ReceiverId);
    }

    [Fact]
    public async Task ReserveListing_WhenDraftOrReserved_ThrowsInvalidOperation()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = Guid.NewGuid(),
            Title = "Кроссовки",
            Description = "42 размер",
            City = "СПб",
            Status = ListingStatus.Draft
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var service = new TransferService(db, _pubMock.Object);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.ReserveListingAsync(listing.Id, Guid.NewGuid(), null, CancellationToken.None));

        _pubMock.Verify(
            p => p.PublishStatusChangedAsync(It.IsAny<ListingStatusChangedEvent>()),
            Times.Never);
    }

    [Fact]
    public async Task CancelTransfer_ReturnsListingToPublishedAndPublishesEvent()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var giverId = Guid.NewGuid();
        var receiverId = Guid.NewGuid();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = giverId,
            Title = "Пальто",
            Description = "Новое",
            City = "Москва",
            PostType = PostType.Give,
            Status = ListingStatus.Published
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var service = new TransferService(db, _pubMock.Object);
        var transfer = await service.ReserveListingAsync(listing.Id, receiverId, null, CancellationToken.None);

        await service.CancelTransferAsync(transfer.Id, receiverId, CancellationToken.None);

        Assert.Equal(ListingStatus.Published, listing.Status);
        Assert.Equal(TransferStatus.Cancelled, transfer.Status);
        _pubMock.Verify(
            p => p.PublishStatusChangedAsync(It.Is<ListingStatusChangedEvent>(e => e.NewStatus == ListingStatus.Published)),
            Times.Once);
    }
}