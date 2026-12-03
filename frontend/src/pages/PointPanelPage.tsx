import { useCallback, useMemo, type ChangeEvent } from "react";

import { isAxiosError } from "axios";
import { MapPin, Pencil, ShieldAlert, Store } from "lucide-react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router";

import { PointInventoryForm } from "@/components/points/PointInventoryForm";
import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useExchangePointQuery,
  useExchangePointsQuery,
} from "@/hooks/useExchangePoints";
import { exchangeFormatLabel } from "@/lib/catalogFilters";
import { pointStatusLabel } from "@/lib/mapFilters";
import { isPointOrganizerRole, isPointStaffRole } from "@/lib/userRoles";
import { useAuthStore } from "@/store/authStore";
import type { ExchangePointDetailsDto } from "@/types/api-aliases";

const POINT_PARAM = "id";

function PointPanelApiNotice() {
  return (
    <aside
      role="note"
      aria-label="Ограничения"
      className="flex flex-col gap-2 rounded-2xl border border-[#E9B949] bg-[#FBF3E2] p-4 text-sm leading-relaxed text-foreground/80"
    >
      <p className="font-bold text-[#D99A2B]">
        Текущие возможности и ограничения:
      </p>

      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>«Принять» и «Выдать» — учёт поступивших/выданных вещей</li>
        <li>«Отметить передачу» выполняется в карточке передачи</li>
        <li>
          Организатор может изменить название и часы работы точки (остальные
          поля — только просмотр)
        </li>
      </ul>
    </aside>
  );
}

function PointPanelSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

function pointAddress(point: ExchangePointDetailsDto): string {
  return (
    [point.city, point.address].filter(Boolean).join(", ") || "Адрес уточняется"
  );
}

function PointSummary({
  point,
  canEdit,
}: {
  point: ExchangePointDetailsDto;
  canEdit: boolean;
}) {
  const status = pointStatusLabel(point.status) ?? "Статус не указан";
  const formats = (point.supportedFormats ?? [])
    .map((format) => exchangeFormatLabel(format))
    .filter((format): format is string => Boolean(format));

  return (
    <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_16px_rgba(0,0,0,0.06)]">
      <div className="min-w-0">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex h-6 items-center rounded-full border border-[#EDE4D8] bg-muted px-2.5 text-xs font-bold text-foreground/70">
            {status}
          </span>

          {point.isPartner && (
            <span className="inline-flex h-6 items-center rounded-full border border-[#d9b36b]/50 bg-[#FFF7E6] px-2.5 text-xs font-bold text-[#a97718]">
              ★ Партнёрский пункт
            </span>
          )}

          {formats.map((format) => (
            <span
              key={format}
              className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-xs font-semibold text-foreground/70"
            >
              {format}
            </span>
          ))}
        </div>

        <h2 className="text-xl font-extrabold text-foreground">
          {point.title ?? "Точка обмена"}
        </h2>

        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
          {pointAddress(point)}
        </p>
      </div>

      {point.id && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="gray"
            className="h-9 px-4 text-sm font-semibold"
            render={<Link to={`/points/${point.id}`} />}
          >
            Открыть карточку точки
          </Button>

          {canEdit && (
            <Button
              variant="blue"
              className="h-9 px-4 text-sm font-semibold"
              render={<Link to={`/point/edit?id=${point.id}`} />}
            >
              <Pencil className="size-4" aria-hidden />
              Редактировать точку
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

export function PointPanelPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  const pointId = searchParams.get(POINT_PARAM) ?? "";

  const pointsQuery = useExchangePointsQuery();
  const points = useMemo(() => pointsQuery.data ?? [], [pointsQuery.data]);

  const pointQuery = useExchangePointQuery(pointId);
  const point = pointQuery.data;

  const handlePointChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const nextId = event.target.value;

      setSearchParams((current) => {
        const next = new URLSearchParams(current);

        if (nextId) {
          next.set(POINT_PARAM, nextId);
        } else {
          next.delete(POINT_PARAM);
        }

        return next;
      });
    },
    [setSearchParams],
  );

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  const notFound =
    pointQuery.isError &&
    isAxiosError(pointQuery.error) &&
    pointQuery.error.response?.status === 404;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Панель точки</h1>
        <p className="text-base text-muted-foreground">
          Приём и выдача вещей на закреплённой точке обмена. Все операции
          сохраняются в учёте точки.
        </p>
      </header>

      {user === null ? (
        <PointPanelSkeleton />
      ) : !isPointStaffRole(user.role) ? (
        <EmptyTabState
          title="Доступ только для организаторов и волонтёров"
          description="Панель точки доступна пользователям с ролью «Организатор пункта» или «Волонтёр»."
          actionLabel="На главную"
          actionTo="/"
          icon={<ShieldAlert className="size-10 text-[#CDB894]" />}
        />
      ) : (
        <>
          <PointPanelApiNotice />

          <section className="flex flex-col gap-2">
            <label
              htmlFor="point-panel-select"
              className="text-sm font-semibold text-foreground"
            >
              Точка
            </label>

            <Select
              id="point-panel-select"
              value={pointId}
              onChange={handlePointChange}
              disabled={pointsQuery.isPending}
            >
              <option value="">
                {pointsQuery.isPending ? "Загружаем точки…" : "Выберите точку…"}
              </option>
              {points.map((option) => (
                <option key={option.id} value={option.id}>
                  {[option.title, option.city].filter(Boolean).join(" · ") ||
                    "Точка обмена"}
                </option>
              ))}
            </Select>
          </section>

          {!pointId ? (
            <EmptyTabState
              title="Выберите точку"
              description="Укажите точку из списка, чтобы открыть учёт поступивших и выданных вещей."
              actionLabel="К карте пунктов"
              actionTo="/map"
              icon={<Store className="size-10 text-[#CDB894]" />}
            />
          ) : pointQuery.isPending ? (
            <PointPanelSkeleton />
          ) : notFound ? (
            <EmptyTabState
              title="Точка не найдена"
              description="Возможно, она больше не работает или ссылка неверна."
              actionLabel="К карте пунктов"
              actionTo="/map"
              icon={<Store className="size-10 text-[#CDB894]" />}
            />
          ) : pointQuery.isError || !point ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-12 text-center">
              <p className="text-lg font-bold text-foreground">
                Не удалось загрузить точку
              </p>
              <p className="text-sm text-muted-foreground">
                Проверьте подключение и попробуйте ещё раз.
              </p>
              <Button
                type="button"
                variant="green"
                disabled={pointQuery.isFetching}
                onClick={() => void pointQuery.refetch()}
                className="h-10 px-6 text-sm font-semibold"
              >
                {pointQuery.isFetching ? "Загружаем…" : "Повторить"}
              </Button>
            </div>
          ) : (
            <>
              <PointSummary
                point={point}
                canEdit={isPointOrganizerRole(user.role)}
              />
              {point.id && <PointInventoryForm pointId={point.id} />}
            </>
          )}
        </>
      )}
    </div>
  );
}
