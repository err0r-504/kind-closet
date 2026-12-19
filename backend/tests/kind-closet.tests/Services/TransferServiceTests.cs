using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Models.Options;
using kind_closet.Services.Implementations;
using kind_closet.Services.Interfaces;
using kind_closet.Tests.Helpers;
using Microsoft.Extensions.Options;
using Moq;

namespace kind_closet.Tests.Services;

public class TransferServiceTests
{
    private readonly Mock<IRedisEventPublisher> _pubMock = new();

    private static IOptions<PointsOptions> DefaultPointsOptions(int freeBonus = 10) =>
        Options.Create(new PointsOptions { FreeTransferBonus = freeBonus });

    [Fact]
    public async Task FullTransferFlow_TwoSidedConfirmation_CompletesCalculatesEcoAndPublishesEvents()
    {
        await using var db = TestHelper.CreateInMemoryDb();

        var category = new Category
        {
            Id = 1,
            Name = "Куртки и пуховики",
            Slug = "jackets",
            DefaultWeightKg = 1.20m,
            Co2PerKgFactor = 15.5m
        };
        var giver = new User { Id = Guid.NewGuid(), Name = "Отдающий", City = "Москва", PointsBalance = 0 };
        var receiver = new User { Id = Guid.NewGuid(), Name = "Получатель", City = "Москва", PointsBalance = 50 };
        db.Categories.Add(category);
        db.Users.AddRange(giver, receiver);

        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = giver.Id,
            CategoryId = category.Id,
            Title = "Зимняя куртка",
            Description = "Отличное состояние",
            City = "Москва",
            PostType = PostType.Give,
            ExchangeFormat = ExchangeFormat.Free,
            Status = ListingStatus.Published
        };
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var service = new TransferService(db, _pubMock.Object, DefaultPointsOptions());

        // Бронирование (Published -> Reserved)
        var transfer = await service.ReserveListingAsync(listing.Id, receiver.Id, null, CancellationToken.None);
        Assert.Equal(ListingStatus.Reserved, listing.Status);
        Assert.Equal(TransferStatus.Agreed, transfer.Status);
        Assert.Equal(giver.Id, transfer.GiverId);
        Assert.Equal(receiver.Id, transfer.ReceiverId);

        // Первое подтверждение (Reserved -> Transferred)
        await service.ConfirmTransferAsync(transfer.Id, giver.Id, CancellationToken.None);
        Assert.Equal(ListingStatus.Transferred, listing.Status);
        Assert.Equal(TransferStatus.Transferred, transfer.Status);
        Assert.True(transfer.GiverConfirmed);
        Assert.False(transfer.ReceiverConfirmed);

        // Второе подтверждение (Transferred -> Completed)
        await service.ConfirmTransferAsync(transfer.Id, receiver.Id, CancellationToken.None);
        Assert.Equal(ListingStatus.Completed, listing.Status);
        Assert.Equal(TransferStatus.Completed, transfer.Status);
        Assert.NotNull(transfer.CompletedAt);

        // Проверка баллов и транзакции
        Assert.Equal(10, transfer.AwardedPoints);
        Assert.Equal(10, giver.PointsBalance);
        var tx = Assert.Single(db.PointTransactions);
        Assert.Equal(giver.Id, tx.UserId);
        Assert.Equal(10, tx.Amount);
        Assert.Equal(PointTransactionType.TransferReward, tx.Type);

        // Проверка эко-метрик (1.20 кг * 15.5 = 18.60 кг CO2)
        Assert.Equal(1.20m, transfer.CalculatedWeightKg);
        Assert.Equal(18.60m, transfer.CalculatedCo2Kg);
        Assert.Equal(1.20m, giver.SavedKgTotal);
        Assert.Equal(18.60m, giver.SavedCo2Total);

