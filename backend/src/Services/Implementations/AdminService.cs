using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Services.Implementations;

public class AdminService(AppDbContext db) : IAdminService
{
    // Категории

    public async Task<List<AdminCategoryDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        return await db.Categories
            .AsNoTracking()
            .OrderBy(c => c.ParentId)
            .ThenBy(c => c.Id)
            .Select(c => new AdminCategoryDto(
                c.Id, c.Name, c.Slug, c.ParentId, c.DefaultWeightKg, c.Co2PerKgFactor))
            .ToListAsync(ct);
    }

    public async Task<AdminCategoryDto> CreateCategoryAsync(UpsertCategoryRequest request, CancellationToken ct = default)
    {
        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();

        if (await db.Categories.AnyAsync(c => c.Slug == normalizedSlug, ct))
            throw new InvalidOperationException($"Категория со slug '{normalizedSlug}' уже существует.");

        if (request.ParentId.HasValue)
        {
            var parentExists = await db.Categories.AnyAsync(c => c.Id == request.ParentId.Value, ct);
            if (!parentExists)
                throw new KeyNotFoundException("Родительская категория не найдена.");
        }

        var category = new Category
        {
            Name = request.Name.Trim(),
            Slug = normalizedSlug,
            ParentId = request.ParentId,
            DefaultWeightKg = request.DefaultWeightKg,
            Co2PerKgFactor = request.Co2PerKgFactor
        };

        db.Categories.Add(category);
        await db.SaveChangesAsync(ct);

        return new AdminCategoryDto(
            category.Id, category.Name, category.Slug, category.ParentId,
            category.DefaultWeightKg, category.Co2PerKgFactor);
    }

    public async Task<AdminCategoryDto> UpdateCategoryAsync(int id, UpsertCategoryRequest request, CancellationToken ct = default)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new KeyNotFoundException("Категория не найдена.");

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();

        if (await db.Categories.AnyAsync(c => c.Id != id && c.Slug == normalizedSlug, ct))
            throw new InvalidOperationException($"Категория со slug '{normalizedSlug}' уже существует.");

        if (request.ParentId.HasValue)
        {
            if (request.ParentId.Value == id)
                throw new ArgumentException("Категория не может быть родителем сама себе.");

            var parentExists = await db.Categories.AnyAsync(c => c.Id == request.ParentId.Value, ct);
            if (!parentExists)
                throw new KeyNotFoundException("Родительская категория не найдена.");
        }

        category.Name = request.Name.Trim();
        category.Slug = normalizedSlug;
        category.ParentId = request.ParentId;
        category.DefaultWeightKg = request.DefaultWeightKg;
        category.Co2PerKgFactor = request.Co2PerKgFactor;

        await db.SaveChangesAsync(ct);

        return new AdminCategoryDto(
            category.Id, category.Name, category.Slug, category.ParentId,
            category.DefaultWeightKg, category.Co2PerKgFactor);
    }

    public async Task DeleteCategoryAsync(int id, CancellationToken ct = default)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new KeyNotFoundException("Категория не найдена.");

        if (await db.Categories.AnyAsync(c => c.ParentId == id, ct))
            throw new InvalidOperationException("Нельзя удалить категорию, у которой есть дочерние категории.");

        if (await db.Listings.AnyAsync(l => l.CategoryId == id, ct))
            throw new InvalidOperationException("Нельзя удалить категорию, к которой привязаны объявления.");

        if (await db.PointInventoryOperations.AnyAsync(op => op.CategoryId == id, ct))
            throw new InvalidOperationException("Нельзя удалить категорию, используемую в операциях пунктов приёма.");

        db.Categories.Remove(category);
        await db.SaveChangesAsync(ct);
    }

    // Статьи

    public async Task<PagedResult<AdminArticleDto>> GetArticlesAsync(
        bool? isPublished, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Articles.AsNoTracking();

        if (isPublished.HasValue)
            query = query.Where(a => a.IsPublished == isPublished.Value);

        var total = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(a => a.PublishedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new AdminArticleDto(
                a.Id, a.Title, a.Slug, a.ContentMarkdown,
                a.CategoryTag, a.IsPublished, a.PublishedAt))
            .ToListAsync(ct);

        return new PagedResult<AdminArticleDto>(items, page, pageSize, total);
    }

    public async Task<AdminArticleDto> CreateArticleAsync(UpsertArticleRequest request, CancellationToken ct = default)
    {
        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();

        if (await db.Articles.AnyAsync(a => a.Slug == normalizedSlug, ct))
            throw new InvalidOperationException($"Статья со slug '{normalizedSlug}' уже существует.");

        var article = new Article
        {
            Title = request.Title.Trim(),
            Slug = normalizedSlug,
            ContentMarkdown = request.ContentMarkdown.Trim(),
            CategoryTag = request.CategoryTag.Trim(),
            IsPublished = request.IsPublished,
            PublishedAt = request.PublishedAt ?? DateTime.UtcNow
        };

        db.Articles.Add(article);
        await db.SaveChangesAsync(ct);

        return new AdminArticleDto(
            article.Id, article.Title, article.Slug, article.ContentMarkdown,
            article.CategoryTag, article.IsPublished, article.PublishedAt);
    }

    public async Task<AdminArticleDto> UpdateArticleAsync(Guid id, UpsertArticleRequest request, CancellationToken ct = default)
    {
        var article = await db.Articles.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new KeyNotFoundException("Статья не найдена.");

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();

        if (await db.Articles.AnyAsync(a => a.Id != id && a.Slug == normalizedSlug, ct))
            throw new InvalidOperationException($"Статья со slug '{normalizedSlug}' уже существует.");

        var publishingNow = !article.IsPublished && request.IsPublished;

        article.Title = request.Title.Trim();
        article.Slug = normalizedSlug;
        article.ContentMarkdown = request.ContentMarkdown.Trim();
        article.CategoryTag = request.CategoryTag.Trim();
        article.IsPublished = request.IsPublished;

        if (request.PublishedAt.HasValue)
            article.PublishedAt = request.PublishedAt.Value;
        else if (publishingNow)
            article.PublishedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);

        return new AdminArticleDto(
            article.Id, article.Title, article.Slug, article.ContentMarkdown,
            article.CategoryTag, article.IsPublished, article.PublishedAt);
    }

    public async Task DeleteArticleAsync(Guid id, CancellationToken ct = default)
    {
        var article = await db.Articles.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new KeyNotFoundException("Статья не найдена.");

        db.Articles.Remove(article);
        await db.SaveChangesAsync(ct);
    }

    // Пользователи и роли

    public async Task<PagedResult<AdminUserItemDto>> GetUsersAsync(
        UserRole? role, string? search, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Users.IgnoreQueryFilters().AsNoTracking();

        if (role.HasValue)
            query = query.Where(u => u.Role == role.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u =>
                u.Name.ToLower().Contains(term) ||
                (u.Email != null && u.Email.ToLower().Contains(term)) ||
                (u.Phone != null && u.Phone.Contains(term)));
        }

        var total = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new AdminUserItemDto(
                u.Id, u.Name, u.Email, u.Phone, u.City, u.Role,
                u.IsEmailConfirmed, u.IsDeleted, u.PointsBalance, u.Rating, u.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<AdminUserItemDto>(items, page, pageSize, total);
    }

    public async Task<AdminUserItemDto> ChangeUserRoleAsync(
        Guid targetUserId, UserRole newRole, Guid actorAdminId, CancellationToken ct = default)
    {
        if (!Enum.IsDefined(newRole))
            throw new ArgumentException("Некорректная роль пользователя.");

        var user = await db.Users.IgnoreQueryFilters().FirstOrDefaultAsync(u => u.Id == targetUserId, ct) 
                   ?? throw new KeyNotFoundException("Пользователь не найден.");

        if (user.IsDeleted)
            throw new InvalidOperationException("Нельзя изменить роль удалённого пользователя.");

        if (targetUserId == actorAdminId && newRole != UserRole.Admin)
            throw new InvalidOperationException("Администратор не может понизить собственную роль.");

        user.Role = newRole;
        await db.SaveChangesAsync(ct);

        return new AdminUserItemDto(
            user.Id, user.Name, user.Email, user.Phone, user.City, user.Role,
            user.IsEmailConfirmed, user.IsDeleted, user.PointsBalance, user.Rating, user.CreatedAt);
    }

    // Журнал аудита

    public async Task<PagedResult<AuditLogDto>> GetAuditLogsAsync(
        string? entityName, Guid? userId, string? action,
        DateTime? from, DateTime? to, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.AuditLogs.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(entityName))
            query = query.Where(a => a.EntityName == entityName);

        if (userId.HasValue)
            query = query.Where(a => a.UserId == userId.Value);

        if (!string.IsNullOrWhiteSpace(action))
            query = query.Where(a => a.Action == action);

        if (from.HasValue)
            query = query.Where(a => a.CreatedAt >= from.Value);

        if (to.HasValue)
            query = query.Where(a => a.CreatedAt <= to.Value);

        var total = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new AuditLogDto(
                a.Id, a.UserId, a.Action, a.EntityName, a.EntityId,
                a.ChangesJson, a.IpAddress, a.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<AuditLogDto>(items, page, pageSize, total);
    }

    // Базовая аналитика

    public async Task<AnalyticsSummaryDto> GetAnalyticsSummaryAsync(int periodDays = 30, CancellationToken ct = default)
    {
        periodDays = Math.Clamp(periodDays, 1, 365);
        var since = DateTime.UtcNow.AddDays(-periodDays);

        var totalUsers = await db.Users.IgnoreQueryFilters().CountAsync(ct);
        var activeUsers = await db.Users.CountAsync(u => !u.IsDeleted, ct);
        var usersByRole = await db.Users
            .Where(u => !u.IsDeleted)
            .GroupBy(u => u.Role)
            .Select(g => new { Role = g.Key.ToString(), Count = g.Count() })
            .ToDictionaryAsync(x => x.Role, x => x.Count, ct);

        var totalListings = await db.Listings.CountAsync(ct);
        var listingsByStatus = await db.Listings
            .GroupBy(l => l.Status)
            .Select(g => new { Status = g.Key.ToString(), Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count, ct);

        var totalTransfers = await db.Transfers.CountAsync(ct);
        var completedTransfers = await db.Transfers.CountAsync(t => t.Status == TransferStatus.Completed, ct);
        var pendingComplaints = await db.Complaints.CountAsync(c => c.Status == "Pending", ct);
        var activePoints = await db.ExchangePoints.CountAsync(p => p.Status == PointStatus.Active, ct);

        var totalOps = await db.PointInventoryOperations.CountAsync(ct);
        var receivedOps = await db.PointInventoryOperations
            .Where(op => op.OperationType == InventoryOperationType.Received)
            .Select(op => new { op.WeightKg, op.ItemsCount })
            .ToListAsync(ct);

        var totalReceivedWeight = receivedOps.Sum(x => x.WeightKg);
        var totalReceivedItems = receivedOps.Sum(x => x.ItemsCount);

        var openShifts = await db.VolunteerShifts.CountAsync(s => s.Status == ShiftStatus.Open, ct);

        var positivePoints = await db.PointTransactions
            .Where(pt => pt.Amount > 0)
            .Select(pt => pt.Amount)
            .ToListAsync(ct);
        var totalAwardedPoints = positivePoints.Sum();

        var newUsers = await db.Users.CountAsync(u => !u.IsDeleted && u.CreatedAt >= since, ct);
        var newListings = await db.Listings.CountAsync(l => l.CreatedAt >= since, ct);
        var completedInPeriod = await db.Transfers.CountAsync(
            t => t.Status == TransferStatus.Completed && t.CompletedAt.HasValue && t.CompletedAt.Value >= since, ct);

        return new AnalyticsSummaryDto(
            TotalUsers: totalUsers,
            ActiveUsers: activeUsers,
            UsersByRole: usersByRole,
            TotalListings: totalListings,
            ListingsByStatus: listingsByStatus,
            TotalTransfers: totalTransfers,
            CompletedTransfers: completedTransfers,
            PendingComplaints: pendingComplaints,
            ActiveExchangePoints: activePoints,
            TotalInventoryOperations: totalOps,
            TotalReceivedWeightKg: totalReceivedWeight,
            TotalReceivedItemsCount: totalReceivedItems,
            OpenVolunteerShifts: openShifts,
            TotalAwardedPoints: totalAwardedPoints,
            NewUsersLastPeriod: newUsers,
            NewListingsLastPeriod: newListings,
            CompletedTransfersLastPeriod: completedInPeriod,
            PeriodDays: periodDays);
    }
}