import { useCallback, useMemo, type ReactNode } from "react";
import { isAxiosError } from "axios";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Clock, Locate, MapPin, Phone, Store } from "lucide-react";

import placeholderImage from "@/assets/images/placeholder-image.png";
import { ListingCard } from "@/components/catalog/ListingCard";
import { FavoriteButton } from "@/components/listing/FavoriteButton";
import { MapContainer } from "@/components/map/MapContainer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoriesQuery } from "@/hooks/useCategories";
import { useExchangePointQuery } from "@/hooks/useExchangePoints";
import { exchangeFormatLabel } from "@/lib/catalogFilters";
import { toMapCoordinates } from "@/lib/mapDefaults";
import { pointStatusLabel } from "@/lib/mapFilters";
import { isPointStaffRole } from "@/lib/userRoles";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type {
  CategoryDto,
  ExchangePointDetailsDto,
  ExchangePointMarkerDto,
  ListingCardDto,
} from "@/types/api-aliases";

const statusStyles: Record<number, string> = {
  1: "border-[#2a9d8f]/30 bg-[#DDF0EC] text-[#2a9d8f]",
  2: "border-[#cdbb98]/40 bg-[#F0EDE5] text-[#a98d58]",
  3: "border-[#757575]/20 bg-[#F0EDEA] text-[#757575]",
};

const workingHoursLabels: Record<string, string> = {
  mon: "Пн",
  tue: "Вт",
  wed: "Ср",
  thu: "Чт",
  fri: "Пт",
  sat: "Сб",
  sun: "Вс",
  monday: "Понедельник",
  tuesday: "Вторник",
  wednesday: "Среда",
  thursday: "Четверг",
  friday: "Пятница",
  saturday: "Суббота",
  sunday: "Воскресенье",
  weekdays: "Будни",
  weekends: "Выходные",
  daily: "Ежедневно",
};

const contactLabels: Record<string, string> = {
  phone: "Телефон",
  tel: "Телефон",
  email: "Email",
  website: "Сайт",
  url: "Сайт",
  vk: "ВКонтакте",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  address: "Адрес",
};

function humanizeKey(key: string, labels: Record<string, string>): string {
  return labels[key.toLowerCase()] ?? key;
}

function stringifyValue(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    const parts = value
      .map(stringifyValue)
      .filter((part): part is string => Boolean(part));

    return parts.length > 0 ? parts.join(", ") : null;
  }

  return null;
}

function parseJsonRecord(
  value?: string | null,
): Record<string, unknown> | null {
  if (!value) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function recordEntries(
  value: string | null | undefined,
  labels: Record<string, string>,
): { label: string; value: string }[] {
  const record = parseJsonRecord(value);

  if (!record) {
    return value?.trim() ? [{ label: "Информация", value }] : [];
  }

  return Object.entries(record).flatMap(([key, rawValue]) => {
    const formatted = stringifyValue(rawValue);

    return formatted
      ? [{ label: humanizeKey(key, labels), value: formatted }]
      : [];
  });
}

type ContactEntry = {
  label: string;
  value: string;
  href?: string;
};

const phoneKeyPattern = /(phone|tel|телефон)/i;

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value) || /^www\./i.test(value);
}

