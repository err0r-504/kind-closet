using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Services.Implementations;

public static class FavoriteHelper
{
    public const string ListingType = "listing";
    public const string ExchangePointType = "exchange_point";

    public static string? NormalizeEntityType(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return null;

        var compact = raw.Trim().ToLowerInvariant().Replace("_", "").Replace("-", "");
        return compact switch
        {
            "listing" => ListingType,
            "exchangepoint" => ExchangePointType,
            _ => null
        };
    }

    public static async Task<List<FavoriteDto>> GetUserFavoritesAsync(
        AppDbContext db,
        IS3UrlHelper s3UrlHelper,
        Guid userId,
        CancellationToken ct)
    {
        var favorites = await db.Favorites
            .AsNoTracking()
            .Where(f => f.UserId == userId)
            .OrderByDescending(f => f.CreatedAt)
            .ToListAsync(ct);

        if (favorites.Count == 0)
            return [];

        var listingIds = favorites
            .Where(f => NormalizeEntityType(f.EntityType) == ListingType)
            .Select(f => f.EntityId)
            .Distinct()
            .ToList();

        var pointIds = favorites
            .Where(f => NormalizeEntityType(f.EntityType) == ExchangePointType)
            .Select(f => f.EntityId)
            .Distinct()
            .ToList();

        var listingsMap = listingIds.Count > 0
            ? await db.Listings
                .AsNoTracking()
                .Where(l => listingIds.Contains(l.Id))
                .Select(l => new
                {
                    l.Id,
                    l.Title,
                    ThumbnailKey = l.Images
                        .OrderBy(i => i.SortOrder)
                        .Select(i => i.ThumbnailObjectKey)
                        .FirstOrDefault()
                })
                .ToDictionaryAsync(l => l.Id, ct)
            : new();

        var pointsMap = pointIds.Count > 0
            ? await db.ExchangePoints
                .AsNoTracking()
                .Where(p => pointIds.Contains(p.Id))
                .Select(p => new { p.Id, p.Title })
                .ToDictionaryAsync(p => p.Id, ct)
            : new();

        var result = new List<FavoriteDto>(favorites.Count);
        var seen = new HashSet<(string Type, Guid Id)>();

        foreach (var fav in favorites)
        {
            var normalized = NormalizeEntityType(fav.EntityType);
            if (normalized is null || !seen.Add((normalized, fav.EntityId)))
                continue;

            if (normalized == ListingType && listingsMap.TryGetValue(fav.EntityId, out var listing))
            {
                result.Add(new FavoriteDto(
                    ListingType,
                    fav.EntityId,
                    listing.Title,
                    s3UrlHelper.BuildPublicUrl(listing.ThumbnailKey),
                    fav.CreatedAt));
            }
            else if (normalized == ExchangePointType && pointsMap.TryGetValue(fav.EntityId, out var point))
            {
                result.Add(new FavoriteDto(
                    ExchangePointType,
                    fav.EntityId,
                    point.Title,
                    null,
                    fav.CreatedAt));
            }
        }

        return result;
    }
}