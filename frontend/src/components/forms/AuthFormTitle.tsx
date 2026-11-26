import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type AuthFormTitleProps = {
  children: ReactNode;
  className?: string;
};

function AuthFormTitle({ children, className }: AuthFormTitleProps) {
  return (
    <h1
      className={cn(
        "text-2xl leading-tight font-bold text-foreground md:text-[26px]",
        className,
      )}
    >
      {children}
    </h1>
  );
}

export { AuthFormTitle };
export type { AuthFormTitleProps };
