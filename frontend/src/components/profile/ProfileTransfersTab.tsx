import { useMemo, useState } from "react";

import { ArrowDownLeft, ArrowUpRight, Repeat } from "lucide-react";
import { Link } from "react-router";

import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserTransfersQuery } from "@/hooks/useProfile";
import {
  transferStatusClassName,
  transferStatusLabel,
  transferStatusOptions,
} from "@/lib/transferStatus";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { TransferDto, TransferStatus } from "@/types/api-aliases";

type StatusFilter = TransferStatus | "all";

function formatTransferDate(value?: string | null): string {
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

function shortListingId(id?: string): string {
  return id ? `#${id.slice(0, 8)}` : "—";
}

function resolveRole(
  transfer: TransferDto,
  currentUserId?: string,
): { label: string; isGiver: boolean } {
  if (currentUserId && transfer.giverId === currentUserId) {
    return { label: "Отдал", isGiver: true };
  }

  if (currentUserId && transfer.receiverId === currentUserId) {
    return { label: "Получил", isGiver: false };
  }

  return { label: "Участник", isGiver: false };
}

type TransferTimelineItemProps = {
  transfer: TransferDto;
  currentUserId?: string;
};

function TransferTimelineItem({
  transfer,
  currentUserId,
}: TransferTimelineItemProps) {
  const role = resolveRole(transfer, currentUserId);

  return (
    <li className="relative pl-8">
      <span
        aria-hidden
        className={cn(
          "absolute top-1 left-0 flex size-6 items-center justify-center rounded-full border-2 border-background",
          role.isGiver ? "bg-[#DDF0EC]" : "bg-[#EFE6DA]",
        )}
      >
        {role.isGiver ? (
          <ArrowUpRight className="size-3.5 text-[#2A9D8F]" />
        ) : (
          <ArrowDownLeft className="size-3.5 text-[#947872]" />
        )}
      </span>

      <Link
        to={
          transfer.id ? `/transfers/${transfer.id}` : "/profile?tab=transfers"
        }
        className="flex flex-col gap-2 rounded-2xl border border-[#EDE4D8] bg-background p-4 shadow-[0px_2px_10px_rgba(0,0,0,0.05)] transition-colors hover:border-[#CDB894]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-foreground">
            {role.label} · объявление {shortListingId(transfer.listingId)}
          </span>

          <Badge
            variant="secondary"
            className={cn(
              "h-6 px-3 text-xs font-semibold",
              transferStatusClassName(transfer.status),
            )}
          >
            {transferStatusLabel(transfer.status) ?? "Статус неизвестен"}
          </Badge>
        </div>

        <span className="text-xs text-muted-foreground">
          {formatTransferDate(transfer.createdAt)}
        </span>
      </Link>
    </li>
  );
}

const filterButtonClass = (isActive: boolean) =>
  cn(
    "rounded-[10px] px-3.5 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
    isActive
      ? "bg-[#DDF0EC] text-[#2A9D8F]"
      : "text-foreground/70 hover:bg-muted",
  );

function ProfileTransfersTab() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const currentUserId = useAuthStore((state) => state.user?.id);

  const { data, isLoading, isError, refetch, isFetching } =
    useUserTransfersQuery(statusFilter === "all" ? undefined : statusFilter);

  const transfers = useMemo(
    () =>
      [...(data ?? [])].sort((a, b) =>
        (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
      ),
    [data],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EDE4D8] bg-background p-2">
        <button
          type="button"
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
          className={filterButtonClass(statusFilter === "all")}
        >
          Все
        </button>

        {transferStatusOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={statusFilter === option.value}
            onClick={() => setStatusFilter(option.value)}
            className={filterButtonClass(statusFilter === option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <EmptyTabState
          title="Не удалось загрузить историю передач"
          description="Попробуйте обновить список ещё раз."
          actionLabel={isFetching ? "Загружаем…" : "Повторить"}
          onAction={() => refetch()}
          disabled={isFetching}
        />
      ) : transfers.length === 0 ? (
        <EmptyTabState
          title="Передач пока нет"
          description="Как только вы отдадите или получите вещь, передача появится здесь."
          actionLabel="Перейти в каталог"
          actionTo="/catalog"
          icon={<Repeat className="size-10 text-[#CDB894]" />}
        />
      ) : (
        <ol className="flex flex-col gap-4">
          {transfers.map((transfer, index) => (
            <TransferTimelineItem
              key={transfer.id ?? `transfer-${index}`}
              transfer={transfer}
              currentUserId={currentUserId}
            />
          ))}
        </ol>
      )}
    </div>
  );
}

export { ProfileTransfersTab };
