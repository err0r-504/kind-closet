export const PROFILE_TAB_PARAM = "tab";

export type ProfileTabId = "listings" | "transfers" | "eco" | "favorites";

export const profileTabs: { id: ProfileTabId; label: string }[] = [
  { id: "listings", label: "Мои объявления" },
  { id: "transfers", label: "История передач" },
  { id: "eco", label: "Эко-трекер" },
  { id: "favorites", label: "Избранное" },
];

export const defaultProfileTab: ProfileTabId = "listings";

export function parseProfileTab(value: string | null): ProfileTabId {
  return profileTabs.some((tab) => tab.id === value)
    ? (value as ProfileTabId)
    : defaultProfileTab;
}
