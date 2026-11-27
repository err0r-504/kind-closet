import type { ReactNode } from "react";

import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EmptyTabStateProps = {
  title: string;
  description: string;
  actionLabel: string;
  actionTo?: string;
  onAction?: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  className?: string;
};

function EmptyTabState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  disabled,
  icon,
  className,
}: EmptyTabStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center",
        className,
      )}
    >
      {icon}

      <div className="flex flex-col gap-1.5">
        <p className="text-xl font-bold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {actionTo ? (
        <Button
          variant="green"
          disabled={disabled}
          render={<Link to={actionTo} />}
          className="h-10 px-6 text-sm font-semibold"
        >
          {actionLabel}
        </Button>
      ) : (
        <Button
          type="button"
          variant="green"
          disabled={disabled}
          onClick={onAction}
          className="h-10 px-6 text-sm font-semibold"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export { EmptyTabState };
export type { EmptyTabStateProps };
