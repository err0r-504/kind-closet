import { z } from "zod";

import type { ImageUploadItem } from "@/components/listing/ImageUploader";

export const POST_TYPE_VALUES = [1, 2, 3, 4] as const;
export const ITEM_CONDITION_VALUES = [1, 2, 3] as const;
export const EXCHANGE_FORMAT_VALUES = [1, 2, 3] as const;

// (1 — Free, 2 — Points, 3 — Charity)
export const EXCHANGE_FORMAT_FREE = 1;
export const EXCHANGE_FORMAT_POINTS = 2;
export const EXCHANGE_FORMAT_CHARITY = 3;

// (1 — Give, 2 — Seek, 3 — Lend, 4 — Borrow)
export const POST_TYPE_OPTIONS = [
  { value: 1, label: "Отдам" },
  { value: 2, label: "Ищу" },
  { value: 3, label: "Одолжу" },
  { value: 4, label: "Возьму" },
] as const;

// (1 — New, 2 — Excellent, 3 — Good)
export const ITEM_CONDITION_OPTIONS = [
  { value: 1, label: "Новое" },
  { value: 2, label: "Отличное" },
  { value: 3, label: "Хорошее" },
] as const;

export const EXCHANGE_FORMAT_OPTIONS = [
  { value: EXCHANGE_FORMAT_FREE, label: "Бесплатно" },
  { value: EXCHANGE_FORMAT_POINTS, label: "По балльной системе" },
  { value: EXCHANGE_FORMAT_CHARITY, label: "На благотворительной основе" },
] as const;

export const EXPIRE_DAY_PRESETS = [
  { value: 90, label: "3 месяца" },
  { value: 14, label: "14 дней" },
  { value: 2, label: "2 дня" },
  { value: 1, label: "1 день" },
] as const;

export const DEFAULT_EXPIRE_DAYS = 14;
export const MIN_EXPIRE_DAYS = 1;
export const MAX_EXPIRE_DAYS = 365;

export const MIN_LISTING_PHOTOS = 1;
export const MAX_LISTING_PHOTOS = 10;

export const LISTING_TITLE_MIN = 3;
export const LISTING_TITLE_MAX = 100;
export const LISTING_DESCRIPTION_MIN = 10;
export const LISTING_DESCRIPTION_MAX = 2000;
export const LISTING_DIMENSIONS_MAX = 100;
export const LISTING_CITY_MAX = 100;
export const LISTING_ADDRESS_MAX = 300;
export const POINTS_PRICE_MIN = 1;
export const POINTS_PRICE_MAX = 100000;

export type ListingFormMode = "create" | "edit";

export const LISTING_LOCATION_MODES = ["point", "personal"] as const;

const imageItemSchema = z.object({
  id: z.string(),
  file: z.any(),
});

function isOneOf(values: readonly number[]) {
  return (value: number) => values.includes(value);
}

export function createListingFormSchema(mode: ListingFormMode) {
  const minImages = mode === "create" ? MIN_LISTING_PHOTOS : 0;

  return z
    .object({
      postType: z
        .number({ message: "Выберите тип объявления" })
        .int()
        .refine(isOneOf(POST_TYPE_VALUES), "Выберите тип объявления"),
      categoryId: z
        .number({ message: "Выберите категорию" })
        .int()
        .positive("Выберите категорию"),
      title: z
        .string()
        .trim()
        .min(LISTING_TITLE_MIN, `Название от ${LISTING_TITLE_MIN} символов`)
        .max(LISTING_TITLE_MAX, `Название до ${LISTING_TITLE_MAX} символов`),
      description: z
        .string()
        .trim()
        .min(
          LISTING_DESCRIPTION_MIN,
          `Описание от ${LISTING_DESCRIPTION_MIN} символов`,
        )
        .max(
          LISTING_DESCRIPTION_MAX,
          `Описание до ${LISTING_DESCRIPTION_MAX} символов`,
        ),
      condition: z
        .number({ message: "Выберите состояние" })
        .int()
        .refine(isOneOf(ITEM_CONDITION_VALUES), "Выберите состояние"),
      dimensions: z
        .string()
        .trim()
        .max(LISTING_DIMENSIONS_MAX, `До ${LISTING_DIMENSIONS_MAX} символов`)
        .optional(),
      exchangeFormat: z
        .number({ message: "Выберите формат обмена" })
        .int()
        .refine(isOneOf(EXCHANGE_FORMAT_VALUES), "Выберите формат обмена"),
      pointsPrice: z
        .number({ message: "Укажите цену в баллах" })
        .int()
        .min(0, "Цена не может быть отрицательной")
        .max(POINTS_PRICE_MAX, `Не больше ${POINTS_PRICE_MAX} баллов`),
      city: z
        .string()
        .trim()
        .min(1, "Укажите город")
        .max(LISTING_CITY_MAX, `До ${LISTING_CITY_MAX} символов`),
      locationMode: z.enum(LISTING_LOCATION_MODES),
      exchangePointId: z.string().trim().optional(),
      address: z
        .string()
        .trim()
        .max(LISTING_ADDRESS_MAX, `До ${LISTING_ADDRESS_MAX} символов`)
        .optional(),
      latitude: z.string().trim().optional(),
      longitude: z.string().trim().optional(),
      expireDays: z
        .number({ message: "Укажите срок размещения" })
        .int()
        .min(MIN_EXPIRE_DAYS, `Не меньше ${MIN_EXPIRE_DAYS} дня`)
        .max(MAX_EXPIRE_DAYS, `Не больше ${MAX_EXPIRE_DAYS} дней`),
      images: z
        .array(imageItemSchema)
        .min(minImages, "Добавьте хотя бы одно фото"),
    })
    .superRefine((values, ctx) => {
      if (
        values.exchangeFormat === EXCHANGE_FORMAT_POINTS &&
        values.pointsPrice < POINTS_PRICE_MIN
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["pointsPrice"],
          message: `Укажите цену от ${POINTS_PRICE_MIN} баллов`,
        });
      }

      if (values.locationMode === "point") {
        if (!values.exchangePointId) {
          ctx.addIssue({
            code: "custom",
            path: ["exchangePointId"],
            message: "Выберите пункт обмена",
          });
        }
      } else if (!values.address) {
        ctx.addIssue({
          code: "custom",
          path: ["address"],
          message: "Укажите адрес передачи",
        });
      }

      const coordinate = (
        raw: string | undefined,
        path: "latitude" | "longitude",
        limit: number,
      ) => {
        if (!raw) {
          return;
        }

        const parsed = Number(raw.replace(",", "."));

        if (!Number.isFinite(parsed) || Math.abs(parsed) > limit) {
          ctx.addIssue({
            code: "custom",
            path: [path],
            message: `Значение от -${limit} до ${limit}`,
          });
        }
      };

      coordinate(values.latitude, "latitude", 90);
      coordinate(values.longitude, "longitude", 180);
    });
}

export type ListingFormValues = z.infer<
  ReturnType<typeof createListingFormSchema>
>;

export type ListingFormImages = ImageUploadItem[];
