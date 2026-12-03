import { z } from "zod";

export const INVENTORY_ITEMS_MIN = 1;
export const INVENTORY_ITEMS_MAX = 100000;
export const INVENTORY_WEIGHT_MAX = 100000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isPositiveInteger(value: string): boolean {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed >= INVENTORY_ITEMS_MIN;
}

function isValidWeight(value: string): boolean {
  if (value === "") {
    return true;
  }

  const parsed = Number(value);

  return (
    Number.isFinite(parsed) && parsed > 0 && parsed <= INVENTORY_WEIGHT_MAX
  );
}

export const pointInventorySchema = z.object({
  categoryId: z
    .string()
    .refine((value) => isPositiveInteger(value), "Выберите категорию вещей"),
  itemsCount: z
    .string()
    .trim()
    .refine(
      (value) => isPositiveInteger(value),
      `Укажите количество от ${INVENTORY_ITEMS_MIN} до ${INVENTORY_ITEMS_MAX} шт.`,
    )
    .refine(
      (value) => Number(value) <= INVENTORY_ITEMS_MAX,
      `Не более ${INVENTORY_ITEMS_MAX} шт.`,
    ),
  weightKg: z
    .string()
    .trim()
    .refine(
      (value) => isValidWeight(value),
      `Вес должен быть больше 0 и не более ${INVENTORY_WEIGHT_MAX} кг`,
    ),
  clientUserId: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || UUID_PATTERN.test(value),
      "Укажите корректный идентификатор пользователя (UUID)",
    ),
});

export type PointInventoryFormValues = z.infer<typeof pointInventorySchema>;

export const EMPTY_POINT_INVENTORY_VALUES: PointInventoryFormValues = {
  categoryId: "",
  itemsCount: "",
  weightKg: "",
  clientUserId: "",
};
