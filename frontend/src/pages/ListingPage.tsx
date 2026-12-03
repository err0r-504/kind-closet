import { useMemo, useState } from "react";

import { isAxiosError } from "axios";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  Eye,
  Flag,
  MapPin,
  MessageSquare,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import emptyProfilePic from "@/assets/images/empty-profile-pic.png";
import placeholderImage from "@/assets/images/placeholder-image.png";
import { FavoriteButton } from "@/components/listing/FavoriteButton";
import { ListingGallery } from "@/components/listing/ListingGallery";
import { ListingLocationMap } from "@/components/map/ListingLocationMap";
import { ReportDialog } from "@/components/listing/ReportDialog";
import { RespondDialog } from "@/components/listing/RespondDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/store/authStore";
import { useExchangePointQuery } from "@/hooks/useExchangePoints";
import {
  useDeleteListingMutation,
  useListingQuery,
  useRepublishListingMutation,
} from "@/hooks/useListings";
import {
  exchangeFormatLabel,
  formatPublishedAt,
  itemConditionLabel,
  postTypeLabel,
} from "@/lib/catalogFilters";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { isModerationStatus, listingStatusLabel } from "@/lib/listingStatus";
import { resolveListingCoordinates } from "@/lib/mapDefaults";
import { cn } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;
const REPUBLISH_DURATION_DAYS = 14;

type LocationState = { from?: string };

function daysUntil(value?: string | null): number | null {
  if (!value) {
    return null;
  }

  const target = new Date(value).getTime();

  if (Number.isNaN(target)) {
    return null;
  }

  return Math.max(0, Math.ceil((target - Date.now()) / DAY_MS));
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) {
    return null;
  }

  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-foreground/70">{label}</dt>
      <dd className="text-right font-bold text-foreground">{value}</dd>
    </div>
  );
}

function ListingPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1200px] pb-16">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Skeleton className="aspect-square w-full rounded-[20px]" />
          <Skeleton className="h-8 w-3/4 rounded-lg" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-24 rounded-4xl" />
            <Skeleton className="h-6 w-28 rounded-4xl" />
            <Skeleton className="h-6 w-20 rounded-4xl" />
          </div>
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>

        <div className="flex flex-col gap-5">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function ListingNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center justify-center gap-4 py-24 text-center">
      <p className="text-2xl font-bold text-foreground">
        Объявление не найдено
      </p>
      <p className="text-sm text-muted-foreground">
        Возможно, оно снято с публикации или ссылка неверна.
      </p>
      <Button
        variant="green"
        render={<Link to="/catalog" />}
        className="h-10 px-6 text-sm font-semibold"
      >
        Перейти в каталог
      </Button>
    </div>
  );
}

type ListingErrorStateProps = {
  onRetry: () => void;
  retrying: boolean;
};

