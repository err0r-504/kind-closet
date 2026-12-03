import { ShieldOff } from "lucide-react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";

export function AdminPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Админ-панель</h1>
        <p className="text-base text-muted-foreground">
          Управление партнёрскими точками обмена и приёма вещей.
        </p>
      </header>

      <aside
        role="note"
        aria-label="Ограничения"
        className="flex flex-col gap-3 rounded-2xl border border-[#E9B949] bg-[#FBF3E2] p-5 text-sm leading-relaxed text-foreground/80"
      >
        <p className="font-bold text-[#D99A2B]">
          Добавление и импорт партнёрских точек временно недоступны
        </p>

        <p className="text-sm text-foreground/70">
          Будущая форма добавления партнёрской точки
        </p>
      </aside>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="green"
          className="h-10 px-6 text-sm font-semibold"
          render={<Link to="/map" />}
        >
          Перейти к карте пунктов
        </Button>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-12 text-center">
        <ShieldOff className="size-10 text-[#CDB894]" aria-hidden />
        <p className="text-lg font-bold text-foreground">Пусто</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Управление партнёрскими точками недоступно
        </p>
      </div>
    </div>
  );
}