        _pubMock.Verify(
            p => p.PublishStatusChangedAsync(It.IsAny<ListingStatusChangedEvent>()),
            Times.Exactly(3));
    }

    [Fact]
    public async Task ConfirmTransfer_PointsExchangeWithSufficientBalance_TransfersPointsBetweenUsers()
    {
        await using var db = TestHelper.CreateInMemoryDb();

        var category = new Category { Id = 1, Name = "Обувь", Slug = "shoes", DefaultWeightKg = 0.90m, Co2PerKgFactor = 13.0m };
        var giver = new User { Id = Guid.NewGuid(), Name = "Отдающий", City = "Москва", PointsBalance = 20 };
        var receiver = new User { Id = Guid.NewGuid(), Name = "Получатель", City = "Москва", PointsBalance = 50 };
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = giver.Id,
            CategoryId = category.Id,
            Title = "Кроссовки",
            Description = "Отличные",
            City = "Москва",
            PostType = PostType.Give,
            ExchangeFormat = ExchangeFormat.Points,
            PointsPrice = 30,
            Status = ListingStatus.Published
        };
        db.Categories.Add(category);
        db.Users.AddRange(giver, receiver);
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var service = new TransferService(db, _pubMock.Object, DefaultPointsOptions());
        var transfer = await service.ReserveListingAsync(listing.Id, receiver.Id, null, CancellationToken.None);

        await service.ConfirmTransferAsync(transfer.Id, giver.Id, CancellationToken.None);
        await service.ConfirmTransferAsync(transfer.Id, receiver.Id, CancellationToken.None);

        Assert.Equal(TransferStatus.Completed, transfer.Status);
        Assert.Equal(50, giver.PointsBalance);
        Assert.Equal(20, receiver.PointsBalance);
        Assert.Equal(2, db.PointTransactions.Count());
        Assert.Equal(0.90m, transfer.CalculatedWeightKg);
        Assert.Equal(11.70m, transfer.CalculatedCo2Kg);
    }

    [Fact]
    public async Task ConfirmTransfer_PointsExchangeWithInsufficientBalance_ThrowsAndDoesNotComplete()
    {
        await using var db = TestHelper.CreateInMemoryDb();

        var giver = new User { Id = Guid.NewGuid(), Name = "Отдающий", City = "Москва", PointsBalance = 0 };
        var receiver = new User { Id = Guid.NewGuid(), Name = "Получатель", City = "Москва", PointsBalance = 15 };
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = giver.Id,
            Title = "Пальто за баллы",
            Description = "Новое",
            City = "Москва",
            PostType = PostType.Give,
            ExchangeFormat = ExchangeFormat.Points,
            PointsPrice = 40,
            Status = ListingStatus.Published
        };
        db.Users.AddRange(giver, receiver);
        db.Listings.Add(listing);
        await db.SaveChangesAsync();

        var service = new TransferService(db, _pubMock.Object, DefaultPointsOptions());
        var transfer = await service.ReserveListingAsync(listing.Id, receiver.Id, null, CancellationToken.None);
        await service.ConfirmTransferAsync(transfer.Id, giver.Id, CancellationToken.None);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.ConfirmTransferAsync(transfer.Id, receiver.Id, CancellationToken.None));

        Assert.Equal(TransferStatus.Transferred, transfer.Status);
        Assert.Equal(ListingStatus.Transferred, listing.Status);
        Assert.False(transfer.ReceiverConfirmed);
        Assert.Equal(0, giver.PointsBalance);
        Assert.Equal(15, receiver.PointsBalance);
        Assert.Empty(db.PointTransactions);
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

        var service = new TransferService(db, _pubMock.Object, DefaultPointsOptions());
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

        var service = new TransferService(db, _pubMock.Object, DefaultPointsOptions());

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

        var service = new TransferService(db, _pubMock.Object, DefaultPointsOptions());
        var transfer = await service.ReserveListingAsync(listing.Id, receiverId, null, CancellationToken.None);

        await service.CancelTransferAsync(transfer.Id, receiverId, CancellationToken.None);

        Assert.Equal(ListingStatus.Published, listing.Status);
        Assert.Equal(TransferStatus.Cancelled, transfer.Status);
        _pubMock.Verify(
            p => p.PublishStatusChangedAsync(It.Is<ListingStatusChangedEvent>(e => e.NewStatus == ListingStatus.Published)),
            Times.Once);
    }
}