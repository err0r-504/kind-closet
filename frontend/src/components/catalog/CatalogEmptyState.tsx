import searchIcon from "@/assets/icons/search.svg";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CatalogEmptyStateProps = {
  className?: string;
  onReset: () => void;
  resetDisabled?: boolean;
};

function CatalogEmptyState({
  className,
  onReset,
  resetDisabled = false,
}: CatalogEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-[#EDE4D8] bg-background px-6 py-16 text-center",
        className,
      )}
    >
      <div className="flex size-24 items-center justify-center rounded-full bg-muted">
        <img
          src={searchIcon}
          alt=""
          aria-hidden
          className="size-10 opacity-40"
        />
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-xl font-bold text-foreground">Ничего не нашлось</p>
        <p className="text-sm text-muted-foreground">
          Попробуйте изменить поисковый запрос или сбросить фильтры.
        </p>
      </div>

      <Button
        type="button"
        variant="green"
        disabled={resetDisabled}
        onClick={onReset}
        className="h-10 px-6 text-sm font-semibold"
      >
        Сбросить фильтры
      </Button>
    </div>
  );
}

export { CatalogEmptyState };
export type { CatalogEmptyStateProps };
