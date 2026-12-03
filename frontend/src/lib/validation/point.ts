import { z } from "zod";

export const POINT_TITLE_MIN = 3;
export const POINT_TITLE_MAX = 100;
export const WORKING_HOURS_VALUE_MAX = 60;

export const WORKING_HOURS_DAYS = [
  { key: "mon", label: "Понедельник" },
  { key: "tue", label: "Вторник" },
  { key: "wed", label: "Среда" },
  { key: "thu", label: "Четверг" },
  { key: "fri", label: "Пятница" },
  { key: "sat", label: "Суббота" },
  { key: "sun", label: "Воскресенье" },
] as const;

export type WorkingHoursDayKey = (typeof WORKING_HOURS_DAYS)[number]["key"];

const WORKING_HOURS_RANGE_PATTERN = /^\d{1,2}:\d{2}\s*[-–—]\s*\d{1,2}:\d{2}$/;

const WORKING_HOURS_ALIASES: Record<WorkingHoursDayKey, readonly string[]> = {
  mon: ["mon", "monday", "пн", "понедельник"],
  tue: ["tue", "tues", "tuesday", "вт", "вторник"],
  wed: ["wed", "wednesday", "ср", "среда"],
  thu: ["thu", "thur", "thurs", "thursday", "чт", "четверг"],
  fri: ["fri", "friday", "пт", "пятница"],
  sat: ["sat", "saturday", "сб", "суббота"],
  sun: ["sun", "sunday", "вс", "воскресенье"],
};

const workingHoursValueSchema = z
  .string()
  .trim()
  .max(WORKING_HOURS_VALUE_MAX, `До ${WORKING_HOURS_VALUE_MAX} символов`)
  .refine(
    (value) => value === "" || WORKING_HOURS_RANGE_PATTERN.test(value),
    "Формат: 10:00–19:00 или оставьте пустым",
  );

export const pointEditSchema = z.object({
  title: z
    .string()
    .trim()
    .min(POINT_TITLE_MIN, `Название от ${POINT_TITLE_MIN} символов`)
    .max(POINT_TITLE_MAX, `Название до ${POINT_TITLE_MAX} символов`),
  mon: workingHoursValueSchema,
  tue: workingHoursValueSchema,
  wed: workingHoursValueSchema,
  thu: workingHoursValueSchema,
  fri: workingHoursValueSchema,
  sat: workingHoursValueSchema,
  sun: workingHoursValueSchema,
});

export type PointEditFormValues = z.infer<typeof pointEditSchema>;

export const EMPTY_POINT_EDIT_VALUES: PointEditFormValues = {
  title: "",
  mon: "",
  tue: "",
  wed: "",
  thu: "",
  fri: "",
  sat: "",
  sun: "",
};

const workingHoursAliasToDay = new Map<string, WorkingHoursDayKey>();

for (const day of WORKING_HOURS_DAYS) {
  for (const alias of WORKING_HOURS_ALIASES[day.key]) {
    workingHoursAliasToDay.set(alias, day.key);
  }
}

export function parseWorkingHoursJson(
  value?: string | null,
): Record<WorkingHoursDayKey, string> {
  const result = {} as Record<WorkingHoursDayKey, string>;

  for (const day of WORKING_HOURS_DAYS) {
    result[day.key] = "";
  }

  if (!value) {
    return result;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(value);
  } catch {
    return result;
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return result;
  }

  for (const [rawKey, rawValue] of Object.entries(
    parsed as Record<string, unknown>,
  )) {
    const dayKey = workingHoursAliasToDay.get(rawKey.trim().toLowerCase());

    if (!dayKey) {
      continue;
    }

    const text =
      typeof rawValue === "string"
        ? rawValue
        : rawValue === null || rawValue === undefined
          ? ""
          : String(rawValue);

    result[dayKey] = text.trim();
  }

  return result;
}

export function buildWorkingHoursJson(
  values: Pick<PointEditFormValues, WorkingHoursDayKey>,
): string | null {
  const record: Record<string, string> = {};

  for (const day of WORKING_HOURS_DAYS) {
    const value = values[day.key].trim();

    if (value) {
      record[day.key] = value;
    }
  }

  return Object.keys(record).length > 0 ? JSON.stringify(record) : null;
}
