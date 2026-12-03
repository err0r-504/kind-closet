import { useMemo, useState } from "react";

import { Inbox } from "lucide-react";
import { toast } from "sonner";

import { ModerationListingItem } from "@/components/moderation/ModerationListingItem";
import { RejectListingDialog } from "@/components/moderation/RejectListingDialog";
import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useApproveListingMutation,
  useModerationListingsQuery,
} from "@/hooks/useModeration";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { moderationStatusOptions } from "@/lib/listingStatus";
import { cn } from "@/lib/utils";
import type {
  ListingStatus,
  ModerationListingDto,
  ModerationListingsParams,
} from "@/types/api-aliases";

type StatusFilter = ListingStatus | "all";

const filterButtonClass = (isActive: boolean) =>
  cn(
    "rounded-[10px] px-3.5 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
    isActive
      ? "bg-[#DDF0EC] text-[#2A9D8F]"
      : "text-foreground/70 hover:bg-muted",
  );

function ModerationQueue() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [rejectTarget, setRejectTarget] =
    useState<ModerationListingDto | null>(null);

  const params = useMemo<ModerationListingsParams>(
    () => (statusFilter === "all" ? {} : { status: statusFilter }),
    [statusFilter],
  );

  const { data, isLoading, isError, refetch, isFetching } =
    useModerationListingsQuery(params);
  const approveMutation = useApproveListingMutation();

  const listings = useMemo(
    () =>
      [...(data ?? [])].sort((a, b) =>
        (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
      ),
    [data],
  );

  const handleApprove = async (listing: ModerationListingDto) => {
    if (!listing.id) {
      return;
    }

    try {
      await approveMutation.mutateAsync(listing.id);
      toast.success("Объявление одобрено");
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось одобрить объявление. Попробуйте ещё раз.",
        ),
      );
    }
  };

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

        {moderationStatusOptions.map((option) => (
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
            <Skeleton key={index} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <EmptyTabState
          title="Не удалось загрузить очередь модерации"
          description="Попробуйте обновить список ещё раз."
          actionLabel={isFetching ? "Загружаем…" : "Повторить"}
          onAction={() => refetch()}
          disabled={isFetching}
        />
      ) : listings.length === 0 ? (
        <EmptyTabState
          title="Очередь пуста"
          description="Новые объявления появятся здесь, как только пользователи отправят их на проверку."
          actionLabel={isFetching ? "Обновляем…" : "Обновить"}
          onAction={() => refetch()}
          disabled={isFetching}
          icon={<Inbox className="size-10 text-[#CDB894]" />}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <span className="text-sm font-semibold text-muted-foreground">
            Объявлений в очереди: {listings.length}
          </span>

          <ul className="flex flex-col gap-4">
            {listings.map((listing, index) => (
              <li key={listing.id ?? `moderation-listing-${index}`}>
                <ModerationListingItem
                  listing={listing}
                  actionsDisabled={approveMutation.isPending}
                  isApproving={
                    approveMutation.isPending &&
                    approveMutation.variables === listing.id
                  }
                  onApprove={handleApprove}
                  onReject={setRejectTarget}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <RejectListingDialog
        listingId={rejectTarget?.id ?? ""}
        listingTitle={rejectTarget?.title}
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
          }
        }}
      />
    </div>
  );
}

export { ModerationQueue };
