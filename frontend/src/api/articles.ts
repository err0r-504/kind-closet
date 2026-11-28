import type {
  ArticleDetailsDto,
  ArticlesParams,
  ArticlesResponse,
} from "@/types/api-aliases";
import { apiClient } from "./client";

const ARTICLES_ENDPOINT = "/api/v1/articles";

export async function getArticles(
  params?: ArticlesParams,
): Promise<ArticlesResponse> {
  const { data } = await apiClient.get<ArticlesResponse>(ARTICLES_ENDPOINT, {
    params,
  });

  return data;
}

export async function getArticleById(id: string): Promise<ArticleDetailsDto> {
  const { data } = await apiClient.get<ArticleDetailsDto>(
    `${ARTICLES_ENDPOINT}/${id}`,
  );

  return data;
}
