import { useState, type ReactNode } from "react";

import { isAxiosError } from "axios";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Leaf,
  MapPin,
  Repeat,
  Star,
  XCircle,
} from "lucide-react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import { toast } from "sonner";

import emptyProfilePic from "@/assets/images/empty-profile-pic.png";
import placeholderImage from "@/assets/images/placeholder-image.png";
import { ListingCard } from "@/components/catalog/ListingCard";
import { CancelTransferDialog } from "@/components/transfer/CancelTransferDialog";
import { TransferReviewForm } from "@/components/transfer/TransferReviewForm";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useListingQuery } from "@/hooks/useListings";
import { usePublicUserQuery } from "@/hooks/useProfile";
import {
  useCancelTransferMutation,
  useConfirmTransferMutation,
  useTransferQuery,
} from "@/hooks/useTransfers";
import { exchangeFormatLabel } from "@/lib/catalogFilters";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import {
  TRANSFER_STATUS_CANCELLED,
  TRANSFER_STATUS_COMPLETED,
  canCancelTransfer,
  canConfirmTransfer,
  hasConfirmedTransfer,
  hasPartnerConfirmedTransfer,
  isAwaitingPartnerConfirmation,
  resolveTransferRole,
  transferStatusClassName,
  transferStatusLabel,
} from "@/lib/transferStatus";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { PublicUserDto } from "@/types/api-aliases";

function avatarUrlFromKey(key?: string | null): string | undefined {
  if (!key) {
    return undefined;
  }

  return /^https?:\/\//i.test(key) ? key : undefined;
}

function formatDateTime(value?: string | null): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type PartyRowProps = {
  user?: PublicUserDto;
  userId?: string;
  isCurrentUser: boolean;
  confirmed: boolean;
};

function PartyRow({ user, userId, isCurrentUser, confirmed }: PartyRowProps) {
  const name = user?.name?.trim() || "Участник обмена";
  const rating = user?.rating ?? 0;
  const avatarUrl = avatarUrlFromKey(user?.avatarObjectKey);

  const content = (
    <>
      <Avatar>
        {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
        <AvatarFallback>
          <img
            src={emptyProfilePic}
            alt=""
            aria-hidden
            className="size-full rounded-full object-cover"
          />
        </AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-bold text-foreground">
          {name}
          {isCurrentUser && (
            <span className="ml-1 text-xs font-medium text-muted-foreground">
              · вы
            </span>
          )}
        </span>

        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Star className="size-3.5 fill-[#E9B949] text-[#E9B949]" />
          {rating > 0 ? rating.toFixed(1) : "Нет оценок"}
        </span>
      </div>
    </>
  );

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EDE4D8] bg-[#FBF6EE] p-3">
      {userId ? (
        <Link
          to={`/users/${userId}`}
          className="flex min-w-0 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]"
        >
          {content}
        </Link>
      ) : (
        <div className="flex min-w-0 items-center gap-3">{content}</div>
      )}

      <Badge
        variant="secondary"
        className={cn(
          "h-6 shrink-0 px-3 text-xs font-semibold",
          confirmed
            ? "bg-[#DDF0EC] text-[#2A9D8F]"
            : "bg-[#EFE6DA] text-[#947872]",
        )}
      >
        {confirmed ? "Подтверждено" : "Ожидает"}
      </Badge>
    </div>
  );
}

type StatusPlateProps = {
  icon: typeof Clock;
  className: string;
  children: ReactNode;
};

function StatusPlate({ icon: Icon, className, children }: StatusPlateProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-2xl border p-4 text-sm font-semibold",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function TransferPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[900px] pb-16">
      <Skeleton className="mb-6 h-5 w-40" />

      <div className="flex flex-col gap-6">
        <Skeleton className="h-8 w-56 rounded-lg" />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[200px_minmax(0,1fr)]">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        </div>

        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function TransferNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center justify-center gap-4 py-24 text-center">
      <Repeat className="size-10 text-[#CDB894]" />
      <p className="text-2xl font-bold text-foreground">Передача не найдена</p>
      <p className="text-sm text-muted-foreground">
        Возможно, ссылка неверна или у вас нет доступа к этой передаче.
      </p>
      <Button
        variant="green"
        render={<Link to="/profile?tab=transfers" />}
        className="h-10 px-6 text-sm font-semibold"
      >
        К истории передач
      </Button>
    </div>
  );
}

type TransferErrorStateProps = {
  onRetry: () => void;
  retrying: boolean;
};

