import { Outlet } from "react-router";
import { Header } from "@/components/layout/Header";
import { isModeratorRole } from "@/lib/userRoles";
import { useAuthStore } from "@/store/authStore";

function RootLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);

  return (
    <>
      <Header
        isAuthenticated={isAuthenticated}
        isModerator={isModeratorRole(role)}
      />
      <main className="w-full px-4 pt-28">
        <Outlet />
      </main>
    </>
  );
}

export { RootLayout };