function normalizeUrl(value: string): string {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function digitsOnly(value: string): string {
  return value.replace(/[^\d]/g, "");
}

function toContactHref(key: string, value: string): string | undefined {
  const normalizedKey = key.toLowerCase();

  if (phoneKeyPattern.test(normalizedKey)) {
    const digits = value.replace(/[^\d+]/g, "");

    return digits ? `tel:${digits}` : undefined;
  }

  if (/e-?mail|почта/i.test(normalizedKey)) {
    return value.includes("@") ? `mailto:${value}` : undefined;
  }

  if (/whatsapp|вацап|вотсап/i.test(normalizedKey)) {
    const digits = digitsOnly(value);

    return digits
      ? `https://wa.me/${digits}`
      : isHttpUrl(value)
        ? normalizeUrl(value)
        : undefined;
  }

  if (/vk|вконтакте/i.test(normalizedKey)) {
    return isHttpUrl(value)
      ? normalizeUrl(value)
      : `https://vk.com/${value.replace(/^@/, "")}`;
  }

  if (/telegram|\btg\b|телеграм/i.test(normalizedKey)) {
    return isHttpUrl(value)
      ? normalizeUrl(value)
      : `https://t.me/${value.replace(/^@/, "")}`;
  }

  if (/website|site|url|сайт|ссылка/i.test(normalizedKey) || isHttpUrl(value)) {
    return normalizeUrl(value);
  }

  return undefined;
}

function buildContactEntries(value: string | null | undefined): ContactEntry[] {
  const record = parseJsonRecord(value);

  if (!record) {
    const trimmed = value?.trim();

    return trimmed ? [{ label: "Контакты", value: trimmed }] : [];
  }

  return Object.entries(record).flatMap(([key, rawValue]) => {
    const formatted = stringifyValue(rawValue);

    if (!formatted) {
      return [];
    }

    return [
      {
        label: humanizeKey(key, contactLabels),
        value: formatted,
        href: toContactHref(key, formatted),
      },
    ];
  });
}

function buildCategoryNameMap(categories: CategoryDto[]): Map<number, string> {
  const map = new Map<number, string>();

  const walk = (items: CategoryDto[]) => {
    for (const item of items) {
      if (item.id !== undefined && item.name) {
        map.set(item.id, item.name);
      }

      if (item.subCategories) {
        walk(item.subCategories);
      }
    }
  };

  walk(categories);

  return map;
}

function toMarkerPoint(point: ExchangePointDetailsDto): ExchangePointMarkerDto {
  return {
    id: point.id,
    title: point.title,
    city: point.city,
    address: point.address,
    latitude: point.latitude,
    longitude: point.longitude,
    status: point.status,
    isPartner: point.isPartner,
    supportedFormats: point.supportedFormats,
    acceptedCategoryIds: point.acceptedCategoryIds,
  };
}

function listingTitle(listing: ListingCardDto): string {
  return listing.title ?? "Без названия";
}

function listingSubtitle(listing: ListingCardDto): string {
  return [exchangeFormatLabel(listing.exchangeFormat), listing.city]
    .filter(Boolean)
    .join(" · ");
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#EDE4D8] py-2.5 last:border-none">
      <dt className="text-sm text-foreground/65">{label}</dt>
      <dd className="text-right text-sm font-bold text-foreground">
        {children}
      </dd>
    </div>
  );
}

function InfoSection({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_16px_rgba(0,0,0,0.06)]">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-foreground">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function PointPageSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 pb-16">
      <Skeleton className="h-9 w-40 rounded-lg" />
      <Skeleton className="h-12 w-2/3 rounded-lg" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function PointNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center gap-4 py-24 text-center">
      <p className="text-2xl font-bold text-foreground">Пункт не найден</p>
      <p className="text-sm text-muted-foreground">
        Возможно, он больше не работает или ссылка неверна.
      </p>
      <Button
        variant="green"
        render={<Link to="/map" />}
        className="h-10 px-6 text-sm font-semibold"
      >
        Вернуться к карте
      </Button>
    </div>
  );
}

function PointErrorState({
  onRetry,
  retrying,
}: {
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center gap-4 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center">
      <p className="text-xl font-bold text-foreground">
        Не удалось загрузить пункт
      </p>
      <p className="text-sm text-muted-foreground">
        Попробуйте обновить страницу ещё раз.
      </p>
      <Button
        type="button"
        variant="green"
        disabled={retrying}
        onClick={onRetry}
        className="h-10 px-6 text-sm font-semibold"
      >
        {retrying ? "Загружаем…" : "Повторить"}
      </Button>
    </div>
  );
}

