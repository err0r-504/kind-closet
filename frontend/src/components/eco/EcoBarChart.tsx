import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  ecoMetricMeta,
  formatEcoAmount,
  type EcoMetricKey,
  type EcoMonthlyPoint,
} from "@/lib/ecoStats";
import { cn } from "@/lib/utils";

const BAR_COLOR = "#2A9D8F";

type EcoChartTooltipProps = {
  metric: EcoMetricKey;
  active?: boolean;
  payload?: { payload?: EcoMonthlyPoint }[];
};

function EcoChartTooltip({ metric, active, payload }: EcoChartTooltipProps) {
  const point = payload?.[0]?.payload;

  if (!active || !point) {
    return null;
  }

  const meta = ecoMetricMeta[metric];

  return (
    <div className="rounded-xl border border-[#EDE4D8] bg-background px-3 py-2 text-xs shadow-[0px_2px_10px_rgba(0,0,0,0.08)]">
      <p className="font-bold text-foreground">{point.label}</p>
      <p className="text-muted-foreground">
        {meta.label}: {formatEcoAmount(point[metric])} {meta.unit}
      </p>
      <p className="text-muted-foreground">
        Завершённых передач: {point.transferCount}
      </p>
    </div>
  );
}

type EcoBarChartProps = {
  data: EcoMonthlyPoint[];
  metric?: EcoMetricKey;
  className?: string;
};

function EcoBarChart({
  data,
  metric = "savedKg",
  className,
}: EcoBarChartProps) {
  const meta = ecoMetricMeta[metric];
  const ariaLabel = `Столбчатая диаграмма «${meta.label}» по месяцам: ${data
    .map(
      (point) =>
        `${point.label} — ${formatEcoAmount(point[metric])} ${meta.unit}`,
    )
    .join("; ")}`;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={cn("h-72 w-full", className)}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="#EDE4D8"
            strokeDasharray="4 4"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#757575" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={44}
            tick={{ fontSize: 12, fill: "#757575" }}
          />
          <Tooltip
            cursor={{ fill: "#F7EFE4" }}
            content={<EcoChartTooltip metric={metric} />}
          />
          <Bar
            dataKey={metric}
            fill={BAR_COLOR}
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export { EcoBarChart };
export type { EcoBarChartProps };
