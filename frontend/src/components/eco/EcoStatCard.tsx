import type { LucideIcon } from "lucide-react";

import { formatEcoAmount } from "@/lib/ecoStats";
import { cn } from "@/lib/utils";

type EcoStatCardProps = {
  label: string;
  value?: number | null;
  unit?: string;
  icon?: LucideIcon;
  accentClassName?: string;
  className?: string;
};

function EcoStatCard({
  label,
  value,
  unit = "кг",
  icon: Icon,
  accentClassName = "bg-[#DDF0EC] text-[#2A9D8F]",
  className,
}: EcoStatCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_2px_10px_rgba(0,0,0,0.05)]",
        className,
      )}
    >
      {Icon ? (
        <span
          className={cn(
            "flex size-11 items-center justify-center rounded-full",
            accentClassName,
          )}
        >
          <Icon className="size-5" />
        </span>
      ) : null}

      <div className="flex flex-col gap-0.5">
        <span className="text-3xl font-bold text-foreground">
          {formatEcoAmount(value)}
          {unit ? (
            <span className="ml-1.5 text-lg font-semibold text-muted-foreground">
              {unit}
            </span>
          ) : null}
        </span>
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}

export { EcoStatCard };
export type { EcoStatCardProps };
