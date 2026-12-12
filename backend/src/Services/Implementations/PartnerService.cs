using System.Security.Cryptography;
using System.Text;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Services.Implementations;

public class PartnerService(AppDbContext db) : IPartnerService
{
    private const string KeyPrefix = "kc_partner_";

    public async Task<List<PartnerClientDto>> GetPartnerClientsAsync(CancellationToken ct = default)
    {
        return await db.PartnerClients
            .AsNoTracking()
            .OrderByDescending(pc => pc.CreatedAt)
            .Select(pc => MapClient(pc))
            .ToListAsync(ct);
    }

    public async Task<PartnerClientWithKeyDto> CreatePartnerClientAsync(
        CreatePartnerClientRequest request, CancellationToken ct = default)
    {
        var owner = await db.Users
            .FirstOrDefaultAsync(u => u.Id == request.OwnerUserId && !u.IsDeleted, ct)
            ?? throw new KeyNotFoundException("Пользователь-владелец партнёра не найден.");

        if (owner.Role is not (UserRole.Partner or UserRole.Organizer or UserRole.Admin))
            throw new ArgumentException("Владельцем партнёрского клиента может быть пользователь с ролью Partner, Organizer или Admin.");

        var (rawKey, keyHash, keyPrefix) = GenerateApiKey();

        var client = new PartnerClient
        {
            Name = request.Name.Trim(),
            ApiKeyHash = keyHash,
            ApiKeyPrefix = keyPrefix,
            OwnerUserId = owner.Id,
            ContactEmail = string.IsNullOrWhiteSpace(request.ContactEmail) ? null : request.ContactEmail.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        db.PartnerClients.Add(client);
        await db.SaveChangesAsync(ct);

        return new PartnerClientWithKeyDto(MapClient(client), rawKey);
    }

    public async Task<PartnerClientWithKeyDto> RotateApiKeyAsync(Guid partnerClientId, CancellationToken ct = default)
    {
        var client = await db.PartnerClients.FirstOrDefaultAsync(pc => pc.Id == partnerClientId, ct)
            ?? throw new KeyNotFoundException("Партнёрский клиент не найден.");

        var (rawKey, keyHash, keyPrefix) = GenerateApiKey();
        client.ApiKeyHash = keyHash;
        client.ApiKeyPrefix = keyPrefix;

        await db.SaveChangesAsync(ct);

        return new PartnerClientWithKeyDto(MapClient(client), rawKey);
    }

    public async Task<PartnerClientDto> UpdatePartnerStatusAsync(
        Guid partnerClientId, bool isActive, CancellationToken ct = default)
    {
        var client = await db.PartnerClients.FirstOrDefaultAsync(pc => pc.Id == partnerClientId, ct)
            ?? throw new KeyNotFoundException("Партнёрский клиент не найден.");

        client.IsActive = isActive;
        await db.SaveChangesAsync(ct);

        return MapClient(client);
    }

    public async Task<PartnerIdentity?> ValidateApiKeyAsync(string rawApiKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(rawApiKey))
            return null;

        var hash = ComputeSha256Hex(rawApiKey.Trim());

        var client = await db.PartnerClients
            .FirstOrDefaultAsync(pc => pc.ApiKeyHash == hash && pc.IsActive, ct);

        if (client is null)
            return null;

        client.LastUsedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        return new PartnerIdentity(client.Id, client.OwnerUserId, client.Name);
    }

    public async Task<List<ExchangePointMarkerDto>> GetPartnerPointsAsync(
        Guid partnerClientId, CancellationToken ct = default)
    {
        return await db.ExchangePoints
            .AsNoTracking()
            .Where(p => p.PartnerClientId == partnerClientId)
            .OrderBy(p => p.City)
            .ThenBy(p => p.Title)
            .Select(p => new ExchangePointMarkerDto(
                p.Id, p.Title, p.City, p.Address, p.Latitude, p.Longitude,
                p.Status, p.IsPartner, p.SupportedFormats, p.AcceptedCategoryIds))
            .ToListAsync(ct);
    }

