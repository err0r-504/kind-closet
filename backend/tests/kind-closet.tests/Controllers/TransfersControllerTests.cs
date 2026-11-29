using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;
using Moq;

namespace kind_closet.Tests.Controllers;

public class TransfersControllerTests
{
    private readonly Mock<ITransferService> _serviceMock = new();

    [Fact]
    public async Task GetTransfer_ExistingId_ReturnsTransferDto()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            AuthorId = Guid.NewGuid(),
            Title = "Свитер",
            Description = "Шерсть",
            City = "Москва"
        };
        var transfer = new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = listing.Id,
            Listing = listing,
            GiverId = listing.AuthorId,
            ReceiverId = Guid.NewGuid(),
            Status = TransferStatus.Agreed
        };
        db.Listings.Add(listing);
        db.Transfers.Add(transfer);
        await db.SaveChangesAsync();

        var controller = new TransfersController(db, _serviceMock.Object);
        TestHelper.AttachUser(controller, transfer.GiverId);

        var result = await controller.GetTransfer(transfer.Id, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        var dto = Assert.IsType<TransferDto>(ok.Value);
        Assert.Equal(transfer.Id, dto.Id);
    }
    
    [Fact]
    public async Task GetTransfer_NotParticipant_ReturnsForbid()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var transfer = new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = Guid.NewGuid(),
            GiverId = Guid.NewGuid(),
            ReceiverId = Guid.NewGuid(),
            Status = TransferStatus.Agreed
        };
        db.Transfers.Add(transfer);
        await db.SaveChangesAsync();

        var controller = new TransfersController(db, _serviceMock.Object);
        TestHelper.AttachUser(controller, Guid.NewGuid()); // Посторонний пользователь

        var result = await controller.GetTransfer(transfer.Id, CancellationToken.None);

        Assert.IsType<ForbidResult>(result);
    }

    [Fact]
    public async Task LeaveReview_DuplicateReview_ReturnsConflict()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var giverId = Guid.NewGuid();
        var receiverId = Guid.NewGuid();
        var transfer = new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = Guid.NewGuid(),
            GiverId = giverId,
            ReceiverId = receiverId,
            Status = TransferStatus.Completed
        };
        db.Transfers.Add(transfer);
        db.Set<Review>().Add(new Review
        {
            Id = Guid.NewGuid(),
            TransferId = transfer.Id,
            AuthorId = receiverId,
            TargetUserId = giverId,
            Rating = 5,
            Comment = "Первый отзыв"
        });
        await db.SaveChangesAsync();

        var controller = new TransfersController(db, _serviceMock.Object);
        TestHelper.AttachUser(controller, receiverId);

        var result = await controller.LeaveReview(
            transfer.Id,
            new TransfersController.ReviewRequest(4, "Повторный отзыв"),
            CancellationToken.None);

        Assert.IsType<ConflictObjectResult>(result);
    }

    [Fact]
    public async Task LeaveReview_CompletedTransferByParticipant_SavesReview()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var giverId = Guid.NewGuid();
        var receiverId = Guid.NewGuid();
        var transfer = new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = Guid.NewGuid(),
            GiverId = giverId,
            ReceiverId = receiverId,
            Status = TransferStatus.Completed
        };
        db.Transfers.Add(transfer);
        await db.SaveChangesAsync();

        var controller = new TransfersController(db, _serviceMock.Object);
        TestHelper.AttachUser(controller, receiverId);

        var result = await controller.LeaveReview(
            transfer.Id,
            new TransfersController.ReviewRequest(5, "Всё отлично"),
            CancellationToken.None);

        Assert.IsType<OkResult>(result);
        var review = Assert.Single(db.Set<Review>());
        Assert.Equal(receiverId, review.AuthorId);
        Assert.Equal(giverId, review.TargetUserId);
        Assert.Equal(5, review.Rating);
    }

    [Fact]
    public async Task LeaveReview_NotCompletedTransfer_ReturnsBadRequest()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var giverId = Guid.NewGuid();
        var transfer = new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = Guid.NewGuid(),
            GiverId = giverId,
            ReceiverId = Guid.NewGuid(),
            Status = TransferStatus.Agreed
        };
        db.Transfers.Add(transfer);
        await db.SaveChangesAsync();

        var controller = new TransfersController(db, _serviceMock.Object);
        TestHelper.AttachUser(controller, giverId);

        var result = await controller.LeaveReview(
            transfer.Id,
            new TransfersController.ReviewRequest(5, "Рано"),
            CancellationToken.None);

        Assert.IsType<BadRequestObjectResult>(result);
        Assert.Empty(db.Set<Review>());
    }
    
    [Fact]
    public async Task LeaveReview_RatingOutOfRange_ReturnsBadRequest()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var giverId = Guid.NewGuid();
        var receiverId = Guid.NewGuid();
        var transfer = new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = Guid.NewGuid(),
            GiverId = giverId,
            ReceiverId = receiverId,
            Status = TransferStatus.Completed
        };
        db.Transfers.Add(transfer);
        await db.SaveChangesAsync();

        var controller = new TransfersController(db, _serviceMock.Object);
        TestHelper.AttachUser(controller, receiverId);

        var result = await controller.LeaveReview(
            transfer.Id,
            new TransfersController.ReviewRequest(6, "Слишком много звёзд"),
            CancellationToken.None);

        Assert.IsType<BadRequestObjectResult>(result);
        Assert.Empty(db.Set<Review>());
    }

    [Fact]
    public async Task LeaveReview_ValidReviews_RecalculatesTargetUserAverageRating()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var giver = new User { Id = Guid.NewGuid(), Name = "Отдающий", City = "Москва", Rating = 5.0m };
        var receiver1Id = Guid.NewGuid();
        var receiver2Id = Guid.NewGuid();

        var transfer1 = new Transfer { Id = Guid.NewGuid(), ListingId = Guid.NewGuid(), GiverId = giver.Id, ReceiverId = receiver1Id, Status = TransferStatus.Completed };
        var transfer2 = new Transfer { Id = Guid.NewGuid(), ListingId = Guid.NewGuid(), GiverId = giver.Id, ReceiverId = receiver2Id, Status = TransferStatus.Completed };

        db.Users.Add(giver);
        db.Transfers.AddRange(transfer1, transfer2);
        // Уже существующий отзыв на 4 звезды по первой сделке
        db.Set<Review>().Add(new Review
        {
            Id = Guid.NewGuid(),
            TransferId = transfer1.Id,
            AuthorId = receiver1Id,
            TargetUserId = giver.Id,
            Rating = 4,
            Comment = "Хорошо"
        });
        await db.SaveChangesAsync();

        var controller = new TransfersController(db, _serviceMock.Object);
        TestHelper.AttachUser(controller, receiver2Id);

        // Второй отзыв на 5 звёзд -> средний рейтинг должен стать 4.50
        var result = await controller.LeaveReview(
            transfer2.Id,
            new TransfersController.ReviewRequest(5, "Отлично"),
            CancellationToken.None);

        Assert.IsType<OkResult>(result);
        var updatedGiver = await db.Users.FindAsync(giver.Id);
        Assert.Equal(4.50m, updatedGiver!.Rating);
    }
}