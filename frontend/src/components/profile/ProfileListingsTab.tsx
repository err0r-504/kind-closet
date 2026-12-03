import { useMemo } from "react";

import { PackageOpen, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router";

import placeholderImage from "@/assets/images/placeholder-image.png";
import { ListingCard } from "@/components/catalog/ListingCard";
import { ListingCardSkeleton } from "@/components/catalog/ListingCardSkeleton";
import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { Button } from "@/components/ui/button";
import { useListingsQuery } from "@/hooks/useListings";
import { exchangeFormatLabel } from "@/lib/catalogFilters";
import { useAuthStore } from "@/store/authStore";
import type { ListingCardDto } from "@/types/api-aliases";

const MY_LISTINGS_PAGE_SIZE = 100;

type OwnedListingCard = ListingCardDto & { authorId?: string | null };

function listingImage(listing: OwnedListingCard): string {
  return listing.thumbnailUrl || placeholderImage;
}

function listingSubtitle(listing: OwnedListingCard): string {
  return [exchangeFormatLabel(listing.exchangeFormat), listing.city]
    .filter(Boolean)
    .join(" · ");
}

function ProfileListingsTab() {
  const navigate = useNavigate();
  const currentUserId = useAuthStore((state) => state.user?.id);

  const { data, isLoading, isError, refetch, isFetching } = useListingsQuery({
    PageSize: MY_LISTINGS_PAGE_SIZE,
  });

  const listings = useMemo<OwnedListingCard[]>(() => {
    const items = Array.isArray(data) ? (data as OwnedListingCard[]) : [];

    if (!currentUserId) {
      return [];
    }

    return items
      .filter((listing) => listing.authorId === currentUserId)
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }, [data, currentUserId]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <ListingCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyTabState
        title="Не удалось загрузить объявления"
        description="Попробуйте обновить список ещё раз."
        actionLabel={isFetching ? "Загружаем…" : "Повторить"}
        onAction={() => refetch()}
        disabled={isFetching}
      />
    );
  }

  if (listings.length === 0) {
    return (
      <EmptyTabState
        title="У вас пока нет объявлений"
        description="Отдайте первую вещь — она появится здесь и в каталоге."
        actionLabel="Создать первое объявление"
        actionTo="/give"
        icon={<PackageOpen className="size-10 text-[#CDB894]" />}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-semibold text-muted-foreground">
          Всего объявлений: {listings.length}
        </span>

        <Button
          variant="green"
          size="lg"
          render={<Link to="/give" />}
          className="h-10 px-5 text-sm font-semibold"
        >
          <Plus className="size-4" />
          Создать объявление
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {listings.map((listing, index) => (
          <ListingCard
            key={listing.id ?? `my-listing-${index}`}
            image={listingImage(listing)}
            title={listing.title ?? "Без названия"}
            description={listingSubtitle(listing)}
            entityType="listing"
            entityId={listing.id}
            onClick={
              listing.id ? () => navigate(`/listings/${listing.id}`) : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}

export { ProfileListingsTab };
