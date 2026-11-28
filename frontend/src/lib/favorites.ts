import type { FavoriteDto } from "@/types/api-aliases";

export type FavoriteEntityType = "listing" | "point" | "exchange_point";

export const favoriteEntityLabels: Record<FavoriteEntityType, string> = {
  listing: "Объявление",
  point: "Пункт приёма",
  exchange_point: "Пункт приёма",
};

const FALLBACK_ENTITY_TYPE = "unknown";

export function normalizeEntityType(
  entityType: string | null | undefined,
): FavoriteEntityType | undefined {
  if (!entityType) {
    return undefined;
  }

  const normalized = entityType.toLowerCase();

  if (normalized.includes("listing")) {
    return "listing";
  }

  if (normalized.includes("point")) {
    return "point";
  }

  return undefined;
}

export function favoriteKey(
  entityType: string | null | undefined,
  entityId: string | null | undefined,
): string {
  const normalizedType =
    normalizeEntityType(entityType) ?? entityType ?? FALLBACK_ENTITY_TYPE;

  return `${normalizedType}:${entityId ?? ""}`;
}

export function toFavoriteKeySet(
  favorites: FavoritesLike | undefined | null,
): Set<string> {
  const keys = new Set<string>();

  for (const favorite of favorites ?? []) {
    if (favorite.entityId) {
      keys.add(favoriteKey(favorite.entityType, favorite.entityId));
    }
  }

  return keys;
}

type FavoritesLike = readonly FavoriteDto[];

export function favoriteEntityHref(favorite: FavoriteDto): string | null {
  const type = normalizeEntityType(favorite.entityType);

  if (!favorite.entityId || !type) {
    return null;
  }

  return type === "listing"
    ? `/listings/${favorite.entityId}`
    : `/points/${favorite.entityId}`;
}

export function favoriteEntityLabel(
  entityType: string | null | undefined,
): string {
  const type = normalizeEntityType(entityType);

  return type ? favoriteEntityLabels[type] : "Сохранённое";
}
