using kind_closet.Controllers;
using kind_closet.Models.DTOs;
using kind_closet.Models.Entities;
using kind_closet.Tests.Helpers;
using Microsoft.AspNetCore.Mvc;

namespace kind_closet.Tests.Controllers;

public class ArticlesControllerTests
{
    [Fact]
    public async Task GetArticles_ReturnsPublishedCardsWithSummaryAndTags()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        db.Articles.AddRange(
            new Article
            {
                Id = Guid.NewGuid(),
                Title = "Уход за шерстью",
                Slug = "wool-care",
                CategoryTag = "Уход",
                IsPublished = true,
                PublishedAt = DateTime.UtcNow,
                ContentMarkdown = "# Уход\n\nСтирайте шерстяные вещи при 30 градусах."
            },
            new Article
            {
                Id = Guid.NewGuid(),
                Title = "Черновик",
                Slug = "draft-article",
                CategoryTag = "Тест",
                IsPublished = false,
                PublishedAt = DateTime.UtcNow,
                ContentMarkdown = "Скрыто"
            });
        await db.SaveChangesAsync();

        var controller = new ArticlesController(db);
        var result = await controller.GetArticles(CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var cards = Assert.IsType<List<ArticleCardDto>>(ok.Value);
        var card = Assert.Single(cards);
        Assert.Equal("Уход за шерстью", card.Title);
        Assert.Contains("Стирайте шерстяные вещи", card.Summary);
        Assert.Equal(["Уход"], card.Tags);
    }

    [Fact]
    public async Task GetArticleById_PublishedArticle_ReturnsContentAndMarkdownFormat()
    {
        await using var db = TestHelper.CreateInMemoryDb();
        var article = new Article
        {
            Id = Guid.NewGuid(),
            Title = "Эко-вклад",
            Slug = "eco-impact",
            CategoryTag = "Экология",
            IsPublished = true,
            PublishedAt = DateTime.UtcNow,
            ContentMarkdown = "# Экология\n\nКаждая переданная куртка экономит CO2."
        };
        db.Articles.Add(article);
        await db.SaveChangesAsync();

        var controller = new ArticlesController(db);
        var result = await controller.GetArticleById(article.Id, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<ArticleDetailsDto>(ok.Value);
        Assert.Equal(article.ContentMarkdown, dto.Content);
        Assert.Equal("markdown", dto.ContentFormat);
        Assert.Equal(["Экология"], dto.Tags);
    }
}