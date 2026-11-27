import type { TransferStatus } from "@/types/api-aliases";

export const transferStatusLabels: Record<number, string> = {
  1: "Активна",
  2: "В процессе",
  3: "Завершена",
  4: "Отменена",
};

export const transferStatusOptions: { value: TransferStatus; label: string }[] =
  [
    { value: 1, label: "Активна" },
    { value: 2, label: "В процессе" },
    { value: 3, label: "Завершена" },
    { value: 4, label: "Отменена" },
  ];

const transferStatusClassNames: Record<number, string> = {
  1: "bg-[#DDF0EC] text-[#2A9D8F]",
  2: "bg-[#FBF3E2] text-[#D99A2B]",
  3: "bg-[#E4F0E4] text-[#2F7D3B]",
  4: "bg-[#F0E2E2] text-[#947872]",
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