    public async Task<PartnerBatchImportResultDto> BatchUpsertExchangePointsAsync(
        Guid partnerClientId,
        PartnerBatchImportPointsRequest request,
        CancellationToken ct = default)
    {
        if (request.Points is null || request.Points.Count == 0)
            throw new ArgumentException("Список пунктов для импорта не может быть пустым.");

        if (request.Points.Count > 500)
            throw new ArgumentException("За один пакет можно передать не более 500 пунктов.");

        var client = await db.PartnerClients
            .FirstOrDefaultAsync(pc => pc.Id == partnerClientId && pc.IsActive, ct)
            ?? throw new UnauthorizedAccessException("Партнёрский клиент не найден или деактивирован.");

        // Проверка уникальности ExternalId внутри пакета
        var normalizedExternalIds = request.Points
            .Select(p => p.ExternalId.Trim())
            .ToList();

        var duplicateId = normalizedExternalIds
            .GroupBy(id => id, StringComparer.OrdinalIgnoreCase)
            .FirstOrDefault(g => g.Count() > 1)?.Key;

        if (duplicateId is not null)
            throw new ArgumentException($"В пакете обнаружен дублирующийся ExternalId: '{duplicateId}'.");

        // Проверка существования всех упомянутых категорий одним запросом
        var allCategoryIds = request.Points
            .SelectMany(p => p.AcceptedCategoryIds ?? Array.Empty<int>())
            .Distinct()
            .ToArray();

        if (allCategoryIds.Length > 0)
        {
            var existingCategoriesCount = await db.Categories
                .CountAsync(c => allCategoryIds.Contains(c.Id), ct);

            if (existingCategoriesCount != allCategoryIds.Length)
                throw new ArgumentException("Одна или несколько указанных категорий не существуют.");
        }

        // Загружаем уже существующие пункты данного партнёра по ExternalId
        var existingPoints = await db.ExchangePoints
            .Include(p => p.PointCategories)
            .Where(p => p.PartnerClientId == partnerClientId
                        && p.ExternalId != null
                        && normalizedExternalIds.Contains(p.ExternalId))
            .ToListAsync(ct);

        var existingByExternalId = existingPoints.ToDictionary(p => p.ExternalId!, StringComparer.Ordinal);

        var createdCount = 0;
        var updatedCount = 0;
        var results = new List<PartnerImportedPointDto>(request.Points.Count);

        foreach (var item in request.Points)
        {
            var extId = item.ExternalId.Trim();
            var distinctCategories = (item.AcceptedCategoryIds ?? Array.Empty<int>()).Distinct().ToArray();
            var distinctFormats = (item.SupportedFormats ?? Array.Empty<ExchangeFormat>()).Distinct().ToArray();
            var workingHours = string.IsNullOrWhiteSpace(item.WorkingHoursJson) ? "{}" : item.WorkingHoursJson;
            var contacts = string.IsNullOrWhiteSpace(item.ContactsJson) ? "{}" : item.ContactsJson;

            if (existingByExternalId.TryGetValue(extId, out var existing))
            {
                existing.Title = item.Title.Trim();
                existing.City = item.City.Trim();
                existing.Address = item.Address.Trim();
                existing.Latitude = item.Latitude;
                existing.Longitude = item.Longitude;
                existing.WorkingHoursJson = workingHours;
                existing.ContactsJson = contacts;
                existing.SupportedFormats = distinctFormats;
                existing.AcceptedCategoryIds = distinctCategories;
                existing.Status = item.Status;
                existing.IsPartner = true;

                SyncPointCategories(existing, distinctCategories);

                updatedCount++;
                results.Add(new PartnerImportedPointDto(
                    existing.Id, extId, existing.Title, existing.City, existing.Address, existing.Status, "Updated"));
            }
            else
            {
                var newPoint = new ExchangePoint
                {
                    OrganizerId = client.OwnerUserId,
                    PartnerClientId = client.Id,
                    ExternalId = extId,
                    Title = item.Title.Trim(),
                    City = item.City.Trim(),
                    Address = item.Address.Trim(),
                    Latitude = item.Latitude,
                    Longitude = item.Longitude,
                    WorkingHoursJson = workingHours,
                    ContactsJson = contacts,
                    SupportedFormats = distinctFormats,
                    AcceptedCategoryIds = distinctCategories,
                    Status = item.Status,
                    IsPartner = true,
                    CreatedAt = DateTime.UtcNow
                };

                db.ExchangePoints.Add(newPoint);

                foreach (var catId in distinctCategories)
                {
                    db.ExchangePointCategories.Add(new ExchangePointCategory
                    {
                        ExchangePointId = newPoint.Id,
                        CategoryId = catId
                    });
                }

                createdCount++;
                results.Add(new PartnerImportedPointDto(
                    newPoint.Id, extId, newPoint.Title, newPoint.City, newPoint.Address, newPoint.Status, "Created"));
            }
        }

        await db.SaveChangesAsync(ct);

        return new PartnerBatchImportResultDto(
            TotalProcessed: results.Count,
            CreatedCount: createdCount,
            UpdatedCount: updatedCount,
            Points: results);
    }

    private void SyncPointCategories(ExchangePoint point, int[] targetCategoryIds)
    {
        var toRemove = point.PointCategories
            .Where(pc => !targetCategoryIds.Contains(pc.CategoryId))
            .ToList();
        db.ExchangePointCategories.RemoveRange(toRemove);

        var existingIds = point.PointCategories.Select(pc => pc.CategoryId).ToHashSet();
        foreach (var catId in targetCategoryIds.Where(id => !existingIds.Contains(id)))
        {
            db.ExchangePointCategories.Add(new ExchangePointCategory
            {
                ExchangePointId = point.Id,
                CategoryId = catId
            });
        }
    }

    private static (string RawKey, string Hash, string Prefix) GenerateApiKey()
    {
        var randomBytes = RandomNumberGenerator.GetBytes(32);
        var token = Convert.ToBase64String(randomBytes)
            .Replace("+", "-")
            .Replace("/", "_")
            .TrimEnd('=');

        var rawKey = $"{KeyPrefix}{token}";
        var hash = ComputeSha256Hex(rawKey);
        var prefix = rawKey[..Math.Min(18, rawKey.Length)];

        return (rawKey, hash, prefix);
    }

    public static string ComputeSha256Hex(string input)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }

    private static PartnerClientDto MapClient(PartnerClient pc) => new(
        pc.Id,
        pc.Name,
        pc.ApiKeyPrefix,
        pc.OwnerUserId,
        pc.ContactEmail,
        pc.IsActive,
        pc.CreatedAt,
        pc.LastUsedAt);
}