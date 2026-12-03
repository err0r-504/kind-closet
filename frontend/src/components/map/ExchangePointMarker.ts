import type { ExchangePointMarkerDto } from "@/types/api-aliases";
import type { LngLat, YMapMarker } from "@yandex/ymaps3-types";
import { pointStatusLabel } from "@/lib/mapFilters";
import { cn } from "@/lib/utils";
import type { YandexMapsApi } from "@/lib/yandexMaps/loadMap";

export type ExchangePointMarkerOptions = {
  selected?: boolean;
  onSelect?: (point: ExchangePointMarkerDto) => void;
  source?: string;
  zIndex?: number;
};

const statusStyles: Record<number, string> = {
  1: "border-white bg-[#2a9d8f] text-white",
  2: "border-white bg-[#f0ede5] text-[#cdbb98]",
  3: "border-white bg-[#e5e0da] text-[#757575]",
};

const markerIcon = `
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="size-5">
    <path d="M12 21s7-5.686 7-11a7 7 0 1 0-14 0c0 5.314 7 11 7 11Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="12" cy="10" r="2.4" fill="currentColor"/>
  </svg>
`;

function markerLabel(point: ExchangePointMarkerDto): string {
  return [
    point.title ?? "Пункт обмена",
    pointStatusLabel(point.status),
    point.address,
  ]
    .filter(Boolean)
    .join(". ");
}

function createMarkerContent(
  point: ExchangePointMarkerDto,
  selected: boolean,
  onSelect?: (point: ExchangePointMarkerDto) => void,
): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "relative pointer-events-auto";
  wrapper.style.transform = "translate(-50%, -50%)";

  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", markerLabel(point));
  button.setAttribute("aria-pressed", String(selected));
  button.className = cn(
    "relative flex size-11 items-center justify-center rounded-full border-2 shadow-[0px_4px_12px_rgba(0,0,0,0.22)] outline-none transition-transform duration-200",
    "focus-visible:ring-4 focus-visible:ring-[#f36645]/40 hover:scale-105",
    statusStyles[point.status ?? 1] ?? statusStyles[1],
    point.isPartner && "ring-2 ring-[#d9b36b] ring-offset-2 ring-offset-transparent",
    selected && "scale-110 shadow-[0px_0px_0px_4px_rgba(243,102,69,0.35),0px_6px_16px_rgba(0,0,0,0.25)]",
  );
  button.innerHTML = markerIcon;

  if (point.isPartner) {
    const partnerBadge = document.createElement("span");
    partnerBadge.setAttribute("aria-hidden", "true");
    partnerBadge.className =
      "absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full border border-[#d9b36b] bg-[#fff7e6] text-[11px] font-black leading-none text-[#a97718]";
    partnerBadge.textContent = "★";
    button.appendChild(partnerBadge);
  }

  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onSelect?.(point);
  });

  wrapper.appendChild(button);

  if (selected) {
    const popup = document.createElement("div");
    popup.className =
      "pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-10 w-max max-w-[240px] -translate-x-1/2 rounded-xl border border-[#EDE4D8] bg-background px-3 py-2 text-left shadow-[0px_4px_16px_rgba(0,0,0,0.18)]";

    const title = document.createElement("span");
    title.className = "block truncate text-sm font-bold text-foreground";
    title.textContent = point.title ?? "Пункт обмена";

    const address = document.createElement("span");
    address.className =
      "mt-0.5 block line-clamp-2 text-xs text-muted-foreground";
    address.textContent =
      [point.city, point.address].filter(Boolean).join(", ") ||
      "Адрес уточняется";

    popup.append(title, address);
    wrapper.appendChild(popup);
  }

  return wrapper;
}

export function createExchangePointMarker(
  api: YandexMapsApi,
  point: ExchangePointMarkerDto,
  coordinates: LngLat,
  options: ExchangePointMarkerOptions,
): YMapMarker {
  const content = createMarkerContent(
    point,
    options.selected ?? false,
    options.onSelect,
  );

  return new api.YMapMarker(
    {
      coordinates,
      ...(options.source ? { source: options.source } : {}),
      zIndex: options.zIndex ?? 100,
      properties: { pointId: point.id },
    },
    content,
  );
}