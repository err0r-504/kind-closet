import { ShieldAlert } from "lucide-react";
import { Navigate, useLocation } from "react-router";

import { ModerationQueue } from "@/components/moderation/ModerationQueue";
import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { Skeleton } from "@/components/ui/skeleton";
import { isModeratorRole } from "@/lib/userRoles";
import { useAuthStore } from "@/store/authStore";

function ModerationApiNotice() {
  return (
    <aside
      role="note"
      aria-label="Ограничения текущего API"
      className="flex flex-col gap-2 rounded-2xl border border-[#E9B949] bg-[#FBF3E2] p-4 text-sm leading-relaxed text-foreground/80"
    >
      <p className="font-bold text-[#D99A2B]">Текущие ограничения:</p>

      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>Запрос изменений недоступен</li>
        <li>Очередь жалоб на пользователей и сообщения недоступна</li>
      </ul>
    </aside>
  );
}

export function ModeratorDashboardPage() {
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">
          Дашборд модератора
        </h1>
        <p className="text-base text-muted-foreground">
          Очередь объявлений, ожидающих проверки.
        </p>
      </header>

      {user === null ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      ) : !isModeratorRole(user.role) ? (
        <EmptyTabState
          title="Доступ только для модераторов"
          description="Раздел доступен пользователям с ролью «Модератор»."
          actionLabel="На главную"
          actionTo="/"
          icon={<ShieldAlert className="size-10 text-[#CDB894]" />}
        />
      ) : (
        <>
          <ModerationApiNotice />
          <ModerationQueue />
        </>
      )}
    </div>
  );
}
