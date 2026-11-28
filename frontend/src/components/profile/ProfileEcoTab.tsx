import { useMemo, useState } from "react";

import { Leaf, Repeat, Sprout, Wind } from "lucide-react";
import { Link } from "react-router";

import { EcoBarChart } from "@/components/eco/EcoBarChart";
import { EcoEmptyState } from "@/components/eco/EcoEmptyState";
import { EcoStatCard } from "@/components/eco/EcoStatCard";
import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserTransfersQuery } from "@/hooks/useProfile";
import {
  buildEcoMonthlySeries,
  formatEcoAmount,
  selectEcoTransfers,
  summarizeEco,
  type EcoMetricKey,
} from "@/lib/ecoStats";
import { TRANSFER_STATUS_COMPLETED } from "@/lib/transferStatus";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { TransferDto } from "@/types/api-aliases";

const ecoMetricOptions: { value: EcoMetricKey; label: string }[] = [
  { value: "savedKg", label: "Спасено, кг" },
  { value: "savedCo2Kg", label: "CO₂, кг" },
];

const RECENT_TRANSFERS_LIMIT = 5;

function formatTransferDate(value?: string | null): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const metricButtonClass = (isActive: boolean) =>
  cn(
    "rounded-[10px] px-3.5 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
    isActive
      ? "bg-[#DDF0EC] text-[#2A9D8F]"
      : "text-foreground/70 hover:bg-muted",
  );

type EcoTransferRowProps = {
  transfer: TransferDto;
};

function EcoTransferRow({ transfer }: EcoTransferRowProps) {
  return (
    <li>
      <Link
        to={transfer.id ? `/transfers/${transfer.id}` : "/profile?tab=eco"}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDE4D8] bg-background p-4 shadow-[0px_2px_10px_rgba(0,0,0,0.05)] transition-colors hover:border-[#CDB894]"
      >
        <span className="text-sm font-semibold text-foreground">
          {formatTransferDate(transfer.completedAt ?? transfer.createdAt)}
        </span>

        <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#2A9D8F]">
            <Sprout className="size-4" />
            {formatEcoAmount(transfer.calculatedWeightKg)} кг
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#2F7D3B]">
            <Wind className="size-4" />
            {formatEcoAmount(transfer.calculatedCo2Kg)} кг CO₂
          </span>
        </span>
      </Link>
    </li>
  );
}

function ProfileEcoTab() {
  const [metric, setMetric] = useState<EcoMetricKey>("savedKg");
  const currentUserId = useAuthStore((state) => state.user?.id);

  const { data, isLoading, isError, refetch, isFetching } =
    useUserTransfersQuery(TRANSFER_STATUS_COMPLETED);

  const ecoTransfers = useMemo(
    () => selectEcoTransfers(data ?? [], currentUserId),
    [data, currentUserId],
  );

  const totals = useMemo(() => summarizeEco(ecoTransfers), [ecoTransfers]);

  const monthlySeries = useMemo(
    () => buildEcoMonthlySeries(ecoTransfers),
    [ecoTransfers],
  );

  const recentTransfers = useMemo(
    () =>
      [...ecoTransfers]
        .sort((a, b) =>
          (b.completedAt ?? b.createdAt ?? "").localeCompare(
            a.completedAt ?? a.createdAt ?? "",
          ),
        )
        .slice(0, RECENT_TRANSFERS_LIMIT),
    [ecoTransfers],
  );

  if (isLoading && data === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1].map((index) => (
            <Skeleton key={index} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyTabState
        title="Не удалось загрузить эко-трекер"
        description="Попробуйте обновить данные ещё раз."
        actionLabel={isFetching ? "Загружаем…" : "Повторить"}
        onAction={() => refetch()}
        disabled={isFetching}
      />
    );
  }

  if (ecoTransfers.length === 0) {
    return <EcoEmptyState />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 md:grid-cols-2">
        <EcoStatCard
          label="Спасено вещей"
          value={totals.savedKg}
          unit="кг"
          icon={Sprout}
          accentClassName="bg-[#DDF0EC] text-[#2A9D8F]"
        />
        <EcoStatCard
          label="Сокращено выбросов"
          value={totals.savedCo2Kg}
          unit="кг CO₂"
          icon={Wind}
          accentClassName="bg-[#E4F0E4] text-[#2F7D3B]"
        />
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-[#EDE4D8] bg-background p-6 shadow-[0px_2px_10px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-lg font-bold text-foreground">
              История эко-вклада
            </h3>
            <p className="text-sm text-muted-foreground">
              По завершённым передачам: {totals.transferCount}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EDE4D8] bg-background p-1">
            {ecoMetricOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={metric === option.value}
                onClick={() => setMetric(option.value)}
                className={metricButtonClass(metric === option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <EcoBarChart data={monthlySeries} metric={metric} />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Repeat className="size-4 text-[#2A9D8F]" />
          Последние передачи
        </div>
        <ol className="flex flex-col gap-3">
          {recentTransfers.map((transfer, index) => (
            <EcoTransferRow
              key={transfer.id ?? `eco-transfer-${index}`}
              transfer={transfer}
            />
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-[#FBF6EE] p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Leaf className="size-4 text-[#2A9D8F]" />
          Как считаются показатели
        </div>
        <p className="text-sm leading-relaxed text-foreground/70">
          Значения начисляются отдающему после двустороннего подтверждения
          передачи. Спасённый вес — средний вес единицы по категории, CO₂ — вес,
          умноженный на категорийный коэффициент. Показатели приходят уже
          посчитанными и здесь только суммируются по месяцам.
        </p>
      </section>
    </div>
  );
}

export { ProfileEcoTab };
