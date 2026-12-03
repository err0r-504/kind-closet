import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import heroImage from "@/assets/images/(hero) teddy bear in the box.jpg";
import placeholderMap from "@/assets/images/placeholder-for-map.png";
import { CatalogSearchBar } from "@/components/catalog/CatalogSearchBar";
import { ListingCard } from "@/components/catalog/ListingCard";
import { ListingCardSkeleton } from "@/components/catalog/ListingCardSkeleton";
import { Button } from "@/components/ui/button";
import { useListingsQuery } from "@/hooks/useListings";
import { catalogCardImage } from "@/lib/catalogImages";
import { exchangeFormatLabel } from "@/lib/catalogFilters";
import { postTypeBadge } from "@/lib/postTypeBadge";
import type { ListingCardDto, ListingsParams } from "@/types/api-aliases";

const POPULAR_LISTINGS_COUNT = 8;

const SEARCH_DEBOUNCE_MS = 300;

function listingImage(listing: ListingCardDto, index: number): string {
  return listing.thumbnailUrl || catalogCardImage(index);
}

function listingSubtitle(listing: ListingCardDto): string {
  return [exchangeFormatLabel(listing.exchangeFormat), listing.city]
    .filter(Boolean)
    .join(" · ");
}

export function HomePage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(
      () => setSearch(searchInput.trim()),
      SEARCH_DEBOUNCE_MS,
    );

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo<NonNullable<ListingsParams>>(() => {
    const params: NonNullable<ListingsParams> = {
      PageSize: POPULAR_LISTINGS_COUNT,
    };

    if (search) {
      params.SearchQuery = search;
    }

    return params;
  }, [search]);

  const { data: listings, isLoading } = useListingsQuery(queryParams);
  const visibleListings = listings ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-14 pb-16">
      <HeroSection />

      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-3xl font-bold text-foreground">
              Популярные объявления
            </h2>
            <p className="text-base text-muted-foreground">
              Вещи, которые ищут и отдают чаще всего
            </p>
          </div>

          <Link
            to="/catalog"
            className="text-base font-semibold text-brand-green transition-colors hover:text-brand-green/80"
          >
            Все объявления →
          </Link>
        </div>

        <CatalogSearchBar
          value={searchInput}
          onChange={setSearchInput}
          onSubmit={() => setSearch(searchInput.trim())}
          onClear={() => {
            setSearchInput("");
            setSearch("");
          }}
        />

        {isLoading ? (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: POPULAR_LISTINGS_COUNT }).map((_, index) => (
              <ListingCardSkeleton key={index} />
            ))}
          </div>
        ) : visibleListings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center">
            <p className="text-xl font-bold text-foreground">
              Ничего не нашлось
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Попробуйте изменить поисковый запрос.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {visibleListings.map((listing, index) => (
              <ListingCard
                key={listing.id ?? `listing-${index}`}
                image={listingImage(listing, index)}
                title={listing.title ?? "Без названия"}
                description={listingSubtitle(listing)}
                entityType="listing"
                entityId={listing.id}
                typeBadge={postTypeBadge(listing.postType)}
                onClick={() => navigate(`/listings/${listing.id ?? ""}`)}
              />
            ))}
          </div>
        )}
      </section>

      <MapTeaser />

      <InfoTeaser />
    </div>
  );
}
function HeroSection() {
  return (
    <section className="overflow-hidden rounded-[24px] border border-[#EDE4D8] bg-muted shadow-[0px_4px_20px_rgba(0,0,0,0.1)]">
      <div className="grid items-center gap-8 p-6 md:grid-cols-2 md:p-10">
        <div className="flex flex-col gap-6">
          <h1 className="text-4xl leading-tight font-black text-foreground md:text-5xl">
            Добрый шкаф —{" "}
            <span className="text-brand-green">дарите вещам вторую жизнь</span>
          </h1>

          <p className="max-w-xl text-lg text-foreground/70">
            Отдавайте ненужные вещи, находите нужное и помогайте семьям рядом.
            Экология, забота и взаимопомощь в одном сервисе.
          </p>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="green"
              size="lg"
              className="h-12 px-8 text-base font-semibold"
              render={<Link to="/give" />}
            >
              Отдать вещь
            </Button>
            <Button
              variant="blue"
              size="lg"
              className="h-12 px-8 text-base font-semibold"
              render={<Link to="/catalog" />}
            >
              Найти вещь
            </Button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl">
          <img
            src={heroImage}
            alt="Плюшевый мишка в коробке — вещь, готовая к передаче"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}

function MapTeaser() {
  return (
    <section className="overflow-hidden rounded-[24px] border border-[#EDE4D8] bg-background shadow-[0px_4px_20px_rgba(0,0,0,0.1)]">
      <div className="grid items-center gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-5 p-6 md:p-10">
          <h2 className="text-3xl font-bold text-foreground">
            Пункты приёма и выдачи
          </h2>
          <p className="text-base text-foreground/70">
            Найдите ближайший пункт «Добрый шкаф» или партнёрскую точку на
            карте: адрес, часы работы, контакты и принимаемые вещи.
          </p>
          <div>
            <Button
              variant="green"
              size="lg"
              className="h-12 px-8 text-base font-semibold"
              render={<Link to="/map" />}
            >
              Найти пункт
            </Button>
          </div>
        </div>

        <div className="overflow-hidden bg-muted/40">
          <img
            src={placeholderMap}
            alt="Карта пунктов приёма и выдачи вещей"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}

function InfoTeaser() {
  return (
    <section className="rounded-[24px] border border-[#EDE4D8] bg-muted p-6 shadow-[0px_4px_20px_rgba(0,0,0,0.1)] md:p-10">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-bold text-foreground">Полезное</h2>
          <p className="max-w-2xl text-base text-foreground/70">
            Статьи и инструкции о подготовке, сортировке и уходе за вещами, а
            также об осознанном потреблении.
          </p>
        </div>
        <Button
          variant="blue"
          size="lg"
          className="h-12 px-8 text-base font-semibold"
          render={<Link to="/articles" />}
        >
          Читать статьи
        </Button>
      </div>
    </section>
  );
}
