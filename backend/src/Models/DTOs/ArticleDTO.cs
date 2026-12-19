namespace kind_closet.Models.DTOs;

public record ArticleCardDto(
    Guid Id,
    string Title,
    string Slug,
    string Summary,
    string? CoverImageUrl,
    DateTime PublishedAt,
    string[] Tags);

public record ArticleDetailsDto(
    Guid Id,
    string Title,
    string Slug,
    string Summary,
    string Content,
    string ContentFormat,
    string? CoverImageUrl,
    string CategoryTag,
    string[] Tags,
    bool IsPublished,
    DateTime PublishedAt);