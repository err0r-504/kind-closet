import type { ArticleCardDto, ArticlesParams } from "@/types/api-aliases";

export const ARTICLE_PAGE_SIZE = 9;

export const RELATED_ARTICLES_LIMIT = 3;

export const articlesParamNames = {
  search: "search",
  page: "page",
} as const;

export function formatArticleDate(value?: string | null): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function buildArticlesQuery(
  search: string,
): NonNullable<ArticlesParams> {
  const params: NonNullable<ArticlesParams> = {
    PageSize: ARTICLE_PAGE_SIZE,
  };

  const trimmed = search.trim();

  if (trimmed) {
    params.SearchQuery = trimmed;
  }

  return params;
}

export function matchesArticleSearch(
  article: ArticleCardDto,
  query: string,
): boolean {
  const normalized = query.trim().toLowerCase();

  if (!normalized) {
    return true;
  }

  const haystack =
    `${article.title ?? ""} ${article.summary ?? ""}`.toLowerCase();

  return haystack.includes(normalized);
}

export function articleTags(tags?: string[] | null): string[] {
  return (tags ?? []).filter((tag): tag is string =>
    Boolean(tag && tag.trim()),
  );
}
