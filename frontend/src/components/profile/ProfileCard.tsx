import { useState } from "react";

import { Leaf, LogOut, MapPin, Pencil, Star, Trash2 } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import emptyProfilePic from "@/assets/images/empty-profile-pic.png";
import { DeleteAccountDialog } from "@/components/profile/DeleteAccountDialog";
import { ProfileEditDialog } from "@/components/profile/ProfileEditDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser, useDeleteAccount, useLogout } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { cn } from "@/lib/utils";

function formatAmount(value?: number | null, fractionDigits = 0): string {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "0";
  }

  return value.toLocaleString("ru-RU", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

function avatarUrlFromKey(key?: string | null): string | undefined {
  if (!key) {
    return undefined;
  }

  return /^https?:\/\//i.test(key) ? key : undefined;
}

type ProfileStatProps = {
  label: string;
  value: string;
};

function ProfileStat({ label, value }: ProfileStatProps) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-2xl border border-[#EDE4D8] bg-[#FBF6EE] px-4 py-3">
      <span className="text-lg font-bold text-foreground">{value}</span>
      <span className="text-center text-xs font-medium text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function ProfileCard() {
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: user, isLoading } = useCurrentUser();
  const logout = useLogout();
  const deleteAccount = useDeleteAccount();

  const handleLogout = async () => {
    await logout.mutateAsync();
    navigate("/");
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount.mutateAsync();

      setDeleteOpen(false);
      toast.success("Аккаунт удалён");
      navigate("/");
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось удалить аккаунт. Попробуйте ещё раз.",
        ),
      );
    }
  };

  if (!user && isLoading) {
    return (
      <div className="flex flex-col gap-5 rounded-2xl border border-[#EDE4D8] bg-background p-6 shadow-[0px_4px_20px_rgba(0,0,0,0.08)] md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Skeleton className="size-20 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        <div className="grid w-full max-w-sm grid-cols-3 gap-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const name = user?.name?.trim() || "Участник обмена";
  const city = user?.city?.trim();
  const rating = user?.rating ?? 0;
  const avatarUrl = avatarUrlFromKey(user?.avatarObjectKey);

  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-[#EDE4D8] bg-background p-6 shadow-[0px_4px_20px_rgba(0,0,0,0.08)] lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-4">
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

        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="truncate text-xl font-bold text-foreground">{name}</h2>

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
      </div>

      <div className="flex flex-col gap-4 lg:items-end">
        <div className="grid grid-cols-3 gap-3">
          <ProfileStat
            label="Баллы"
            value={formatAmount(user?.pointsBalance)}
          />
          <ProfileStat
            label="Спасено, кг"
            value={formatAmount(user?.savedKgTotal, 1)}
          />
          <ProfileStat
            label="CO₂, кг"
            value={formatAmount(user?.savedCo2Total, 1)}
          />
        </div>

        <div className="flex flex-wrap gap-2 lg:justify-end">
          <Button
            type="button"
            variant="green"
            size="lg"
            onClick={() => setEditOpen(true)}
            className="h-10 px-5 text-sm font-semibold"
          >
            <Pencil className="size-4" />
            Редактировать
          </Button>

          <Button
            type="button"
            variant="gray"
            size="lg"
            disabled={logout.isPending}
            onClick={handleLogout}
            className={cn("h-10 px-5 text-sm font-semibold")}
          >
            <LogOut className="size-4" />
            {logout.isPending ? "Выходим…" : "Выйти"}
          </Button>

          <Button
            type="button"
            variant="red"
            size="lg"
            disabled={logout.isPending || deleteAccount.isPending}
            onClick={() => setDeleteOpen(true)}
            className="h-10 px-5 text-sm font-semibold"
          >
            <Trash2 className="size-4" />
            Удалить
          </Button>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground lg:justify-end">
          <Leaf className="size-3.5 text-[#2A9D8F]" />
          Эко-вклад от подтверждённых передач
        </span>
      </div>

      <ProfileEditDialog open={editOpen} onOpenChange={setEditOpen} />

      <DeleteAccountDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDeleteAccount}
        isPending={deleteAccount.isPending}
      />
    </section>
  );
}

export { ProfileCard };
