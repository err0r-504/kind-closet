import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import placeholderForMap from "@/assets/images/placeholder-for-map.png";
import { MapControls, type MapLayer } from "@/components/map/MapControls";
import {
  createExchangePointClusterer,
  EXCHANGE_POINTS_SOURCE,
} from "@/components/map/MapClusterer";
import type { YMap, YMapEntity } from "@yandex/ymaps3-types";
import {
  DEFAULT_MAP_ZOOM,
  LOCATION_ZOOM,
  resolveCityCenter,
  type MapCoordinates,
} from "@/lib/mapDefaults";
import {
  isYandexMapsConfigured,
  loadYandexMaps,
  type YandexMapsApi,
} from "@/lib/yandexMaps/loadMap";
import { cn } from "@/lib/utils";
import type { ExchangePointMarkerDto } from "@/types/api-aliases";

type MapStatus = "loading" | "ready" | "unavailable";

type SatelliteLayerConstructor = new (props?: {
  visible?: boolean;
}) => YMapEntity<unknown>;

type MapContainerProps = {
  points: ExchangePointMarkerDto[];
  onPointClick?: (point: ExchangePointMarkerDto) => void;
  selectedPointId?: string | null;
  center?: MapCoordinates;
  zoom?: number;
  fallbackCenter?: MapCoordinates;
  className?: string;
  children?: ReactNode;
};

function removeChildIfPresent(map: YMap, entity: YMapEntity<unknown> | null) {
  if (!entity) {
    return;
  }

  try {
    if (map.children.includes(entity)) {
      map.removeChild(entity);
    }
  } catch {}
}

