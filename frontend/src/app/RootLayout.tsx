import { Outlet } from "react-router";
import { Header } from "@/components/layout/Header";
import { useAuthStore } from "@/store/authStore";

function RootLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <>
      <Header isAuthenticated={isAuthenticated} />
      <main className="w-full px-4 pt-28">
        <Outlet />
      </main>
    </>
  );
}

export { RootLayout };
