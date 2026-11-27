import type { AddFavoriteRequest, FavoritesResponse } from "@/types/api-aliases";
import { apiClient } from "./client";

const FAVORITES_ENDPOINT = "/api/v1/favorites";

export async function getFavorites(): Promise<FavoritesResponse> {
  const { data } = await apiClient.get<FavoritesResponse>(FAVORITES_ENDPOINT);

  return data;
}

export async function addFavorite(data: AddFavoriteRequest): Promise<void> {
  await apiClient.post<void>(FAVORITES_ENDPOINT, data);
}

export async function removeFavorite(
  entityType: string,
  entityId: string,
): Promise<void> {
  await apiClient.delete<void>(
    `${FAVORITES_ENDPOINT}/${entityType}/${entityId}`,
  );
}
