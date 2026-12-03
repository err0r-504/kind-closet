import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { YMap, YMapMarker } from "@yandex/ymaps3-types";

import placeholderForMap from "@/assets/images/placeholder-for-map.png";
import { createExchangePointMarker } from "@/components/map/ExchangePointMarker";
import { LOCATION_ZOOM, type MapCoordinates } from "@/lib/mapDefaults";
import {
  isYandexMapsConfigured,
  loadYandexMaps,
  type YandexMapsApi,
} from "@/lib/yandexMaps/loadMap";
import { cn } from "@/lib/utils";
import type { ExchangePointMarkerDto } from "@/types/api-aliases";

type MapStatus = "loading" | "ready" | "unavailable";

type ListingLocationMapProps = {
  coordinates: MapCoordinates;
  title?: string | null;
  city?: string | null;
  address?: string | null;
  zoom?: number;
  className?: string;
};

function ListingLocationMap({
  coordinates,
  title,
  city,
  address,
  zoom = LOCATION_ZOOM,
  className,
}: ListingLocationMapProps) {
  const [status, setStatus] = useState<MapStatus>(
    isYandexMapsConfigured() ? "loading" : "unavailable",
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<YMap | null>(null);
  const apiRef = useRef<YandexMapsApi | null>(null);
  const initialCoordinatesRef = useRef<MapCoordinates>(coordinates);
  const initialZoomRef = useRef(zoom);

  useEffect(() => {
    if (!isYandexMapsConfigured()) {
      return;
    }

    let cancelled = false;
    let map: YMap | null = null;

    loadYandexMaps()
      .then((api) => {
        if (cancelled || !api || !containerRef.current) {
          if (!cancelled) {
            setStatus("unavailable");
          }
          return;
        }

        apiRef.current = api;
        map = new api.YMap(containerRef.current, {
          location: {
            center: initialCoordinatesRef.current,
            zoom: initialZoomRef.current,
          },
          showScaleInCopyrights: false,
          copyrightsPosition: "bottom left",
        });

        map.addChild(new api.YMapDefaultFeaturesLayer({ zIndex: 1800 }));
        map.addChild(new api.YMapDefaultSchemeLayer({}));
        mapRef.current = map;
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("unavailable");
        }
      });

    return () => {
      cancelled = true;
      map?.destroy();
      mapRef.current = null;
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || status !== "ready") {
      return;
    }

    map.setLocation({ center: coordinates, zoom, duration: 250 });
  }, [coordinates, zoom, status]);

  useEffect(() => {
    const map = mapRef.current;
    const api = apiRef.current;

    if (!map || !api || status !== "ready") {
      return;
    }

    const point: ExchangePointMarkerDto = {
      id: "listing-location",
      title: title ?? "Расположение вещи",
      city: city ?? undefined,
      address: address ?? undefined,
      latitude: coordinates[1],
      longitude: coordinates[0],
      status: 1,
    };

    const marker = createExchangePointMarker(api, point, coordinates, {
      zIndex: 1200,
    });

    map.addChild(marker);

    return () => {
      try {
        if (map.children.includes(marker as YMapMarker)) {
          map.removeChild(marker);
        }
      } catch {}
    };
  }, [coordinates, status, title, city, address]);

  return (
    <div
      className={cn(
        "relative min-h-[120px] overflow-hidden rounded-2xl border border-[#EDE4D8] bg-muted/30 shadow-[0px_4px_20px_rgba(0,0,0,0.1)]",
        className,
      )}
    >
      <div
        ref={containerRef}
        className="absolute inset-0"
        role="region"
        aria-label="Карта расположения вещи"
      />

      {status !== "ready" && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center overflow-hidden bg-muted/40 p-4 text-center"
          role="status"
          aria-live="polite"
        >
          <img
            src={placeholderForMap}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full object-cover opacity-60"
          />
          <div className="relative flex max-w-[260px] flex-col items-center gap-1.5 rounded-xl border border-[#EDE4D8] bg-background/95 px-4 py-3 shadow-[0px_4px_20px_rgba(0,0,0,0.14)]">
            {status === "loading" ? (
              <>
                <Loader2
                  className="size-5 animate-spin text-primary"
                  aria-hidden
                />
                <p className="text-sm font-bold text-foreground">
                  Загружаем карту…
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold text-foreground">
                  Карта недоступна
                </p>
                <p className="text-xs text-muted-foreground">
                  Проверьте ключ Яндекс Карт или обновите страницу.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { ListingLocationMap };
export type { ListingLocationMapProps };
