import crossIcon from "@/assets/icons/cross.svg";
import searchIcon from "@/assets/icons/search.svg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type CatalogSearchBarProps = {
  className?: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
};

function CatalogSearchBar({
  className,
  value,
  onChange,
  onSubmit,
  onClear,
}: CatalogSearchBarProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <img
        src={searchIcon}
        alt=""
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 opacity-70"
      />
      <Input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            onSubmit();
          }
        }}
        placeholder="Попробуйте найти что-нибудь..."
        className="h-14 w-full rounded-search border border-input-border bg-white pr-52 pl-14 text-base shadow-search placeholder:font-normal placeholder:text-muted-foreground"
      />

      <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-2">
        {value.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Очистить поиск"
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
          >
            <img src={crossIcon} alt="" aria-hidden className="size-4" />
          </button>
        )}
        <Button
          type="button"
          variant="green"
          onClick={onSubmit}
          className="h-10 rounded-search px-6 text-base font-semibold"
        >
          Найти вещь
        </Button>
      </div>
    </div>
  );
}

export { CatalogSearchBar };
export type { CatalogSearchBarProps };
