import { ArrowLeft, MapPin, PackageOpen, Star } from "lucide-react";
import { Link, useParams } from "react-router";

import emptyProfilePic from "@/assets/images/empty-profile-pic.png";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicUserQuery } from "@/hooks/useProfile";

function avatarUrlFromKey(key?: string | null): string | undefined {
  if (!key) {
    return undefined;
  }

  return /^https?:\/\//i.test(key) ? key : undefined;
}

function PublicUserPage() {
  const { id } = useParams<{ id: string }>();

  const { data: user, isLoading, isError, refetch, isFetching } =
    usePublicUserQuery(id ?? "");

  if (!id) {
    return (
      <PublicUserEmpty
        title="Пользователь не найден"
        description="Возможно, ссылка неверна."
      />
    );
  }

  if (isLoading) {
    return <PublicUserSkeleton />;
  }

  if (isError || !user) {
    return (
      <PublicUserEmpty
        title="Не удалось загрузить профиль"
        description="Попробуйте обновить страницу ещё раз."
        actionLabel={isFetching ? "Загружаем…" : "Повторить"}
        onAction={() => refetch()}
        disabled={isFetching}
      />
    );
  }

  const name = user.name?.trim() || "Участник обмена";
  const city = user.city?.trim();
  const rating = user.rating ?? 0;
  const avatarUrl = avatarUrlFromKey(user.avatarObjectKey);

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 py-6">
      <Link
        to="/catalog"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Назад
      </Link>

      <section className="flex flex-col gap-5 rounded-2xl border border-[#EDE4D8] bg-background p-6 shadow-[0px_4px_20px_rgba(0,0,0,0.08)] sm:flex-row sm:items-center">
        <Avatar size="lg" className="size-20">
          {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
          <AvatarFallback>
            <img
              src={emptyProfilePic}
              alt=""
              aria-hidden
              className="size-full rounded-full object-cover"
            />
          </AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="truncate text-2xl font-bold text-foreground">
            {name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {city ? (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-4" />
                {city}
              </span>
            ) : (
              <span className="text-muted-foreground">Город не указан</span>
            )}

            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Star className="size-4 fill-[#E9B949] text-[#E9B949]" />
              {rating > 0 ? rating.toFixed(1) : "Нет оценок"}
            </span>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-foreground">
          Активные объявления
        </h2>

        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-[#FBF6EE] px-6 py-12 text-center">
          <PackageOpen className="size-10 text-[#CDB894]" aria-hidden />
          <p className="text-lg font-bold text-foreground">
            Скоро здесь появятся объявления
          </p>
          <p className="max-w-[420px] text-sm text-muted-foreground">
            Мы покажем активные вещи, которые {name} отдаёт прямо сейчас.
          </p>
        </div>
      </section>

      <p className="rounded-2xl border border-dashed border-[#EDE4D8] bg-[#FBF6EE] p-5 text-sm leading-relaxed text-foreground/70">
        Публичный профиль участника. Рейтинг формируется из отзывов, оставленных
        после завершённых передач. Контакты и личные данные пользователя не
        отображаются.
      </p>
    </div>
  );
}

function PublicUserSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 py-6">
      <Skeleton className="h-5 w-20" />

      <div className="flex flex-col gap-5 rounded-2xl border border-[#EDE4D8] bg-background p-6 shadow-[0px_4px_20px_rgba(0,0,0,0.08)] sm:flex-row sm:items-center">
        <Skeleton className="size-20 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-28" />
        </div>
      </div>

      <Skeleton className="h-44 w-full rounded-2xl" />
    </div>
  );
}

type PublicUserEmptyProps = {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  disabled?: boolean;
};

function PublicUserEmpty({
  title,
  description,
  actionLabel,
  onAction,
  disabled,
}: PublicUserEmptyProps) {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col items-center justify-center gap-4 py-24 text-center">
      <p className="text-2xl font-bold text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>

      {actionLabel && onAction ? (
        <Button
          type="button"
          variant="green"
          disabled={disabled}
          onClick={onAction}
          className="h-10 px-6 text-sm font-semibold"
        >
          {actionLabel}
        </Button>
      ) : (
        <Button
          variant="green"
          render={<Link to="/catalog" />}
          className="h-10 px-6 text-sm font-semibold"
        >
          Перейти в каталог
        </Button>
      )}
    </div>
  );
}

export { PublicUserPage };
