import { useNavigate } from "react-router";

import placeholderImage from "@/assets/images/placeholder-image.png";
import { ListingCard } from "@/components/catalog/ListingCard";
import {
  favoriteEntityHref,
  favoriteEntityLabel,
  normalizeEntityType,
} from "@/lib/favorites";
import { cn } from "@/lib/utils";
import type { FavoriteDto } from "@/types/api-aliases";

type FavoritesGridProps = {
  favorites: FavoriteDto[];
  className?: string;
};

function FavoritesGrid({ favorites, className }: FavoritesGridProps) {
  const navigate = useNavigate();

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4",
        className,
      )}
    >
      {favorites.map((favorite, index) => {
        const href = favoriteEntityHref(favorite);
        const entityType = normalizeEntityType(favorite.entityType);

        return (
          <ListingCard
            key={
              favorite.entityId ??
              `${favorite.entityType ?? "favorite"}-${index}`
            }
            image={favorite.thumbnailUrl || placeholderImage}
            title={favorite.title ?? "Без названия"}
            description={favoriteEntityLabel(favorite.entityType)}
            entityType={entityType}
            entityId={favorite.entityId}
            onClick={href ? () => navigate(href) : undefined}
          />
        );
      })}
    </div>
  );
}

export { FavoritesGrid };
export type { FavoritesGridProps };
