using System.Security.Claims;
using kind_closet.Models.DTOs;
using kind_closet.Models.Enums;
using kind_closet.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/admin")]
[Authorize(Roles = "Admin")]
public class AdminController(IAdminService adminService) : ControllerBase
{
    // Категории

    [HttpGet("categories")]
    public async Task<ActionResult<List<AdminCategoryDto>>> GetCategories(CancellationToken ct) =>
        Ok(await adminService.GetCategoriesAsync(ct));

    [HttpPost("categories")]
    public async Task<ActionResult<AdminCategoryDto>> CreateCategory(
        [FromBody] UpsertCategoryRequest request, CancellationToken ct) =>
        await ExecuteAsync(() => adminService.CreateCategoryAsync(request, ct));

    [HttpPut("categories/{id:int}")]
    public async Task<ActionResult<AdminCategoryDto>> UpdateCategory(
        [FromRoute] int id, [FromBody] UpsertCategoryRequest request, CancellationToken ct) =>
        await ExecuteAsync(() => adminService.UpdateCategoryAsync(id, request, ct));

    [HttpDelete("categories/{id:int}")]
    public async Task<IActionResult> DeleteCategory([FromRoute] int id, CancellationToken ct)
    {
        try
        {
            await adminService.DeleteCategoryAsync(id, ct);
            return NoContent();
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
        catch (InvalidOperationException ex) { return Conflict(ex.Message); }
    }

    // Статьи

    [HttpGet("articles")]
    public async Task<ActionResult<PagedResult<AdminArticleDto>>> GetArticles(
        [FromQuery] bool? isPublished,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default) =>
        Ok(await adminService.GetArticlesAsync(isPublished, page, pageSize, ct));

    [HttpPost("articles")]
    public async Task<ActionResult<AdminArticleDto>> CreateArticle(
        [FromBody] UpsertArticleRequest request, CancellationToken ct) =>
        await ExecuteAsync(() => adminService.CreateArticleAsync(request, ct));

    [HttpPut("articles/{id:guid}")]
    public async Task<ActionResult<AdminArticleDto>> UpdateArticle(
        [FromRoute] Guid id, [FromBody] UpsertArticleRequest request, CancellationToken ct) =>
        await ExecuteAsync(() => adminService.UpdateArticleAsync(id, request, ct));

    [HttpDelete("articles/{id:guid}")]
    public async Task<IActionResult> DeleteArticle([FromRoute] Guid id, CancellationToken ct)
    {
        try
        {
            await adminService.DeleteArticleAsync(id, ct);
            return NoContent();
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
    }

    // Пользователи и смена ролей

    [HttpGet("users")]
    public async Task<ActionResult<PagedResult<AdminUserItemDto>>> GetUsers(
        [FromQuery] UserRole? role,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default) =>
        Ok(await adminService.GetUsersAsync(role, search, page, pageSize, ct));

    [HttpPatch("users/{id:guid}/role")]
    public async Task<ActionResult<AdminUserItemDto>> ChangeUserRole(
        [FromRoute] Guid id,
        [FromBody] ChangeUserRoleRequest request,
        CancellationToken ct)
    {
        var adminId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        return await ExecuteAsync(() => adminService.ChangeUserRoleAsync(id, request.Role, adminId, ct));
    }

    // Журнал аудита

    [HttpGet("audit-logs")]
    public async Task<ActionResult<PagedResult<AuditLogDto>>> GetAuditLogs(
        [FromQuery] string? entityName,
        [FromQuery] Guid? userId,
        [FromQuery] string? action,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken ct = default) =>
        Ok(await adminService.GetAuditLogsAsync(entityName, userId, action, from, to, page, pageSize, ct));

    // Базовая аналитика

    [HttpGet("analytics/summary")]
    public async Task<ActionResult<AnalyticsSummaryDto>> GetAnalyticsSummary(
        [FromQuery] int periodDays = 30,
        CancellationToken ct = default) =>
        Ok(await adminService.GetAnalyticsSummaryAsync(periodDays, ct));

    private async Task<ActionResult<T>> ExecuteAsync<T>(Func<Task<T>> action)
    {
        try
        {
            return Ok(await action());
        }
        catch (KeyNotFoundException ex) { return NotFound(ex.Message); }
        catch (ArgumentException ex) { return BadRequest(ex.Message); }
        catch (InvalidOperationException ex) { return Conflict(ex.Message); }
    }
}