import { useEffect, useMemo, type ReactNode } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Phone,
  ShieldAlert,
  Store,
} from "lucide-react";
import { useForm } from "react-hook-form";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import { toast } from "sonner";

import { AuthField } from "@/components/forms/AuthField";
import { EmptyTabState } from "@/components/profile/EmptyTabState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoriesQuery } from "@/hooks/useCategories";
import {
  useExchangePointQuery,
  useUpdateExchangePointMutation,
} from "@/hooks/useExchangePoints";
import { exchangeFormatLabel } from "@/lib/catalogFilters";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { pointStatusLabel } from "@/lib/mapFilters";
import { isPointOrganizerRole } from "@/lib/userRoles";
import {
  EMPTY_POINT_EDIT_VALUES,
  POINT_TITLE_MAX,
  WORKING_HOURS_DAYS,
  buildWorkingHoursJson,
  parseWorkingHoursJson,
  pointEditSchema,
  type PointEditFormValues,
} from "@/lib/validation/point";
import { useAuthStore } from "@/store/authStore";
import type {
  CategoryDto,
  ExchangePointDetailsDto,
  UpdatePointRequest,
} from "@/types/api-aliases";

const POINT_PARAM = "id";

function buildCategoryNameMap(categories: CategoryDto[]): Map<number, string> {
  const map = new Map<number, string>();

  const walk = (items: CategoryDto[]) => {
    for (const item of items) {
      if (item.id !== undefined && item.name) {
        map.set(item.id, item.name);
      }

      if (item.subCategories) {
        walk(item.subCategories);
      }
    }
  };

  walk(categories);

  return map;
}

function parseJsonRecord(
  value?: string | null,
): Record<string, unknown> | null {
  if (!value) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function stringifyValue(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return null;
}

function contactEntries(
  value?: string | null,
): { label: string; value: string }[] {
  const record = parseJsonRecord(value);

  if (!record) {
    const trimmed = value?.trim();

    return trimmed ? [{ label: "Контакты", value: trimmed }] : [];
  }

  return Object.entries(record).flatMap(([key, rawValue]) => {
    const formatted = stringifyValue(rawValue);

    return formatted ? [{ label: key, value: formatted }] : [];
  });
}

function pointAddress(point: ExchangePointDetailsDto): string {
  return (
    [point.city, point.address].filter(Boolean).join(", ") || "Адрес уточняется"
  );
}

function EditSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_20px_rgba(0,0,0,0.06)]">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
          {icon}
          {title}
        </h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>

      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function ReadOnlyRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#EDE4D8] py-2.5 last:border-none">
      <dt className="text-sm text-foreground/65">{label}</dt>
      <dd className="text-right text-sm font-bold text-foreground">
        {children}
      </dd>
    </div>
  );
}

function PointEditSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5 pb-16">
      <Skeleton className="h-9 w-56 rounded-lg" />
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-56 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function PointEditPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);

  const pointId = searchParams.get(POINT_PARAM) ?? "";

  const pointQuery = useExchangePointQuery(pointId);
  const categoriesQuery = useCategoriesQuery();
  const updateMutation = useUpdateExchangePointMutation();

  const point = pointQuery.data;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PointEditFormValues>({
    resolver: zodResolver(pointEditSchema),
    defaultValues: EMPTY_POINT_EDIT_VALUES,
    mode: "onTouched",
  });

  useEffect(() => {
    if (!point) {
      return;
    }

    reset({
      ...EMPTY_POINT_EDIT_VALUES,
      title: point.title ?? "",
      ...parseWorkingHoursJson(point.workingHoursJson),
    });
  }, [point, reset]);

  const categoryNames = useMemo(
    () => buildCategoryNameMap(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );

  const formats = useMemo(
    () =>
      (point?.supportedFormats ?? [])
        .map((format) => exchangeFormatLabel(format))
        .filter((format): format is string => Boolean(format)),
    [point?.supportedFormats],
  );

  const acceptedCategories = useMemo(
    () =>
      (point?.acceptedCategoryIds ?? [])
        .map((categoryId) => categoryNames.get(categoryId))
        .filter((name): name is string => Boolean(name)),
    [point?.acceptedCategoryIds, categoryNames],
  );

  const contacts = useMemo(
    () => contactEntries(point?.contactsJson),
    [point?.contactsJson],
  );

  const onSubmit = handleSubmit(async (values) => {
    if (!pointId) {
      return;
    }

    const payload: UpdatePointRequest = {
      title: values.title.trim(),
      workingHoursJson: buildWorkingHoursJson(values),
    };

    try {
      await updateMutation.mutateAsync({ id: pointId, data: payload });

      toast.success("Точка обновлена");
      navigate(`/point?id=${pointId}`);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось сохранить точку. Попробуйте ещё раз.",
        ),
      );
    }
  });

  const isPending = updateMutation.isPending;

  const notFound =
    pointQuery.isError &&
    isAxiosError(pointQuery.error) &&
    pointQuery.error.response?.status === 404;


  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (role === undefined || role === null) {
    return <PointEditSkeleton />;
  }

  if (!isPointOrganizerRole(role)) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
        <EmptyTabState
          title="Доступ только для организаторов"
          description="Редактирование точки доступно пользователям с ролью «Организатор пункта»."
          actionLabel="На главную"
          actionTo="/"
          icon={<ShieldAlert className="size-10 text-[#CDB894]" />}
        />
      </div>
    );
  }

  if (!pointId) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
        <EmptyTabState
          title="Выберите точку"
          description="Откройте панель точки и выберите точку для редактирования."
          actionLabel="К панели точки"
          actionTo="/point"
          icon={<Store className="size-10 text-[#CDB894]" />}
        />
      </div>
    );
  }

  if (pointQuery.isPending) {
    return <PointEditSkeleton />;
  }

  if (notFound) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
        <EmptyTabState
          title="Точка не найдена"
          description="Возможно, она больше не работает или ссылка неверна."
          actionLabel="К панели точки"
          actionTo="/point"
          icon={<Store className="size-10 text-[#CDB894]" />}
        />
      </div>
    );
  }

  if (pointQuery.isError || !point) {
    return (
      <div className="mx-auto flex w-full max-w-[600px] flex-col items-center gap-4 py-24 text-center">
        <p className="text-xl font-bold text-foreground">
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
    );
  }

  const status = pointStatusLabel(point.status) ?? "Статус не указан";


  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="gray"
          className="h-9 px-4 text-sm font-semibold"
          render={<Link to={`/point?id=${pointId}`} />}
        >
          <ArrowLeft className="size-4" aria-hidden />К панели точки
        </Button>

        <Button
          variant="gray"
          className="h-9 px-4 text-sm font-semibold"
          render={<Link to={`/points/${pointId}`} />}
        >
          <Eye className="size-4" aria-hidden />
          Предпросмотр
        </Button>
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">
          Редактирование точки
        </h1>
        <p className="text-sm text-muted-foreground">
          Измените название и часы работы точки. Остальные данные карточки
          доступны для просмотра.
        </p>
      </div>

      <aside
        role="note"
        aria-label="Ограничения"
        className="flex flex-col gap-2 rounded-2xl border border-[#E9B949] bg-[#FBF3E2] p-4 text-sm leading-relaxed text-foreground/80"
      >
        <p className="font-bold text-[#D99A2B]">Что можно изменить:</p>

        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>название точки и часы работы — сохраняются на сервере;</li>
          <li>
            адрес, контакты, типы вещей, формат обмена и статус пока отображаются
            только для просмотра.
          </li>
        </ul>
      </aside>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <EditSection
          icon={<Store className="size-5 text-[#2a9d8f]" aria-hidden />}
          title="Основное"
          description="Название видно на карте и в карточке пункта."
        >
          <AuthField
            id="point-title"
            label="Название точки"
            type="text"
            placeholder="Например, Добрый шкаф на Ленина"
            maxLength={POINT_TITLE_MAX}
            error={errors.title?.message}
            {...register("title")}
          />
        </EditSection>


        <EditSection
          icon={<Clock className="size-5 text-[#0284c7]" aria-hidden />}
          title="Часы работы"
          description="Укажите интервал в формате 10:00–19:00. Пустое поле — выходной."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {WORKING_HOURS_DAYS.map((day) => (
              <AuthField
                key={day.key}
                id={`point-hours-${day.key}`}
                label={day.label}
                type="text"
                placeholder="10:00–19:00"
                autoComplete="off"
                error={errors[day.key]?.message}
                {...register(day.key)}
              />
            ))}
          </div>
        </EditSection>

        <EditSection
          icon={<MapPin className="size-5 text-[#f36645]" aria-hidden />}
          title="Прочие данные"
          description="Эти поля карточки точки пока нельзя изменить через интерфейс."
        >
          <dl>
            <ReadOnlyRow label="Адрес">{pointAddress(point)}</ReadOnlyRow>
            <ReadOnlyRow label="Статус">{status}</ReadOnlyRow>
            <ReadOnlyRow label="Формат обмена">
              {formats.length > 0 ? formats.join(", ") : "—"}
            </ReadOnlyRow>
            <ReadOnlyRow label="Принимаемые вещи">
              {acceptedCategories.length > 0
                ? acceptedCategories.join(", ")
                : "—"}
            </ReadOnlyRow>
          </dl>

          {contacts.length > 0 && (
            <dl className="rounded-2xl border border-[#EDE4D8] bg-[#FBF6EE] px-4 py-2">
              {contacts.map((entry) => (
                <ReadOnlyRow
                  key={`${entry.label}-${entry.value}`}
                  label={entry.label}
                >
                  {entry.value}
                </ReadOnlyRow>
              ))}
            </dl>
          )}

          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Phone className="size-3.5 text-[#947872]" aria-hidden />
            Контакты, адрес и типы вещей редактируются организатором в следующих
            версиях.
          </p>
        </EditSection>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="gray"
            size="lg"
            disabled={isPending}
            onClick={() => navigate(`/point?id=${pointId}`)}
            className="h-11 px-6 text-sm font-semibold"
          >
            Отмена
          </Button>
          <Button
            type="submit"
            variant="green"
            size="lg"
            disabled={isPending}
            className="h-11 px-8 text-sm font-semibold"
          >
            {isPending && <Loader2 className="size-4 animate-spin" />}
            Сохранить изменения
          </Button>
        </div>
      </form>
    </div>
  );
}

