import { FilterCheckbox } from "@/components/catalog/FilterCheckbox";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { CategoryDto } from "@/types/api-aliases";

const fallbackCategories = [
  {
    value: "clothes",
    label: "Одежда",
    items: ["Верхняя одежда", "Платья и юбки", "Джемперы", "Джинсы и брюки"],
  },
  {
    value: "shoes",
    label: "Обувь",
    items: ["Кроссовки", "Ботинки", "Сандалии", "Домашняя обувь"],
  },
  {
    value: "toys",
    label: "Игрушки",
    items: ["Конструкторы", "Мягкие игрушки", "Настольные игры", "Куклы"],
  },
  {
    value: "books",
    label: "Книги",
    items: ["Художественная литература", "Детские книги", "Учебники"],
  },
  {
    value: "home",
    label: "Для дома",
    items: ["Мебель", "Текстиль", "Посуда", "Техника"],
  },
  {
    value: "other",
    label: "Другое",
    items: ["Спорт и отдых", "Музыкальные инструменты", "Коляски и автокресла"],
  },
];

type CategoryOption = {
  value: string;
  label: string;
  items: { value: string; label: string }[];
};

type CategoryFilterProps = {
  value: string | null;
  onChange: (value: string | null) => void;
  categories?: CategoryDto[];
};

function toCategoryOptions(categories: CategoryDto[]): CategoryOption[] {
  return categories
    .filter((category) => category.slug && category.name)
    .map((category) => ({
      value: category.slug as string,
      label: category.name as string,
      items: (category.subCategories ?? [])
        .filter((sub) => sub.slug && sub.name)
        .map((sub) => ({
          value: sub.slug as string,
          label: sub.name as string,
        })),
    }));
}

const fallbackOptions: CategoryOption[] = fallbackCategories.map(
  (category) => ({
    value: category.value,
    label: category.label,
    items: category.items.map((label, index) => ({
      value: `${category.value}-${index}`,
      label,
    })),
  }),
);

function CategoryFilter({ value, onChange, categories }: CategoryFilterProps) {
  const options =
    categories && categories.length > 0
      ? toCategoryOptions(categories)
      : fallbackOptions;

  return (
    <Accordion className="gap-0.5">
      {options.map((category) => (
        <AccordionItem
          key={category.value}
          value={category.value}
          className="border-none"
        >
          <AccordionTrigger className="py-2 text-sm font-semibold text-foreground hover:no-underline">
            {category.label}
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-2 pt-1 pl-1">
              <FilterCheckbox
                id={`category-${category.value}`}
                label={`Все: ${category.label}`}
                checked={value === category.value}
                onCheckedChange={(checked) =>
                  onChange(checked ? category.value : null)
                }
              />
              {category.items.map((item) => (
                <FilterCheckbox
                  key={item.value}
                  id={`category-${item.value}`}
                  label={item.label}
                  checked={value === item.value}
                  onCheckedChange={(checked) =>
                    onChange(checked ? item.value : null)
                  }
                />
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export { CategoryFilter };
export type { CategoryFilterProps };
