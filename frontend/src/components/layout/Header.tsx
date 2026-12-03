import { MessageCircle } from "lucide-react";
import { Link } from "react-router";

import emptyProfilePic from "@/assets/images/empty-profile-pic.png";
import logo from "@/assets/images/logo.svg";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Главная", href: "/" },
  { label: "Каталог", href: "/catalog" },
  { label: "Отдать вещь", href: "/give" },
  { label: "Карта", href: "/map" },
  { label: "Полезное", href: "/articles" },
] as const;

const moderationNavItem = { label: "Модерация", href: "/moderation" } as const;

type HeaderProps = {
  isAuthenticated?: boolean;
  isModerator?: boolean;
  unreadCount?: number;
  avatarUrl?: string;
  className?: string;
};

function Header({
  isAuthenticated = false,
  isModerator = false,
  unreadCount = 0,
  avatarUrl,
  className,
}: HeaderProps) {
  const visibleNavItems = isModerator
    ? [...navItems, moderationNavItem]
    : navItems;

  return (
    <header className="fixed top-4 right-4 left-4 z-50">
      <div
        className={cn(
          "rounded-header border-2 border-header-border bg-header",
          className,
        )}
      >
        <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 px-6">
          <Link
            to="/"
            aria-label="Добрый шкаф — на главную"
            className="justify-self-start transition-opacity hover:opacity-80"
          >
            <img src={logo} alt="Добрый шкаф" className="h-12 w-auto" />
          </Link>
          <nav
            className="flex items-center gap-8 justify-self-center"
            aria-label="Основная навигация"
          >
            {visibleNavItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="text-base font-semibold whitespace-nowrap text-header-foreground transition-colors hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 justify-self-end">
            {isAuthenticated ? (
              <>
                <Link
                  to="/messages"
                  aria-label="Сообщения"
                  className="relative inline-flex size-10 items-center justify-center rounded-full border-2 border-header-border text-header-foreground transition-colors hover:bg-black/5"
                >
                  <MessageCircle className="size-6" strokeWidth={1.75} />

                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-bold text-primary-foreground">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  aria-label="Профиль"
                  className="rounded-full transition-opacity hover:opacity-80"
                >
                  <Avatar size="lg" className="ring-2 ring-header-border">
                    {avatarUrl && (
                      <AvatarImage src={avatarUrl} alt="Фото профиля" />
                    )}
                    <AvatarFallback>
                      <img
                        src={emptyProfilePic}
                        alt=""
                        className="size-full rounded-full object-cover"
                      />
                    </AvatarFallback>
                  </Avatar>
                </Link>
              </>
            ) : (
              <Button
                variant="green"
                className="h-10 px-7 text-base font-semibold"
                render={<Link to="/login" />}
              >
                Вход
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export { Header };
export type { HeaderProps };
