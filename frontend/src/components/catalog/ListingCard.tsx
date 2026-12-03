import { useState } from "react";

import emptyHeart from "@/assets/icons/empty-heart.svg";
import filledHeart from "@/assets/icons/filled-heart.svg";
import { FavoriteButton } from "@/components/listing/FavoriteButton";
import type { FavoriteEntityType } from "@/lib/favorites";
import type { PostTypeBadgeStyle } from "@/lib/postTypeBadge";
import { cn } from "@/lib/utils";

type ListingCardProps = {
  image: string;
  title: string;
  description: string;
  favorite?: boolean;
  entityType?: FavoriteEntityType;
  entityId?: string;
  typeBadge?: PostTypeBadgeStyle;
  onClick?: () => void;
  className?: string;
};

function ListingCard({
  image,
  title,
  description,
  favorite = false,
  entityType,
  entityId,
  typeBadge,
  onClick,
  className,
}: ListingCardProps) {
  const [isFavorite, setIsFavorite] = useState(favorite);

  return (
    <article
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(event) => {
        if (onClick && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "group/card flex flex-col overflow-hidden rounded-2xl border border-[#EDE4D8] bg-background shadow-[0px_4px_20px_rgba(0,0,0,0.1)]",
        onClick &&
          "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
        className,
      )}
    >
      <div className="aspect-square w-full overflow-hidden bg-muted/40">
        <img
          src={image}
          alt={title}
          className="size-full object-cover transition-transform duration-300 group-hover/card:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="truncate text-left text-base font-bold text-foreground">
          {title}
        </h3>
        <p className="line-clamp-2 text-left text-sm text-muted-foreground">
          {description}
        </p>

        <div className="mt-auto flex items-end gap-2 pt-2">
          {typeBadge ? (
            <span
              className="inline-flex items-center rounded-[10px] px-2.5 py-1 text-xs font-bold whitespace-nowrap"
              style={{
                color: typeBadge.color,
                backgroundColor: typeBadge.backgroundColor,
              }}
            >
              {typeBadge.label}
            </span>
          ) : null}

          <div className="ml-auto">
            {entityType && entityId ? (
              <FavoriteButton entityType={entityType} entityId={entityId} />
            ) : (
              <button
                type="button"
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite ? "Убрать из избранного" : "Добавить в избранное"
                }
                onClick={(event) => {
                  event.stopPropagation();
                  setIsFavorite((prev) => !prev);
                }}
                className={cn(
                  "flex size-10 items-center justify-center rounded-[10px] border border-[#947872] transition-colors",
                  isFavorite ? "bg-[#F0E2E2]" : "bg-transparent",
                )}
              >
                <img
                  src={isFavorite ? filledHeart : emptyHeart}
                  alt=""
                  aria-hidden
                  className="size-6"
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export { ListingCard };
export type { ListingCardProps };
