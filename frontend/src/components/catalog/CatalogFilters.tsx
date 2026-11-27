import { CategoryFilter } from "@/components/catalog/CategoryFilter";
import { FilterCheckbox } from "@/components/catalog/FilterCheckbox";
import { FilterSection } from "@/components/catalog/FilterSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  conditionOptions,
  formatOptions,
  postTypeOptions,
} from "@/lib/catalogFilters";
import type { CategoryDto } from "@/types/api-aliases";

type CatalogFiltersProps = {
  className?: string;
  categories?: CategoryDto[];
  category: string | null;
  city: string;
  condition: string[];
  format: string[];
  postType: string[];
  hasActiveFilters: boolean;
  onCategoryChange: (value: string | null) => void;
  onCityChange: (value: string) => void;
  onConditionChange: (values: string[]) => void;
  onFormatChange: (values: string[]) => void;
  onPostTypeChange: (values: string[]) => void;
  onReset: () => void;
};

function toggleValue(
  values: string[],
  value: string,
  checked: boolean,
): string[] {
  return checked ? [...values, value] : values.filter((item) => item !== value);
}

function CatalogFilters({
  className,
  categories,
  category,
  city,
  condition,
  format,
  postType,
  hasActiveFilters,
  onCategoryChange,
  onCityChange,
  onConditionChange,
  onFormatChange,
  onPostTypeChange,
  onReset,
}: CatalogFiltersProps) {
  return (
    <aside className={className}>
      <div className="flex flex-col gap-6 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_20px_rgba(0,0,0,0.1)]">
        <FilterSection title="Категории">
          <CategoryFilter
            value={category}
            onChange={onCategoryChange}
            categories={categories}
          />
        </FilterSection>

        <FilterSection title="Город">
          <Input
            type="text"
            value={city}
            onChange={(event) => onCityChange(event.target.value)}
            placeholder="Например, Москва"
            className="h-11 rounded-auth-field px-4 text-base"
          />
        </FilterSection>

        <FilterSection title="Состояние">
          <div className="flex flex-col gap-2">
            {conditionOptions.map((filter) => (
              <FilterCheckbox
                key={filter.value}
                id={`condition-${filter.value}`}
                label={filter.label}
                checked={condition.includes(filter.value)}
                onCheckedChange={(checked) =>
                  onConditionChange(
                    toggleValue(condition, filter.value, checked),
                  )
                }
              />
            ))}
          </div>
        </FilterSection>

        <FilterSection title="Формат обмена">
          <div className="flex flex-col gap-2">
            {formatOptions.map((filter) => (
              <FilterCheckbox
                key={filter.value}
                id={`format-${filter.value}`}
                label={filter.label}
                checked={format.includes(filter.value)}
                onCheckedChange={(checked) =>
                  onFormatChange(toggleValue(format, filter.value, checked))
                }
              />
            ))}
          </div>
        </FilterSection>

        <FilterSection title="Тип объявления">
          <div className="flex flex-col gap-2">
            {postTypeOptions.map((filter) => (
              <FilterCheckbox
                key={filter.value}
                id={`post-type-${filter.value}`}
                label={filter.label}
                checked={postType.includes(filter.value)}
                onCheckedChange={(checked) =>
                  onPostTypeChange(toggleValue(postType, filter.value, checked))
                }
              />
            ))}
          </div>
        </FilterSection>

        <div className="pt-1">
          <Button
            type="button"
            variant="gray"
            disabled={!hasActiveFilters}
            onClick={onReset}
            className="h-10 w-full text-sm font-semibold"
          >
            Сбросить фильтры
          </Button>
        </div>
      </div>
    </aside>
  );
}

export { CatalogFilters };
export type { CatalogFiltersProps };
