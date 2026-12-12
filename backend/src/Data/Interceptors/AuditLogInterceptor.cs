using System.Security.Claims;
using System.Text.Json;
using kind_closet.Models.Entities;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace kind_closet.Data.Interceptors;

public class AuditLogInterceptor(IHttpContextAccessor? httpContextAccessor = null) : SaveChangesInterceptor
{
    private static readonly HashSet<string> AuditedEntities =
    [
        nameof(User),
        nameof(Category),
        nameof(Article),
        nameof(Listing),
        nameof(Complaint),
        nameof(ExchangePoint),
        nameof(PointStaff),
        nameof(VolunteerShift),
        nameof(PointInventoryOperation),
        nameof(PartnerClient)
    ];

    private static readonly HashSet<string> MaskedProperties =
    [
        "PasswordHash",
        nameof(PartnerClient.ApiKeyHash)
    ];

    public override InterceptionResult<int> SavingChanges(
        DbContextEventData eventData,
        InterceptionResult<int> result)
    {
        AddAuditEntries(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        AddAuditEntries(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private void AddAuditEntries(DbContext? context)
    {
        if (context is null) return;

        var httpContext = httpContextAccessor?.HttpContext;
        var userIdClaim = httpContext?.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        Guid? userId = Guid.TryParse(userIdClaim, out var parsed) ? parsed : null;
        var ipAddress = httpContext?.Connection.RemoteIpAddress?.ToString();

        var entriesToAudit = context.ChangeTracker.Entries()
            .Where(e => e.Entity is not AuditLog
                        && e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted
                        && AuditedEntities.Contains(e.Metadata.ClrType.Name))
            .ToList();

        if (entriesToAudit.Count == 0) return;

        var auditLogs = new List<AuditLog>(entriesToAudit.Count);

        foreach (var entry in entriesToAudit)
        {
            var action = entry.State switch
            {
                EntityState.Added => "Create",
                EntityState.Modified => "Update",
                EntityState.Deleted => "Delete",
                _ => entry.State.ToString()
            };

            var keyValues = entry.Properties
                .Where(p => p.Metadata.IsPrimaryKey())
                .Select(p => $"{p.Metadata.Name}={p.CurrentValue ?? p.OriginalValue}")
                .ToArray();

            var changes = new Dictionary<string, object?>();

            foreach (var prop in entry.Properties)
            {
                if (prop.Metadata.IsPrimaryKey() && entry.State == EntityState.Modified)
                    continue;

                var propName = prop.Metadata.Name;
                var isMasked = MaskedProperties.Contains(propName);

                if (entry.State == EntityState.Added)
                {
                    changes[propName] = isMasked ? "***" : prop.CurrentValue;
                }
                else if (entry.State == EntityState.Deleted)
                {
                    changes[propName] = isMasked ? "***" : prop.OriginalValue;
                }
                else if (entry.State == EntityState.Modified && prop.IsModified)
                {
                    if (Equals(prop.OriginalValue, prop.CurrentValue))
                        continue;

                    changes[propName] = new
                    {
                        Old = isMasked ? "***" : prop.OriginalValue,
                        New = isMasked ? "***" : prop.CurrentValue
                    };
                }
            }

            if (entry.State == EntityState.Modified && changes.Count == 0)
                continue;

            auditLogs.Add(new AuditLog
            {
                UserId = userId,
                Action = action,
                EntityName = entry.Metadata.ClrType.Name,
                EntityId = string.Join(",", keyValues),
                ChangesJson = JsonSerializer.Serialize(changes),
                IpAddress = ipAddress,
                CreatedAt = DateTime.UtcNow
            });
        }

        if (auditLogs.Count > 0)
            context.Set<AuditLog>().AddRange(auditLogs);
    }
}