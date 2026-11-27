export const listingStatusLabels: Record<number, string> = {
  1: "Черновик",
  2: "На модерации",
  3: "Опубликовано",
  4: "Отклонено",
  5: "Снято с публикации",
  6: "Срок истёк",
};

const MODERATION_STATUS_VALUES = [2, 4];

export function listingStatusLabel(status?: number | null): string | undefined {
  if (status === undefined || status === null) {
    return undefined;
  }

  return listingStatusLabels[status];
}

export function isModerationStatus(status?: number | null): boolean {
  return status !== undefined && status !== null
    ? MODERATION_STATUS_VALUES.includes(status)
    : false;
}
