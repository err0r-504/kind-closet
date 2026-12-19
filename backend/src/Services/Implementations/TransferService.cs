using System.Data;
using kind_closet.Data;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Models.Options;
using kind_closet.Services.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace kind_closet.Services.Implementations;

public class TransferService(
    AppDbContext db,
    IRedisEventPublisher eventPublisher,
    IOptions<PointsOptions> pointsOptions) : ITransferService
{
    private readonly PointsOptions _points = pointsOptions.Value;

    public async Task<Transfer> ReserveListingAsync(
        Guid listingId,
        Guid currentUserId,
        Guid? exchangePointId,
        CancellationToken ct)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        var (transfer, statusEvent) = await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = db.Database.IsRelational()
                ? await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct)
                : null;

            var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == listingId, ct)
                ?? throw new KeyNotFoundException("Объявление не найдено.");

            if (listing.AuthorId == currentUserId)
                throw new ArgumentException("Нельзя откликнуться на собственное объявление.");

            var oldStatus = listing.Status;
            var fsm = new ListingStateMachine(listing.Status);
            listing.Status = fsm.Fire(ListingTrigger.Reserve);

            var isGiving = listing.PostType is PostType.Give or PostType.Lend;
            var created = new Transfer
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

            db.Transfers.Add(created);
            await db.SaveChangesAsync(ct);

            if (transaction is not null)
                await transaction.CommitAsync(ct);

            var evt = new ListingStatusChangedEvent(
                listing.Id, created.Id, oldStatus, listing.Status,
                created.GiverId, created.ReceiverId, DateTime.UtcNow);

            return (created, evt);
        });

        await eventPublisher.PublishStatusChangedAsync(statusEvent);
        return transfer;
    }

    public async Task<Transfer> ConfirmTransferAsync(Guid transferId, Guid currentUserId, CancellationToken ct)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        var (transfer, statusEvent) = await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = db.Database.IsRelational()
                ? await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct)
                : null;

            var entity = await db.Transfers
                             .Include(t => t.Listing)
                             .Include(t => t.Giver)
                             .Include(t => t.Receiver)
                             .FirstOrDefaultAsync(t => t.Id == transferId, ct)
                         ?? throw new KeyNotFoundException("Передача не найдена.");

            if (entity.Status is TransferStatus.Completed or TransferStatus.Cancelled)
                throw new InvalidOperationException("Сделка уже завершена или отменена.");

            if (currentUserId != entity.GiverId && currentUserId != entity.ReceiverId)
                throw new UnauthorizedAccessException("Вы не являетесь участником этой передачи.");

            var willGiverConfirm = entity.GiverConfirmed || currentUserId == entity.GiverId;
            var willReceiverConfirm = entity.ReceiverConfirmed || currentUserId == entity.ReceiverId;

            var listing = entity.Listing;
            var oldStatus = listing.Status;
            var fsm = new ListingStateMachine(listing.Status);

            if (willGiverConfirm && willReceiverConfirm)
            {
                var points = listing.ExchangeFormat == ExchangeFormat.Points
                    ? listing.PointsPrice
                    : _points.FreeTransferBonus;

                if (listing.ExchangeFormat == ExchangeFormat.Points && points > 0)
                {
                    if (entity.Receiver.PointsBalance < points)
                        throw new InvalidOperationException("Недостаточно баллов у получателя для завершения передачи.");
                }

                listing.Status = fsm.Fire(ListingTrigger.Complete);

                entity.GiverConfirmed = true;
                entity.ReceiverConfirmed = true;
                entity.Status = TransferStatus.Completed;
                entity.CompletedAt = DateTime.UtcNow;
                entity.AwardedPoints = points;

                if (points > 0)
                {
                    entity.Giver.PointsBalance += points;

                    db.PointTransactions.Add(new PointTransaction
                    {
                        Id = Guid.NewGuid(),
                        UserId = entity.GiverId,
                        TransferId = entity.Id,
                        Amount = points,
                        Type = PointTransactionType.TransferReward,
                        Description = $"Начисление за передачу вещи «{listing.Title}»",
                        CreatedAt = entity.CompletedAt.Value
                    });
                }

                if (listing.ExchangeFormat == ExchangeFormat.Points && points > 0)
                {
                    entity.Receiver.PointsBalance -= points;

                    db.PointTransactions.Add(new PointTransaction
                    {
                        Id = Guid.NewGuid(),
                        UserId = entity.ReceiverId,
                        TransferId = entity.Id,
                        Amount = -points,
                        Type = PointTransactionType.TransferPayment,
                        Description = $"Списание за получение вещи «{listing.Title}»",
                        CreatedAt = entity.CompletedAt.Value
                    });
                }

                // Расчёт эко-метрик по коэффициентам категории (для MVP количество = 1)
                var category = await db.Categories
                    .AsNoTracking()
                    .FirstOrDefaultAsync(c => c.Id == listing.CategoryId, ct);

                var weightKg = category?.DefaultWeightKg ?? 0m;
                var co2Factor = category?.Co2PerKgFactor ?? 0m;
                var co2Kg = Math.Round(weightKg * co2Factor, 2, MidpointRounding.AwayFromZero);

                entity.CalculatedWeightKg = weightKg;
                entity.CalculatedCo2Kg = co2Kg;
                entity.Giver.SavedKgTotal += weightKg;
                entity.Giver.SavedCo2Total += co2Kg;
            }
            else
            {
                entity.GiverConfirmed = willGiverConfirm;
                entity.ReceiverConfirmed = willReceiverConfirm;

                if (listing.Status == ListingStatus.Reserved)
                {
                    listing.Status = fsm.Fire(ListingTrigger.MarkTransferred);
                    entity.Status = TransferStatus.Transferred;
                }
            }

            await db.SaveChangesAsync(ct);

            if (transaction is not null)
                await transaction.CommitAsync(ct);

            var evt = oldStatus != listing.Status
                ? new ListingStatusChangedEvent(
                    listing.Id, entity.Id, oldStatus, listing.Status,
                    entity.GiverId, entity.ReceiverId, DateTime.UtcNow)
                : null;

            return (entity, evt);
        });

        if (statusEvent is not null)
            await eventPublisher.PublishStatusChangedAsync(statusEvent);

        return transfer;
    }

    public async Task<Transfer> CancelTransferAsync(Guid transferId, Guid currentUserId, CancellationToken ct)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        var (transfer, statusEvent) = await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = db.Database.IsRelational()
                ? await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct)
                : null;

            var entity = await db.Transfers
                .Include(t => t.Listing)
                .FirstOrDefaultAsync(t => t.Id == transferId, ct)
                ?? throw new KeyNotFoundException("Передача не найдена.");

            if (currentUserId != entity.GiverId && currentUserId != entity.ReceiverId)
                throw new UnauthorizedAccessException("Нет прав на отмену этой передачи.");

            if (entity.Status is TransferStatus.Completed or TransferStatus.Cancelled)
                throw new InvalidOperationException("Завершённую или уже отменённую передачу нельзя отменить.");

            var listing = entity.Listing;
            var oldStatus = listing.Status;
            var fsm = new ListingStateMachine(listing.Status);

            listing.Status = fsm.Fire(ListingTrigger.CancelReservation);
            entity.Status = TransferStatus.Cancelled;

            await db.SaveChangesAsync(ct);

            if (transaction is not null)
                await transaction.CommitAsync(ct);

            var evt = new ListingStatusChangedEvent(
                listing.Id, entity.Id, oldStatus, listing.Status,
                entity.GiverId, entity.ReceiverId, DateTime.UtcNow);

            return (entity, evt);
        });

        await eventPublisher.PublishStatusChangedAsync(statusEvent);
        return transfer;
    }
}