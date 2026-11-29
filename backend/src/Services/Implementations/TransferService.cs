using kind_closet.Data;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Services.Implementations;

public class TransferService(AppDbContext db, IRedisEventPublisher eventPublisher) : ITransferService
{
    public async Task<Transfer> ReserveListingAsync(
        Guid listingId,
        Guid currentUserId,
        Guid? exchangePointId,
        CancellationToken ct)
    {
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == listingId, ct)
            ?? throw new KeyNotFoundException("Объявление не найдено.");

        if (listing.AuthorId == currentUserId)
            throw new ArgumentException("Нельзя откликнуться на собственное объявление.");

        var oldStatus = listing.Status;
        var fsm = new ListingStateMachine(listing.Status);
        listing.Status = fsm.Fire(ListingTrigger.Reserve);

        var isGiving = listing.PostType is PostType.Give or PostType.Lend;
        var transfer = new Transfer
        {
            Id = Guid.NewGuid(),
            ListingId = listing.Id,
            GiverId = isGiving ? listing.AuthorId : currentUserId,
            ReceiverId = isGiving ? currentUserId : listing.AuthorId,
            ExchangePointId = exchangePointId ?? listing.ExchangePointId,
            Status = TransferStatus.Agreed,
            GiverConfirmed = false,
            ReceiverConfirmed = false,
            CreatedAt = DateTime.UtcNow
        };

        db.Transfers.Add(transfer);
        await db.SaveChangesAsync(ct);

        await eventPublisher.PublishStatusChangedAsync(new ListingStatusChangedEvent(
            listing.Id, transfer.Id, oldStatus, listing.Status,
            transfer.GiverId, transfer.ReceiverId, DateTime.UtcNow));

        return transfer;
    }

    public async Task<Transfer> ConfirmTransferAsync(Guid transferId, Guid currentUserId, CancellationToken ct)
    {
        var transfer = await db.Transfers
            .Include(t => t.Listing)
            .Include(t => t.Giver)
            .Include(t => t.Receiver)
            .FirstOrDefaultAsync(t => t.Id == transferId, ct)
            ?? throw new KeyNotFoundException("Передача не найдена.");

        if (transfer.Status is TransferStatus.Completed or TransferStatus.Cancelled)
            throw new InvalidOperationException("Сделка уже завершена или отменена.");

        if (currentUserId == transfer.GiverId)
            transfer.GiverConfirmed = true;
        else if (currentUserId == transfer.ReceiverId)
            transfer.ReceiverConfirmed = true;
        else
            throw new UnauthorizedAccessException("Вы не являетесь участником этой передачи.");

        var listing = transfer.Listing;
        var oldStatus = listing.Status;
        var fsm = new ListingStateMachine(listing.Status);

        if (transfer.GiverConfirmed && transfer.ReceiverConfirmed)
        {
            listing.Status = fsm.Fire(ListingTrigger.Complete);
            transfer.Status = TransferStatus.Completed;
            transfer.CompletedAt = DateTime.UtcNow;

            var points = listing.ExchangeFormat == ExchangeFormat.Points
                ? listing.PointsPrice
                : 10;

            transfer.AwardedPoints = points;

            transfer.Giver.PointsBalance += points;
            
            db.PointTransactions.Add(new PointTransaction
            {
                Id = Guid.NewGuid(),
                UserId = transfer.GiverId,
                TransferId = transfer.Id,
                Amount = points,
                Type = PointTransactionType.TransferReward,
                Description = $"Начисление за передачу вещи «{transfer.Listing.Title}»",
                CreatedAt = DateTime.UtcNow
            });

            if (transfer.Listing.ExchangeFormat == ExchangeFormat.Points && points > 0)
            {
                db.PointTransactions.Add(new PointTransaction
                {
                    Id = Guid.NewGuid(),
                    UserId = transfer.ReceiverId,
                    TransferId = transfer.Id,
                    Amount = -points,
                    Type = PointTransactionType.TransferPayment,
                    Description = $"Списание за получение вещи «{transfer.Listing.Title}»",
                    CreatedAt = DateTime.UtcNow
                });
            }

            if (listing.ExchangeFormat == ExchangeFormat.Points)
                transfer.Receiver.PointsBalance = Math.Max(0, transfer.Receiver.PointsBalance - points);

            // TODO: Подключить расчёт эко-метрик (CalculatedWeightKg, CalculatedCo2Kg, SavedKgTotal, SavedCo2Total)
            // после утверждения формулы эко-трекера
        }
        else if (listing.Status == ListingStatus.Reserved)
        {
            listing.Status = fsm.Fire(ListingTrigger.MarkTransferred);
            transfer.Status = TransferStatus.Transferred;
        }

        await db.SaveChangesAsync(ct);

        if (oldStatus != listing.Status)
        {
            await eventPublisher.PublishStatusChangedAsync(new ListingStatusChangedEvent(
                listing.Id, transfer.Id, oldStatus, listing.Status,
                transfer.GiverId, transfer.ReceiverId, DateTime.UtcNow));
        }

        return transfer;
    }

    public async Task<Transfer> CancelTransferAsync(Guid transferId, Guid currentUserId, CancellationToken ct)
    {
        var transfer = await db.Transfers
            .Include(t => t.Listing)
            .FirstOrDefaultAsync(t => t.Id == transferId, ct)
            ?? throw new KeyNotFoundException("Передача не найдена.");

        if (currentUserId != transfer.GiverId && currentUserId != transfer.ReceiverId)
            throw new UnauthorizedAccessException("Нет прав на отмену этой передачи.");

        if (transfer.Status is TransferStatus.Completed or TransferStatus.Cancelled)
            throw new InvalidOperationException("Завершённую или уже отменённую передачу нельзя отменить.");

        var listing = transfer.Listing;
        var oldStatus = listing.Status;
        var fsm = new ListingStateMachine(listing.Status);

        listing.Status = fsm.Fire(ListingTrigger.CancelReservation);
        transfer.Status = TransferStatus.Cancelled;

        await db.SaveChangesAsync(ct);

        await eventPublisher.PublishStatusChangedAsync(new ListingStatusChangedEvent(
            listing.Id, transfer.Id, oldStatus, listing.Status,
            transfer.GiverId, transfer.ReceiverId, DateTime.UtcNow));

        return transfer;
    }
}