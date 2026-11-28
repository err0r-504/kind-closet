import { useCallback, useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router";

import { MapContainer } from "@/components/map/MapContainer";
import { MapFiltersOverlay } from "@/components/map/MapFiltersOverlay";
import { ExchangePointCard } from "@/components/points/ExchangePointCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoriesQuery } from "@/hooks/useCategories";
import { useExchangePointsQuery } from "@/hooks/useExchangePoints";
import {
  buildCategorySlugMap,
  catalogParamNames,
  resolveCategoryId,
} from "@/lib/catalogFilters";
import {
  DEFAULT_MAP_ZOOM,
  resolveCityCenter,
  SELECTED_POINT_ZOOM,
  toMapCoordinates,
} from "@/lib/mapDefaults";
import {
  buildExchangePointsQuery,
  countActiveMapFilters,
  mapParamNames,
  type MapFilterValues,
} from "@/lib/mapFilters";
import type { ExchangePointMarkerDto } from "@/types/api-aliases";

type UrlPatch = Record<string, string | null>;

type UpdateParamsOptions = {
  replace?: boolean;
};

function usePointCardRefs() {
  const cardRefs = useRef(new Map<string, HTMLDivElement>());

  const setCardRef = useCallback(
    (id: string, node: HTMLDivElement | null) => {
      if (node) {
        cardRefs.current.set(id, node);
      } else {
        cardRefs.current.delete(id);
      }
    },
    [],
  );

  return { cardRefs, setCardRef };
}

function MapPointsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-2xl border border-[#EDE4D8] bg-background p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </div>
            <Skeleton className="size-10 rounded-[10px]" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-9 w-36 rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MapPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cardRefs, setCardRef } = usePointCardRefs();

  const category = searchParams.get(catalogParamNames.category);
  const city = searchParams.get(catalogParamNames.city) ?? "";
  const format = searchParams.get(catalogParamNames.format);
  const status = searchParams.get(mapParamNames.status);
  const selectedPointId = searchParams.get(mapParamNames.point);

  const filters = useMemo<MapFilterValues>(
    () => ({
      category: category || null,
      city,
      format: format || null,
      status: status || null,
    }),
    [category, city, format, status],
  );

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

          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const handleCategoryChange = useCallback(
    (value: string | null) =>
      updateParams({
        [catalogParamNames.category]: value,
        [mapParamNames.point]: null,
      }),
    [updateParams],
  );

  const handleCityChange = useCallback(
    (value: string) =>
      updateParams({
        [catalogParamNames.city]: value,
        [mapParamNames.point]: null,
      }),
    [updateParams],
  );

  const handleFormatChange = useCallback(
    (value: string | null) =>
      updateParams({
        [catalogParamNames.format]: value,
        [mapParamNames.point]: null,
      }),
    [updateParams],
  );

  const handleStatusChange = useCallback(
    (value: string | null) =>
      updateParams({
        [mapParamNames.status]: value,
        [mapParamNames.point]: null,
      }),
    [updateParams],
  );

  const handleReset = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const categoriesQuery = useCategoriesQuery();
  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );

  const categorySlugToId = useMemo(
    () => buildCategorySlugMap(categories),
    [categories],
  );

  const categoryId = useMemo(
    () => resolveCategoryId(category, categorySlugToId),
    [category, categorySlugToId],
  );

  const queryParams = useMemo(
    () => buildExchangePointsQuery(filters, categoryId),
    [filters, categoryId],
  );

  const pointsQuery = useExchangePointsQuery(queryParams);
  const points = useMemo(() => pointsQuery.data ?? [], [pointsQuery.data]);

  const selectedPoint = useMemo(
    () => points.find((point) => point.id === selectedPointId) ?? null,
    [points, selectedPointId],
  );

  const selectedCoordinates = useMemo(
    () =>
      selectedPoint
        ? toMapCoordinates(selectedPoint.latitude, selectedPoint.longitude)
        : null,
    [selectedPoint],
  );

  const firstPointCoordinates = useMemo(() => {
    for (const point of points) {
      const coordinates = toMapCoordinates(point.latitude, point.longitude);

      if (coordinates) {
        return coordinates;
      }
    }

    return null;
  }, [points]);

  const mapCenter =
    selectedCoordinates ??
    firstPointCoordinates ??
    resolveCityCenter(city);
  const mapZoom = selectedCoordinates
    ? SELECTED_POINT_ZOOM
    : firstPointCoordinates
      ? 12
      : DEFAULT_MAP_ZOOM;

  useEffect(() => {
    if (!selectedPointId) {
      return;
    }

    cardRefs.current.get(selectedPointId)?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [selectedPointId, cardRefs]);

  const handlePointSelect = useCallback(
    (point: ExchangePointMarkerDto) => {
      if (!point.id) {
        return;
      }

      updateParams({ [mapParamNames.point]: point.id }, { replace: true });
    },
    [updateParams],
  );

  const activeFilters = countActiveMapFilters(filters);
  const isLoading = pointsQuery.isPending;
  const isError = pointsQuery.isError;

  return (
    <div className="mx-auto w-full max-w-[1600px] pb-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground md:text-3xl">
            Пункты приёма и обмена
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Выберите пункт на карте или в списке, чтобы увидеть подробности.
          </p>
        </div>

        <Button
          variant="blue"
          className="h-10 px-5 text-sm font-semibold"
          render={<Link to="/catalog" />}
        >
          Вернуться в каталог
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <aside className="order-2 flex min-w-0 flex-col gap-3 lg:order-1 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:pr-1">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-foreground">
              {isLoading
                ? "Загружаем пункты…"
                : `Найдено пунктов: ${points.length}`}
            </p>
            {activeFilters > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-[#2a9d8f] underline-offset-4 hover:underline"
              >
                Сбросить фильтры
              </button>
            )}
          </div>

          {isLoading && <MapPointsSkeleton />}

          {!isLoading && isError && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-5 py-10 text-center">
              <p className="text-lg font-bold text-foreground">
                Не удалось загрузить пункты
              </p>
              <p className="text-sm text-muted-foreground">
                Проверьте подключение и попробуйте ещё раз.
              </p>
              <Button
                type="button"
                variant="green"
                disabled={pointsQuery.isFetching}
                onClick={() => void pointsQuery.refetch()}
                className="h-10 px-5 text-sm font-semibold"
              >
                {pointsQuery.isFetching ? "Загружаем…" : "Повторить"}
              </Button>
            </div>
          )}

          {!isLoading && !isError && points.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-5 py-10 text-center">
              <p className="text-lg font-bold text-foreground">
                Пункты не найдены
              </p>
              <p className="text-sm text-muted-foreground">
                Попробуйте изменить фильтры или указать другой город.
              </p>
              <Button
                type="button"
                variant="green"
                disabled={activeFilters === 0}
                onClick={handleReset}
                className="h-10 px-5 text-sm font-semibold"
              >
                Сбросить фильтры
              </Button>
            </div>
          )}

          {!isLoading &&
            !isError &&
            points.map((point, index) => {
              const cardKey = point.id ?? `point-${index}`;

              return (
                <div
                  key={cardKey}
                  ref={(node) => {
                    if (point.id) {
                      setCardRef(point.id, node);
                    }
                  }}
                >
                  <ExchangePointCard
                    point={point}
                    selected={point.id === selectedPointId}
                    onSelect={handlePointSelect}
                  />
                </div>
              );
            })}
        </aside>

        <section className="order-1 h-[65vh] min-h-[420px] lg:order-2 lg:sticky lg:top-28 lg:h-[calc(100vh-9rem)]">
          <MapContainer
            points={points}
            selectedPointId={selectedPointId}
            onPointClick={handlePointSelect}
            center={mapCenter}
            zoom={mapZoom}
            fallbackCenter={resolveCityCenter(city)}
            className="h-full"
          >
            <MapFiltersOverlay
              categories={categories}
              filters={filters}
              onCategoryChange={handleCategoryChange}
              onCityChange={handleCityChange}
              onFormatChange={handleFormatChange}
              onStatusChange={handleStatusChange}
              onReset={handleReset}
            />
          </MapContainer>
        </section>
      </div>
    </div>
  );
}
