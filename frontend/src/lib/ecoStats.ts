import { TRANSFER_STATUS_COMPLETED } from "@/lib/transferStatus";
import type { TransferDto } from "@/types/api-aliases";

export type EcoMetricKey = "savedKg" | "savedCo2Kg";

export const ecoMetricMeta: Record<
  EcoMetricKey,
  { label: string; unit: string }
> = {
  savedKg: { label: "Спасено вещей", unit: "кг" },
  savedCo2Kg: { label: "Сокращено выбросов", unit: "кг CO₂" },
};

export type EcoTotals = {
  savedKg: number;
  savedCo2Kg: number;
  transferCount: number;
};

export type EcoMonthlyPoint = {
  key: string;
  label: string;
  savedKg: number;
  savedCo2Kg: number;
  transferCount: number;
};

const MONTH_SHORT_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  month: "short",
});

function toFiniteNumber(value?: number | null): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function formatMonthLabel(date: Date): string {
  const month = MONTH_SHORT_FORMATTER.format(date).replace(".", "");
  const year = String(date.getFullYear()).slice(-2);

  return `${month} ${year}`;
}

export function resolveEcoDate(transfer: TransferDto): Date | null {
  const raw = transfer.completedAt ?? transfer.createdAt;

  if (!raw) {
    return null;
  }

  const date = new Date(raw);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function resolveEcoMonthKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${date.getFullYear()}-${month}`;
}

export function selectEcoTransfers(
  transfers: TransferDto[],
  currentUserId?: string | null,
): TransferDto[] {
  return transfers.filter((transfer) => {
    if (transfer.status !== TRANSFER_STATUS_COMPLETED) {
      return false;
    }

    if (currentUserId && transfer.giverId !== currentUserId) {
      return false;
    }

    return true;
  });
}

export function summarizeEco(transfers: TransferDto[]): EcoTotals {
  return transfers.reduce<EcoTotals>(
    (totals, transfer) => ({
      savedKg: totals.savedKg + toFiniteNumber(transfer.calculatedWeightKg),
      savedCo2Kg: totals.savedCo2Kg + toFiniteNumber(transfer.calculatedCo2Kg),
      transferCount: totals.transferCount + 1,
    }),
    { savedKg: 0, savedCo2Kg: 0, transferCount: 0 },
  );
}

export function aggregateEcoByMonth(
  transfers: TransferDto[],
): EcoMonthlyPoint[] {
  const buckets = new Map<string, EcoMonthlyPoint>();

  for (const transfer of transfers) {
    const date = resolveEcoDate(transfer);

    if (!date) {
      continue;
    }

    const key = resolveEcoMonthKey(date);
    const point = buckets.get(key) ?? {
      key,
      label: formatMonthLabel(date),
      savedKg: 0,
      savedCo2Kg: 0,
      transferCount: 0,
    };

    point.savedKg += toFiniteNumber(transfer.calculatedWeightKg);
    point.savedCo2Kg += toFiniteNumber(transfer.calculatedCo2Kg);
    point.transferCount += 1;

    buckets.set(key, point);
  }

  return [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function buildEcoMonthlySeries(
  transfers: TransferDto[],
  maxMonths = 12,
): EcoMonthlyPoint[] {
  const points = aggregateEcoByMonth(transfers);

  if (points.length <= 1) {
    return points;
  }

  const byKey = new Map(points.map((point) => [point.key, point]));
  const [startYear, startMonth] = points[0].key.split("-").map(Number);
  const [endYear, endMonth] = points[points.length - 1].key
    .split("-")
    .map(Number);

  const series: EcoMonthlyPoint[] = [];
  let year = startYear;
  let month = startMonth;

  while (year < endYear || (year === endYear && month <= endMonth)) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const date = new Date(year, month - 1, 1);

    series.push(
      byKey.get(key) ?? {
        key,
        label: formatMonthLabel(date),
        savedKg: 0,
        savedCo2Kg: 0,
        transferCount: 0,
      },
    );

    month += 1;

    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return series.slice(-maxMonths);
}

export function formatEcoAmount(
  value?: number | null,
  fractionDigits = 1,
): string {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "0";
  }

  return value.toLocaleString("ru-RU", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}
