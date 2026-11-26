import { FilterCheckbox } from "@/components/catalog/FilterCheckbox";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const categories = [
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
    items: [
      "Спорт и отдых",
      "Музыкальные инструменты",
      "Коляски и автокресла",
    ],
  },
];

function CategoryFilter() {
  return (
    <Accordion className="gap-0.5">
      {categories.map((category) => (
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
              {category.items.map((item, index) => (
                <FilterCheckbox
                  key={item}
                  id={`${category.value}-${index}`}
                  label={item}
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
