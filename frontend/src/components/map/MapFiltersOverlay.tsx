import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

import { CategoryFilter } from "@/components/catalog/CategoryFilter";
import { FilterCheckbox } from "@/components/catalog/FilterCheckbox";
import { FilterSection } from "@/components/catalog/FilterSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatOptions } from "@/lib/catalogFilters";
import {
  countActiveMapFilters,
  pointStatusOptions,
  type MapFilterValues,
} from "@/lib/mapFilters";
import { cn } from "@/lib/utils";
import type { CategoryDto } from "@/types/api-aliases";

export type MapFiltersOverlayProps = {
  categories?: CategoryDto[];
  filters: MapFilterValues;
  onCategoryChange: (value: string | null) => void;
  onCityChange: (value: string) => void;
  onFormatChange: (value: string | null) => void;
  onStatusChange: (value: string | null) => void;
  onReset: () => void;
  className?: string;
};

function MapFiltersOverlay({
  categories,
  filters,
  onCategoryChange,
  onCityChange,
  onFormatChange,
  onStatusChange,
  onReset,
  className,
}: MapFiltersOverlayProps) {
  const [open, setOpen] = useState(false);
  const activeCount = countActiveMapFilters(filters);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <div
        className={cn(
          "pointer-events-none absolute inset-x-3 top-3 z-30 flex justify-end",
          className,
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls="map-filters-panel"
          onClick={() => setOpen((value) => !value)}
          className="pointer-events-auto flex h-10 items-center gap-2 rounded-xl border border-[#EDE4D8] bg-background/95 px-3 text-sm font-bold text-foreground shadow-[0px_4px_16px_rgba(0,0,0,0.14)] outline-none backdrop-blur transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-[#CDB894]"
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          Фильтры
          {activeCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-[#f36645] text-[11px] font-extrabold text-white">
              {activeCount}
            </span>
          )}
        </button>
      </div>
{open && (
        <>
          <button
            type="button"
            aria-label="Закрыть фильтры"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          />

          <div
            id="map-filters-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Фильтры пунктов обмена"
            className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_-8px_30px_rgba(0,0,0,0.18)] lg:absolute lg:inset-x-auto lg:top-3 lg:right-3 lg:bottom-auto lg:max-h-[calc(100%-1.5rem)] lg:w-[340px] lg:rounded-2xl lg:shadow-[0px_4px_24px_rgba(0,0,0,0.18)]"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-lg font-extrabold text-foreground">
                Фильтры
              </h2>
              <button
                type="button"
                aria-label="Закрыть фильтры"
                onClick={() => setOpen(false)}
                className="flex size-8 items-center justify-center rounded-lg text-foreground/70 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-[#CDB894]"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>

            <div className="flex flex-col gap-6">
              <FilterSection title="Тип вещей">
                <CategoryFilter
                  value={filters.category}
                  onChange={onCategoryChange}
                  categories={categories}
                />
              </FilterSection>

              <FilterSection title="Город">
                <Input
                  type="text"
                  value={filters.city}
                  onChange={(event) => onCityChange(event.target.value)}
                  placeholder="Например, Пенза"
                  className="h-11 rounded-auth-field px-4 text-base"
                />
              </FilterSection>

              <FilterSection title="Формат обмена">
                <div className="flex flex-col gap-2">
                  {formatOptions.map((option) => (
                    <FilterCheckbox
                      key={option.value}
                      id={`map-format-${option.value}`}
                      label={option.label}
                      checked={filters.format === option.value}
                      onCheckedChange={(checked) =>
                        onFormatChange(checked ? option.value : null)
                      }
                    />
                  ))}
                </div>
              </FilterSection>

              <FilterSection title="Статус пункта">
                <div className="flex flex-col gap-2">
                  {pointStatusOptions.map((option) => (
                    <FilterCheckbox
                      key={option.value}
                      id={`map-status-${option.value}`}
                      label={option.label}
                      checked={filters.status === option.value}
                      onCheckedChange={(checked) =>
                        onStatusChange(checked ? option.value : null)
                      }
                    />
                  ))}
                </div>
              </FilterSection>

              <Button
                type="button"
                variant="gray"
                disabled={activeCount === 0}
                onClick={onReset}
                className="h-10 w-full text-sm font-semibold"
              >
                Сбросить фильтры
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export { MapFiltersOverlay };