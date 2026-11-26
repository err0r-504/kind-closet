import type { ReactNode } from "react";

import authBanner from "@/assets/images/auth-banner.png";
import { cn } from "@/lib/utils";

type AuthCardProps = {
  children: ReactNode;
  className?: string;
};

function AuthCard({ children, className }: AuthCardProps) {
  return (
    <div className="flex min-h-[calc(100vh-7rem)] w-full items-center justify-center">
      <div
        className={cn(
          "grid w-full max-w-[824px] grid-cols-1 overflow-hidden rounded-[20px] border border-[#EDE4D8] bg-[#FDF8F3] shadow-[0px_4px_20px_rgba(0,0,0,0.12)] md:min-h-[560px] md:grid-cols-2",
          className,
        )}
      >
        <div className="hidden rounded-auth-left md:block">
          <img
            src={authBanner}
            alt=""
            className="h-full w-full rounded-auth-left object-cover"
          />
        </div>

        <div className="flex flex-col justify-center rounded-auth-right p-8 md:p-10">
          {children}
        </div>
      </div>
    </div>
  );
}

export { AuthCard };
export type { AuthCardProps };
