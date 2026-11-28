import { ArrowLeft, MessageCircle, Star } from "lucide-react";
import { Link, useSearchParams } from "react-router";

import emptyProfilePic from "@/assets/images/empty-profile-pic.png";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { usePublicUserQuery } from "@/hooks/useProfile";

function avatarUrlFromKey(key?: string | null): string | undefined {
  if (!key) {
    return undefined;
  }

  return /^https?:\/\//i.test(key) ? key : undefined;
}

export function ChatPage() {
  const [searchParams] = useSearchParams();
  const partnerId =
    searchParams.get("userId") ?? searchParams.get("partnerId") ?? "";

  const { data: partner } = usePublicUserQuery(partnerId);

  const partnerName = partner?.name?.trim() || "Партнёр";
  const partnerRating = partner?.rating ?? 0;
  const partnerAvatarUrl = avatarUrlFromKey(partner?.avatarObjectKey);

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6 py-6">
      <Link
        to="/catalog"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Назад
      </Link>

      <h1 className="text-2xl font-bold text-foreground">Сообщения</h1>

      {partnerId ? (
        <Link
          to={`/users/${partnerId}`}
          aria-label={`Открыть профиль: ${partnerName}`}
          className="flex items-center gap-3 rounded-2xl border border-[#EDE4D8] bg-background p-4 shadow-[0px_4px_20px_rgba(0,0,0,0.08)] outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#CDB894]"
        >
          <Avatar size="lg">
            {partnerAvatarUrl && (
              <AvatarImage src={partnerAvatarUrl} alt={partnerName} />
            )}
            <AvatarFallback>
              <img
                src={emptyProfilePic}
                alt=""
                aria-hidden
                className="size-full rounded-full object-cover"
              />
            </AvatarFallback>
          </Avatar>

          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-base font-bold text-foreground">
              {partnerName}
            </span>
            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              <Star className="size-3.5 fill-[#E9B949] text-[#E9B949]" />
              {partnerRating > 0 ? partnerRating.toFixed(1) : "Нет оценок"}
            </span>
          </div>
        </Link>
      ) : null}

      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#EDE4D8] bg-[#FBF6EE] px-6 py-16 text-center">
        <MessageCircle className="size-10 text-[#CDB894]" aria-hidden />
        <p className="text-lg font-bold text-foreground">Чат скоро появится</p>
        <p className="max-w-[420px] text-sm text-muted-foreground">
          Переписка находится в разработке. Пока вы можете связаться через
          карточку объявления.
        </p>
      </div>
    </div>
  );
}
