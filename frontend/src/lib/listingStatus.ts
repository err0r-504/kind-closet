import type { ListingStatus } from "@/types/api-aliases";

export const LISTING_STATUS_DRAFT = 1;
export const LISTING_STATUS_PUBLISHED = 2;
export const LISTING_STATUS_RESERVED = 3;
export const LISTING_STATUS_TRANSFERRED = 4;
export const LISTING_STATUS_COMPLETED = 5;
export const LISTING_STATUS_CANCELLED = 6;
export const LISTING_STATUS_ON_MODERATION = 7;
export const LISTING_STATUS_REJECTED = 8;

export const listingStatusLabels: Record<number, string> = {
  [LISTING_STATUS_DRAFT]: "Черновик",
  [LISTING_STATUS_PUBLISHED]: "Опубликовано",
  [LISTING_STATUS_RESERVED]: "Забронировано",
  [LISTING_STATUS_TRANSFERRED]: "Передано",
  [LISTING_STATUS_COMPLETED]: "Завершено",
  [LISTING_STATUS_CANCELLED]: "Отменено",
  [LISTING_STATUS_ON_MODERATION]: "На модерации",
  [LISTING_STATUS_REJECTED]: "Отклонено",
};

const MODERATION_STATUS_VALUES = [
  LISTING_STATUS_ON_MODERATION,
  LISTING_STATUS_REJECTED,
];

const listingStatusClassNames: Record<number, string> = {
  [LISTING_STATUS_DRAFT]: "bg-muted text-muted-foreground",
  [LISTING_STATUS_PUBLISHED]: "bg-[#DDF0EC] text-[#2A9D8F]",
  [LISTING_STATUS_RESERVED]: "bg-[#FBF3E2] text-[#D99A2B]",
  [LISTING_STATUS_TRANSFERRED]: "bg-[#DDF0EC] text-[#2A9D8F]",
  [LISTING_STATUS_COMPLETED]: "bg-[#DDF0EC] text-[#2A9D8F]",
  [LISTING_STATUS_CANCELLED]: "bg-[#EFE6DA] text-[#947872]",
  [LISTING_STATUS_ON_MODERATION]: "bg-[#FBF3E2] text-[#D99A2B]",
  [LISTING_STATUS_REJECTED]: "bg-[#F0E2E2] text-[#947872]",
};

export function listingStatusLabel(status?: number | null): string | undefined {
  if (status === undefined || status === null) {
    return undefined;
  }

  return listingStatusLabels[status];
}

export function listingStatusClassName(status?: number | null): string {
  if (status === undefined || status === null) {
    return "bg-muted text-muted-foreground";
  }

  return listingStatusClassNames[status] ?? "bg-muted text-muted-foreground";
}

export const moderationStatusOptions: {
  value: ListingStatus;
  label: string;
}[] = [
  { value: LISTING_STATUS_ON_MODERATION, label: "На модерации" },
  { value: LISTING_STATUS_REJECTED, label: "Отклонено" },
];

export function isModerationStatus(status?: number | null): boolean {
  return status !== undefined && status !== null
    ? MODERATION_STATUS_VALUES.includes(status)
    : false;
}