function TransferErrorState({ onRetry, retrying }: TransferErrorStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center">
      <AlertTriangle className="size-8 text-[#D99A2B]" />
      <p className="text-xl font-bold text-foreground">
        Не удалось загрузить передачу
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

export function TransferPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const currentUserId = useAuthStore((state) => state.user?.id);

  const {
    data: transfer,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useTransferQuery(id ?? "");

  const { data: listing } = useListingQuery(transfer?.listingId ?? "");
  const { data: giver } = usePublicUserQuery(transfer?.giverId ?? "");
  const { data: receiver } = usePublicUserQuery(transfer?.receiverId ?? "");

  const confirmMutation = useConfirmTransferMutation();
  const cancelMutation = useCancelTransferMutation();

  const [cancelOpen, setCancelOpen] = useState(false);

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!id) {
    return <TransferNotFound />;
  }

  if (isLoading) {
    return <TransferPageSkeleton />;
  }

  const notFound =
    isError && isAxiosError(error) && error.response?.status === 404;

  if (notFound) {
    return <TransferNotFound />;
  }

  if (isError || !transfer) {
    return (
      <TransferErrorState
        onRetry={() => {
          void refetch();
        }}
        retrying={isFetching}
      />
    );
  }

  const role = resolveTransferRole(transfer, currentUserId);
  const isGiver = role === "giver";
  const isParticipant = role !== "none";

  const myConfirmed = hasConfirmedTransfer(transfer, currentUserId);
  const partnerConfirmed = hasPartnerConfirmedTransfer(transfer, currentUserId);
  const awaitingPartner = isAwaitingPartnerConfirmation(transfer, currentUserId);
  const bothConfirmed = myConfirmed && partnerConfirmed;

  const isCompleted = transfer.status === TRANSFER_STATUS_COMPLETED;
  const isCancelled = transfer.status === TRANSFER_STATUS_CANCELLED;
  const isAwaitingConfirmation =
    !isCompleted && !isCancelled && isParticipant;

  const showConfirm = canConfirmTransfer(transfer, currentUserId);
  const showCancel = canCancelTransfer(transfer, currentUserId);

  const partnerId = isGiver ? transfer.receiverId : transfer.giverId;
  const partner = isGiver ? receiver : giver;
  const partnerName = partner?.name?.trim() || "партнёр";

  const listingImage = listing?.images?.find(
    (image) => image.originalUrl || image.thumbnailUrl,
  );
  const listingImageUrl =
    listingImage?.originalUrl ?? listingImage?.thumbnailUrl ?? placeholderImage;
  const listingSubtitle =
    [
      listing?.categoryName,
      exchangeFormatLabel(listing?.exchangeFormat),
      listing?.city,
    ]
      .filter(Boolean)
      .join(" · ") || "Загрузка данных объявления…";

  const handleConfirm = async () => {
    try {
      await confirmMutation.mutateAsync(id);
      toast.success("Передача подтверждена");
    } catch (mutationError) {
      toast.error(
        getApiErrorMessage(
          mutationError,
          "Не удалось подтвердить передачу. Попробуйте ещё раз.",
        ),
      );
    }
  };

  const handleCancel = async () => {
    try {
      await cancelMutation.mutateAsync(id);
      setCancelOpen(false);
      toast.success("Передача отменена");
    } catch (mutationError) {
      toast.error(
        getApiErrorMessage(
          mutationError,
          "Не удалось отменить передачу. Попробуйте ещё раз.",
        ),
      );
    }
  };

  return (
    <div className="mx-auto w-full max-w-[900px] pb-16">
      <div className="mb-6">
        <Link
          to="/profile?tab=transfers"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          К истории передач
        </Link>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-foreground">Передача вещи</h1>

          <Badge
            variant="secondary"
            className={cn(
              "h-7 px-4 text-sm font-semibold",
              transferStatusClassName(transfer.status),
            )}
          >
            {transferStatusLabel(transfer.status) ?? "Статус неизвестен"}
          </Badge>
        </div>

        <section className="grid grid-cols-1 gap-6 sm:grid-cols-[200px_minmax(0,1fr)]">
          <div className="w-full max-w-[220px]">
            <ListingCard
              image={listingImageUrl}
              title={listing?.title || "Объявление"}
              description={listingSubtitle}
              onClick={
                transfer.listingId
                  ? () => navigate(`/listings/${transfer.listingId}`)
                  : undefined
              }
            />
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground">
              Стороны сделки
            </h2>

            <PartyRow
              user={giver}
              userId={transfer.giverId}
              isCurrentUser={currentUserId === transfer.giverId}
              confirmed={Boolean(transfer.giverConfirmed)}
            />
            <PartyRow
              user={receiver}
              userId={transfer.receiverId}
              isCurrentUser={currentUserId === transfer.receiverId}
              confirmed={Boolean(transfer.receiverConfirmed)}
            />

            {transfer.exchangePointId && (
              <Link
                to={`/points/${transfer.exchangePointId}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2A9D8F] transition-colors hover:text-[#23897d]"
              >
                <MapPin className="size-4" />
                Пункт обмена
              </Link>
            )}

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground/70">
              {formatDateTime(transfer.createdAt) && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4" />
                  Создана {formatDateTime(transfer.createdAt)}
                </span>
              )}
              {transfer.completedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-[#2A9D8F]" />
                  Завершена {formatDateTime(transfer.completedAt)}
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_20px_rgba(0,0,0,0.08)]">
          <h2 className="text-lg font-semibold text-foreground">
            Статус передачи
          </h2>

          {isCancelled ? (
            <StatusPlate
              icon={XCircle}
              className="border-[#E7D2D2] bg-[#F0E2E2] text-[#947872]"
            >
              Передача отменена. Доступен только просмотр.
            </StatusPlate>
          ) : isCompleted ? (
            <StatusPlate
              icon={CheckCircle2}
              className="border-[#BFE3DC] bg-[#DDF0EC] text-[#2A9D8F]"
            >
              Передача завершена: обе стороны подтвердили обмен вещью.
            </StatusPlate>
          ) : awaitingPartner ? (
            <StatusPlate
              icon={Clock}
              className="border-[#E9D5AE] bg-[#FBF3E2] text-[#D99A2B]"
            >
              Ждём подтверждения от партнёра.
            </StatusPlate>
          ) : bothConfirmed ? (
            <StatusPlate
              icon={CheckCircle2}
              className="border-[#BFE3DC] bg-[#DDF0EC] text-[#2A9D8F]"
            >
              Передача подтверждена обеими сторонами.
            </StatusPlate>
          ) : (
            <StatusPlate
              icon={Clock}
              className="border-[#E9D5CA] bg-[#FBE3DA] text-[#E76F51]"
            >
              Подтвердите передачу, когда вещь будет передана.
            </StatusPlate>
          )}

          <div className="flex flex-col gap-2 pt-1">
            {isAwaitingConfirmation && showConfirm && (
              <Button
                type="button"
                variant="green"
                size="lg"
                disabled={confirmMutation.isPending}
                onClick={handleConfirm}
                className="h-11 w-full text-sm font-semibold sm:w-auto sm:px-6"
              >
                <CheckCircle2 className="size-4" />
                {confirmMutation.isPending
                  ? "Подтверждаем…"
                  : "Подтвердить передачу"}
              </Button>
            )}

            {isAwaitingConfirmation && showCancel && (
              <Button
                type="button"
                variant="red"
                size="lg"
                disabled={cancelMutation.isPending}
                onClick={() => setCancelOpen(true)}
                className="h-11 w-full text-sm font-semibold sm:w-auto sm:px-6"
              >
                <XCircle className="size-4" />
                Отменить передачу
              </Button>
            )}

            {!isParticipant && (
              <p className="text-sm text-muted-foreground">
                Вы не являетесь участником этой передачи.
              </p>
            )}
          </div>
        </section>

        {isCompleted && (
          <section className="flex flex-col gap-4 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_20px_rgba(0,0,0,0.08)]">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-foreground">
                Оставить отзыв
              </h2>
              <p className="text-sm text-foreground/70">
                Оцените передачу с {partnerName}. Отзыв влияет на рейтинг
                участника.
              </p>
            </div>

            <TransferReviewForm
              transferId={id}
              partnerId={partnerId}
              partnerName={partner?.name?.trim() || undefined}
            />
          </section>
        )}

        {isCompleted &&
          (Boolean(transfer.calculatedWeightKg) ||
            Boolean(transfer.calculatedCo2Kg)) && (
            <section className="flex flex-col gap-2 rounded-2xl border border-[#BFE3DC] bg-[#DDF0EC] p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#2A9D8F]">
                <Leaf className="size-4" />
                Эко-вклад передачи
              </div>
              <p className="text-sm text-foreground/80">
                {transfer.calculatedWeightKg
                  ? `Спасено ${transfer.calculatedWeightKg.toLocaleString("ru-RU")} кг`
                  : ""}
                {transfer.calculatedWeightKg && transfer.calculatedCo2Kg
                  ? " · "
                  : ""}
                {transfer.calculatedCo2Kg
                  ? `Сокращено ${transfer.calculatedCo2Kg.toLocaleString("ru-RU")} кг CO₂`
                  : ""}
              </p>
            </section>
          )}
      </div>

      <CancelTransferDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onConfirm={handleCancel}
        isPending={cancelMutation.isPending}
      />
    </div>
  );
}