export function PointPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.user?.role);
  const canManagePoint = isPointStaffRole(role);
  const pointQuery = useExchangePointQuery(id);
  const categoriesQuery = useCategoriesQuery();

  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const categoryNames = useMemo(
    () => buildCategoryNameMap(categories),
    [categories],
  );

  const point = pointQuery.data;
  const coordinates = useMemo(
    () => (point ? toMapCoordinates(point.latitude, point.longitude) : null),
    [point],
  );

  const markerPoint = useMemo(
    () => (point ? toMarkerPoint(point) : null),
    [point],
  );

  const mapPoints = useMemo(
    () => (markerPoint ? [markerPoint] : []),
    [markerPoint],
  );

  const hours = useMemo(
    () => recordEntries(point?.workingHoursJson, workingHoursLabels),
    [point?.workingHoursJson],
  );
  const contacts = useMemo(
    () => buildContactEntries(point?.contactsJson),
    [point?.contactsJson],
  );

  const phoneContact = useMemo(
    () => contacts.find((entry) => entry.href?.startsWith("tel:")),
    [contacts],
  );

  const acceptedCategories = useMemo(
    () =>
      (point?.acceptedCategoryIds ?? [])
        .map((categoryId) => categoryNames.get(categoryId))
        .filter((name): name is string => Boolean(name)),
    [point?.acceptedCategoryIds, categoryNames],
  );

  const formats = useMemo(
    () =>
      (point?.supportedFormats ?? [])
        .map((format) => exchangeFormatLabel(format))
        .filter((format): format is string => Boolean(format)),
    [point?.supportedFormats],
  );

  const handleListingClick = useCallback(
    (listing: ListingCardDto) => {
      if (listing.id) {
        navigate(`/listings/${listing.id}`);
      }
    },
    [navigate],
  );

  const notFound =
    pointQuery.isError &&
    isAxiosError(pointQuery.error) &&
    pointQuery.error.response?.status === 404;

  if (!id) {
    return <PointNotFound />;
  }

  if (pointQuery.isPending) {
    return <PointPageSkeleton />;
  }

  if (notFound) {
    return <PointNotFound />;
  }

  if (pointQuery.isError || !point) {
    return (
      <PointErrorState
        onRetry={() => {
          void pointQuery.refetch();
        }}
        retrying={pointQuery.isFetching}
      />
    );
  }

  const title = point.title ?? "Пункт обмена";
  const status = pointStatusLabel(point.status) ?? "Статус не указан";
  const address =
    [point.city, point.address].filter(Boolean).join(", ") ||
    "Адрес уточняется";
  const activeListings = point.activeListings ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="gray"
          className="h-9 px-4 text-sm font-semibold"
          render={<Link to="/map" />}
        >
          <ArrowLeft className="size-4" aria-hidden />К карте
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          {phoneContact?.href && (
            <Button
              variant="green"
              className="h-10 px-4 text-sm font-semibold"
              render={<a href={phoneContact.href} />}
            >
              <Phone className="size-4" aria-hidden />
              Связаться с пунктом
            </Button>
          )}

          {point.id && canManagePoint && (
            <Button
              variant="blue"
              className="h-10 px-4 text-sm font-semibold"
              render={<Link to={`/point?id=${point.id}`} />}
            >
              <Store className="size-4" aria-hidden />
              Управлять точкой
            </Button>
          )}

          {point.id && (
            <FavoriteButton
              entityType="exchange_point"
              entityId={point.id}
              withLabel
            />
          )}
        </div>
      </div>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-bold",
              statusStyles[point.status ?? 1] ?? statusStyles[1],
            )}
          >
            {status}
          </span>
          {point.isPartner && (
            <span className="inline-flex h-6 items-center rounded-full border border-[#d9b36b]/50 bg-[#FFF7E6] px-2.5 text-xs font-bold text-[#a97718]">
              ★ Партнёрский пункт
            </span>
          )}
          {formats.map((format) => (
            <span
              key={format}
              className="inline-flex h-6 items-center rounded-full border border-[#EDE4D8] bg-muted px-2.5 text-xs font-bold text-foreground/70"
            >
              {format}
            </span>
          ))}
        </div>

        <h1 className="text-2xl font-extrabold text-foreground md:text-3xl">
          {title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p className="flex items-start gap-2 text-base text-muted-foreground">
            <MapPin className="mt-0.5 size-5 shrink-0" aria-hidden />
            {address}
          </p>
          <a
            href="#point-map"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2A9D8F] transition-colors hover:text-[#23897d]"
          >
            <Locate className="size-4" aria-hidden />
            Показать на карте
          </a>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div id="point-map" className="scroll-mt-28">
            <MapContainer
              points={mapPoints}
              selectedPointId={point.id}
              center={coordinates ?? undefined}
              zoom={15}
              fallbackCenter={coordinates ?? undefined}
              className="h-64 min-h-64"
            />
          </div>

          <InfoSection
            icon={<MapPin className="size-5 text-[#2a9d8f]" aria-hidden />}
            title="Общая информация"
          >
            <dl>
              <InfoRow label="Город">{point.city ?? "—"}</InfoRow>
              <InfoRow label="Адрес">{point.address ?? "—"}</InfoRow>
              <InfoRow label="Статус">{status}</InfoRow>
              <InfoRow label="Формат обмена">
                {formats.length > 0 ? formats.join(", ") : "—"}
              </InfoRow>
            </dl>
          </InfoSection>

          <InfoSection
            icon={<Clock className="size-5 text-[#0284c7]" aria-hidden />}
            title="Часы работы"
          >
            {hours.length > 0 ? (
              <dl>
                {hours.map((entry) => (
                  <InfoRow
                    key={`${entry.label}-${entry.value}`}
                    label={entry.label}
                  >
                    {entry.value}
                  </InfoRow>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">
                Часы работы не указаны.
              </p>
            )}
          </InfoSection>

          <InfoSection
            icon={<Phone className="size-5 text-[#947872]" aria-hidden />}
            title="Контакты"
          >
            {contacts.length > 0 ? (
              <dl>
                {contacts.map((entry) => (
                  <InfoRow
                    key={`${entry.label}-${entry.value}`}
                    label={entry.label}
                  >
                    {entry.href ? (
                      <a
                        href={entry.href}
                        target={
                          entry.href.startsWith("http") ? "_blank" : undefined
                        }
                        rel={
                          entry.href.startsWith("http")
                            ? "noopener noreferrer"
                            : undefined
                        }
                        className="break-all text-[#2A9D8F] underline-offset-4 transition-colors hover:text-[#23897d] hover:underline"
                      >
                        {entry.value}
                      </a>
                    ) : (
                      entry.value
                    )}
                  </InfoRow>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">
                Контакты не указаны.
              </p>
            )}
          </InfoSection>
        </div>

        <aside className="flex flex-col gap-5">
          <InfoSection
            icon={<MapPin className="size-5 text-[#f36645]" aria-hidden />}
            title="Принимаемые вещи"
          >
            {acceptedCategories.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {acceptedCategories.map((category) => (
                  <span
                    key={category}
                    className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-xs font-semibold text-foreground/70"
                  >
                    {category}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Категории не указаны.
              </p>
            )}
          </InfoSection>

          <InfoSection
            icon={<MapPin className="size-5 text-[#a97718]" aria-hidden />}
            title="Связанные объявления"
          >
            {activeListings.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                У пункта {activeListings.length} активных объявлений — смотрите
                их в блоке ниже.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Активных объявлений пункта пока нет.
              </p>
            )}
          </InfoSection>
        </aside>
      </div>

      {activeListings.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-extrabold text-foreground">
            Объявления пункта
          </h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {activeListings.map((listing) => (
              <ListingCard
                key={listing.id}
                image={listing.thumbnailUrl || placeholderImage}
                title={listingTitle(listing)}
                description={listingSubtitle(listing)}
                entityType="listing"
                entityId={listing.id}
                onClick={() => handleListingClick(listing)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
