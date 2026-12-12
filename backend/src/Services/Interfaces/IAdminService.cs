using kind_closet.Models.DTOs;
using kind_closet.Models.Enums;

namespace kind_closet.Services.Interfaces;

public interface IAdminService
{
    // Категории
    Task<List<AdminCategoryDto>> GetCategoriesAsync(CancellationToken ct = default);
    Task<AdminCategoryDto> CreateCategoryAsync(UpsertCategoryRequest request, CancellationToken ct = default);
    Task<AdminCategoryDto> UpdateCategoryAsync(int id, UpsertCategoryRequest request, CancellationToken ct = default);
    Task DeleteCategoryAsync(int id, CancellationToken ct = default);

    // Статьи
    Task<PagedResult<AdminArticleDto>> GetArticlesAsync(bool? isPublished, int page, int pageSize, CancellationToken ct = default);
    Task<AdminArticleDto> CreateArticleAsync(UpsertArticleRequest request, CancellationToken ct = default);
    Task<AdminArticleDto> UpdateArticleAsync(Guid id, UpsertArticleRequest request, CancellationToken ct = default);
    Task DeleteArticleAsync(Guid id, CancellationToken ct = default);

    // Пользователи и смена ролей
    Task<PagedResult<AdminUserItemDto>> GetUsersAsync(UserRole? role, string? search, int page, int pageSize, CancellationToken ct = default);
    Task<AdminUserItemDto> ChangeUserRoleAsync(Guid targetUserId, UserRole newRole, Guid actorAdminId, CancellationToken ct = default);

    // Журнал аудита
    Task<PagedResult<AuditLogDto>> GetAuditLogsAsync(
        string? entityName, Guid? userId, string? action,
        DateTime? from, DateTime? to, int page, int pageSize, CancellationToken ct = default);

    // Базовая аналитика
    Task<AnalyticsSummaryDto> GetAnalyticsSummaryAsync(int periodDays = 30, CancellationToken ct = default);
}