import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type FilterSectionProps = {
  title: string;
  children: ReactNode;
  className?: string;
};

function FilterSection({ title, children, className }: FilterSectionProps) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h3 className="text-sm font-bold tracking-wide text-foreground/80 uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

export { FilterSection };
export type { FilterSectionProps };
