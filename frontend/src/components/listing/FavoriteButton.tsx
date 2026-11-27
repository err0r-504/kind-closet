import type { MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

import emptyHeart from "@/assets/icons/empty-heart.svg";
import filledHeart from "@/assets/icons/filled-heart.svg";
import { useIsFavorite, useToggleFavoriteMutation } from "@/hooks/useFavorites";
import type { FavoriteEntityType } from "@/lib/favorites";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

type FavoriteButtonProps = {
  entityType: FavoriteEntityType;
  entityId: string;
  withLabel?: boolean;
  className?: string;
  iconClassName?: string;
  disabled?: boolean;
  stopPropagation?: boolean;
};

type LocationState = { from?: string };

function FavoriteButton({
  entityType,
  entityId,
  withLabel = false,
  className,
  iconClassName,
  disabled = false,
  stopPropagation = true,
}: FavoriteButtonProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isFavorite = useIsFavorite(entityType, entityId);
  const toggleFavorite = useToggleFavoriteMutation();

  const label = isFavorite ? "Убрать из избранного" : "Добавить в избранное";

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      event.stopPropagation();
    }

    if (!isAuthenticated) {
      toast.info("Войдите, чтобы сохранять в избранное");
      navigate("/login", {
        state: {
          from: `${location.pathname}${location.search}`,
        } satisfies LocationState,
      });
      return;
    }

    if (!entityId) {
      return;
    }

    toggleFavorite.mutate({ entityType, entityId, isFavorite });
  };

  return (
    <button
      type="button"
      aria-pressed={isFavorite}
      aria-label={label}
      title={label}
      disabled={disabled || toggleFavorite.isPending}
      onClick={handleClick}
      className={cn(
        "flex items-center justify-center gap-2 rounded-[10px] border border-[#947872] transition-colors disabled:opacity-60",
        withLabel ? "h-10 px-4" : "size-10",
        isFavorite ? "bg-[#F0E2E2]" : "bg-transparent",
        className,
      )}
    >
      <img
        src={isFavorite ? filledHeart : emptyHeart}
        alt=""
        aria-hidden
        className={cn("size-6", iconClassName)}
      />

      {withLabel && (
        <span className="text-sm font-semibold text-[#947872]">
          {isFavorite ? "В избранном" : "В избранное"}
        </span>
      )}
    </button>
  );
}

export { FavoriteButton };
export type { FavoriteButtonProps };
