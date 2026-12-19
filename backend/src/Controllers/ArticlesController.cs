using System.Text.RegularExpressions;
using kind_closet.Data;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace kind_closet.Controllers;

[ApiController]
[Route("api/v1/articles")]
public class ArticlesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ArticleCardDto>>> GetArticles(CancellationToken ct)
    {
        var rawArticles = await db.Set<Article>()
            .AsNoTracking()
            .Where(a => a.IsPublished)
            .OrderByDescending(a => a.PublishedAt)
            .Select(a => new
            {
                a.Id,
                a.Title,
                a.Slug,
                a.ContentMarkdown,
                a.CategoryTag,
                a.PublishedAt
            })
            .ToListAsync(ct);

        var result = rawArticles
            .Select(a => new ArticleCardDto(
                a.Id,
                a.Title,
                a.Slug,
                BuildSummary(a.ContentMarkdown),
                null,
                a.PublishedAt,
                BuildTags(a.CategoryTag)))
            .ToList();

        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ArticleDetailsDto>> GetArticleById([FromRoute] Guid id, CancellationToken ct)
    {
        var article = await db.Set<Article>()
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id && a.IsPublished, ct);

        if (article is null) return NotFound();

        return Ok(new ArticleDetailsDto(
            article.Id,
            article.Title,
            article.Slug,
            BuildSummary(article.ContentMarkdown),
            article.ContentMarkdown,
            "markdown",
            null,
            article.CategoryTag,
            BuildTags(article.CategoryTag),
            article.IsPublished,
            article.PublishedAt));
    }

    private static string[] BuildTags(string? categoryTag) =>
        string.IsNullOrWhiteSpace(categoryTag) ? [] : [categoryTag.Trim()];

    private static string BuildSummary(string? markdown, int maxLength = 200)
    {
        if (string.IsNullOrWhiteSpace(markdown))
            return string.Empty;

        var plain = Regex.Replace(markdown, @"[#*_`>\[\]]+", " ");
        plain = Regex.Replace(plain, @"\s+", " ").Trim();

        if (plain.Length <= maxLength)
            return plain;

        return plain[..maxLength].TrimEnd() + "…";
    }
}