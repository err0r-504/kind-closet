import {
  Loader2,
  LocateFixed,
  Maximize2,
  Minimize2,
  Satellite,
} from "lucide-react";

import { cn } from "@/lib/utils";

export type MapLayer = "scheme" | "satellite";

export type MapControlsProps = {
  layer: MapLayer;
  onLayerChange: (layer: MapLayer) => void;
  onLocate: () => void;
  isLocating?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  satelliteAvailable?: boolean;
  fullscreenAvailable?: boolean;
  className?: string;
};

function MapControls({
  layer,
  onLayerChange,
  onLocate,
  isLocating = false,
  isFullscreen = false,
  onToggleFullscreen,
  satelliteAvailable = true,
  fullscreenAvailable = true,
  className,
}: MapControlsProps) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3",
        className,
      )}
    >
      <div className="pointer-events-auto flex w-fit items-center gap-1 rounded-xl border border-[#EDE4D8] bg-background/95 p-1 shadow-[0px_4px_16px_rgba(0,0,0,0.14)] backdrop-blur">
        <button
          type="button"
          aria-pressed={layer === "scheme"}
          onClick={() => onLayerChange("scheme")}
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors",
            "outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
            layer === "scheme"
              ? "bg-[#DDF0EC] text-[#2a9d8f]"
              : "text-foreground/70 hover:bg-muted",
          )}
        >
          Схема
        </button>
        <button
          type="button"
          aria-pressed={layer === "satellite"}
          disabled={!satelliteAvailable}
          onClick={() => onLayerChange("satellite")}
          title={
            satelliteAvailable ? "Спутниковый слой" : "Слой недоступен"
          }
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors",
            "outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894] disabled:cursor-not-allowed disabled:opacity-45",
            layer === "satellite"
              ? "bg-[#E0F2FE] text-[#0284c7]"
              : "text-foreground/70 hover:bg-muted",
          )}
        >
          <Satellite className="size-4" aria-hidden />
          Спутник
        </button>
      </div>

      <div className="pointer-events-auto ml-auto flex flex-col gap-2">
        <button
          type="button"
          aria-label="Моя геолокация"
          title="Моя геолокация"
          disabled={isLocating}
          onClick={onLocate}
          className="flex size-10 items-center justify-center rounded-xl border border-[#EDE4D8] bg-background/95 text-foreground shadow-[0px_4px_16px_rgba(0,0,0,0.14)] outline-none backdrop-blur transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-[#CDB894] disabled:opacity-60"
        >
          {isLocating ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <LocateFixed className="size-5" aria-hidden />
          )}
        </button>

        {fullscreenAvailable && onToggleFullscreen && (
          <button
            type="button"
            aria-label={
              isFullscreen
                ? "Выйти из полноэкранного режима"
                : "Полноэкранный режим"
            }
            title={
              isFullscreen
                ? "Выйти из полноэкранного режима"
                : "Полноэкранный режим"
            }
            onClick={onToggleFullscreen}
            className="flex size-10 items-center justify-center rounded-xl border border-[#EDE4D8] bg-background/95 text-foreground shadow-[0px_4px_16px_rgba(0,0,0,0.14)] outline-none backdrop-blur transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-[#CDB894]"
          >
            {isFullscreen ? (
              <Minimize2 className="size-5" aria-hidden />
            ) : (
              <Maximize2 className="size-5" aria-hidden />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export { MapControls };