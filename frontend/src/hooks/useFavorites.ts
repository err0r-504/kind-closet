import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addFavorite, getFavorites, removeFavorite } from "@/api/favorites";
import {
  favoriteKey,
  toFavoriteKeySet,
  type FavoriteEntityType,
} from "@/lib/favorites";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { queryKeys } from "@/lib/queryKeys";
import { useAuthStore } from "@/store/authStore";
import type { FavoriteDto } from "@/types/api-aliases";

export function useFavoritesQuery() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: queryKeys.favorites.all(),
    queryFn: getFavorites,
    enabled: isAuthenticated,
    select: toFavoriteKeySet,
  });
}

export function useIsFavorite(
  entityType: FavoriteEntityType,
  entityId: string | undefined,
): boolean {
  const { data } = useFavoritesQuery();

  if (!entityId) {
    return false;
  }

  return data?.has(favoriteKey(entityType, entityId)) ?? false;
}

export type ToggleFavoriteVariables = {
  entityType: FavoriteEntityType;
  entityId: string;
  isFavorite: boolean;
};

type ToggleFavoriteContext = {
  previousFavorites?: FavoriteDto[];
  previousUserFavorites?: FavoriteDto[];
};

function matchesFavorite(
  item: FavoriteDto,
  entityType: string,
  entityId: string,
): boolean {
  return (
    favoriteKey(item.entityType, item.entityId) ===
    favoriteKey(entityType, entityId)
  );
}

export function useToggleFavoriteMutation() {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    ToggleFavoriteVariables,
    ToggleFavoriteContext
  >({
    mutationFn: ({ entityType, entityId, isFavorite }) =>
      isFavorite
        ? removeFavorite(entityType, entityId)
        : addFavorite({ entityType, entityId }),
    onMutate: async ({ entityType, entityId, isFavorite }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: queryKeys.favorites.all() }),
        queryClient.cancelQueries({ queryKey: queryKeys.users.favorites() }),
      ]);

      const previousFavorites = queryClient.getQueryData<FavoriteDto[]>(
        queryKeys.favorites.all(),
      );
      const previousUserFavorites = queryClient.getQueryData<FavoriteDto[]>(
        queryKeys.users.favorites(),
      );

      const patch = (current: FavoriteDto[] | undefined): FavoriteDto[] => {
        const list = current ?? [];

        return isFavorite
          ? list.filter((item) => !matchesFavorite(item, entityType, entityId))
          : [{ entityType, entityId }, ...list];
      };

      queryClient.setQueryData<FavoriteDto[]>(queryKeys.favorites.all(), patch);
      queryClient.setQueryData<FavoriteDto[]>(
        queryKeys.users.favorites(),
        patch,
      );

      return { previousFavorites, previousUserFavorites };
    },
    onError: (error, _variables, context) => {
      if (context?.previousFavorites !== undefined) {
        queryClient.setQueryData(
          queryKeys.favorites.all(),
          context.previousFavorites,
        );
      } else {
        queryClient.removeQueries({ queryKey: queryKeys.favorites.all() });
      }

      if (context?.previousUserFavorites !== undefined) {
        queryClient.setQueryData(
          queryKeys.users.favorites(),
          context.previousUserFavorites,
        );
      } else {
        queryClient.removeQueries({ queryKey: queryKeys.users.favorites() });
      }

      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось обновить избранное. Попробуйте ещё раз.",
        ),
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.favorites() });
    },
  });
}
