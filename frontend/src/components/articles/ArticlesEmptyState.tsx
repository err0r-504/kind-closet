import { BookOpen } from "lucide-react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ArticlesEmptyStateProps = {
  className?: string;
  searching?: boolean;
  onClearSearch?: () => void;
};

function ArticlesEmptyState({
  className,
  searching = false,
  onClearSearch,
}: ArticlesEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center",
        className,
      )}
    >
      <div className="flex size-24 items-center justify-center rounded-full bg-muted">
        <BookOpen className="size-10 text-[#947872] opacity-70" aria-hidden />
      </div>

      {searching ? (
        <>
          <div className="flex flex-col gap-1">
            <p className="text-xl font-bold text-foreground">
              Ничего не нашлось
            </p>
            <p className="text-sm text-muted-foreground">
              Попробуйте изменить поисковый запрос.
            </p>
          </div>

          <Button
            type="button"
            variant="green"
            onClick={onClearSearch}
            className="h-10 px-6 text-sm font-semibold"
          >
            Сбросить поиск
          </Button>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <p className="text-xl font-bold text-foreground">
              Материалы готовятся
            </p>
            <p className="text-sm text-muted-foreground">
              Мы уже работаем над полезными статьями. А пока загляните в
              каталог.
            </p>
          </div>

          <Button
            variant="green"
            render={<Link to="/catalog" />}
            className="h-10 px-6 text-sm font-semibold"
          >
            Перейти в каталог
          </Button>
        </>
      )}
    </div>
  );
}

export { ArticlesEmptyState };
export type { ArticlesEmptyStateProps };
