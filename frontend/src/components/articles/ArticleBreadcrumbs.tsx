import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

type ArticleBreadcrumbsProps = {
  title: string;
};

function ArticleBreadcrumbs({ title }: ArticleBreadcrumbsProps) {
  return (
    <nav
      aria-label="Хлебные крошки"
      className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-muted-foreground"
    >
      <Link to="/" className="transition-colors hover:text-foreground">
        Главная
      </Link>
      <ChevronRight className="size-4 shrink-0" aria-hidden />
      <Link to="/articles" className="transition-colors hover:text-foreground">
        Статьи
      </Link>
      <ChevronRight className="size-4 shrink-0" aria-hidden />
      <span
        aria-current="page"
        className="line-clamp-1 max-w-[60ch] text-foreground"
      >
        {title}
      </span>
    </nav>
  );
}

export { ArticleBreadcrumbs };
export type { ArticleBreadcrumbsProps };
