import { z } from "zod";

export const PROFILE_NAME_MIN = 2;
export const PROFILE_NAME_MAX = 100;
export const PROFILE_CITY_MAX = 100;

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(PROFILE_NAME_MIN, `Имя от ${PROFILE_NAME_MIN} символов`)
    .max(PROFILE_NAME_MAX, `До ${PROFILE_NAME_MAX} символов`),
  city: z
    .string()
    .trim()
    .max(PROFILE_CITY_MAX, `До ${PROFILE_CITY_MAX} символов`)
    .optional(),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
