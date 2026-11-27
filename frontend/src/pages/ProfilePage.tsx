import { Navigate, useLocation, useSearchParams } from "react-router";

import { ProfileCard } from "@/components/profile/ProfileCard";
import { ProfileEcoTab } from "@/components/profile/ProfileEcoTab";
import { ProfileFavoritesTab } from "@/components/profile/ProfileFavoritesTab";
import { ProfileListingsTab } from "@/components/profile/ProfileListingsTab";
import { ProfileTabs } from "@/components/profile/ProfileTabs";
import { ProfileTransfersTab } from "@/components/profile/ProfileTransfersTab";
import {
  PROFILE_TAB_PARAM,
  parseProfileTab,
  profileTabs,
} from "@/lib/profileTabs";
import { useAuthStore } from "@/store/authStore";

export function ProfilePage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const activeTab = parseProfileTab(searchParams.get(PROFILE_TAB_PARAM));
  const activeTabLabel =
    profileTabs.find((tab) => tab.id === activeTab)?.label ?? "Профиль";

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-6">
      <ProfileCard />

      <ProfileTabs />

      <div role="tabpanel" aria-label={activeTabLabel}>
        {activeTab === "listings" && <ProfileListingsTab />}
        {activeTab === "transfers" && <ProfileTransfersTab />}
        {activeTab === "eco" && <ProfileEcoTab />}
        {activeTab === "favorites" && <ProfileFavoritesTab />}
      </div>
    </div>
  );
}
