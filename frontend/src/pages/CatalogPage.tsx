import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import placeholderImage from "@/assets/images/placeholder-image.png";
import { CatalogEmptyState } from "@/components/catalog/CatalogEmptyState";
import { CatalogFilters } from "@/components/catalog/CatalogFilters";
import { CatalogSearchBar } from "@/components/catalog/CatalogSearchBar";
import { ListingCard } from "@/components/catalog/ListingCard";
import { ListingCardSkeleton } from "@/components/catalog/ListingCardSkeleton";
import { ListingModal } from "@/components/listing/ListingModal";
import type { Listing } from "@/components/listing/types";
import { Button } from "@/components/ui/button";
import { useCategoriesQuery } from "@/hooks/useCategories";
import { useListingsPagesQuery } from "@/hooks/useListings";
import {
  buildListingsQuery,
  CATALOG_PAGE_SIZE,
  catalogParamNames,
  exchangeFormatLabel,
  formatPublishedAt,
  parseListParam,
  parseNumberParam,
  parseSortParam,
  postTypeLabel,
  serializeListParam,
  sortOptions,
} from "@/lib/catalogFilters";
import type { CategoryDto, ListingCardDto } from "@/types/api-aliases";

const SEARCH_DEBOUNCE_MS = 300;

type UrlPatch = Record<string, string | null>;

type UpdateParamsOptions = {
  resetPage?: boolean;
  replace?: boolean;
};

function listingImage(listing: ListingCardDto): string {
  return listing.thumbnailUrl || placeholderImage;
}

function listingSubtitle(listing: ListingCardDto): string {
  return [exchangeFormatLabel(listing.exchangeFormat), listing.city]
    .filter(Boolean)
    .join(" · ");
}

function toModalListing(listing: ListingCardDto): Listing {
  const image = listingImage(listing);
  const subtitle = listingSubtitle(listing);

  return {
    id: listing.id,
    image,
    title: listing.title ?? "Без названия",
    description: subtitle,
    favorite: false,
    gallery: [image],
    leftStatus: { label: "Актуально", tone: "yellow" },
    rightStatus: { label: "Проверено", tone: "green" },
    fullDescription:
      "Подробное описание и все фотографии доступны в карточке объявления.",
    dealType:
      postTypeLabel(listing.postType) ??
      exchangeFormatLabel(listing.exchangeFormat) ??
      "—",
    publishedAt: formatPublishedAt(listing.createdAt),
    owner: { name: "Участник обмена" },
    address: {
      city: listing.city ?? "—",
      street: "—",
      building: "—",
      district: "—",
    },
  };
}

