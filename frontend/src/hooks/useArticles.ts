import { useQueries, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { getArticleById, getArticles } from "@/api/articles";
import { queryKeys } from "@/lib/queryKeys";
import type { ArticlesParams } from "@/types/api-aliases";

export function useArticlesQuery(params?: ArticlesParams) {
  return useQuery({
    queryKey: queryKeys.articles.list(params),
    queryFn: () => getArticles(params),
  });
}

export function useArticlesPagesQuery(
  params: NonNullable<ArticlesParams>,
  pages: number,
) {
  const pageNumbers = Array.from(
    { length: Math.max(1, pages) },
    (_, index) => index + 1,
  );

  return useQueries({
    queries: pageNumbers.map((page) => {
      const pageParams = { ...params, Page: page };

      return {
        queryKey: queryKeys.articles.list(pageParams),
        queryFn: () => getArticles(pageParams),
      };
    }),
  });
}

export function useArticleQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.articles.detail(id),
    queryFn: () => getArticleById(id),
    enabled: Boolean(id),
    retry: (failureCount, error) =>
      !(isAxiosError(error) && error.response?.status === 404) &&
      failureCount < 3,
  });
}
