import type { KeyboardEvent, MouseEvent } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router";

import { FavoriteButton } from "@/components/listing/FavoriteButton";
import { Button } from "@/components/ui/button";
import { exchangeFormatLabel } from "@/lib/catalogFilters";
import { pointStatusLabel } from "@/lib/mapFilters";
import { cn } from "@/lib/utils";
import type { ExchangePointMarkerDto } from "@/types/api-aliases";

const statusStyles: Record<number, string> = {
  1: "border-[#2a9d8f]/30 bg-[#DDF0EC] text-[#2a9d8f]",
  2: "border-[#cdbb98]/40 bg-[#F0EDE5] text-[#a98d58]",
  3: "border-[#757575]/20 bg-[#F0EDEA] text-[#757575]",
};

type ExchangePointCardProps = {
  point: ExchangePointMarkerDto;
  selected?: boolean;
  onSelect?: (point: ExchangePointMarkerDto) => void;
  className?: string;
};

function ExchangePointCard({
  point,
  selected = false,
  onSelect,
  className,
}: ExchangePointCardProps) {
  const title = point.title ?? "Пункт обмена";
  const address =
    [point.city, point.address].filter(Boolean).join(", ") ||
    "Адрес уточняется";
  const status = pointStatusLabel(point.status) ?? "Статус не указан";
  const formats = (point.supportedFormats ?? [])
    .map((format) => exchangeFormatLabel(format))
    .filter((format): format is string => Boolean(format));

  const handleSelect = () => onSelect?.(point);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (onSelect && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      handleSelect();
    }
  };

  const handleOpenClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.stopPropagation();
  };

  return (
    <article
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={handleSelect}
      onKeyDown={handleKeyDown}
      className={cn(
        "group/card flex cursor-pointer flex-col gap-3 rounded-2xl border bg-background p-4 text-left shadow-[0px_4px_16px_rgba(0,0,0,0.08)] outline-none transition-colors",
        "hover:border-[#CDB894] focus-visible:ring-2 focus-visible:ring-[#CDB894]",
        selected ? "border-[#f36645]" : "border-[#EDE4D8]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex h-5 items-center rounded-full border px-2 text-[11px] font-bold",
                statusStyles[point.status ?? 1] ?? statusStyles[1],
              )}
            >
              {status}
            </span>

            {point.isPartner && (
              <span className="inline-flex h-5 items-center rounded-full border border-[#d9b36b]/50 bg-[#FFF7E6] px-2 text-[11px] font-bold text-[#a97718]">
                ★ Партнёр
              </span>
            )}
          </div>

          <h3 className="truncate text-base font-bold text-foreground">
            {title}
          </h3>

          <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="line-clamp-2">{address}</span>
          </p>
        </div>

        {point.id && (
          <FavoriteButton
            entityType="exchange_point"
            entityId={point.id}
            className="shrink-0"
          />
        )}
      </div>

      {formats.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {formats.map((format) => (
            <span
              key={format}
              className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-xs font-semibold text-foreground/70"
            >
              {format}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        <span className="text-xs font-semibold text-muted-foreground">
          {point.city ?? "Город не указан"}
        </span>

        {point.id && (
          <Button
            variant="green"
            className="h-9 px-4 text-sm font-semibold"
            render={
              <Link
                to={`/points/${point.id}`}
                aria-label={`Открыть пункт «${title}»`}
                onClick={handleOpenClick}
              />
            }
          >
            Открыть пункт
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        )}
      </div>
    </article>
  );
}

export { ExchangePointCard };
export type { ExchangePointCardProps };