function buildCategorySlugMap(categories: CategoryDto[]): Map<string, number> {
  const map = new Map<string, number>();

  const walk = (items: CategoryDto[]) => {
    for (const item of items) {
      if (item.slug && item.id !== undefined) {
        map.set(item.slug, item.id);
      }

      if (item.subCategories) {
        walk(item.subCategories);
      }
    }
  };

  walk(categories);

  return map;
}
export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  const search = searchParams.get(catalogParamNames.search) ?? "";
  const category = searchParams.get(catalogParamNames.category);
  const city = searchParams.get(catalogParamNames.city) ?? "";
  const sort = parseSortParam(searchParams.get(catalogParamNames.sort));
  const page = Math.max(
    1,
    parseNumberParam(searchParams.get(catalogParamNames.page)) ?? 1,
  );

  const condition = useMemo(
    () => parseListParam(searchParams.get(catalogParamNames.condition)),
    [searchParams],
  );
  const format = useMemo(
    () => parseListParam(searchParams.get(catalogParamNames.format)),
    [searchParams],
  );
  const postType = useMemo(
    () => parseListParam(searchParams.get(catalogParamNames.postType)),
    [searchParams],
  );

  const [searchInput, setSearchInput] = useState(search);
  const lastWrittenSearch = useRef(search);

  const updateParams = useCallback(
    (patch: UrlPatch, options?: UpdateParamsOptions) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);

          for (const [key, value] of Object.entries(patch)) {
            if (value === null || value === "") {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }

          if (options?.resetPage ?? true) {
            next.delete(catalogParamNames.page);
          }

          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (searchInput === search) {
      return;
    }

    const timer = window.setTimeout(() => {
      lastWrittenSearch.current = searchInput;
      updateParams(
        { [catalogParamNames.search]: searchInput },
        { replace: true },
      );
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  useEffect(() => {
    if (search !== lastWrittenSearch.current) {
      lastWrittenSearch.current = search;
      setSearchInput(search);
    }
  }, [search]);

  const handleSearchSubmit = useCallback(() => {
    lastWrittenSearch.current = searchInput;
    updateParams(
      { [catalogParamNames.search]: searchInput },
      { replace: true },
    );
  }, [searchInput, updateParams]);

  const handleLoadMore = useCallback(() => {
    updateParams(
      { [catalogParamNames.page]: String(page + 1) },
      { resetPage: false },
    );
  }, [page, updateParams]);

  const handleReset = useCallback(() => {
    setSearchParams((current) => {
      const next = new URLSearchParams();
      const searchValue = current.get(catalogParamNames.search);

      if (searchValue) {
        next.set(catalogParamNames.search, searchValue);
      }

      return next;
    });
  }, [setSearchParams]);

  const handleCategoryChange = useCallback(
    (value: string | null) =>
      updateParams({ [catalogParamNames.category]: value }),
    [updateParams],
  );

  const handleCityChange = useCallback(
    (value: string) => updateParams({ [catalogParamNames.city]: value }),
    [updateParams],
  );

  const handleConditionChange = useCallback(
    (values: string[]) =>
      updateParams({
        [catalogParamNames.condition]: serializeListParam(values),
      }),
    [updateParams],
  );

  const handleFormatChange = useCallback(
    (values: string[]) =>
      updateParams({ [catalogParamNames.format]: serializeListParam(values) }),
    [updateParams],
  );

  const handlePostTypeChange = useCallback(
    (values: string[]) =>
      updateParams({
        [catalogParamNames.postType]: serializeListParam(values),
      }),
    [updateParams],
  );

  const handleSortChange = useCallback(
    (value: string) =>
      updateParams({
        [catalogParamNames.sort]: value === "newest" ? null : value,
      }),
    [updateParams],
  );

  const hasActiveFilters =
    category !== null ||
    city.trim() !== "" ||
    condition.length > 0 ||
    format.length > 0 ||
    postType.length > 0 ||
    sort !== "newest";

  const { data: categories } = useCategoriesQuery();

  const categorySlugToId = useMemo(
    () => buildCategorySlugMap(categories ?? []),
    [categories],
  );

  const categoryId = useMemo(() => {
    if (!category) {
      return undefined;
    }

    return parseNumberParam(category) ?? categorySlugToId.get(category);
  }, [category, categorySlugToId]);

  const queryParams = useMemo(
    () =>
      buildListingsQuery(
        { search, category, city, condition, format, postType, sort },
        categoryId,
      ),
    [search, category, city, condition, format, postType, sort, categoryId],
  );

  const results = useListingsPagesQuery(queryParams, page);

  const isLoading = results[0]?.isLoading ?? false;
  const isFetching = results.some((result) => result.isFetching);

  const listings = results.flatMap((result) => result.data ?? []);

  const visibleListings = useMemo(() => {
    let items = listings;

    if (condition.length > 0) {
      items = items.filter(
        (listing) =>
          listing.condition !== undefined &&
          condition.includes(String(listing.condition)),
      );
    }

    if (sort === "newest" || sort === "oldest") {
      const direction = sort === "newest" ? -1 : 1;

      items = [...items].sort(
        (a, b) =>
          direction * (a.createdAt ?? "").localeCompare(b.createdAt ?? ""),
      );
    }

    return items;
  }, [listings, condition, sort]);

  const lastCompletedSize =
    results.filter((result) => result.data !== undefined).at(-1)?.data
      ?.length ?? 0;
  const hasMore = lastCompletedSize >= CATALOG_PAGE_SIZE;

  return (
    <div className="mx-auto w-full max-w-[1600px] pb-16">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[22%_1fr]">
        <CatalogFilters
          className="lg:sticky lg:top-28 lg:self-start"
          categories={categories}
          category={category}
          city={city}
          condition={condition}
          format={format}
          postType={postType}
          hasActiveFilters={hasActiveFilters}
          onCategoryChange={handleCategoryChange}
          onCityChange={handleCityChange}
          onConditionChange={handleConditionChange}
          onFormatChange={handleFormatChange}
          onPostTypeChange={handlePostTypeChange}
          onReset={handleReset}
        />

        <div className="flex min-w-0 flex-col gap-6">
          <CatalogSearchBar
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={handleSearchSubmit}
            onClear={() => setSearchInput("")}
          />

          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-muted-foreground">
              Страница {page}
            </span>

            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="hidden sm:inline">Сортировка:</span>
              <select
                value={sort}
                onChange={(event) => handleSortChange(event.target.value)}
                className="h-10 rounded-md border border-input-border bg-input px-3 text-sm font-medium text-input-foreground shadow-xs outline-none focus-visible:border-input-border-focus focus-visible:ring-3 focus-visible:ring-input-border-focus/30"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: CATALOG_PAGE_SIZE }).map((_, index) => (
                <ListingCardSkeleton key={index} />
              ))}
            </div>
          ) : visibleListings.length === 0 ? (
            <CatalogEmptyState
              onReset={handleReset}
              resetDisabled={!hasActiveFilters}
            />
          ) : (
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
              {visibleListings.map((listing, index) => (
                <ListingCard
                  key={listing.id ?? `listing-${index}`}
                  image={listingImage(listing)}
                  title={listing.title ?? "Без названия"}
                  description={listingSubtitle(listing)}
                  entityType="listing"
                  entityId={listing.id}
                  onClick={() => setSelectedListing(toModalListing(listing))}
                />
              ))}
            </div>
          )}

          {!isLoading && hasMore && (
            <div className="flex flex-col items-center gap-3 pt-2">
              <Button
                type="button"
                variant="green"
                size="lg"
                disabled={isFetching}
                onClick={handleLoadMore}
                className="h-11 min-w-[200px] text-base font-semibold"
              >
                {isFetching ? "Загружаем…" : "Показать ещё"}
              </Button>
              <span className="text-sm font-semibold text-muted-foreground">
                Страница {page}
              </span>
            </div>
          )}
        </div>
      </div>

      <ListingModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
      />
    </div>
  );
}