function ListingErrorState({ onRetry, retrying }: ListingErrorStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center">
      <p className="text-xl font-bold text-foreground">
        Не удалось загрузить объявление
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

export function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const [respondOpen, setRespondOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const currentUserId = useAuthStore((state) => state.user?.id);

  const {
    data: listing,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useListingQuery(id ?? "");

  const deleteMutation = useDeleteListingMutation();
  const republishMutation = useRepublishListingMutation();

  const exchangePointId = listing?.exchangePointId ?? "";
  const exchangePointQuery = useExchangePointQuery(exchangePointId);

  const galleryImages = useMemo(() => {
    const images = [...(listing?.images ?? [])]
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((image) => image.originalUrl ?? image.thumbnailUrl)
      .filter((url): url is string => Boolean(url));

    return images.length > 0 ? images : [placeholderImage];
  }, [listing?.images]);

  const listingCoordinates = useMemo(
    () =>
      resolveListingCoordinates({
        latitude: listing?.latitude,
        longitude: listing?.longitude,
        city: listing?.city,
        seed: listing?.id,
      }),
    [listing?.latitude, listing?.longitude, listing?.city, listing?.id],
  );

  const notFound =
    isError && isAxiosError(error) && error.response?.status === 404;

  if (!id) {
    return <ListingNotFound />;
  }

  if (isLoading) {
    return <ListingPageSkeleton />;
  }

  if (notFound) {
    return <ListingNotFound />;
  }

  if (isError || !listing) {
    return (
      <ListingErrorState
        onRetry={() => {
          void refetch();
        }}
        retrying={isFetching}
      />
    );
  }

  const title = listing.title || "Без названия";
  const authorName = listing.authorName || "Участник обмена";
  const isOwner = Boolean(currentUserId) && currentUserId === listing.authorId;
  const authorRating = listing.authorRating ?? 0;
  const viewsCount = listing.viewsCount ?? 0;

  const publishedAt = formatPublishedAt(listing.createdAt);
  const expiresAt = formatPublishedAt(listing.expiresAt);
  const daysLeft = daysUntil(listing.expiresAt);

  const badges = [
    listing.categoryName,
    itemConditionLabel(listing.condition),
    exchangeFormatLabel(listing.exchangeFormat),
    postTypeLabel(listing.postType),
  ].filter((value): value is string => Boolean(value));

  const showModerationPlate = isOwner && isModerationStatus(listing.status);

  const exchangePoint = exchangePointQuery.data;
  const exchangePointTitle = exchangePoint?.title ?? "Пункт обмена";
  const exchangePointAddress =
    [exchangePoint?.city, exchangePoint?.address]
      .filter(Boolean)
      .join(", ") || "Адрес уточняется";

  const redirectToLogin = () => {
    navigate("/login", {
      state: {
        from: `${location.pathname}${location.search}`,
      } satisfies LocationState,
    });
  };

  const handleWrite = () => {
    if (!isAuthenticated) {
      redirectToLogin();
      return;
    }

    setRespondOpen(true);
  };

  const handleReport = () => {
    if (!isAuthenticated) {
      redirectToLogin();
      return;
    }

    setReportOpen(true);
  };

  const handleUnpublish = async () => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Объявление снято с публикации");
      navigate("/profile/listings");
    } catch (mutationError) {
      toast.error(
        getApiErrorMessage(
          mutationError,
          "Не удалось снять объявление с публикации.",
        ),
      );
    }
  };

  const handleRepublish = async () => {
    try {
      await republishMutation.mutateAsync({
        id,
        durationDays: REPUBLISH_DURATION_DAYS,
      });
      toast.success(`Объявление продлено на ${REPUBLISH_DURATION_DAYS} дней`);
    } catch (mutationError) {
      toast.error(
        getApiErrorMessage(mutationError, "Не удалось продлить объявление."),
      );
    }
  };

  const authorProfileTo = listing.authorId
    ? `/users/${listing.authorId}`
    : undefined;

  const authorHeader = (
    <>
      <Avatar size="lg">
        {listing.authorAvatarUrl && (
          <AvatarImage src={listing.authorAvatarUrl} alt={authorName} />
        )}
        <AvatarFallback>
          <img
            src={emptyProfilePic}
            alt=""
            aria-hidden
            className="size-full rounded-full object-cover"
          />
        </AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-base font-bold text-foreground">
          {authorName}
        </span>

        {authorRating > 0 && (
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-foreground">
            <Star className="size-4 fill-[#E9B949] text-[#E9B949]" />
            {authorRating.toFixed(1)}
          </span>
        )}

        {listing.city && (
          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5" />
            {listing.city}
          </span>
        )}
      </div>
    </>
  );

  return (
    <div className="mx-auto w-full max-w-[1200px] pb-16">
      <div className="mb-6">
        <Link
          to="/catalog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Назад в каталог
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          {showModerationPlate && (
            <div className="flex flex-col gap-2 rounded-2xl border border-[#E9B949] bg-[#FBF3E2] p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#D99A2B]">
                <AlertTriangle className="size-4 shrink-0" />
                Статус объявления:{" "}
                {listingStatusLabel(listing.status) ?? "На проверке"}
              </div>
              {listing.moderationComment && (
                <p className="text-sm leading-relaxed text-foreground/80">
                  Комментарий модератора: {listing.moderationComment}
                </p>
              )}
            </div>
          )}

          <ListingGallery images={galleryImages} alt={title} />

          <div className="flex flex-col gap-3">
            <h1 className="text-2xl leading-tight font-bold text-foreground">
              {title}
            </h1>

            {badges.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {badges.map((badge) => (
                  <Badge
                    key={badge}
                    variant="secondary"
                    className="h-6 bg-[#EFE6DA] px-3 text-xs font-semibold text-foreground"
                  >
                    {badge}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold text-foreground">Описание</h2>
            <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/80">
              {listing.description || "Описание не указано."}
            </p>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground">
              Характеристики
            </h2>
            <dl className="flex flex-col gap-2 rounded-2xl border border-[#EDE4D8] bg-[#F7EFE4] p-4 text-sm">
              <InfoRow label="Категория" value={listing.categoryName} />
              <InfoRow
                label="Состояние"
                value={itemConditionLabel(listing.condition)}
              />
              <InfoRow
                label="Формат обмена"
                value={exchangeFormatLabel(listing.exchangeFormat)}
              />
              <InfoRow
                label="Тип объявления"
                value={postTypeLabel(listing.postType)}
              />
              <InfoRow label="Габариты" value={listing.dimensions} />
              <InfoRow label="Город" value={listing.city} />
              {listing.pointsPrice ? (
                <InfoRow
                  label="Стоимость"
                  value={`${listing.pointsPrice} баллов`}
                />
              ) : null}
            </dl>
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground">
              Где находится вещь?
            </h2>

            <div className="flex flex-col gap-4 md:flex-row">
              <ListingLocationMap
                coordinates={listingCoordinates}
                title={title}
                city={listing.city}
                address={listing.address}
                className="min-h-[180px] w-full md:w-[60%]"
              />

              <div className="flex flex-1 flex-col gap-2 rounded-2xl border border-[#EDE4D8] bg-[#F7EFE4] p-4 shadow-[0px_2px_10px_rgba(0,0,0,0.12)]">
                <h3 className="text-sm font-semibold text-foreground">Адрес</h3>
                <dl className="flex flex-col gap-2 text-sm">
                  <InfoRow label="Город" value={listing.city} />
                  <InfoRow label="Адрес" value={listing.address} />
                </dl>

                {listing.exchangePointId && (
                  <div className="mt-1 flex flex-col gap-1 rounded-xl border border-[#EDE4D8] bg-background p-3">
                    <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Пункт обмена
                    </span>
                    <span className="text-sm font-bold text-foreground">
                      {exchangePointTitle}
                    </span>
                    <span className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                      {exchangePointAddress}
                    </span>
                    <Link
                      to={`/points/${listing.exchangePointId}`}
                      className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2A9D8F] transition-colors hover:text-[#23897d]"
                    >
                      Открыть пункт
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground/70">
            <span className="inline-flex items-center gap-1.5">
              <Eye className="size-4" />
              {viewsCount} {viewsCount === 1 ? "просмотр" : "просмотров"}
            </span>

            {publishedAt && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4" />
                Опубликовано {publishedAt}
              </span>
            )}

            {expiresAt && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4" />
                Размещено до {expiresAt}
                {daysLeft !== null ? ` · ${daysLeft} дн.` : ""}
              </span>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start">
          <div className="flex flex-col gap-4 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_20px_rgba(0,0,0,0.08)]">
            {authorProfileTo ? (
              <Link
                to={authorProfileTo}
                aria-label={`Открыть профиль автора: ${authorName}`}
                className="flex items-center gap-3 rounded-xl outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#CDB894]"
              >
                {authorHeader}
              </Link>
            ) : (
              <div className="flex items-center gap-3">{authorHeader}</div>
            )}

            {isOwner ? (
              <div className="flex flex-col gap-3">
                <Button
                  variant="yellow"
                  size="lg"
                  render={<Link to={`/listings/${id}/edit`} />}
                  className="h-11 w-full text-sm font-semibold"
                >
                  <Pencil className="size-4" />
                  Редактировать
                </Button>

                <Button
                  type="button"
                  variant="green"
                  size="lg"
                  disabled={republishMutation.isPending}
                  onClick={handleRepublish}
                  className="h-11 w-full text-sm font-semibold"
                >
                  <RotateCcw className="size-4" />
                  Продлить на {REPUBLISH_DURATION_DAYS} дней
                </Button>

                <Button
                  type="button"
                  variant="red"
                  size="lg"
                  disabled={deleteMutation.isPending}
                  onClick={handleUnpublish}
                  className="h-11 w-full text-sm font-semibold"
                >
                  <Trash2 className="size-4" />
                  {deleteMutation.isPending ? "Снимаем…" : "Снять с публикации"}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <Button
                  type="button"
                  variant="green"
                  size="lg"
                  onClick={handleWrite}
                  className="h-11 w-full text-sm font-semibold"
                >
                  <MessageSquare className="size-4" />
                  Написать
                </Button>

                <FavoriteButton
                  entityType="listing"
                  entityId={id}
                  withLabel
                  className="h-11 w-full"
                />

                <button
                  type="button"
                  onClick={handleReport}
                  className={cn(
                    "inline-flex w-full items-center justify-center gap-1.5 rounded-button px-2 py-2 text-sm font-semibold text-[#947872]",
                    "transition-colors outline-none hover:bg-[#F0E2E2] focus-visible:ring-2 focus-visible:ring-[#CDB894]",
                  )}
                >
                  <Flag className="size-4" />
                  Пожаловаться
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      <RespondDialog
        listingId={id}
        open={respondOpen}
        onOpenChange={setRespondOpen}
        onSuccess={(transfer) => {
          if (transfer.id) {
            navigate(`/transfers/${transfer.id}`);
          }
        }}
      />

      <ReportDialog
        listingId={id}
        open={reportOpen}
        onOpenChange={setReportOpen}
      />
    </div>
  );
}
