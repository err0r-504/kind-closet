using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using kind_closet.Data;
using kind_closet.Models.Entities;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/articles")]
public class ArticlesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetArticles(CancellationToken ct)
    {
        // Предполагается наличие сущности Article в контексте БД
        var articles = await db.Set<Article>()
            .Where(a => a.IsPublished)
            .OrderByDescending(a => a.PublishedAt)
            .Select(a => new { a.Id, a.Title, a.Slug, a.CategoryTag })
            .ToListAsync(ct);
        return Ok(articles);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetArticleById([FromRoute] Guid id, CancellationToken ct)
    {
        var article = await db.Set<Article>().FirstOrDefaultAsync(a => a.Id == id && a.IsPublished, ct);
        if (article == null) return NotFound();
        return Ok(article);
    }
}
