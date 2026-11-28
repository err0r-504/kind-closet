import { z } from "zod";

export const REVIEW_RATING_MIN = 1;
export const REVIEW_RATING_MAX = 5;
export const REVIEW_COMMENT_MAX = 1000;

export const reviewSchema = z.object({
  rating: z
    .number({ message: "Поставьте оценку" })
    .int()
    .min(REVIEW_RATING_MIN, `Оценка от ${REVIEW_RATING_MIN} до ${REVIEW_RATING_MAX}`)
    .max(REVIEW_RATING_MAX, `Оценка от ${REVIEW_RATING_MIN} до ${REVIEW_RATING_MAX}`),
  comment: z
    .string()
    .trim()
    .max(REVIEW_COMMENT_MAX, `Комментарий до ${REVIEW_COMMENT_MAX} символов`)
    .optional(),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;