function MapContainer({
  points,
  onPointClick,
  selectedPointId,
  center = resolveCityCenter(),
  zoom = DEFAULT_MAP_ZOOM,
  fallbackCenter = resolveCityCenter(),
  className,
  children,
}: MapContainerProps) {
  const [status, setStatus] = useState<MapStatus>(
    isYandexMapsConfigured() ? "loading" : "unavailable",
  );
  const [layer, setLayer] = useState<MapLayer>("scheme");
  const [satelliteAvailable, setSatelliteAvailable] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapVersion, setMapVersion] = useState(0);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<YMap | null>(null);
  const apiRef = useRef<YandexMapsApi | null>(null);
  const schemeLayerRef = useRef<YMapEntity<unknown> | null>(null);
  const satelliteLayerRef = useRef<YMapEntity<unknown> | null>(null);
  const onPointClickRef = useRef(onPointClick);

  useEffect(() => {
    onPointClickRef.current = onPointClick;
  }, [onPointClick]);

  useEffect(() => {
    let cancelled = false;
    let map: YMap | null = null;

    if (!isYandexMapsConfigured()) {
      return;
    }

    loadYandexMaps()
      .then((api) => {
        if (cancelled || !api || !mapContainerRef.current) {
          if (!cancelled) {
            setStatus("unavailable");
          }
          return;
        }

        apiRef.current = api;
        map = new api.YMap(mapContainerRef.current, {
          location: { center, zoom },
          showScaleInCopyrights: false,
          copyrightsPosition: "bottom left",
        });

        const schemeLayer = new api.YMapDefaultSchemeLayer({});
        map.addChild(new api.YMapDefaultFeaturesLayer({ zIndex: 1800 }));
        map.addChild(schemeLayer);

        schemeLayerRef.current = schemeLayer;
        mapRef.current = map;

        const satelliteConstructor = (
          api as unknown as {
            YMapDefaultSatelliteLayer?: SatelliteLayerConstructor;
          }
        ).YMapDefaultSatelliteLayer;

        setSatelliteAvailable(Boolean(satelliteConstructor));
        setStatus("ready");
        setMapVersion((version) => version + 1);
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
      schemeLayerRef.current = null;
      satelliteLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || status !== "ready") {
      return;
    }

    map.setLocation({ center, zoom, duration: 250 });
  }, [center, zoom, status, mapVersion]);

  useEffect(() => {
    const map = mapRef.current;
    const api = apiRef.current;

    if (!map || !api || status !== "ready") {
      return;
    }

    if (layer === "scheme") {
      removeChildIfPresent(map, satelliteLayerRef.current);
      satelliteLayerRef.current = null;

      if (!schemeLayerRef.current) {
        const schemeLayer = new api.YMapDefaultSchemeLayer({});
        map.addChild(schemeLayer);
        schemeLayerRef.current = schemeLayer;
      }

      return;
    }

    const SatelliteLayer = (
      api as unknown as {
        YMapDefaultSatelliteLayer?: SatelliteLayerConstructor;
      }
    ).YMapDefaultSatelliteLayer;

    if (!SatelliteLayer) {
      setLayer("scheme");
      return;
    }

    removeChildIfPresent(map, schemeLayerRef.current);
    schemeLayerRef.current = null;

    if (!satelliteLayerRef.current) {
      const satelliteLayer = new SatelliteLayer({});
      map.addChild(satelliteLayer);
      satelliteLayerRef.current = satelliteLayer;
    }
  }, [layer, status, mapVersion]);

  useEffect(() => {
    const map = mapRef.current;
    const api = apiRef.current;

    if (!map || !api || status !== "ready" || points.length === 0) {
      return;
    }

    let cancelled = false;
    let dataSource: YMapEntity<unknown> | null = null;
    let markersLayer: YMapEntity<unknown> | null = null;
    let clustererEntity: YMapEntity<unknown> | null = null;

    void createExchangePointClusterer({
      api,
      map,
      points,
      selectedPointId,
      onPointSelect: (point) => onPointClickRef.current?.(point),
    })
      .then((result) => {
        if (cancelled || !result) {
          return;
        }

        dataSource = new api.YMapFeatureDataSource({
          id: EXCHANGE_POINTS_SOURCE,
        });
        markersLayer = new api.YMapLayer({
          source: EXCHANGE_POINTS_SOURCE,
          type: "markers",
          zIndex: 1800,
        });
        clustererEntity = result.entity;

        map.addChild(dataSource);
        map.addChild(markersLayer);
        map.addChild(clustererEntity);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      removeChildIfPresent(map, clustererEntity);
      removeChildIfPresent(map, markersLayer);
      removeChildIfPresent(map, dataSource);
    };
  }, [points, selectedPointId, status, mapVersion]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const wrapper = wrapperRef.current;

    if (!wrapper) {
      return;
    }

    if (document.fullscreenElement === wrapper) {
      void document.exitFullscreen();
      return;
    }

    void wrapper.requestFullscreen().catch(() => {
      toast.error("Не удалось открыть карту на весь экран");
    });
  }, []);

  const handleLocate = useCallback(() => {
    const map = mapRef.current;

    if (!map) {
      return;
    }

    const showFallback = () => {
      map.setLocation({
        center: fallbackCenter,
        zoom: LOCATION_ZOOM,
        duration: 500,
      });
    };

    if (!navigator.geolocation) {
      showFallback();
      toast.info("Геолокация недоступна. Показываем город по умолчанию.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        map.setLocation({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: LOCATION_ZOOM,
          duration: 500,
        });
        setIsLocating(false);
      },
      () => {
        showFallback();
        setIsLocating(false);
        toast.info(
          "Не удалось определить местоположение. Показываем город по умолчанию.",
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 60_000,
      },
    );
  }, [fallbackCenter]);

  const fullscreenAvailable =
    typeof document !== "undefined" && document.fullscreenEnabled;

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "relative h-full min-h-[240px] overflow-hidden rounded-2xl border border-[#EDE4D8] bg-muted/30 shadow-[0px_4px_20px_rgba(0,0,0,0.1)]",
        className,
      )}
    >
      <div
        ref={mapContainerRef}
        className="absolute inset-0"
        role="region"
        aria-label="Интерактивная карта пунктов обмена"
      />

      {status === "ready" && (
        <MapControls
          layer={layer}
          onLayerChange={setLayer}
          onLocate={handleLocate}
          isLocating={isLocating}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          satelliteAvailable={satelliteAvailable}
          fullscreenAvailable={fullscreenAvailable}
        />
      )}

      {children}

      {status !== "ready" && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center overflow-hidden bg-muted/40 p-6 text-center"
          role="status"
          aria-live="polite"
        >
          <img
            src={placeholderForMap}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full object-cover opacity-60"
          />
          <div className="relative flex max-w-[360px] flex-col items-center gap-2 rounded-2xl border border-[#EDE4D8] bg-background/95 px-6 py-5 shadow-[0px_4px_20px_rgba(0,0,0,0.14)]">
            {status === "loading" ? (
              <>
                <Loader2
                  className="size-7 animate-spin text-primary"
                  aria-hidden
                />
                <p className="text-lg font-bold text-foreground">
                  Загружаем карту…
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-foreground">
                  Карта недоступна
                </p>
                <p className="text-sm text-muted-foreground">
                  Проверьте ключ Яндекс Карт или попробуйте обновить страницу.
                  Список пунктов работает без карты.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { MapContainer };
export type { MapContainerProps };
