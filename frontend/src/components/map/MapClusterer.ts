import type { Feature } from "@yandex/ymaps3-clusterer";
import type { LngLat, YMap, YMapEntity } from "@yandex/ymaps3-types";
import { createExchangePointMarker } from "@/components/map/ExchangePointMarker";
import { toMapCoordinates } from "@/lib/mapDefaults";
import type { ExchangePointMarkerDto } from "@/types/api-aliases";
import type { YandexMapsApi } from "@/lib/yandexMaps/loadMap";

export const EXCHANGE_POINTS_SOURCE = "exchange-points-source";

export type CreateExchangePointClustererOptions = {
  api: YandexMapsApi;
  map: YMap;
  points: ExchangePointMarkerDto[];
  selectedPointId?: string | null;
  onPointSelect?: (point: ExchangePointMarkerDto) => void;
};

export type ExchangePointClusterer = {
  entity: YMapEntity<unknown>;
  features: Feature[];
};

function createClusterContent(
  coordinates: LngLat,
  features: Feature[],
  map: YMap,
): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "pointer-events-auto";
  wrapper.style.transform = "translate(-50%, -50%)";

  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute(
    "aria-label",
    `Кластер из ${features.length} пунктов. Приблизить карту`,
  );
  button.className =
    "relative flex size-12 items-center justify-center rounded-full border-2 border-white bg-[#f36645] text-sm font-extrabold text-white shadow-[0px_4px_14px_rgba(0,0,0,0.24)] outline-none transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-[#f36645]/40";
  button.textContent = String(features.length > 99 ? "99+" : features.length);

  const hasPartner = features.some((feature) => {
    const point = feature.properties?.point as
      | ExchangePointMarkerDto
      | undefined;

    return point?.isPartner === true;
  });

  if (hasPartner) {
    const badge = document.createElement("span");
    badge.setAttribute("aria-hidden", "true");
    badge.className =
      "absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full border border-[#d9b36b] bg-[#fff7e6] text-[11px] font-black leading-none text-[#a97718]";
    badge.textContent = "★";
    button.appendChild(badge);
  }

  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    map.setLocation({
      center: coordinates,
      zoom: Math.min(map.zoom + 2, 18),
      duration: 300,
    });
  });

  wrapper.appendChild(button);

  return wrapper;
}

export async function createExchangePointClusterer({
  api,
  map,
  points,
  selectedPointId,
  onPointSelect,
}: CreateExchangePointClustererOptions): Promise<ExchangePointClusterer | null> {
  const { YMapClusterer, clusterByGrid } =
    await import("@yandex/ymaps3-clusterer");

  const features: Feature[] = [];

  for (const point of points) {
    const coordinates = toMapCoordinates(point.latitude, point.longitude);

    if (!coordinates || !point.id) {
      continue;
    }

    features.push({
      type: "Feature",
      id: point.id,
      geometry: { type: "Point", coordinates },
      properties: { point },
    });
  }

  const marker = (feature: Feature): YMapEntity<unknown> => {
    const point = feature.properties?.point as
      | ExchangePointMarkerDto
      | undefined;
    const coordinates = feature.geometry.coordinates;
    const fallbackPoint: ExchangePointMarkerDto = {
      id: feature.id,
      latitude: coordinates[1],
      longitude: coordinates[0],
    };

    return createExchangePointMarker(api, point ?? fallbackPoint, coordinates, {
      source: EXCHANGE_POINTS_SOURCE,
      selected: point?.id !== undefined && point.id === selectedPointId,
      onSelect: onPointSelect,
    });
  };

  const cluster = (
    coordinates: LngLat,
    clusterFeatures: Feature[],
  ): YMapEntity<unknown> =>
    new api.YMapMarker(
      {
        coordinates,
        source: EXCHANGE_POINTS_SOURCE,
        zIndex: 200,
      },
      createClusterContent(coordinates, clusterFeatures, map),
    );

  return {
    entity: new YMapClusterer({
      method: clusterByGrid({ gridSize: 64 }),
      features,
      marker,
      cluster,
      maxZoom: 18,
    }),
    features,
  };
}
