import { Leaf, Sprout, Wind } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

function formatAmount(value?: number | null, fractionDigits = 1): string {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "0";
  }

  return value.toLocaleString("ru-RU", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

type EcoMetricProps = {
  label: string;
  value: string;
  icon: typeof Leaf;
  accentClassName: string;
};

function EcoMetric({
  label,
  value,
  icon: Icon,
  accentClassName,
}: EcoMetricProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_2px_10px_rgba(0,0,0,0.05)]">
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-full",
          accentClassName,
        )}
      >
        <Icon className="size-5" />
      </span>

      <div className="flex flex-col gap-0.5">
        <span className="text-2xl font-bold text-foreground">{value}</span>
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}

function ProfileEcoTab() {
  const { data: user, isLoading } = useCurrentUser();

  if (!user && isLoading) {
    return (
      <div className="grid gap-5 md:grid-cols-2">
        {[0, 1].map((index) => (
          <Skeleton key={index} className="h-40 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 md:grid-cols-2">
        <EcoMetric
          label="Спасено вещей, кг"
          value={formatAmount(user?.savedKgTotal)}
          icon={Sprout}
          accentClassName="bg-[#DDF0EC] text-[#2A9D8F]"
        />
        <EcoMetric
          label="Сокращено выбросов, кг CO₂"
          value={formatAmount(user?.savedCo2Total)}
          icon={Wind}
          accentClassName="bg-[#E4F0E4] text-[#2F7D3B]"
        />
      </div>

      <section className="flex flex-col gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-[#FBF6EE] p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Leaf className="size-4 text-[#2A9D8F]" />
          Как считаются показатели
        </div>
        <p className="text-sm leading-relaxed text-foreground/70">
          Значения начисляются после двустороннего подтверждения передачи.
          Спасённый вес — средний вес единицы по категории, CO₂ — вес умноженный
          на категорийный коэффициент. Подробный список последних передач с
          начислениями появится здесь в следующем обновлении.
        </p>
      </section>
    </div>
  );
}

export { ProfileEcoTab };
