import { useSearchParams } from "react-router";

import {
  PROFILE_TAB_PARAM,
  parseProfileTab,
  profileTabs,
  type ProfileTabId,
} from "@/lib/profileTabs";
import { cn } from "@/lib/utils";

type ProfileTabsProps = {
  className?: string;
};

function ProfileTabs({ className }: ProfileTabsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseProfileTab(searchParams.get(PROFILE_TAB_PARAM));

  const handleSelect = (tabId: ProfileTabId) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set(PROFILE_TAB_PARAM, tabId);

      return next;
    });
  };

  return (
    <div
      role="tablist"
      aria-label="Разделы профиля"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-2xl border border-[#EDE4D8] bg-background p-2",
        className,
      )}
    >
      {profileTabs.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleSelect(tab.id)}
            className={cn(
              "rounded-[10px] px-4 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
              isActive
                ? "bg-[#DDF0EC] text-[#2A9D8F]"
                : "text-foreground/70 hover:bg-muted",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export { ProfileTabs };
export type { ProfileTabsProps };
