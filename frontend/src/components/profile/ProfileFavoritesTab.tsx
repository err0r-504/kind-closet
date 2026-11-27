import { HeartOff } from "lucide-react";

import { ListingCardSkeleton } from "@/components/catalog/ListingCardSkeleton";
import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { FavoritesGrid } from "@/components/listing/FavoritesGrid";
import { useUserFavoritesQuery } from "@/hooks/useProfile";

const FAVORITES_SKELETON_COUNT = 8;

function ProfileFavoritesTab() {
  const { data, isLoading, isError, refetch, isFetching } =
    useUserFavoritesQuery();
  const favorites = data ?? [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: FAVORITES_SKELETON_COUNT }).map((_, index) => (
          <ListingCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyTabState
        title="Не удалось загрузить избранное"
        description="Попробуйте обновить список ещё раз."
        actionLabel={isFetching ? "Загружаем…" : "Повторить"}
        onAction={() => refetch()}
        disabled={isFetching}
      />
    );
  }

  if (favorites.length === 0) {
    return (
      <EmptyTabState
        title="В избранном пока пусто"
        description="Нажимайте на сердечко у объявлений и пунктов, чтобы сохранить их здесь."
        actionLabel="Перейти в каталог"
        actionTo="/catalog"
        icon={<HeartOff className="size-10 text-[#CDB894]" />}
      />
    );
  }

  return <FavoritesGrid favorites={favorites} />;
}

export { ProfileFavoritesTab };
