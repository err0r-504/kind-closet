import type { CategoryDto } from "@/types/api-aliases";
import { apiClient } from "./client";

const CATEGORIES_ENDPOINT = "/api/v1/categories";

export async function getCategories(): Promise<CategoryDto[]> {
  const { data } = await apiClient.get<CategoryDto[]>(CATEGORIES_ENDPOINT);

  return data;
}
