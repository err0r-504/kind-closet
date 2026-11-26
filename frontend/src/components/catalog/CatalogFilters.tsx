import { CategoryFilter } from "@/components/catalog/CategoryFilter";
import { FilterCheckbox } from "@/components/catalog/FilterCheckbox";
import { FilterSection } from "@/components/catalog/FilterSection";
import { Button } from "@/components/ui/button";

const conditionFilters = [
  { id: "condition-new", label: "Новое" },
  { id: "condition-good", label: "Б/у (хорошее)" },
  { id: "condition-excellent", label: "Б/у (отличное)" },
];

const dealTypeFilters = [
  { id: "deal-give", label: "Подарю" },
  { id: "deal-exchange", label: "Обмен" },
  { id: "deal-points", label: "За баллы" },
  { id: "deal-charity", label: "Благотворительность" },
];

const detailFilters = [
  { id: "details-photo", label: "Только с фото", defaultChecked: true },
  { id: "details-near", label: "Рядом со мной" },
];

type CatalogFiltersProps = {
  className?: string;
};

function CatalogFilters({ className }: CatalogFiltersProps) {
  return (
    <aside className={className}>
      <div className="flex flex-col gap-6 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_20px_rgba(0,0,0,0.1)]">
        <FilterSection title="Категории">
          <CategoryFilter />
        </FilterSection>

        <FilterSection title="Состояние">
          <div className="flex flex-col gap-2">
            {conditionFilters.map((filter) => (
              <FilterCheckbox key={filter.id} {...filter} />
            ))}
          </div>
        </FilterSection>

        <FilterSection title="Тип сделки">
          <div className="flex flex-col gap-2">
            {dealTypeFilters.map((filter) => (
              <FilterCheckbox key={filter.id} {...filter} />
            ))}
          </div>
        </FilterSection>

        <FilterSection title="Детали">
          <div className="flex flex-col gap-2">
            {detailFilters.map((filter) => (
              <FilterCheckbox
                key={filter.id}
                id={filter.id}
                label={filter.label}
                defaultChecked={filter.defaultChecked}
              />
            ))}
          </div>
        </FilterSection>

        <div className="flex gap-3 pt-1">
          <Button
            type="button"
            variant="gray"
            className="h-10 flex-1 text-sm font-semibold"
          >
            Сброс
          </Button>
          <Button
            type="button"
            variant="green"
            className="h-10 flex-1 text-sm font-semibold"
          >
            Применить
          </Button>
        </div>
      </div>
    </aside>
  );
}

export { CatalogFilters };
export type { CatalogFiltersProps };
