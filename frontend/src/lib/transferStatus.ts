import type { TransferDto, TransferStatus } from "@/types/api-aliases";

export const TRANSFER_STATUS_AGREED = 1;
export const TRANSFER_STATUS_RESERVED = 2;
export const TRANSFER_STATUS_COMPLETED = 3;
export const TRANSFER_STATUS_CANCELLED = 4;

export const transferStatusLabels: Record<number, string> = {
  1: "Согласована",
  2: "Забронирована",
  3: "Завершена",
  4: "Отменена",
};

export const transferStatusOptions: { value: TransferStatus; label: string }[] =
  [
    { value: TRANSFER_STATUS_AGREED, label: "Согласована" },
    { value: TRANSFER_STATUS_RESERVED, label: "Забронирована" },
    { value: TRANSFER_STATUS_COMPLETED, label: "Завершена" },
    { value: TRANSFER_STATUS_CANCELLED, label: "Отменена" },
  ];

const transferStatusClassNames: Record<number, string> = {
  [TRANSFER_STATUS_AGREED]: "bg-[#FBE3DA] text-[#E76F51]",
  [TRANSFER_STATUS_RESERVED]: "bg-[#FBF3E2] text-[#D99A2B]",
  [TRANSFER_STATUS_COMPLETED]: "bg-[#DDF0EC] text-[#2A9D8F]",
  [TRANSFER_STATUS_CANCELLED]: "bg-[#F0E2E2] text-[#947872]",
};

export function transferStatusLabel(
  status?: number | null,
): string | undefined {
  if (status === undefined || status === null) {
    return undefined;
  }

  return transferStatusLabels[status];
}

export function transferStatusClassName(status?: number | null): string {
  if (status === undefined || status === null) {
    return "bg-muted text-muted-foreground";
  }

  return transferStatusClassNames[status] ?? "bg-muted text-muted-foreground";
}

export type TransferParticipantRole = "giver" | "receiver" | "none";

export function resolveTransferRole(
  transfer: TransferDto,
  userId?: string | null,
): TransferParticipantRole {
  if (!userId) {
    return "none";
  }

  if (transfer.giverId === userId) {
    return "giver";
  }

  if (transfer.receiverId === userId) {
    return "receiver";
  }

  return "none";
}

export function isTransferParticipant(
  transfer: TransferDto,
  userId?: string | null,
): boolean {
  return resolveTransferRole(transfer, userId) !== "none";
}

export function isTransferAwaitingConfirmation(transfer: TransferDto): boolean {
  return (
    transfer.status === TRANSFER_STATUS_AGREED ||
    transfer.status === TRANSFER_STATUS_RESERVED
  );
}

export function hasConfirmedTransfer(
  transfer: TransferDto,
  userId?: string | null,
): boolean {
  const role = resolveTransferRole(transfer, userId);

  if (role === "giver") {
    return Boolean(transfer.giverConfirmed);
  }

  if (role === "receiver") {
    return Boolean(transfer.receiverConfirmed);
  }

  return false;
}

export function hasPartnerConfirmedTransfer(
  transfer: TransferDto,
  userId?: string | null,
): boolean {
  const role = resolveTransferRole(transfer, userId);

  if (role === "giver") {
    return Boolean(transfer.receiverConfirmed);
  }

  if (role === "receiver") {
    return Boolean(transfer.giverConfirmed);
  }

  return false;
}

export function isAwaitingPartnerConfirmation(
  transfer: TransferDto,
  userId?: string | null,
): boolean {
  return (
    isTransferAwaitingConfirmation(transfer) &&
    hasConfirmedTransfer(transfer, userId) &&
    !hasPartnerConfirmedTransfer(transfer, userId)
  );
}

export function canConfirmTransfer(
  transfer: TransferDto,
  userId?: string | null,
): boolean {
  return (
    isTransferAwaitingConfirmation(transfer) &&
    isTransferParticipant(transfer, userId) &&
    !hasConfirmedTransfer(transfer, userId)
  );
}

export function canCancelTransfer(
  transfer: TransferDto,
  userId?: string | null,
): boolean {
  return (
    isTransferAwaitingConfirmation(transfer) &&
    isTransferParticipant(transfer, userId)
  );
}
