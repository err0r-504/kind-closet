import { Check, ExternalLink, FilePenLine, X } from "lucide-react";
import { Link } from "react-router";

import placeholderImage from "@/assets/images/placeholder-image.png";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  exchangeFormatLabel,
  formatPublishedAt,
  postTypeLabel,
} from "@/lib/catalogFilters";
import {
  listingStatusClassName,
  listingStatusLabel,
} from "@/lib/listingStatus";
import { cn } from "@/lib/utils";
import type { ModerationListingDto } from "@/types/api-aliases";

type ModerationListingItemProps = {
  listing: ModerationListingDto;
  isApproving?: boolean;
  actionsDisabled?: boolean;
  onApprove: (listing: ModerationListingDto) => void;
  onReject: (listing: ModerationListingDto) => void;
};

function listingMeta(listing: ModerationListingDto): string {
  return [
    postTypeLabel(listing.postType),
    exchangeFormatLabel(listing.exchangeFormat),
    listing.city,
  ]
    .filter(Boolean)
    .join(" · ");
}

function ModerationListingItem({
  listing,
  isApproving = false,
  actionsDisabled = false,
  onApprove,
  onReject,
}: ModerationListingItemProps) {
  const listingId = listing.id;
  const createdAt = formatPublishedAt(listing.createdAt);
  const meta = listingMeta(listing);
  const isBusy = actionsDisabled || isApproving;

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-[#EDE4D8] bg-background p-4 shadow-[0px_2px_10px_rgba(0,0,0,0.05)] lg:flex-row">
      <img
        src={listing.thumbnailUrl || placeholderImage}
        alt=""
        aria-hidden
        className="size-28 shrink-0 rounded-2xl border border-[#EDE4D8] object-cover"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="min-w-0 text-base font-bold text-foreground">
            {listing.title ?? "Без названия"}
          </h3>

          <Badge
            variant="secondary"
            className={cn(
              "h-6 px-3 text-xs font-semibold",
              listingStatusClassName(listing.status),
            )}
          >
            {listingStatusLabel(listing.status) ?? "Статус неизвестен"}
          </Badge>
        </div>

        {meta && <p className="text-sm text-muted-foreground">{meta}</p>}

        {listing.authorName && (
          <p className="text-sm text-muted-foreground">
            Автор: {listing.authorName}
          </p>
        )}

        {listing.moderationComment && (
          <p className="rounded-xl bg-[#F0E2E2] px-3 py-2 text-sm leading-relaxed text-foreground/80">
            Комментарий модератора: {listing.moderationComment}
          </p>
        )}

        {createdAt && (
          <p className="text-xs text-muted-foreground">
            Отправлено на модерацию: {createdAt}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-start gap-2 lg:w-56 lg:flex-col lg:items-stretch">
        {listingId ? (
          <Button
            variant="outline"
            size="lg"
            render={<Link to={`/listings/${listingId}`} />}
            className="h-10 text-sm font-semibold"
          >
            <ExternalLink className="size-4" />
            Открыть объявление
          </Button>
        ) : null}

        <Button
          type="button"
          variant="green"
          size="lg"
          disabled={!listingId || isBusy}
          onClick={() => onApprove(listing)}
          className="h-10 text-sm font-semibold"
        >
          <Check className="size-4" />
          {isApproving ? "Одобряем…" : "Одобрить"}
        </Button>

        <Button
          type="button"
          variant="red"
          size="lg"
          disabled={!listingId || isBusy}
          onClick={() => onReject(listing)}
          className="h-10 text-sm font-semibold"
        >
          <X className="size-4" />
          Отклонить
        </Button>

        <span title="Действие недоступно" className="inline-flex">
          <Button
            type="button"
            variant="gray"
            size="lg"
            disabled
            className="h-10 w-full text-sm font-semibold"
          >
            <FilePenLine className="size-4" />
            Запросить изменения
          </Button>
        </span>
      </div>
    </article>
  );
}

export { ModerationListingItem };
export type { ModerationListingItemProps };
