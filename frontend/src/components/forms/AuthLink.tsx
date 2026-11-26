import type { ComponentProps } from "react";
import { Link } from "react-router";

import { cn } from "@/lib/utils";

type AuthLinkProps = ComponentProps<typeof Link>;

function AuthLink({ className, ...props }: AuthLinkProps) {
  return (
    <Link
      className={cn(
        "w-fit text-sm font-medium text-black italic underline underline-offset-2 transition-opacity hover:opacity-70",
        className,
      )}
      {...props}
    />
  );
}

export { AuthLink };
export type { AuthLinkProps };
